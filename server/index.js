import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extractResumeText, removeContactDetails } from './resumeText.js';
import { parseResume } from './parseResume.js';
import { cleanSections, generateQuestions, LEVELS, MAX_QUESTIONS } from './questions.js';
import { createReport } from './report.js';
import { createBestAnswer } from './bestAnswer.js';
import { createDeeper, createFollowUp } from './followup.js';
import { modules } from './modules.js';
import { publicConfig, requireUser } from './auth.js';
import { startRooms } from './rooms.js';

export const app = express();
const origin = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(cors({ origin }));

// Render puts one proxy in front of the app; this gives each visitor their real address.
app.set('trust proxy', 1);

// Limits protect your Gemini quota. Students on the same college Wi-Fi can share one address.
const limit = (options) => rateLimit({
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'VOX is at its usage limit. Try again later.' },
  ...options,
});
const perVisitor = limit({ windowMs: 60 * 60 * 1000, limit: Number(process.env.HOURLY_LIMIT) || 200 });
const everyone = limit({ windowMs: 24 * 60 * 60 * 1000, limit: Number(process.env.DAILY_LIMIT) || 1000, keyGenerator: () => 'all' });
// Sign-in is checked first, so strangers cannot use up the limits.
app.post('/api/{*path}', requireUser, perVisitor, everyone);
app.get('/api/config', (req, res) => res.json(publicConfig()));
app.use('/api', modules);

// Keep the uploaded file in memory only; reject anything over 5 MB.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/resumes', upload.single('resume'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a PDF or DOCX file.' });

  let text;
  try {
    text = await extractResumeText(req.file);
  } catch (err) {
    console.error(err);
    return res.status(400).json({ error: 'Could not read this file. Upload a valid PDF or DOCX.' });
  }
  if (text.length < 100) {
    return res.status(400).json({ error: 'Very little text found. Scanned or image resumes are not supported yet.' });
  }

  try {
    const safe = removeContactDetails(text);
    const { isResume, ...resume } = await parseResume(safe);
    if (!isResume) return res.status(400).json({ error: 'This does not look like a resume. Upload your resume or CV.' });
    res.json({ ...resume, text: safe.slice(0, 15000) }); // text is used by the resume score
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'The AI service failed. Check the server terminal and try again.' });
  }
});

app.post('/api/questions', express.json({ limit: '100kb' }), async (req, res) => {
  const level = req.body?.level;
  if (!Object.hasOwn(LEVELS, level)) return res.status(400).json({ error: 'Choose a difficulty level.' });
  const count = Number(req.body.count);
  if (!Number.isInteger(count) || count < 1 || count > MAX_QUESTIONS) {
    return res.status(400).json({ error: `Choose a number from 1 to ${MAX_QUESTIONS}.` });
  }
  const sections = cleanSections(req.body.sections);
  if (!sections.length) return res.status(400).json({ error: 'Choose at least one resume section.' });

  const avoid = Array.isArray(req.body.avoid) ? req.body.avoid.slice(-100).map((q) => String(q).slice(0, 300)) : [];

  try {
    const options = { count, level, withIntro: Boolean(req.body.intro), avoid };
    res.json({ questions: await generateQuestions(sections, options) });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'The AI service failed. Wait a minute and try again.' });
  }
});

const MAX_ITEMS = 150; // chosen questions plus follow-ups

app.post('/api/report', express.json({ limit: '1mb' }), async (req, res) => {
  const items = req.body?.items;
  if (!Array.isArray(items) || !items.length || items.length > MAX_ITEMS) {
    return res.status(400).json({ error: 'No answers to evaluate.' });
  }
  const clean = items.map((item, i) => ({
    number: i + 1,
    question: String(item?.question || '').slice(0, 500),
    answer: String(item?.answer || '').slice(0, 3000),
  }));

  try {
    const resume = JSON.stringify(req.body.resume || {}).slice(0, 12000);
    res.json(await createReport(clean, resume));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'The AI service failed. Wait a minute and try again.' });
  }
});

app.post('/api/best-answer', express.json({ limit: '100kb' }), async (req, res) => {
  const question = String(req.body?.question || '').slice(0, 500);
  if (!question) return res.status(400).json({ error: 'No question to answer.' });
  try {
    const resume = JSON.stringify(req.body.resume || {}).slice(0, 12000);
    res.json(await createBestAnswer(question, resume));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'The AI service failed. Wait a minute and try again.' });
  }
});

app.post('/api/followup', express.json({ limit: '100kb' }), async (req, res) => {
  const question = String(req.body?.question || '').slice(0, 500);
  const answer = String(req.body?.answer || '').trim().slice(0, 3000);
  if (!question || !answer) return res.status(400).json({ error: 'Answer the question first.' });

  const level = Object.hasOwn(LEVELS, req.body.level) ? req.body.level : 'Medium';
  const asked = Array.isArray(req.body.asked) ? req.body.asked.slice(-100).map((q) => String(q).slice(0, 300)) : [];

  try {
    res.json(await createFollowUp(question, answer, level, asked, req.body.hr === true));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'The AI service failed. Wait a minute and try again.' });
  }
});

app.post('/api/deeper', express.json({ limit: '100kb' }), async (req, res) => {
  const question = String(req.body?.question || '').slice(0, 500);
  if (!question) return res.status(400).json({ error: 'No question to go deeper on.' });
  const level = Object.hasOwn(LEVELS, req.body.level) ? req.body.level : 'Medium';
  const asked = Array.isArray(req.body.asked) ? req.body.asked.slice(-150).map((q) => String(q).slice(0, 300)) : [];

  try {
    res.json(await createDeeper(question, level, asked));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'The AI service failed. Wait a minute and try again.' });
  }
});

// Online, this same server also shows the website built by "npm run build".
const site = fileURLToPath(new URL('../client/dist', import.meta.url));
if (existsSync(site)) app.use(express.static(site));

app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File must be under 5 MB.' });
  console.error(err);
  res.status(500).json({ error: 'Server error.' });
});

const port = process.env.PORT || 5000;
const server = app.listen(port, () => console.log(`VOX server running on http://localhost:${port}`));
startRooms(server, origin);

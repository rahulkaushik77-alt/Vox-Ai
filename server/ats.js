// The ATS score is a fixed checklist, so the same resume always gets the same score
// and every lost point has a reason you can fix.
// The text arrives with emails and Indian mobile numbers already replaced by [email] and [phone].
// PDF line breaks are often lost, so these checks look for words, not lines.

const VERBS = ['achieved', 'analy[sz]ed', 'architected', 'automated', 'built', 'collaborated', 'configured', 'contributed', 'created',
  'debugged', 'delivered', 'deployed', 'designed', 'developed', 'enabled', 'engineered', 'enhanced', 'established', 'executed',
  'implemented', 'improved', 'increased', 'integrated', 'launched', 'led', 'maintained', 'managed', 'migrated', 'optimi[sz]ed',
  'organi[sz]ed', 'reduced', 'refactored', 'scheduled', 'secured', 'solved', 'streamlined', 'tested', 'trained'];

const count = (text, pattern) => (text.match(pattern) || []).length;

// School and college marks are not results of your work, so they are taken out before counting.
const MARKS = /\b(c\.?g\.?p\.?a|s\.?g\.?p\.?a|gpa|percentage|marks|class\s*(x|xii|10|12)(th)?|x{1,2}(th)?\s+(board|class)|10th|12th|cbse|icse)\b[^%|•;]{0,40}?\d+(\.\d+)?\s?(%|\/\s?\d+)?/gi;
const WEAK = /\b(responsible for|worked on|helped (with|in|to)|involved in|participated in|duties included|hard[- ]?working|team player|quick learner|go[- ]getter|passionate about|detail[- ]oriented|self[- ]motivated)\b/gi;

// 0 to 1: full marks from "good" upwards, part marks below it.
const upTo = (value, good) => Math.min(value / good, 1);

// Which listed skills also show up in the projects or work written below them.
function skillEvidence(text) {
  const start = text.search(/\b(Technical Skills|TECHNICAL SKILLS|Key Skills|Core Skills|Skills|SKILLS)\b/);
  if (start < 0) return { shown: 0, listed: 0, missing: [] };
  const work = /\b(Technical Projects|Projects|PROJECTS|Work Experience|Experience|EXPERIENCE|Internships?|INTERNSHIPS?)\b/g;
  work.lastIndex = start + 6;
  const next = work.exec(text);
  const end = next ? next.index : text.length;
  const list = text.slice(start, end).replace(/^.*?(skills)/is, '');
  const used = next ? text.slice(end) : text.slice(0, start);

  const skills = [...new Set(list
    .replace(/(^|\n)[^\n:]{0,30}:/g, '\n') // drop labels such as "Languages:"
    .split(/[,|•;()\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 40 && !/^(es\d+\+?|dsa|oop)$/i.test(s)))];

  const missing = skills.filter((skill) => {
    const core = skill.toLowerCase()
      .replace(/^data structures.*$/, 'dsa|data structure|algorithm')
      .replace(/^object[- ]oriented.*$/, 'oop|object[- ]oriented')
      .replace(/\.js\b|\s+(authentication|architecture|apis?)$|(?<=[a-z])[35]$/g, '')
      .replace(/^restful$/, 'rest(ful)?');
    const pattern = core.includes('|') || core.includes('(ful)') ? core : core.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return !new RegExp(`(^|[^a-z0-9])(${pattern})\\d?s?($|[^a-z0-9+])`, 'i').test(used);
  });
  return { shown: skills.length - missing.length, listed: skills.length, missing };
}

export function checkAts(text) {
  const words = text.split(/\s+/).filter(Boolean).length;
  const uses = VERBS.map((verb) => count(text, new RegExp(`\\b${verb}\\b`, 'gi')));
  const verbs = uses.filter(Boolean).length;
  // Only the first word of each bullet counts as repetition.
  const starts = [...text.matchAll(/(?:^\s*-|[–•▪●*])\s*([A-Za-z]+)/gm)].map((m) => m[1].toLowerCase())
    .filter((word) => VERBS.some((verb) => new RegExp(`^${verb}$`).test(word)));
  const repeated = [...new Set(starts)].filter((word) => starts.filter((w) => w === word).length > 2);
  // Measured results such as 40%, 500+ users, 2x or 200 ms. Years, dates and marks do not count.
  const results = count(text.replace(MARKS, ' '), /\b\d+(\.\d+)?\s?(%|\+|x\b|k\+?\b|ms\b|(users|requests|students|members|problems|questions|products|pages|APIs|records|seconds|hours)\b)/gi);
  const weak = [...new Set((text.match(WEAK) || []).map((w) => w.toLowerCase()))];

  const skills = skillEvidence(text);

  // [points, earned (0 to 1), what was checked, how to fix it]
  const checks = [
    [5, /\[email\]/.test(text), 'Email address', 'Add your email at the top.'],
    [5, /\[phone\]|\+\d{1,3}[\s-]?\d{6,}/.test(text), 'Phone number', 'Add your mobile number at the top.'],
    [4, /linkedin/i.test(text), 'LinkedIn', 'Add your LinkedIn link.'],
    [4, /github|gitlab|leetcode|codeforces|portfolio|behance/i.test(text), 'GitHub or portfolio', 'Add a link to your work.'],
    [6, /\b(education|b\.?\s?tech|bachelor|university|institute|college)\b/i.test(text), 'Education', 'Add an Education section.'],
    [4, /\b(c?gpa|percentage)\b|\b\d(\.\d+)?\s?\/\s?10\b/i.test(text) || text.search(MARKS) >= 0 && /\b(marks|class|10th|12th|cbse|icse)\b[^%\n]{0,30}\d+(\.\d+)?\s?%/i.test(text), 'CGPA or percentage', 'Add your CGPA or percentage.'],
    [6, /\b(skills|technologies|tech stack)\b/i.test(text), 'Skills section', 'Add a section headed "Skills".'],
    [6, /\bprojects?\b/i.test(text), 'Projects', 'Add a "Projects" section with 2 or 3 projects.'],
    [8, /\b(internships?|intern|work experience|employment|freelance)\b/i.test(text), 'Internship or work experience', 'Add an internship, freelance or other real work when you have it.'],
    [4, /\b(achievements?|certifications?|certificates?|awards?|hackathon)\b/i.test(text), 'Achievements or certificates', 'Add certificates, awards or hackathons you really have.'],
    [4, /\b(19|20)\d{2}\b/.test(text), 'Dates', 'Add years or months to your education and projects.'],
    [6, words >= 350 && words <= 700 ? 1 : words >= 250 && words <= 900 ? 0.5 : 0, `Length (${words} words)`, 'Aim for 350 to 700 words.'],
    [8, upTo(verbs, 12), `Action verbs (${verbs} different)`, 'Start each bullet with a different word such as Built, Designed or Reduced (12 or more).'],
    [10, upTo(results, 6), `Measured results (${results} found)`, 'Add at least 6 true numbers, such as users, speed or time saved.'],
    [12, skills.listed ? upTo(skills.shown / skills.listed, 0.8) : 0,
      `Skills proved in projects or work (${skills.shown} of ${skills.listed})`,
      `Listed but never used below: ${skills.missing.slice(0, 8).join(', ')}. Show them in a project or remove them.`],
    [4, weak.length === 0, 'No weak phrases', `Replace ${weak.map((w) => `"${w}"`).join(', ')} with what you did and what changed.`],
    [4, verbs > 0 && repeated.length === 0, 'Varied wording', verbs ? `You start 3 or more bullets with "${repeated.join('", "')}". Use different words.` : 'Start bullets with action verbs.'],
  ].map(([points, passed, label, fix]) => {
    const earned = Math.round(points * Number(passed));
    return { label, points, earned, fix: earned === points ? '' : fix };
  });

  return { score: checks.reduce((sum, c) => sum + c.earned, 0), checks };
}

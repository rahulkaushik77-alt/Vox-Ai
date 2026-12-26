import { useEffect, useRef, useState } from 'react';
import { Chat, List } from './Parts.jsx';
import { rememberActivity } from './history.js';
import { canListen, hush, post, say, useMic } from './voice.js';

const FREE = 'Free talk (anything you like)';
const BLURBS = ['You lead, VOX follows', 'Morning to night', 'Friends, classes, campus', 'Explain what you built', 'What you enjoy', 'Gadgets, apps and AI', 'Places and trips', 'Where you want to be'];
const TOPICS = [FREE, 'My day', 'College life', 'My projects', 'Hobbies and movies', 'Technology', 'Travel', 'Career goals'];

export default function Talk({ api }) {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [mode, setMode] = useState('natural');
  const [slow, setSlow] = useState(false);
  const [lines, setLines] = useState([]);
  const [started, setStarted] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const history = useRef([]);
  const heard = useRef('');
  const timer = useRef(null);
  const handsFree = useRef(false);
  const turn = useRef(0); // changes when the session ends, so late replies are ignored

  const free = topic === FREE;
  const pause_ms = free ? 4000 : 2000; // more thinking time when you are telling something
  // Sends your turn after a short silence.
  const mic = useMic((phrase) => {
    heard.current = `${heard.current} ${phrase}`.trim();
    setDraft(heard.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => send(heard.current), pause_ms);
  }, setError);

  // Do not send while you are still in the middle of a sentence.
  useEffect(() => {
    if (mic.partial) clearTimeout(timer.current);
  }, [mic.partial]);

  useEffect(() => () => {
    turn.current += 1;
    clearTimeout(timer.current);
  }, []);

  function add(line) {
    history.current = [...history.current, line];
    setLines(history.current);
  }

  function reply(text) {
    setSpeaking(true);
    say(text, {
      rate: slow ? 0.75 : 1,
      onend: () => {
        setSpeaking(false);
        if (handsFree.current) mic.start();
      },
    });
  }

  async function ask() {
    const id = turn.current;
    setBusy(true);
    setError('');
    try {
      const body = await post(api, 'talk', { topic, mode, messages: history.current });
      if (id !== turn.current) return;
      if (body.correction) {
        const last = history.current.findLastIndex((l) => l.speaker === 'You');
        if (last >= 0) history.current = history.current.with(last, { ...history.current[last], correction: body.correction });
      }
      add({ speaker: 'VOX', text: body.reply });
      reply(body.reply);
    } catch (err) {
      if (id === turn.current) setError(err.message);
    } finally {
      if (id === turn.current) setBusy(false);
    }
  }

  function send(text) {
    const said = text.trim();
    clearTimeout(timer.current);
    if (!said) return;
    heard.current = '';
    setDraft('');
    mic.stop(); // so VOX does not hear itself
    add({ speaker: 'You', text: said });
    ask();
  }

  function talk() {
    clearTimeout(timer.current);
    hush();
    setSpeaking(false);
    handsFree.current = true;
    mic.start();
  }

  function pause() {
    clearTimeout(timer.current);
    handsFree.current = false;
    mic.stop();
  }

  async function end() {
    pause();
    hush();
    turn.current += 1;
    setSpeaking(false);
    setBusy(true);
    setError('');
    try {
      const body = await post(api, 'talk/report', { messages: history.current });
      setReport(body);
      rememberActivity('English talk', body.score, body.improvements);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function restart() {
    turn.current += 1;
    history.current = [];
    heard.current = '';
    setLines([]);
    setDraft('');
    setReport(null);
    setStarted(false);
    setBusy(false);
  }

  if (!started) {
    return (
      <div className="card">
        <h2>What shall we talk about?</h2>
        <div className="tiles">
          {TOPICS.map((t, i) => (
            <button key={t} className={t === FREE ? 'wide' : undefined} aria-pressed={topic === t} onClick={() => setTopic(t)}>
              <b>{t}</b>
              <small>{BLURBS[i]}</small>
            </button>
          ))}
        </div>
        <h2>How should VOX help?</h2>
        <div className="tiles two">
          <button aria-pressed={mode === 'natural'} onClick={() => setMode('natural')}><b>Natural conversation</b><small>Talk without interruptions, get feedback at the end</small></button>
          <button aria-pressed={mode === 'learning'} onClick={() => setMode('learning')}><b>Learning mode</b><small>VOX corrects your sentences as you go</small></button>
        </div>
        {free && <p><small>You start: tell VOX anything, and it will reply and cross-question you on what you said.</small></p>}
        <button className="big" onClick={() => { setStarted(true); if (!free) ask(); else if (canListen) talk(); }}>Start talking</button>
      </div>
    );
  }

  if (report) {
    return (
      <div className="card">
        <h2>English report: {report.score} / 100</h2>
        <p><b>Fluency:</b> {report.fluency}</p>
        <p><b>Clarity:</b> {report.clarity}</p>
        {report.sentences.length > 0 && <h4>Corrected sentences</h4>}
        {report.sentences.map((s, i) => (
          <div className="item" key={i}>
            <p><b>You said:</b> {s.original}</p>
            <p><b>Better:</b> {s.corrected}</p>
            <p><small>{s.rule}</small></p>
          </div>
        ))}
        <List title="Vocabulary" items={report.vocabulary} />
        <List title="Filler words" items={report.fillers} />
        <List title="Repeated mistakes" items={report.repeatedMistakes} />
        <List title="Strengths" items={report.strengths} />
        <List title="Work on" items={report.improvements} />
        <details><summary>Your original transcript</summary><Chat lines={lines} /></details>
        <button onClick={restart}>New conversation</button>
      </div>
    );
  }

  const last = [...lines].reverse().find((l) => l.speaker === 'VOX');
  return (
    <div className="card">
      <h2>{topic}</h2>
      <Chat lines={lines} />
      {free && !lines.length && <p>Go ahead, tell me anything: your day, a story, an opinion or a problem.</p>}
      <p><small>{busy ? 'VOX is thinking…' : speaking ? 'VOX is speaking…' : mic.on ? `Listening. Pause for ${pause_ms / 1000} seconds to send.` : 'Your turn.'}</small></p>
      <textarea rows="2" value={mic.partial ? `${draft} ${mic.partial}`.trim() : draft} readOnly={mic.on}
        placeholder="Speak, or type here" onChange={(e) => { heard.current = e.target.value; setDraft(e.target.value); }} />
      <div className="actions">
        {canListen && (
          <button className={mic.on ? 'main-action live' : 'main-action'} onClick={mic.on ? pause : talk} disabled={busy}>
            {mic.on ? 'Pause mic' : speaking ? 'Interrupt and speak' : 'Speak'}
          </button>
        )}
        <button onClick={() => send(draft)} disabled={busy || !draft.trim()}>Send</button>
        <button onClick={() => { hush(); mic.stop(); if (last) reply(last.text); }} disabled={busy || !last}>Repeat</button>
        <button aria-pressed={slow} onClick={() => setSlow(!slow)}>{slow ? 'Normal speed' : 'Speak slowly'}</button>
        <button onClick={end} disabled={busy || !lines.some((l) => l.speaker === 'You')}>End and get report</button>
        <button onClick={() => { pause(); hush(); restart(); }}>Quit</button>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

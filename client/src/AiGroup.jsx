import { useEffect, useRef, useState } from 'react';
import { Chat, GroupReport } from './Parts.jsx';
import Table from './Table.jsx';
import { rememberActivity } from './history.js';
import { randomTopic } from './topics.js';
import { canListen, hush, post, say, useMic } from './voice.js';

const PITCH = { Aarav: 0.8, Meera: 1.3, Kabir: 1 };

export default function AiGroup({ api }) {
  const [topic, setTopic] = useState(randomTopic);
  const [started, setStarted] = useState(false);
  const [lines, setLines] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [speaker, setSpeaker] = useState('');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const history = useRef([]);
  const turn = useRef(0); // changes when you cut in or leave
  const mic = useMic((phrase) => setDraft((old) => `${old} ${phrase}`.trim()), setError);

  useEffect(() => () => {
    turn.current += 1; // stops the AI turns when you leave this page
  }, []);

  function add(line) {
    history.current = [...history.current, line];
    setLines(history.current);
  }

  function silence() {
    turn.current += 1;
    hush();
    setSpeaker('');
    setBusy(false);
  }

  async function others() {
    const id = ++turn.current;
    mic.stop();
    hush();
    setSpeaker('');
    setBusy(true);
    setError('');
    try {
      const body = await post(api, 'gd', { topic, transcript: history.current });
      for (const line of body.turns.slice(0, 2)) {
        if (id !== turn.current) return;
        add(line);
        setSpeaker(line.speaker);
        await new Promise((done) => say(line.text, { pitch: PITCH[line.speaker] || 1, onend: done }));
        if (id === turn.current) setSpeaker('');
      }
    } catch (err) {
      if (id === turn.current) setError(err.message);
    } finally {
      if (id === turn.current) setBusy(false);
    }
  }

  function send() {
    add({ speaker: 'You', text: draft.trim() });
    setDraft('');
    others();
  }

  async function end() {
    silence();
    mic.stop();
    setBusy(true);
    setError('');
    try {
      const body = await post(api, 'gd/report', { topic, you: 'You', transcript: history.current });
      setReport(body);
      rememberActivity('Group discussion (AI)', body.score, body.improvements);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function restart() {
    silence();
    mic.stop();
    history.current = [];
    setLines([]);
    setDraft('');
    setReport(null);
    setStarted(false);
    setTopic(randomTopic());
  }

  if (!started) {
    return (
      <div className="card">
        <h2>Practise with Aarav, Meera and Kabir</h2>
        <label className="field">Your random topic (you can also type your own)
          <input value={topic} onChange={(e) => setTopic(e.target.value)} />
        </label>
        <p><button onClick={() => setTopic(randomTopic())}>Another random topic</button></p>
        <button className="big" disabled={!topic.trim()} onClick={() => { setStarted(true); others(); }}>Start discussion</button>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>{topic}</h2>
      {!report && (
        <Table speaker={mic.on ? 'You' : speaker} thinking={busy}
          caption={mic.on
            ? (draft || mic.partial ? { speaker: 'You', text: `${draft} ${mic.partial}`.trim() } : null)
            : lines.length && !(busy && !speaker) ? lines[lines.length - 1] : null} />
      )}
      <details open={Boolean(report)}><summary>Full transcript</summary><Chat lines={lines} /></details>
      {report ? (
        <>
          <GroupReport report={report} />
          <button onClick={restart}>New discussion</button>
        </>
      ) : (
        <>
          <textarea rows="3" value={mic.partial ? `${draft} ${mic.partial}`.trim() : draft} readOnly={mic.on}
            placeholder="Make your point" onChange={(e) => setDraft(e.target.value)} />
          <div className="actions">
            {canListen && (
              <button className={mic.on ? 'main-action live' : 'main-action'} onClick={mic.on ? mic.stop : () => { silence(); mic.start(); }}>
                {mic.on ? 'Stop mic' : busy ? 'Interrupt and speak' : 'Speak'}
              </button>
            )}
            <button onClick={() => { silence(); send(); }} disabled={!draft.trim()}>Send my point</button>
            <button onClick={others} disabled={busy}>Let others continue</button>
            <button onClick={end} disabled={!lines.some((l) => l.speaker === 'You')}>End and get report</button>
            <button onClick={restart}>Quit</button>
          </div>
        </>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

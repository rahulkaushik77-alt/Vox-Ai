// The top of Home: a question card to try, the two ways in, and a voice wave that follows the pointer.
import { useEffect, useState } from 'react';
import { hush, say } from './voice.js';

const QUESTIONS = [
  'Introduce yourself.',
  'Walk me through your best project.',
  'Why should we hire you?',
  'What happens if ten thousand users arrive at once?',
  'Tell me about a time you failed.',
];
const BARS = 56;

export default function HomeStage({ onTab }) {
  const [n, setN] = useState(0);
  const [talking, setTalking] = useState(false);
  const [near, setNear] = useState(null); // the bar under the pointer

  useEffect(() => hush, []);

  function hear() {
    hush();
    setTalking(true);
    say(QUESTIONS[n], { onend: () => setTalking(false) });
  }

  function follow(e) {
    const r = e.currentTarget.getBoundingClientRect();
    setNear(Math.round(((e.clientX - r.left) / r.width) * BARS));
  }

  return (
    <div className="room stage-home" onPointerMove={follow} onPointerLeave={() => setNear(null)}>
      <h1>Walk into your interview already warmed up.</h1>
      <p className="intro">VOX is interview and speaking practice built around your own resume.</p>

      <div className="scan-grid">
        <div className="qcard">
          <small>Could you answer this?</small>
          <p key={n} aria-live="polite">{QUESTIONS[n]}</p>
          <div className="actions">
            <button onClick={hear}>{talking ? 'Speaking…' : 'Hear it'}</button>
            <button onClick={() => { hush(); setTalking(false); setN((n + 1) % QUESTIONS.length); }}>Another question</button>
          </div>
        </div>
        <div className="ways">
          <button onClick={() => onTab('resume')}>
            <b>Start a resume interview</b><span>Questions from your own skills and projects</span>
          </button>
          <button onClick={() => onTab('score')}>
            <b>Score my resume</b><span>See your ATS score and what to fix</span>
          </button>
        </div>
      </div>

      <div className={talking ? 'wave talking' : 'wave'} aria-hidden="true">
        {Array.from({ length: BARS }, (_, i) => {
          const lift = near === null ? 0 : Math.max(0, 1 - Math.abs(i - near) / 7) * 40;
          return <span key={i} style={{ height: 8 + Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.17)) * 30 + lift, animationDelay: `${(i % 16) * -0.11}s` }} />;
        })}
      </div>
    </div>
  );
}

// Before a resume is added: an interview room (and, for the score, a scanner).
import { useEffect, useState } from 'react';
import { hush, say } from './voice.js';

const PANEL = [
  { name: 'Aarav', asks: 'Basics', x: 260, shirt: '#3b82c4', skin: '#c98e68', hair: '#1f1712', style: 'short', pitch: 0.8,
    questions: ['What is an API?', 'What is a primary key?', 'What is the difference between let and const?'] },
  { name: 'Meera', asks: 'Your projects', x: 500, shirt: '#e0607e', skin: '#d9a37c', hair: '#2a1a14', style: 'long', pitch: 1.3,
    questions: ['Walk me through your best project.', 'Why did you choose that tech stack?', 'Which part did you build yourself?'] },
  { name: 'Kabir', asks: 'Tough ones', x: 740, shirt: '#2fa57a', skin: '#a9714c', hair: '#14100d', style: 'beard', pitch: 1,
    questions: ['Ten thousand users arrive at once. What breaks?', 'What would you redesign today?', 'Tell me about a time you failed.'] },
];

function Member({ p, look, active, talking, onAsk }) {
  return (
    <g transform={`translate(${p.x} 250)`} className={`member${active ? ' active' : ''}`} onClick={onAsk}>
      <rect x="-70" y="-60" width="140" height="190" rx="46" fill="#14283a" />
      <g className="lean">
        {p.style === 'long' && <path d="M-52 -40 Q-62 -110 0 -110 Q62 -110 52 -40 L56 44 Q0 66 -56 44 Z" fill={p.hair} />}
        <path d="M-84 130 Q-84 24 0 22 Q84 24 84 130 Z" fill={p.shirt} />
        <path d="M-19 24 L0 52 L19 24 Z" fill="#fff" />
        <rect x="-14" y="-4" width="28" height="36" rx="12" fill={p.skin} />
        <ellipse cx="0" cy="-42" rx="44" ry="51" fill={p.skin} />
        {p.style === 'beard' && (
          <>
            <path d="M-43 -38 Q-38 12 0 12 Q38 12 43 -38 Q22 -12 0 -14 Q-22 -12 -43 -38 Z" fill={p.hair} />
            <ellipse cx="0" cy="-12" rx="17" ry="11" fill={p.skin} />
          </>
        )}
        <path d="M-46 -50 Q-49 -102 0 -100 Q50 -102 46 -48 Q28 -80 -8 -78 Q-34 -73 -46 -50 Z" fill={p.hair} />
        {[-17, 17].map((x) => (
          <g key={x} className="blink">
            <ellipse cx={x} cy="-45" rx="9" ry="7.5" fill="#fff" />
            <circle cx={x + look.x * 4} cy={-45 + look.y * 3.5} r="4.5" fill="#1d1410" />
          </g>
        ))}
        {p.name === 'Meera' && (
          <g fill="none" stroke="#3b2a55" strokeWidth="2.5">
            <circle cx="-17" cy="-45" r="13" /><circle cx="17" cy="-45" r="13" /><path d="M-4 -45 H4" />
          </g>
        )}
        {talking
          ? <ellipse className="lips" cx="0" cy="-12" rx="11" ry="8" fill="#5c1f1f" />
          : <path d="M-11 -14 Q0 -6 11 -14" fill="none" stroke="#5c1f1f" strokeWidth="3.5" strokeLinecap="round" />}
      </g>
    </g>
  );
}

function InterviewRoom({ loading, error, onUpload }) {
  const [who, setWho] = useState(1);
  const [count, setCount] = useState(0);
  const [talking, setTalking] = useState(false);
  const [over, setOver] = useState(false);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const person = PANEL[who];
  const line = loading ? 'Thank you. Give us a moment to read it…'
    : over ? 'Yes, put it right here on the table.'
      : person.questions[count % person.questions.length];

  useEffect(() => hush, []);

  function ask(i) {
    const n = i === who ? count + 1 : 0;
    setWho(i);
    setCount(n);
    hush();
    setTalking(true);
    say(PANEL[i].questions[n % PANEL[i].questions.length], { pitch: PANEL[i].pitch, onend: () => setTalking(false) });
  }

  function follow(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const clamp = (n) => Math.max(-1, Math.min(1, n));
    setLook({ x: clamp(((e.clientX - r.left) / r.width - 0.5) * 3), y: clamp(((e.clientY - r.top) / r.height - 0.4) * 3) });
  }

  return (
    <div
      className={`room${over ? ' over' : ''}${loading ? ' reading' : ''}`}
      onPointerMove={follow}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
        follow(e);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!loading) onUpload(e.dataTransfer.files[0]);
      }}
    >
      <h1>Your panel is waiting</h1>
      <p className="said" key={line} aria-live="polite">{loading || over ? '' : <b>{person.name}: </b>}{line}</p>
      <svg viewBox="100 110 800 300" role="img" aria-label="Three interviewers across a desk">
        <radialGradient id="glow"><stop offset="0" stopColor="#ffe7a6" stopOpacity="0.4" /><stop offset="1" stopColor="#ffe7a6" stopOpacity="0" /></radialGradient>
        <ellipse className="spot" cx={over || loading ? 500 : person.x} cy="260" rx="155" ry="150" fill="url(#glow)" />
        {PANEL.map((p, i) => (
          <Member key={p.name} p={p} active={!over && !loading && who === i} talking={talking && who === i}
            look={loading ? { x: (500 - p.x) / 300, y: 1 } : look} onAsk={() => ask(i)} />
        ))}
        <rect x="120" y="362" width="760" height="30" rx="15" fill="#c48a58" />
        <rect x="150" y="388" width="700" height="30" fill="#8a5a36" />
      </svg>

      <div className="askers">
        {PANEL.map((p, i) => (
          <button key={p.name} aria-pressed={who === i} onClick={() => ask(i)}>
            <b>Ask {p.name}</b><small>{p.asks}</small>
          </button>
        ))}
      </div>

      <label className="slot">
        <input type="file" accept=".pdf,.docx" disabled={loading} onChange={(e) => onUpload(e.target.files[0])} />
        <span className="sheet" aria-hidden="true"><i /><i /><i /></span>
        <span>
          <strong>{loading ? 'Reading your resume…' : 'Put your resume on the table'}</strong>
          <small>Drop it anywhere here, or click to choose a PDF or DOCX up to 5 MB</small>
        </span>
      </label>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

const PARTS = [
  { label: 'Contact and links', top: 3, note: 'Email, phone, LinkedIn and GitHub: up to 18 ATS points.' },
  { label: 'Education', top: 20, note: 'Your degree, CGPA and years: up to 14 points.' },
  { label: 'Skills', top: 37, note: 'A Skills section 6, and using those skills in projects 12.' },
  { label: 'Projects', top: 54, note: 'Projects 6, internship or work 8, action verbs 8.' },
  { label: 'Results', top: 77, note: 'True numbers such as users or speed: 10 points. Good length: 6.' },
];

function Scanner({ loading, error, onUpload }) {
  const [part, setPart] = useState(0);
  const [over, setOver] = useState(false);
  return (
    <div
      className={`room scanner${over ? ' over' : ''}${loading ? ' reading' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!loading) onUpload(e.dataTransfer.files[0]);
      }}
    >
      <h1>Put your resume under the scanner</h1>
      <div className="scan-grid">
        <div className="paper">
          <span className="beam" aria-hidden="true" />
          {PARTS.map((p, i) => (
            <button key={p.label} aria-pressed={part === i} style={{ top: `${p.top}%` }} onMouseEnter={() => setPart(i)} onFocus={() => setPart(i)} onClick={() => setPart(i)}>
              <b>{p.label}</b><i /><i />
            </button>
          ))}
        </div>
        <div>
          <p className="said" key={part}>{PARTS[part].note}</p>
          <p className="hint">Point at any part of the page to see what it is worth.</p>
          <label className="slot">
            <input type="file" accept=".pdf,.docx" disabled={loading} onChange={(e) => onUpload(e.target.files[0])} />
            <span className="sheet" aria-hidden="true"><i /><i /><i /></span>
            <span>
              <strong>{loading ? 'Scanning…' : over ? 'Let go to scan' : 'Add your resume'}</strong>
              <small>Drop it here, or click to choose a PDF or DOCX up to 5 MB</small>
            </span>
          </label>
          {error && <p className="error">{error}</p>}
        </div>
      </div>
    </div>
  );
}

export default function NoResume({ kind, ...props }) {
  return kind === 'score' ? <Scanner {...props} /> : <InterviewRoom {...props} />;
}

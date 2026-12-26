// The three interviewers on the sign-in page. They watch what you do.
import { useEffect, useRef, useState } from 'react';

const PEOPLE = [
  { name: 'Aarav', x: 105, y: 190, shirt: '#3b82c4', skin: '#c98e68', hair: '#1f1712', style: 'short' },
  { name: 'Meera', x: 250, y: 160, shirt: '#e0607e', skin: '#d9a37c', hair: '#2a1a14', style: 'long' },
  { name: 'Kabir', x: 395, y: 190, shirt: '#2fa57a', skin: '#a9714c', hair: '#14100d', style: 'beard' },
];
const QUESTIONS = ['“Tell me about yourself.”', '“Why should we hire you?”', '“Walk me through your project.”', '“Where do you see yourself?”'];

function Person({ p, gaze, hiding, peek, happy }) {
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <g className="bob" style={{ animationDelay: `${p.x / -200}s` }}>
        {p.style === 'long' && <path d="M-46 -20 Q-54 -78 0 -78 Q54 -78 46 -20 L50 52 Q0 70 -50 52 Z" fill={p.hair} />}
        <path d="M-70 150 Q-70 46 0 44 Q70 46 70 150 Z" fill={p.shirt} />
        <path d="M-17 46 L0 70 L17 46 Z" fill="#fff" />
        <rect x="-12" y="22" width="24" height="30" rx="10" fill={p.skin} />
        <ellipse cx="0" cy="-13" rx="39" ry="45" fill={p.skin} />
        {p.style === 'beard' && (
          <>
            <path d="M-38 -9 Q-34 35 0 35 Q34 35 38 -9 Q20 13 0 11 Q-20 13 -38 -9 Z" fill={p.hair} />
            <ellipse cx="0" cy="13" rx="15" ry="10" fill={p.skin} />
          </>
        )}
        <path d="M-41 -20 Q-43 -67 0 -65 Q45 -67 41 -18 Q25 -47 -7 -45 Q-30 -41 -41 -20 Z" fill={p.hair} />
        {[-15, 15].map((x, i) => (hiding && !(peek && i === 1 && p.name === 'Meera') ? (
          <path key={x} d={`M${x - 7} -16 q7 6 14 0`} fill="none" stroke="#1d1410" strokeWidth="3" strokeLinecap="round" />
        ) : (
          <g key={x}>
            <ellipse cx={x} cy="-16" rx="8" ry="7" fill="#fff" />
            <circle className="pupil" cx={x + gaze.x * 3.5} cy={-16 + gaze.y * 3} r="4" fill="#1d1410" />
          </g>
        )))}
        {p.name === 'Meera' && (
          <g fill="none" stroke="#3b2a55" strokeWidth="2.5">
            <circle cx="-15" cy="-16" r="12" /><circle cx="15" cy="-16" r="12" /><path d="M-3 -16 H3" />
          </g>
        )}
        {happy
          ? <path d="M-13 10 Q0 27 13 10 Z" fill="#fff" stroke="#5c1f1f" strokeWidth="2.5" strokeLinejoin="round" />
          : <path d="M-10 12 Q0 19 10 12" fill="none" stroke="#5c1f1f" strokeWidth="3" strokeLinecap="round" />}
        {/* hands come up over the eyes */}
        {[-1, 1].map((side) => (
          <g key={side} className="hand" style={{ transform: `translate(${side * (hiding ? 22 : 50)}px, ${hiding ? (peek && side === 1 && p.name === 'Meera' ? 14 : -12) : 130}px)` }}>
            <ellipse rx="17" ry="14" fill={p.skin} stroke="#4a2c1a" strokeWidth="2.5" />
          </g>
        ))}
      </g>
    </g>
  );
}

export default function Watchers({ focus, typed, showPassword, error, notice }) {
  const box = useRef(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [question, setQuestion] = useState(0);

  useEffect(() => {
    const move = (e) => {
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      const clamp = (n) => Math.max(-1, Math.min(1, n));
      setPointer({ x: clamp((e.clientX - r.left - r.width / 2) / 300), y: clamp((e.clientY - r.top - r.height / 2) / 300) });
    };
    const timer = setInterval(() => setQuestion((q) => (q + 1) % QUESTIONS.length), 3500);
    window.addEventListener('pointermove', move);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pointermove', move);
    };
  }, []);

  const secret = focus === 'password' || focus === 'confirm';
  const hiding = secret;
  // While you type, their eyes follow the text across the box.
  const gaze = focus && !secret ? { x: Math.min(1, -0.4 + typed / 18), y: 0.8 } : pointer;
  const line = error ? 'Hmm, not quite. Try once more.'
    : notice ? 'Sent! Go check your inbox.'
      : secret ? (showPassword ? 'Meera is peeking…' : 'We are not looking.')
        : focus === 'name' ? 'Nice to meet you!'
          : focus ? 'We are listening…' : QUESTIONS[question];

  return (
    <div className="watchers" ref={box}>
      <p className="bubble-q" key={line}>{line}</p>
      <svg viewBox="0 0 500 320" role="img" aria-label="Three interviewers at a table">
        {PEOPLE.map((p) => <Person key={p.name} p={p} gaze={gaze} hiding={hiding} peek={showPassword} happy={Boolean(notice) || focus === 'name'} />)}
        <rect x="10" y="278" width="480" height="24" rx="12" fill="#c48a58" />
        <rect x="40" y="300" width="420" height="20" fill="#8a5a36" />
      </svg>
    </div>
  );
}

import { useEffect, useRef } from 'react';

export function List({ title, items }) {
  if (!items?.length) return null;
  return (
    <>
      <h4>{title}</h4>
      <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    </>
  );
}

export function Chat({ lines, you = 'You' }) {
  const box = useRef(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines.length]);
  return (
    <div className="chat" ref={box} aria-live="polite">
      {lines.map((line, i) => (
        <div key={i} className={line.speaker === you ? 'bubble mine' : 'bubble'}>
          <b>{line.speaker}</b>
          {line.text}
          {line.correction && <small>{line.correction}</small>}
        </div>
      ))}
    </div>
  );
}

export function GroupReport({ report }) {
  const mine = report.ranking.find((p) => p.name === report.you);
  return (
    <div>
      <h3>You came {['1st', '2nd', '3rd'][mine.rank - 1] || `${mine.rank}th`} out of {report.ranking.length}</h3>
      <ol className="ranks">
        {report.ranking.map((p) => (
          <li key={p.name} className={p.name === report.you ? 'mine' : undefined}>
            <span className={`place place-${p.rank}`}>{p.rank}</span>
            <span><b>{p.name}</b><small>{p.reason}</small></span>
            <strong>{p.score}</strong>
          </li>
        ))}
      </ol>
      <h3>Your score: {report.score} / 100</h3>
      {['participation', 'content', 'communication', 'listening', 'leadership'].map((key) => (
        <p key={key}><b>{key[0].toUpperCase() + key.slice(1)}:</b> {report[key]}</p>
      ))}
      <List title="Strengths" items={report.strengths} />
      <List title="Work on" items={report.improvements} />
      <List title="Points you could have made" items={report.betterPoints} />
    </div>
  );
}

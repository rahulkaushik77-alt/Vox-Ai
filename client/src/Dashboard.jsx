import { useState } from 'react';
import { clearHistory, loadHistory } from './history.js';

export default function Dashboard() {
  const [history, setHistory] = useState(loadHistory);
  // Interview scores are out of 10, so scale them to 100 like the rest.
  const all = [
    ...history.results.map((r) => ({ ...r, type: r.level === 'HR' ? 'HR interview' : 'Resume interview', score: Math.round(r.score * 10) })),
    ...history.activities,
  ].sort((a, b) => b.date.localeCompare(a.date));
  const types = [...new Set(all.map((a) => a.type))];

  if (!all.length) return <div className="card"><p>Finish any practice to see your scores here.</p></div>;

  return (
    <div className="card">
      <div className="scores">
        {types.map((type) => {
          const [latest, before] = all.filter((a) => a.type === type);
          const change = before ? latest.score - before.score : null;
          return (
            <div key={type}>
              <span className="dial" style={{ '--p': latest.score }}><b>{latest.score}</b></span>{type}
              {change !== null && <small style={{ display: 'block' }}>{change >= 0 ? '+' : ''}{change} since last time</small>}
            </div>
          );
        })}
      </div>
      {all.map((a) => (
        <details className="item" key={a.type + a.date}>
          <summary>{new Date(a.date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}: {a.type}, {a.score}/100</summary>
          <ul>{a.improvements.map((point, i) => <li key={i}>{point}</li>)}</ul>
        </details>
      ))}
      <p><small>Saved in this browser only.</small></p>
      <button onClick={() => { if (window.confirm('Delete all saved progress?')) { clearHistory(); setHistory(loadHistory()); } }}>Clear history</button>
    </div>
  );
}

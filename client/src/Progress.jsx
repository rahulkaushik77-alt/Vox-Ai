import { useState } from 'react';
import { clearHistory, loadHistory } from './history.js';

export default function Progress() {
  const [history, setHistory] = useState(loadHistory);
  const { results, asked } = history;
  if (!results.length && !asked.length) return null;

  function clear() {
    if (!window.confirm('Delete all saved scores and questions?')) return;
    clearHistory();
    setHistory(loadHistory());
  }

  return (
    <div className="card">
      <h2>Your progress</h2>
      {!results.length && <p>Finish an interview to see your score here.</p>}
      {[...results].reverse().map((r) => (
        <details className="item" key={r.date}>
          <summary>
            {new Date(r.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}: {r.score}/10 (
            {r.answered} of {r.total} answered){r.level && ` · ${r.level}`}
            {r.level && r.level !== 'HR' && r.score >= 7 && r.answered === r.total && ' · ✅ Cleared'}
          </summary>
          <ul>{r.improvements.map((point, i) => <li key={i}>{point}</li>)}</ul>
        </details>
      ))}
      <p><small>{asked.length} past questions will be avoided. Saved in this browser only.</small></p>
      <button onClick={clear}>Clear history</button>
    </div>
  );
}

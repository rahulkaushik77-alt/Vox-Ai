import { useState } from 'react';
import { List } from './Parts.jsx';
import { rememberActivity } from './history.js';
import { post } from './voice.js';

const ROLES = ['Software Engineer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'Java Developer',
  'Python Developer', 'AI/ML Engineer', 'Data Analyst'];

export default function Score({ api, text }) {
  const [role, setRole] = useState(ROLES[0]);
  const [jd, setJd] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!text) return <p className="note">Add your resume from Home to get its score.</p>;

  async function check() {
    setLoading(true);
    setError('');
    try {
      const body = await post(api, 'score', { text, role, jd });
      setResult(body);
      rememberActivity('Resume score', body.overall, body.problems);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <label className="field">Target role
        <input list="roles" value={role} onChange={(e) => setRole(e.target.value)} />
        <datalist id="roles">{ROLES.map((r) => <option key={r} value={r} />)}</datalist>
      </label>
      <label className="field">Job description (optional)
        <textarea rows="4" value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste it here to check the match" />
      </label>
      <button className="big" onClick={check} disabled={loading || !role.trim()}>{loading ? 'Checking…' : 'Check my resume'}</button>
      {error && <p className="error">{error}</p>}
      {result && (
        <>
          <div className="scores">
            {[['Overall', result.overall], ['ATS', result.ats], ['Content', result.content], ['Role match', result.roleMatch]].map(
              ([name, value]) => <div key={name}><span className="dial" style={{ '--p': value }}><b>{value}</b></span>{name}</div>
            )}
          </div>
          <p>{result.summary}</p>
          <p><small>ATS is a fixed checklist. Content and role match are AI judgements. Other sites use their own formulas, so numbers differ.</small></p>
          <h4>ATS checklist</h4>
          {result.checks.map((c) => (
            <div className={c.fix ? 'check lost' : 'check'} key={c.label}>
              <span><b>{c.label}</b>{c.fix && <small>{c.fix}</small>}</span>
              <strong>{c.earned}/{c.points}</strong>
            </div>
          ))}
          <List title="Strengths" items={result.strengths} />
          <List title="Fix these" items={result.problems} />
          <List title="Keywords you already have" items={result.matchedKeywords} />
          <List title="Missing keywords (add only what you really know)" items={result.missingKeywords} />
          {result.rewrites.length > 0 && <h4>Better bullet points</h4>}
          {result.rewrites.map((r, i) => (
            <div className="item" key={i}>
              <p><b>Before:</b> {r.before}</p>
              <p><b>After:</b> {r.after}</p>
              <p><small>{r.why}</small></p>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

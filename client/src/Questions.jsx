import { useState } from 'react';
import Interview from './Interview.jsx';
import Progress from './Progress.jsx';
import { loadHistory, rememberQuestions } from './history.js';

function entrySection(group, entry) {
  const content = [entry.title, `Technologies: ${entry.technologies.join(', ')}`, ...entry.details].join('\n');
  return { group, name: entry.title, content };
}

function resumeSections(resume) {
  const list = [
    ...resume.projects.map((p) => entrySection('Projects', p)),
    ...resume.experience.map((e) => entrySection('Experience', e)),
  ];
  if (resume.skills.length) list.push({ group: 'Skills', name: 'Skills', content: resume.skills.join(', ') });
  if (resume.education.length) list.push({ group: 'Education', name: 'Education', content: resume.education.join('\n') });
  return list.map((s, id) => ({ ...s, id }));
}

export default function Questions({ api, resume }) {
  const [sections] = useState(() => resumeSections(resume));
  const [level, setLevel] = useState('');
  const [madeLevel, setMadeLevel] = useState(''); // level of the questions on screen
  const [picked, setPicked] = useState([]);
  const [intro, setIntro] = useState(true);
  const [count, setCount] = useState('8');
  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);

  const groups = [...new Set(sections.map((s) => s.group))];

  function toggle(id) {
    setPicked((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  }

  async function generate(e) {
    e.preventDefault();
    if (!level) return setError('Choose a difficulty level.');
    if (!picked.length) return setError('Choose at least one section.');
    setLoading(true);
    setError('');
    setQuestions([]);
    try {
      // Sent in resume order, whatever order they were clicked in.
      const chosen = sections.filter((s) => picked.includes(s.id)).map(({ name, content }) => ({ name, content }));
      const res = await fetch(`${api}/api/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sections: chosen, count: Number(count), intro, level, avoid: loadHistory().asked }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      rememberQuestions(body.questions);
      setQuestions(body.questions);
      setMadeLevel(level);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (started) return <Interview api={api} resume={resume} level={madeLevel} questions={questions} onClose={() => setStarted(false)} />;

  return (
    <>
      <form className="card" onSubmit={generate}>
        <h2>1. Choose your level</h2>
        <fieldset className="levels">
          {[
            ['Easy', 'Definitions and basics: what is this, what is that'],
            ['Medium', 'How and why, using your projects'],
            ['Hard', 'Scenarios, trade-offs and deep questions'],
          ].map(([name, about]) => (
            <label key={name} className={`choice level ${name.toLowerCase()}`}>
              <input type="radio" name="level" checked={level === name} onChange={() => setLevel(name)} />
              <span><b>{name}</b> <small>{about}</small></span>
            </label>
          ))}
        </fieldset>
        <h2>2. Which sections should I ask about?</h2>
        {groups.map((group) => (
          <fieldset key={group} className="sections">
            <legend>{group}</legend>
            {sections.filter((s) => s.group === group).map((s) => (
              <label key={s.id} className="choice">
                <input type="checkbox" checked={picked.includes(s.id)} onChange={() => toggle(s.id)} />
                {s.name}
              </label>
            ))}
          </fieldset>
        ))}
        <label className="row">
          <input type="checkbox" checked={intro} onChange={(e) => setIntro(e.target.checked)} />
          Start with "Introduce yourself"
        </label>
        <label className="row">
          How many questions? (1 to 30)
          <input type="number" min="1" max="30" required value={count} onChange={(e) => setCount(e.target.value)} />
        </label>
        <button className="big" disabled={loading}>{loading ? 'Writing questions…' : 'Generate questions'}</button>
        {error && <p className="error">{error}</p>}
      </form>

      <Progress />

      {questions.length > 0 && (
        <div className="card">
          {questions.length < Number(count) && <p className="error">Only {questions.length} of {count} could be made. Try again.</p>}
          <button className="big" onClick={() => setStarted(true)}>Start mock interview</button>
          {[...new Set(questions.map((q) => q.about))].map((about) => (
            <section key={about}>
              <h3>{about}</h3>
              {questions.map((q, i) => q.about === about && (
                <div key={i} className="item">
                  <p>{i + 1}. {q.question}</p>
                  <small>{q.difficulty}</small>
                  <details>
                    <summary>Hint</summary>
                    {q.hint}
                  </details>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

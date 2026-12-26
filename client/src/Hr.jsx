import { useState } from 'react';
import Interview from './Interview.jsx';
import { HR } from './hrQuestions.js';

const hint = 'Be honest, give one real example, and keep it to about a minute.';

export default function Hr({ api, resume }) {
  const [category, setCategory] = useState(Object.keys(HR)[0]);
  const [startAt, setStartAt] = useState(null); // null means we are browsing

  // "extra" means unanswered questions are not scored.
  const questions = HR[category].map((question) => ({ question, about: category, hint, extra: true }));

  if (startAt !== null) {
    return (
      <Interview hr api={api} resume={resume || {}} level="HR" questions={questions} startAt={startAt}
        onClose={() => setStartAt(null)} />
    );
  }

  return (
    <div className="card">
      <p><small>{Object.values(HR).flat().length} questions. Start from any one. Only the ones you answer are scored.</small></p>
      {!resume && <p><small>Upload your resume first to get model answers that use your details.</small></p>}
      <div className="tiles hr-tiles">
        {Object.keys(HR).map((name) => (
          <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>
            <b>{name}</b>
            <small>{HR[name].length} questions</small>
          </button>
        ))}
      </div>
      <button className="big" onClick={() => setStartAt(0)}>Start practising</button>
      <div className="hr-list">
        {questions.map((q, i) => (
          <button key={q.question} className="hr-item" onClick={() => setStartAt(i)}>{i + 1}. {q.question}</button>
        ))}
      </div>
    </div>
  );
}

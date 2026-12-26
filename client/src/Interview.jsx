import { useEffect, useRef, useState } from 'react';
import { rememberResult } from './history.js';

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

function speak(sentence) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const voice = new SpeechSynthesisUtterance(sentence);
  voice.lang = 'en-IN';
  window.speechSynthesis.speak(voice);
}

export default function Interview({ api, resume, level, questions: initial, onClose, hr = false, startAt = 0 }) {
  const [questions, setQuestions] = useState(initial); // grows when follow-ups are added
  const [asking, setAsking] = useState(false);
  const [index, setIndex] = useState(startAt);
  const [answers, setAnswers] = useState(() => questions.map(() => ''));
  const [listening, setListening] = useState(false);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const mic = useRef(null);
  const [best, setBest] = useState({}); // best answers already fetched, by question
  const [shown, setShown] = useState(''); // the question whose best answer is open
  const [fetching, setFetching] = useState(''); // the question being answered now

  const question = questions[index].question;
  const last = index === questions.length - 1;

  function setAnswer(i, value) {
    setAnswers((old) => old.map((a, j) => (j === i ? value : a)));
  }

  function stopMic() {
    const current = mic.current;
    mic.current = null;
    if (current) {
      current.onresult = null;
      current.abort();
    }
    setListening(false);
    setStatus('');
  }

  // Read each new question aloud; switch everything off when leaving.
  useEffect(() => {
    speak(question);
  }, [question]);

  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
      mic.current?.abort();
      mic.current = null;
    },
    []
  );

  function startMic() {
    window.speechSynthesis?.cancel();
    setError('');
    const i = index;
    const recognition = new Recognition();
    recognition.lang = 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true; // show words while you are still speaking
    recognition.onaudiostart = () => setStatus('Mic is on. Start speaking…');
    recognition.onsoundstart = () => setStatus('Sound detected…');
    recognition.onspeechstart = () => setStatus('Hearing speech…');
    let before = answers[i];

    let current = before;
    recognition.onresult = (e) => {
      const said = Array.from(e.results, (r) => r[0].transcript).join(' ');
      current = `${before} ${said}`.trim();
      setAnswer(i, current);
    };
    recognition.onerror = (e) => {
      if (e.error === 'no-speech') return;
      mic.current = null;
      setListening(false);
      setStatus('');
      setError(`Microphone problem (${e.error}). You can type your answer instead.`);
    };
    // Chrome stops after a pause, so restart until the user presses Stop.
    recognition.onend = () => {
      if (mic.current !== recognition) return;
      before = current;
      recognition.start();
    };
    mic.current = recognition;
    recognition.start();
    setListening(true);
    setStatus('Starting mic…');
  }

  async function finish() {
    stopMic();
    window.speechSynthesis?.cancel();
    setLoading(true);
    setError('');
    try {
      // Extra questions you never answered are left out, so they don't lower your score.
      const keep = questions.map((q, i) => !q.extra || answers[i].trim() !== '');
      const asked = questions.filter((q, i) => keep[i]);
      const given = answers.filter((a, i) => keep[i]);
      const items = asked.map((q, i) => ({ question: q.question, answer: given[i] }));
      const res = await fetch(`${api}/api/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, resume }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      const total = body.answers.reduce((sum, a) => sum + a.score, 0);
      rememberResult({
        level,
        date: new Date().toISOString(),
        score: (total / asked.length).toFixed(1),
        answered: given.filter((a) => a.trim()).length,
        total: asked.length,
        improvements: body.improvements,
      });
      setQuestions(asked);
      setAnswers(given);
      setIndex(0);
      setReport(body);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function followUp() {
    stopMic();
    setAsking(true);
    setError('');
    try {
      const res = await fetch(`${api}/api/followup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, answer: answers[index], level, hr, asked: questions.map((q) => q.question) }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      const base = questions[index].about.replace('Follow-up · ', '');
      const added = { ...body, about: `Follow-up · ${base}`, extra: true };
      setQuestions((old) => old.toSpliced(index + 1, 0, added));
      setAnswers((old) => old.toSpliced(index + 1, 0, ''));
      setIndex(index + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  }

  async function toggleBest() {
    if (shown === question) {
      window.speechSynthesis?.cancel(); // closing the answer also stops it being read out
      return setShown('');
    }
    stopMic(); // so the answer on screen is not read back into your own
    setShown(question);
    setError('');
    if (best[question]) return;
    const asked = question;
    setFetching(asked);
    try {
      const res = await fetch(`${api}/api/best-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: asked, resume }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setBest((old) => ({ ...old, [asked]: body }));
    } catch (err) {
      setError(err.message);
      setShown('');
    } finally {
      setFetching('');
    }
  }

  // Adds a set of questions on the current topic, right after this question.
  async function goDeeper() {
    stopMic();
    setAsking(true);
    setError('');
    try {
      const res = await fetch(`${api}/api/deeper`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, level, asked: questions.map((q) => q.question) }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      const added = body.questions.slice(0, 150 - questions.length)
        .map((q) => ({ ...q, about: `Deeper: ${body.topic}`, extra: true, deeper: true }));
      if (!added.length) throw new Error('No deeper questions came back. Try again.');
      setQuestions((old) => old.toSpliced(index + 1, 0, ...added));
      setAnswers((old) => old.toSpliced(index + 1, 0, ...added.map(() => '')));
      setIndex(index + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  }

  // Jumps past the rest of this deeper set.
  function leaveTopic() {
    stopMic();
    const after = questions.findIndex((q, i) => i > index && !q.deeper);
    if (after !== -1) setIndex(after);
  }

  function next() {
    stopMic();
    setIndex(index + 1);
  }

  if (report) {
    const total = report.answers.reduce((sum, a) => sum + a.score, 0);
    return (
      <div className="card report">
        <div className="ring" style={{ '--p': (total / questions.length) * 10 }}>
          <h3>Your score: {(total / questions.length).toFixed(1)} / 10</h3>
        </div>
        {questions.map((q, i) => {
          const result = report.answers.find((a) => a.number === i + 1);
          if (!result) return null;
          return (
            <article key={i}>
              <h4>{i + 1}. {q.question} ({result.score}/10)</h4>
              <p><b>You said:</b> {answers[i] || 'No answer'}</p>
              <p><b>Your answer, grammar corrected:</b> {result.correctedEnglish || '—'}</p>
              <p><b>Feedback:</b> {result.feedback}</p>
              <div className="model">
                <b>Model answer</b>
                <p>{result.modelAnswer}</p>
              </div>
              <b>Points a strong answer must cover</b>
              <ul>{result.keyPoints.map((point, k) => <li key={k}>{point}</li>)}</ul>
              {result.missedPoints.length > 0 && (
                <>
                  <b className="error">You missed</b>
                  <ul>{result.missedPoints.map((point, k) => <li key={k}>{point}</li>)}</ul>
                </>
              )}
            </article>
          );
        })}
        <h4>Strengths</h4>
        <ul>{report.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        <h4>Work on</h4>
        <ul>{report.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
        <button onClick={onClose}>Back to questions</button>
      </div>
    );
  }

  return (
    <div className="card stage">
      <progress value={index + 1} max={questions.length} />
      <h3>Question {index + 1} of {questions.length}</h3>
      <small>{questions[index].about}</small>
      <p className="question">{question}</p>
      <div className={listening ? 'voice on' : 'voice'} aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => <span key={i} style={{ animationDelay: `${(i % 7) * -0.13}s` }} />)}
      </div>
      <textarea
        rows="6"
        value={answers[index]}
        readOnly={listening || loading || asking}
        placeholder="Speak or type your answer"
        onChange={(e) => setAnswer(index, e.target.value)}
      />
      <div className="actions">
        <button onClick={() => { stopMic(); speak(question); }}>Repeat question</button>
        {Recognition && (
          <button className={listening ? 'main-action live' : 'main-action'} onClick={listening ? stopMic : startMic} disabled={loading || asking}>
            {listening ? 'Stop mic' : 'Answer by voice'}
          </button>
        )}
        <button onClick={followUp} disabled={loading || asking || !answers[index].trim() || questions.length >= 150}>
          {asking ? 'Thinking…' : hr ? 'Cross-question me' : 'Ask me a follow-up'}
        </button>
        {hr && (
          <button onClick={toggleBest} disabled={loading || !!fetching} aria-expanded={shown === question}>
            {fetching ? 'Writing…' : shown === question ? 'Hide best answer' : 'Show best answer'}
          </button>
        )}
        {!hr && <button onClick={goDeeper} disabled={loading || asking || questions.length >= 150}>Go deeper</button>}
        {questions[index].deeper && questions.slice(index + 1).some((q) => !q.deeper) && (
          <button onClick={leaveTopic} disabled={asking}>Leave this topic</button>
        )}
        {!last && <button onClick={next} disabled={asking}>Next question</button>}
        <button onClick={finish} disabled={loading || asking}>{loading ? 'Scoring…' : 'Finish and get report'}</button>
        <button onClick={onClose} disabled={loading}>Quit</button>
      </div>
      {status && <p><small>{status}</small></p>}
      {shown === question && (
        <div className="best-answer" aria-live="polite">
          {!best[question] ? <p>Writing the best answer…</p> : (
            <>
              <h4>Best answer</h4>
              <p>{best[question].answer}</p>
              <p className="tip">Replace anything in [brackets] with your own true details, then say it in your words.</p>
              <button onClick={() => speak(best[question].answer)}>Listen to it</button>
            </>
          )}
        </div>
      )}
      {!Recognition && <p>Voice input isn't supported in this browser. Use Chrome, or type.</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

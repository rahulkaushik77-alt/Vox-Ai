// Below the upload box on Home: what VOX helps with, who has joined, and reviews.
import { useEffect, useState } from 'react';

// "you" is the person practising; "vox" is what VOX says or shows back.
const HELPS = [
  { tab: 'resume', name: 'Resume interview', line: 'Get asked about your own skills and projects, at Easy, Medium or Hard.',
    talk: [['vox', 'What is middleware in Express?'], ['you', 'It runs between the request and the response.'], ['vox', 'Good start. What does next() do?']] },
  { tab: 'hr', name: 'HR questions', line: 'Practise 200 common HR questions and get cross-questioned on your answers.',
    talk: [['vox', 'Why should we hire you?'], ['you', 'I learn quickly and finish what I start.'], ['vox', 'Tell me about one thing you finished.']] },
  { tab: 'score', name: 'Resume score', line: 'Check your resume against an ATS checklist and see what to fix.',
    talk: [['you', 'Score my resume for a developer role.'], ['vox', 'Add numbers to your project points, and a link to your work.']] },
  { tab: 'talk', name: 'English talk', line: 'Speak about anything. VOX answers, asks back and helps correct you.',
    talk: [['you', 'Yesterday I go to the library.'], ['vox', 'Say "I went to the library". What did you study there?']] },
  { tab: 'group', name: 'Group discussion', line: 'Discuss a random topic with AI participants or friends, then see the ranking.',
    talk: [['vox', 'Topic: Will AI create more jobs than it destroys?'], ['you', 'It will change jobs more than remove them.'], ['vox', 'Which jobs would change first?']] },
  { tab: 'progress', name: 'My progress', line: 'See your scores together and what to work on next.',
    talk: [['you', 'How am I doing?'], ['vox', 'Your scores and weak areas are saved after each practice.']] },
];

const Stars = ({ value }) => (
  <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
    {'★'.repeat(value)}<i>{'★'.repeat(5 - value)}</i>
  </span>
);

export default function Home({ account, onTab }) {
  const [pick, setPick] = useState(0);
  const help = HELPS[pick];

  return (
    <>
      <section className="helps" aria-labelledby="helps-title">
        <h2 id="helps-title">What VOX helps you with</h2>
        <div className="helps-body">
          <div className="helps-list">
            {HELPS.map((h, i) => (
              <button key={h.tab} aria-pressed={i === pick} onClick={() => setPick(i)}>
                <b>{h.name}</b>
                <span>{h.line}</span>
              </button>
            ))}
          </div>
          <div className="stage">
            <p className="stage-note">Example from {help.name}</p>
            <div className="lines" key={help.tab}>
              {help.talk.map(([who, words], i) => (
                <p key={i} className={who} style={{ animationDelay: `${i * 0.5}s` }}>
                  <small>{who === 'vox' ? 'VOX' : 'You'}</small>{words}
                </p>
              ))}
            </div>
            <button className="big" onClick={() => onTab(help.tab)}>Open {help.name}</button>
          </div>
        </div>
      </section>
      {account.user && <Community account={account} />}
    </>
  );
}

function Community({ account }) {
  const { store, user } = account;
  const [data, setData] = useState(null); // { members, total, average, reviews, mine }
  const [failed, setFailed] = useState(false);

  async function refresh() {
    try {
      setData(await store.community(user.uid));
      setFailed(false);
    } catch (err) {
      console.warn(err);
      setFailed(true);
    }
  }

  useEffect(() => {
    refresh();
    const timer = setInterval(() => !document.hidden && refresh(), 60000);
    return () => clearInterval(timer);
  }, []);

  if (failed && !data) {
    return <p className="note">Members and reviews cannot be loaded. Publish the new firestore.rules in Firebase, then refresh.</p>;
  }
  if (!data) return <p className="note">Loading members and reviews…</p>;

  return (
    <>
      <section className="counts" aria-label="VOX so far">
        <p><b>{data.members}</b>{data.members === 1 ? 'person registered' : 'people registered'}</p>
        <p><b>{data.total}</b>{data.total === 1 ? 'review' : 'reviews'}</p>
        <p><b>{data.total ? data.average.toFixed(1) : '–'}</b>average rating out of 5</p>
      </section>

      <section className="reviews" aria-labelledby="reviews-title">
        <h2 id="reviews-title">Reviews from VOX users</h2>
        <ReviewForm key={data.mine ? 'mine' : 'new'} store={store} user={user} mine={data.mine} onChange={refresh} />
        {data.reviews.length === 0 && <p className="note">No reviews yet. Practise once, then be the first to write one.</p>}
        <ul>
          {data.reviews.map((r) => (
            <li key={r.id}>
              <Stars value={r.rating} />
              <p>{r.text}</p>
              <footer><span className="initial" aria-hidden="true">{(r.name[0] || '?').toUpperCase()}</span>{r.name}{r.id === user.uid && ' (you)'}</footer>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function ReviewForm({ store, user, mine, onChange }) {
  const [rating, setRating] = useState(mine?.rating || 0);
  const [text, setText] = useState(mine?.text || '');
  const [name, setName] = useState(mine?.name || (user.displayName || '').split(' ')[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function send(action, done) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await action();
      setMessage(done);
      await onChange();
    } catch (err) {
      console.warn(err);
      setError('Your review was not saved. Check your connection and the Firestore rules.');
    }
    setBusy(false);
  }

  function submit(e) {
    e.preventDefault();
    if (!rating) return setError('Choose a star rating first.');
    send(() => store.saveReview(user.uid, { name: name.trim(), rating, text: text.trim() }), 'Review posted.');
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <div className="rate" role="group" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={n === rating}
            className={n <= rating ? 'on' : ''} onClick={() => { setRating(n); setError(''); }}>★</button>
        ))}
      </div>
      <label className="field">Your review
        <textarea required maxLength="500" rows="3" value={text} placeholder="What did VOX help you with?" onChange={(e) => setText(e.target.value)} />
      </label>
      <label className="field">Name shown with it
        <input required maxLength="40" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <p className="note">Signed-in VOX users can see your review and this name.</p>
      <div className="actions">
        <button className="big" disabled={busy}>{mine ? 'Update review' : 'Post review'}</button>
        {mine && (
          <button type="button" disabled={busy}
            onClick={() => send(async () => { await store.removeReview(user.uid); setRating(0); setText(''); }, 'Review deleted.')}>
            Delete my review
          </button>
        )}
      </div>
      {message && <p className="ok" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

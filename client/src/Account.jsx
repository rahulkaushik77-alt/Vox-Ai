import { useEffect, useState } from 'react';
import { loadHistory } from './history.js';
import { Avatar } from './MeBar.jsx';
import { squarePhoto } from './photo.js';

const DETAILS = { name: 'Full name', phone: 'Mobile number', college: 'College', branch: 'Branch', year: 'Graduation year' };
const day = (value) => new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' });

export default function Account({ account, synced, profile, onProfile }) {
  const { sdk, auth, store, user } = account;
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [photoNote, setPhotoNote] = useState({ text: '', bad: false });

  useEffect(() => {
    if (!user) return;
    let gone = false;
    const fill = (data = {}) => !gone && setForm(Object.fromEntries(Object.keys(DETAILS).map(
      (key) => [key, data[key] || (key === 'name' ? user.displayName || '' : '')]
    )));
    store.read(user.uid).then(fill, () => fill());
    return () => {
      gone = true;
    };
  }, []);

  if (!user) {
    return <div className="card"><h2>Accounts are not switched on</h2><p>Add your Firebase values to <b>server/.env</b> and restart the server.</p></div>;
  }

  const providers = user.providerData.map((p) => p.providerId);
  const hasPassword = providers.includes('password');
  const history = loadHistory();

  async function run(action, done) {
    setMessage('');
    setError('');
    try {
      await action();
      if (done) setMessage(done);
    } catch (err) {
      console.warn(err);
      setError('That did not work. Check your connection and try again.');
    }
  }

  function save(e) {
    e.preventDefault();
    run(async () => {
      await sdk.updateProfile(user, { displayName: form.name.trim() });
      await store.write(user.uid, { ...form, email: user.email });
      onProfile({ phone: form.phone });
    }, 'Details saved.');
  }

  async function changePhoto(file) {
    setPhotoNote({ text: file ? 'Saving photo…' : 'Removing photo…', bad: false });
    try {
      const photo = file ? await squarePhoto(file) : '';
      await store.write(user.uid, { photo });
      onProfile({ photo });
      setPhotoNote({ text: file ? 'Photo saved.' : 'Photo removed.', bad: false });
    } catch (err) {
      console.warn(err);
      // Our own messages have no code; Firebase errors do.
      setPhotoNote({ text: err.code ? 'The photo was not saved. Check your connection and try again.' : err.message, bad: true });
    }
  }

  // Firebase wants proof it is really you before deleting, so ask for it here.
  async function remove(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    setBusy(true);
    try {
      if (hasPassword) {
        await sdk.reauthenticateWithCredential(user, sdk.EmailAuthProvider.credential(user.email, password));
      } else {
        await sdk.reauthenticateWithPopup(user, new sdk.GoogleAuthProvider());
      }
      try {
        await store.remove(user.uid);
      } catch (err) {
        // With no database set up there is nothing saved to remove. Any other problem stops here.
        if (!['permission-denied', 'not-found'].includes(err.code)) throw err;
        console.warn(err);
      }
      localStorage.removeItem(`vox-history:${user.uid}`);
      sessionStorage.setItem('vox-deleted', '1');
      await sdk.deleteUser(user);
    } catch (err) {
      console.warn(err);
      sessionStorage.removeItem('vox-deleted');
      const reasons = {
        'auth/invalid-credential': 'That password is wrong.',
        'auth/wrong-password': 'That password is wrong.',
        'auth/user-mismatch': 'Choose the same Google account you are signed in with.',
        'auth/popup-closed-by-user': 'The Google window was closed. Try again.',
        'auth/popup-blocked': 'Allow pop-ups for this site, then try again.',
      };
      setError(reasons[err.code] || `Could not delete the account (${err.code || err.message}).`);
      setBusy(false);
    }
  }

  return (
    <>
      <div className="card who">
        <div className="photo">
          <Avatar user={user} profile={profile} className="large" />
          <label className="photo-pick">
            <input type="file" accept="image/*" onChange={(e) => { if (e.target.files[0]) changePhoto(e.target.files[0]); e.target.value = ''; }} />
            {profile.photo ? 'Change photo' : 'Add photo'}
          </label>
          {profile.photo && <button className="photo-remove" onClick={() => changePhoto(null)}>Remove</button>}
          {photoNote.text && <small className={photoNote.bad ? 'error' : ''} role="status">{photoNote.text}</small>}
        </div>
        <div>
          <h2>{user.displayName || 'Your account'}</h2>
          <p>{user.email}{user.emailVerified ? ' (verified)' : ' (not verified yet)'}</p>
          <p><small>
            Signs in with {providers.map((p) => (p === 'google.com' ? 'Google' : 'email and password')).join(' and ')}.
            Member since {day(user.metadata.creationTime)}. Last sign-in {day(user.metadata.lastSignInTime)}.
          </small></p>
        </div>
      </div>

      {synced === false && <p className="error">Your saved data could not be loaded, so new progress stays in this browser. Check the Firestore setup, then refresh.</p>}

      <div className="scores">
        <div><b>{history.results.length}</b>Interviews</div>
        <div><b>{history.activities.length}</b>Other practices</div>
        <div><b>{history.asked.length}</b>Questions seen</div>
      </div>

      <div className="card">
        <h2>My details</h2>
        {!form ? <p>Loading…</p> : (
          <form onSubmit={save}>
            {Object.entries(DETAILS).map(([key, label]) => (
              <label className="field" key={key}>{label}
                <input value={form[key]} maxLength="100" onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              </label>
            ))}
            <button className="big">Save details</button>
          </form>
        )}
      </div>

      <div className="card">
        <h2>Security</h2>
        <div className="actions">
          {hasPassword && (
            <button onClick={() => run(() => sdk.sendPasswordResetEmail(auth, user.email), `A link to change your password was sent to ${user.email}.`)}>
              Change password by email
            </button>
          )}
          {!user.emailVerified && (
            <button onClick={() => run(() => sdk.sendEmailVerification(user), 'Verification email sent.')}>Verify my email</button>
          )}
          <button className="main-action" onClick={() => run(() => sdk.signOut(auth))}>Log out</button>
          <button className="danger" onClick={() => { setDeleting(!deleting); setError(''); }}>Delete account</button>
        </div>
        {deleting && (
          <form className="confirm-delete" onSubmit={remove}>
            <p><b>This deletes your account and all saved progress. It cannot be undone.</b></p>
            {hasPassword && (
              <label className="field">Type your password to confirm
                <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
            )}
            <div className="actions">
              <button className="danger" disabled={busy}>{busy ? 'Deleting…' : hasPassword ? 'Delete for ever' : 'Confirm with Google and delete'}</button>
              <button type="button" onClick={() => { setDeleting(false); setPassword(''); setError(''); }} disabled={busy}>Keep my account</button>
            </div>
          </form>
        )}
        {message && <p className="ok" role="status">{message}</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </>
  );
}

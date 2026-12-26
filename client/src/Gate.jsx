// Decides what to show: the sign-in page, or VOX for the signed-in user.
import { useEffect, useState } from 'react';
import App from './App.jsx';
import SignIn from './SignIn.jsx';
import { useAccount } from './auth.js';
import { openHistory } from './history.js';

// On your computer the server runs on port 5000; online it is the same address as the website.
export const API = import.meta.env.DEV ? 'http://localhost:5000' : '';

const within = (ms, promise) =>
  Promise.race([promise, new Promise((_, fail) => setTimeout(() => fail(new Error('Timed out')), ms))]);

export default function Gate() {
  const account = useAccount(API);
  const uid = account.user?.uid;
  const [loaded, setLoaded] = useState(null); // { uid, synced }

  // Bring this user's saved progress to this browser before VOX opens.
  useEffect(() => {
    if (!uid) {
      openHistory('');
      return setLoaded(null);
    }
    let gone = false;
    account.store.join(uid).catch((err) => console.warn(err)); // counted on the Home page
    within(8000, account.store.read(uid)).then(
      (data) => {
        if (gone) return;
        openHistory(uid, data.history, (history) => account.store.write(uid, { history }));
        setLoaded({ uid, synced: true });
      },
      (err) => {
        console.warn(err);
        if (gone) return;
        openHistory(uid); // work from this browser only, and never overwrite the saved copy
        setLoaded({ uid, synced: false });
      }
    );
    return () => {
      gone = true;
    };
  }, [uid]);

  if (!account.ready) return <p className="splash">Opening VOX…</p>;
  if (account.failed) {
    return (
      <p className="splash">
        Cannot reach the server. Is it running?<br />
        <button onClick={() => window.location.reload()}>Try again</button>
      </p>
    );
  }
  if (account.auth && !account.user) return <SignIn account={account} />;
  if (uid && loaded?.uid !== uid) return <p className="splash">Loading your account…</p>;
  return <App key={uid || 'guest'} account={account} synced={loaded?.synced} />;
}

import { useState } from 'react';
import Watchers from './Watchers.jsx';
import { signInWithGoogle } from './auth.js';

const MESSAGES = {
  'auth/invalid-credential': 'No account matches this email and password. New here? Create your account first. Joined with Google? Use "Continue with Google".',
  'auth/email-already-in-use': 'An account with this email already exists. Sign in instead.',
  'auth/weak-password': 'Use a password with at least 8 characters.',
  'auth/password-does-not-meet-requirements': 'That password is too simple. Mix letters and numbers.',
  'auth/invalid-email': 'Check the email address.',
  'auth/popup-closed-by-user': 'The Google window was closed. Try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
  'auth/unauthorized-domain': 'This address is not allowed yet. Add it under Authorized domains in Firebase.',
  'auth/operation-not-allowed': 'This sign-in method is not switched on in Firebase.',
  'auth/too-many-requests': 'Too many attempts. Wait a while, or reset your password.',
  'auth/network-request-failed': 'No internet connection.',
};

const EMPTY = { name: '', email: '', password: '', confirm: '', college: '', branch: '', year: '' };

export default function SignIn({ account }) {
  const { sdk, auth, store } = account;
  const [view, setView] = useState('in'); // in | up | forgot
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(() => {
    const deleted = sessionStorage.getItem('vox-deleted');
    sessionStorage.removeItem('vox-deleted');
    return deleted ? 'Your account and saved data were deleted.' : '';
  });
  const [focus, setFocus] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keys, setKeys] = useState(0); // the sound wave jumps as you type

  // A simple guide, not a guarantee: longer and more varied is stronger.
  const strength = [/.{8,}/, /.{12,}/, /[a-z].*[A-Z]|[A-Z].*[a-z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(form.password)).length;

  const field = (key, label, props = {}) => {
    const secret = props.type === 'password';
    return (
      <div className="float">
        <input
          id={`f-${key}`}
          value={form[key]}
          placeholder=" "
          onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setKeys((k) => k + 1); setError(''); }}
          onFocus={() => setFocus(key)}
          onBlur={() => setFocus('')}
          {...props}
          type={secret && showPassword ? 'text' : props.type}
        />
        <label htmlFor={`f-${key}`}>{label}</label>
        {secret && (
          <button type="button" className="eye" aria-pressed={showPassword} onMouseDown={(e) => e.preventDefault()} onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
    );
  };

  function show(next) {
    setView(next);
    setError('');
    setNotice('');
  }

  async function run(action) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (err) {
      console.warn(err);
      setError(MESSAGES[err.code] || 'That did not work. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const google = () => run(async () => {
    const outcome = await signInWithGoogle(sdk, auth, store, view === 'up');
    if (outcome === 'no-account') setError('No account found for that Google address. Create your account first.');
  });

  function submit(e) {
    e.preventDefault();
    const email = form.email.trim();
    if (view === 'in') return run(() => sdk.signInWithEmailAndPassword(auth, email, form.password));
    if (view === 'forgot') {
      return run(async () => {
        await sdk.sendPasswordResetEmail(auth, email);
        setNotice(`If an account uses ${email}, a reset link is on its way. Check your inbox and spam folder.`);
      });
    }
    if (form.password.length < 8) return setError('Use a password with at least 8 characters.');
    if (form.password !== form.confirm) return setError('The two passwords do not match.');
    run(async () => {
      const { user } = await sdk.createUserWithEmailAndPassword(auth, email, form.password);
      // The account now exists, so a failure below must not look like sign-up failed.
      const { name, college, branch, year } = form;
      await Promise.allSettled([
        sdk.updateProfile(user, { displayName: name.trim() }),
        store.write(user.uid, { name: name.trim(), email, college, branch, year }),
        sdk.sendEmailVerification(user),
      ]);
    });
  }

  return (
    <div className="auth">
      <section className="auth-side">
        <p className="logo"><span className="mark" aria-hidden="true"><i /><i /><i /><i /><i /></span> VOX</p>
        <h1>Walk into your interview already warmed up.</h1>
        <Watchers focus={focus} typed={(form[focus] || '').length} showPassword={showPassword} error={error} notice={notice} />
        <div className="typewave" aria-hidden="true">
          {Array.from({ length: 40 }, (_, i) => (
            <span key={i} style={{ height: 6 + Math.abs(Math.sin(i * 0.7 + keys * 1.3)) * (focus ? 34 : 14), animationDelay: `${(i % 10) * -0.14}s` }} />
          ))}
        </div>
      </section>

      <section className="auth-form">
        <form onSubmit={submit} className={error ? 'shake' : undefined} key={view}>
          {view === 'forgot' ? (
            <>
              <h2>Forgot your password?</h2>
              <p>Enter your registered email. We will send a link to set a new password.</p>
              {field('email', 'Email', { type: 'email', required: true, autoComplete: 'email' })}
              <button className="big" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
              <button type="button" className="text" onClick={() => show('in')}>Back to sign in</button>
            </>
          ) : (
            <>
              <h2>{view === 'up' ? 'Create your account' : 'Welcome back'}</h2>
              <nav className="switch" data-view={view}>
                <button type="button" aria-pressed={view === 'in'} onClick={() => show('in')}>Sign in</button>
                <button type="button" aria-pressed={view === 'up'} onClick={() => show('up')}>Create account</button>
              </nav>
              <button type="button" className="google" onClick={google} disabled={busy}>Continue with Google</button>
              <p className="or">or use your email</p>
              {view === 'up' && field('name', 'Full name', { required: true, maxLength: 60, autoComplete: 'name' })}
              {field('email', 'Email', { type: 'email', required: true, autoComplete: 'email' })}
              {field('password', 'Password', { type: 'password', required: true, autoComplete: view === 'up' ? 'new-password' : 'current-password' })}
              {view === 'up' && form.password && (
                <p className="meter" data-level={Math.max(1, Math.min(4, strength))}>
                  <i /><i /><i /><i />
                  <span>{['Too short', 'Weak', 'Fair', 'Good', 'Strong'][form.password.length < 8 ? 0 : Math.max(1, Math.min(4, strength))]}</span>
                </p>
              )}
              {view === 'up' && (
                <>
                  {field('confirm', 'Confirm password', { type: 'password', required: true, autoComplete: 'new-password' })}
                  {field('college', 'College', { maxLength: 100 })}
                  {field('branch', 'Branch', { maxLength: 60 })}
                  {field('year', 'Graduation year', { maxLength: 4, inputMode: 'numeric' })}
                </>
              )}
              <button className="big" disabled={busy}>{busy ? 'Please wait…' : view === 'up' ? 'Create account' : 'Sign in'}</button>
              {view === 'in' && <button type="button" className="text" onClick={() => show('forgot')}>Forgot password?</button>}
            </>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          {view === 'in' && /create your account/i.test(error) && (
            <button type="button" className="create-now" onClick={() => show('up')}>Create account now</button>
          )}
          {notice && <p className="ok" role="status">{notice}</p>}
        </form>
      </section>
    </div>
  );
}

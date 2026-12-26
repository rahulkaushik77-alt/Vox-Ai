// The small "who is signed in" button at the top right of every page. Click it for the menu.
import { useEffect, useRef, useState } from 'react';

export function Avatar({ user, profile, className = '' }) {
  // "profile.photo" is empty once removed, and then a Google picture or the initial is shown.
  const src = profile.photo || user.photoURL;
  return src
    ? <img className={`avatar ${className}`} src={src} alt="" referrerPolicy="no-referrer" />
    : <span className={`avatar initial ${className}`} aria-hidden="true">{(user.displayName || user.email)[0].toUpperCase()}</span>;
}

export default function MeBar({ account, profile, onOpen }) {
  const { sdk, auth, user } = account;
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  // A click elsewhere, or Escape, closes the menu.
  useEffect(() => {
    if (!open) return;
    const outside = (e) => !box.current.contains(e.target) && setOpen(false);
    const escape = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div className="me-bar" ref={box}>
      <button className="me" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Avatar user={user} profile={profile} />
        <span>
          <b>{user.displayName || user.email}</b>
          {profile.phone && <small>{profile.phone}</small>}
        </span>
      </button>
      {open && (
        <div className="me-menu">
          <button onClick={() => { setOpen(false); onOpen(); }}>My account</button>
          <button onClick={() => sdk.signOut(auth)}>Log out</button>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import AiGroup from './AiGroup.jsx';
import Room from './Room.jsx';

export default function Group({ api }) {
  const [kind, setKind] = useState(() => (new URLSearchParams(window.location.search).has('room') ? 'people' : 'ai'));
  return (
    <>
      <nav className="tabs">
        <button aria-pressed={kind === 'ai'} onClick={() => setKind('ai')}>With AI participants</button>
        <button aria-pressed={kind === 'people'} onClick={() => setKind('people')}>With real people</button>
      </nav>
      {kind === 'ai' ? <AiGroup api={api} /> : <Room api={api} />}
    </>
  );
}

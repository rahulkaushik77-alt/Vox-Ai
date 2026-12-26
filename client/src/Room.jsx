import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Chat, GroupReport } from './Parts.jsx';
import { randomTopic } from './topics.js';
import { rememberActivity } from './history.js';
import { useMic } from './voice.js';
import { getToken } from './auth.js';

const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const linkCode = () => (new URLSearchParams(window.location.search).get('room') || '').toUpperCase().slice(0, 12);
const LOCAL = ['localhost', '127.0.0.1'].includes(window.location.hostname);

// Six easy-to-read characters (no 0/O or 1/I).
function newCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % letters.length]).join('');
}

// Keeps the address bar in step, so a refresh does not reuse an old invite.
function clearLink() {
  if (linkCode()) window.history.replaceState(null, '', window.location.pathname);
}

export default function Room({ api }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState(linkCode);
  const [view, setView] = useState(() => (linkCode() ? 'join' : 'create'));
  const [copied, setCopied] = useState('');
  const [topic, setTopic] = useState(randomTopic);
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [people, setPeople] = useState([]);
  const [lines, setLines] = useState([]);
  const [muted, setMuted] = useState(false);
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const socket = useRef(null);
  const stream = useRef(null);
  const peers = useRef(new Map()); // id -> { pc, audio, queue }
  const alive = useRef(true);
  const mic = useMic((phrase) => socket.current?.emit('line', phrase), setError);

  function drop(id) {
    const peer = peers.current.get(id);
    peer?.pc.close();
    if (peer) peer.audio.srcObject = null;
    peers.current.delete(id);
    setPeople((old) => old.filter((p) => p.id !== id));
  }

  function leaveCall() {
    [...peers.current.keys()].forEach(drop);
    socket.current?.disconnect();
    socket.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      leaveCall();
    };
  }, []);

  function connect(id) {
    const pc = new RTCPeerConnection(ICE);
    const audio = new Audio();
    audio.autoplay = true;
    stream.current.getTracks().forEach((t) => pc.addTrack(t, stream.current));
    pc.ontrack = (e) => {
      audio.srcObject = e.streams[0];
      audio.play().catch(() => setError('Click anywhere on the page to hear the others.'));
    };
    pc.onicecandidate = (e) => e.candidate && socket.current?.emit('signal', { to: id, signal: { candidate: e.candidate } });
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') setError('Voice could not connect to someone. Try another network, such as a phone hotspot.');
    };
    const peer = { pc, audio, queue: Promise.resolve() };
    peers.current.set(id, peer);
    return peer;
  }

  async function handle(from, signal) {
    const peer = peers.current.get(from) || connect(from);
    // One message at a time, so a candidate never overtakes its offer.
    peer.queue = peer.queue.then(async () => {
      if (signal.candidate) return peer.pc.addIceCandidate(signal.candidate);
      await peer.pc.setRemoteDescription(signal.description);
      if (signal.description.type === 'offer') {
        await peer.pc.setLocalDescription();
        socket.current?.emit('signal', { to: from, signal: { description: peer.pc.localDescription } });
      }
    }).catch((err) => console.warn(err));
  }

  async function join() {
    const create = view === 'create';
    const wanted = create ? newCode() : code.trim().toUpperCase();
    setJoining(true);
    setError('');
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) return media.getTracks().forEach((t) => t.stop());
      stream.current = media;
    } catch {
      setJoining(false);
      return setError('Allow the microphone to join a room.');
    }
    const s = io(api || window.location.origin, { auth: (send) => getToken().then((token) => send({ token })) });
    socket.current = s;
    s.on('joined', (person) => setPeople((old) => [...old, person]));
    s.on('left', drop);
    s.on('scoring', () => {
      setError('');
      setBusy(true);
    });
    s.on('endfailed', (message) => {
      setBusy(false);
      setError(message);
    });
    s.on('result', (body) => {
      mic.stop();
      leaveCall();
      setBusy(false);
      setReport(body);
      rememberActivity('Group discussion (people)', body.score, body.improvements);
    });
    s.on('line', (line) => setLines((old) => [...old, line]));
    s.on('signal', ({ from, signal }) => handle(from, signal));
    s.on('connect_error', (err) => {
      if (s.active) return setError('Cannot reach the server.'); // it will keep trying
      leaveCall();
      setJoining(false);
      setError(err.message);
    });
    s.on('disconnect', (reason) => {
      if (reason === 'io client disconnect') return;
      leaveCall();
      mic.stop();
      setError('Connection lost. Quit and join again.');
    });
    s.once('connect', () => {
      s.emit('join', { code: wanted, name, topic, create }, async (reply) => {
        setJoining(false);
        if (reply.error) {
          leaveCall();
          return setError(reply.error);
        }
        setCode(wanted);
        setTopic(reply.topic);
        setLines(reply.lines);
        setPeople(reply.others);
        setJoined(true);
        mic.start();
        for (const person of reply.others) {
          const peer = connect(person.id);
          await peer.pc.setLocalDescription();
          s.emit('signal', { to: person.id, signal: { description: peer.pc.localDescription } });
        }
      });
    });
  }

  function toggleMute() {
    const track = stream.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = muted;
    muted ? mic.start() : mic.stop();
    setMuted(!muted);
  }

  function end() {
    if (!window.confirm('End the discussion for everyone and show the ranks?')) return;
    setError('');
    socket.current?.emit('end');
  }

  const invite = `${window.location.origin}/?room=${code}`;

  async function copy(what, value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(what);
    } catch {
      setError('Could not copy. Select the text and copy it yourself.');
    }
  }

  function quit() {
    clearLink();
    setCode('');
    setCopied('');
    mic.stop();
    leaveCall();
    setJoined(false);
    setJoining(false);
    setPeople([]);
    setLines([]);
    setMuted(false);
    setReport(null);
    setError('');
  }

  if (!joined) {
    const create = view === 'create';
    return (
      <div className="card">
        <nav className="chips">
          <button aria-pressed={create} onClick={() => { setView('create'); setError(''); }}>Create a room</button>
          <button aria-pressed={!create} onClick={() => { setView('join'); setError(''); }}>Join a room</button>
        </nav>
        <h2>{create ? 'Start a discussion and invite friends' : 'Join your friend’s discussion'}</h2>
        <p><small>Up to 6 people. What you say is shown to the room as text and used for AI feedback.</small></p>
        <label className="field">Your name <input value={name} maxLength="20" onChange={(e) => setName(e.target.value)} /></label>
        {create ? (
          <>
            <label className="field">Topic <input value={topic} onChange={(e) => setTopic(e.target.value)} /></label>
            <p><button onClick={() => setTopic(randomTopic())}>Another random topic</button></p>
          </>
        ) : (
          <label className="field">Room code
            <input value={code} maxLength="12" placeholder="6 characters from your friend" onChange={(e) => setCode(e.target.value.toUpperCase())} />
          </label>
        )}
        <button className="big" onClick={join} disabled={joining || !name.trim() || (!create && !code.trim())}>
          {joining ? 'Connecting…' : create ? 'Create room' : 'Join room'}
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }

  return (
    <div className="card">
      <h2>{topic}</h2>
      <div className="invite">
        <p>Room code <strong>{code}</strong></p>
        <p className="link">{invite}</p>
        <div className="row">
          <button onClick={() => copy('code', code)}>{copied === 'code' ? 'Code copied' : 'Copy code'}</button>
          <button onClick={() => copy('link', invite)}>{copied === 'link' ? 'Link copied' : 'Copy invite link'}</button>
          {navigator.share && <button onClick={() => navigator.share({ title: 'Join my VOX discussion', url: invite }).catch(() => {})}>Share</button>}
        </div>
        {LOCAL && <p><small>This link works only on your computer until VOX is put online.</small></p>}
      </div>
      <p><small>In the room ({people.length + 1} of 6): {[`${name} (you)`, ...people.map((p) => p.name)].join(', ')}</small></p>
      <Chat lines={lines} you={name.trim()} />
      {report ? (
        <GroupReport report={report} />
      ) : (
        <>
          {mic.partial && <p><small>{mic.partial}</small></p>}
          <div className="actions">
            <button className={muted ? 'main-action' : 'main-action live'} onClick={toggleMute}>{muted ? 'Unmute' : 'Mute'}</button>
            <button onClick={end} disabled={busy || !lines.length}>{busy ? 'Scoring everyone…' : 'End discussion and show ranks'}</button>
          </div>
        </>
      )}
      <button onClick={quit}>Leave room</button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

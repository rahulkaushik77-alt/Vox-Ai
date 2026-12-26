// The discussion room: a round table with the three AI participants and you.
const SEATS = {
  Aarav: { x: 170, y: 250, shirt: '#2563a8', skin: '#c98e68', hair: '#1f1712', style: 'short' },
  Meera: { x: 400, y: 215, shirt: '#b4436c', skin: '#d9a37c', hair: '#2a1a14', style: 'long' },
  Kabir: { x: 630, y: 250, shirt: '#2f7d5b', skin: '#a9714c', hair: '#14100d', style: 'beard' },
};

function Person({ name, seat, talking, look }) {
  const { x, y, shirt, skin, hair, style } = seat;
  return (
    <g transform={`translate(${x} ${y})`} className={talking ? 'person talking' : 'person'}>
      <rect x="-52" y="-30" width="104" height="150" rx="30" fill="#31506a" />
      {talking && <ellipse className="glow" cx="0" cy="-52" rx="66" ry="70" fill="#ffd166" />}
      <g className="body">
        {style === 'long' && <path d="M-42 -62 Q-48 -112 0 -112 Q48 -112 42 -62 L46 6 Q0 24 -46 6 Z" fill={hair} />}
        <path d="M-62 100 Q-62 8 0 6 Q62 8 62 100 Z" fill={shirt} />
        <path d="M-16 8 L0 30 L16 8 Z" fill="#ffffffcc" />
        <rect x="-11" y="-18" width="22" height="30" rx="9" fill={skin} />
        <ellipse cx="0" cy="-52" rx="34" ry="40" fill={skin} />
        {style === 'beard' && <path d="M-33 -48 Q-30 -8 0 -8 Q30 -8 33 -48 Q18 -28 0 -30 Q-18 -28 -33 -48 Z" fill={hair} />}
        {style === 'beard' && <ellipse cx="0" cy="-30" rx="14" ry="9" fill={skin} />}
        <path d="M-36 -58 Q-38 -100 0 -98 Q40 -100 36 -56 Q22 -82 -6 -80 Q-26 -76 -36 -58 Z" fill={hair} />
        {[-13, 13].map((ex) => (
          <g key={ex}>
            <ellipse cx={ex} cy="-54" rx="6" ry="4.5" fill="#fff" />
            <circle cx={ex + look * 2.5} cy="-54" r="3" fill="#1d1410" />
          </g>
        ))}
        {name === 'Meera' && (
          <g fill="none" stroke="#3b2a55" strokeWidth="2">
            <circle cx="-13" cy="-54" r="10" /><circle cx="13" cy="-54" r="10" /><path d="M-3 -54 H3" />
          </g>
        )}
        {talking
          ? <ellipse className="mouth" cx="0" cy="-30" rx="9" ry="6" fill="#5c1f1f" />
          : <path d="M-9 -31 Q0 -25 9 -31" fill="none" stroke="#5c1f1f" strokeWidth="3" strokeLinecap="round" />}
      </g>
    </g>
  );
}

function NamePlate({ x, y, name, active }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-48" y="-16" width="96" height="30" rx="8" fill={active ? '#ffd166' : '#fff'} />
      <text textAnchor="middle" y="5" fontSize="17" fontWeight="700" fill="#0d2b3e">{name}</text>
    </g>
  );
}

export default function Table({ speaker, caption, thinking }) {
  return (
    <div className="gd-room">
      <svg viewBox="0 0 800 500" role="img" aria-label={speaker ? `${speaker} is speaking` : 'Discussion table'}>
        <rect width="800" height="500" fill="#d9ecf4" />
        <rect y="330" width="800" height="170" fill="#b9cfd9" />
        {[60, 640].map((wx) => (
          <g key={wx}>
            <rect x={wx} y="40" width="100" height="90" rx="8" fill="#a8dcf0" stroke="#fff" strokeWidth="8" />
            <path d={`M${wx + 50} 40 V130 M${wx} 85 H${wx + 100}`} stroke="#fff" strokeWidth="5" />
          </g>
        ))}
        <rect x="260" y="34" width="280" height="56" rx="10" fill="#0a3f63" />
        <text x="400" y="69" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">Group discussion</text>

        {Object.entries(SEATS).map(([name, seat]) => (
          <Person key={name} name={name} seat={seat} talking={speaker === name}
            look={!speaker || speaker === name ? 0 : speaker === 'You' ? 0 : Math.sign(SEATS[speaker].x - seat.x)} />
        ))}

        <ellipse cx="400" cy="382" rx="340" ry="92" fill="#8a5a36" />
        <ellipse cx="400" cy="368" rx="340" ry="88" fill="#b57a4a" />
        <ellipse cx="400" cy="362" rx="270" ry="62" fill="#c48a58" />
        {[[215, 344], [400, 318], [585, 344]].map(([px, py]) => (
          <rect key={px} x={px - 24} y={py} width="48" height="30" rx="4" fill="#fff" transform={`rotate(-4 ${px} ${py})`} />
        ))}
        <NamePlate x={170} y={392} name="Aarav" active={speaker === 'Aarav'} />
        <NamePlate x={400} y={362} name="Meera" active={speaker === 'Meera'} />
        <NamePlate x={630} y={392} name="Kabir" active={speaker === 'Kabir'} />

        {/* You, seen from behind */}
        <g transform="translate(400 500)">
          {speaker === 'You' && <ellipse className="glow" cx="0" cy="-90" rx="60" ry="62" fill="#ffd166" />}
          <path d="M-85 0 Q-85 -62 0 -64 Q85 -62 85 0 Z" fill="#0b6e99" />
          <ellipse cx="0" cy="-88" rx="33" ry="37" fill="#241812" />
          <NamePlate x={0} y={-24} name="You" active={speaker === 'You'} />
        </g>
      </svg>
      <p className="caption" aria-live="polite">
        {caption ? <><b>{caption.speaker}: </b>{caption.text}</> : thinking ? 'Someone is about to speak…' : 'The floor is open. Make your point.'}
      </p>
    </div>
  );
}

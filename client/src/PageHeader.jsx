// Every section has its own colour (see style.css) and its own picture.
const PAGES = {
  resume: ['Resume interview', 'Questions built from your own projects and skills.'],
  hr: ['HR round', 'Tell your story clearly, then handle the cross-questions.'],
  score: ['Resume score', 'See what a recruiter would mark down, and fix it.'],
  talk: ['English talk', 'Speak freely. VOX listens, replies and asks you more.'],
  group: ['Group discussion', 'Take your turn, hold your point, bring others in.'],
  account: ['My account', 'Your details, password and sign-out.'],
  progress: ['My progress', 'Every practice you finish, in one place.'],
};

const soft = '#ffffff40';

function Art({ tab }) {
  if (tab === 'hr') {
    return (
      <>
        <circle cx="78" cy="52" r="24" fill="#fff" /><path d="M36 140c0-60 84-60 84 0z" fill="#fff" />
        <circle cx="200" cy="52" r="24" fill="#ffd9a0" /><path d="M158 140c0-60 84-60 84 0z" fill="#ffd9a0" />
        <rect x="18" y="112" width="244" height="12" rx="6" fill={soft} />
      </>
    );
  }
  if (tab === 'score') {
    return (
      <>
        <path d="M50 120a90 90 0 0 1 180 0" fill="none" stroke={soft} strokeWidth="20" strokeLinecap="round" />
        <path d="M50 120a90 90 0 0 1 143-73" fill="none" stroke="#fff" strokeWidth="20" strokeLinecap="round" />
        <path d="M140 120 185 62" stroke="#fff" strokeWidth="7" strokeLinecap="round" /><circle cx="140" cy="120" r="12" fill="#fff" />
      </>
    );
  }
  if (tab === 'talk') {
    return (
      <>
        <path d="M20 22h140a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14H62l-26 22 4-22H20A14 14 0 0 1 6 72V36a14 14 0 0 1 14-14z" fill="#fff" />
        <path d="M130 70h122a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14h-8l4 16-24-16h-94a14 14 0 0 1-14-14V84a14 14 0 0 1 14-14z" fill="#b9f5e3" />
        {[34, 56, 78, 100, 122, 144].map((x, i) => <rect key={x} x={x} y={54 - [10, 20, 14, 24, 16, 8][i]} width="9" height={[20, 40, 28, 48, 32, 16][i]} rx="4" fill="#0a7d5a" />)}
      </>
    );
  }
  if (tab === 'group') {
    return (
      <>
        <ellipse cx="140" cy="100" rx="105" ry="30" fill={soft} />
        {[[46, 62], [100, 40], [180, 40], [234, 62]].map(([x, y]) => (
          <g key={x} fill="#fff"><circle cx={x} cy={y} r="15" /><path d={`M${x - 22} ${y + 44}c0-34 44-34 44 0z`} /></g>
        ))}
        <circle cx="140" cy="118" r="17" fill="#ffd9a0" />
      </>
    );
  }
  if (tab === 'account') {
    return (
      <>
        <rect x="62" y="14" width="156" height="116" rx="18" fill={soft} />
        <circle cx="140" cy="56" r="23" fill="#fff" /><path d="M98 126c0-52 84-52 84 0z" fill="#fff" />
        <circle cx="206" cy="112" r="24" fill="#ffd9a0" /><path d="M195 112l8 8 15-16" fill="none" stroke="#2b3a4a" strokeWidth="6" strokeLinecap="round" />
      </>
    );
  }
  if (tab === 'progress') {
    return (
      <>
        {[50, 70, 62, 94, 116].map((h, i) => <rect key={i} x={30 + i * 48} y={134 - h} width="30" height={h} rx="8" fill={i === 4 ? '#fff' : soft} />)}
        <path d="M45 72 93 54 141 62 189 30 237 10" fill="none" stroke="#ffd9a0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  }
  return (
    <>
      <rect x="60" y="8" width="104" height="128" rx="14" fill="#fff" />
      {[34, 54, 74, 94].map((y, i) => <rect key={y} x="78" y={y} width={[68, 46, 68, 36][i]} height="8" rx="4" fill={i === 1 ? '#ff8a65' : '#6fd0ee'} />)}
      <rect x="182" y="30" width="42" height="68" rx="21" fill="#ffd9a0" />
      <path d="M168 76a35 35 0 0 0 70 0M203 112v22M184 134h38" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
    </>
  );
}

export default function PageHeader({ tab }) {
  const [title, line] = PAGES[tab];
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        <p>{line}</p>
      </div>
      <svg viewBox="0 0 280 145" aria-hidden="true"><Art tab={tab} /></svg>
    </header>
  );
}

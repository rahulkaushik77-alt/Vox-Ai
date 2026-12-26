// Left navigation for the inner pages. The home page keeps its own header.
const ICONS = {
  home: 'M4 11 12 4l8 7M6 10v10h12V10',
  resume: 'M7 3h8l4 4v14H7zM10 12h6M10 16h4',
  hr: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6',
  score: 'M4 18a8 8 0 1 1 16 0M12 18l4-6',
  talk: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  group: 'M12 15a9 3.5 0 1 0 0 7 9 3.5 0 0 0 0-7zM6 11V9M12 9V6M18 11V9M6 7a1.5 1.5 0 1 0 0-.1M12 4a1.5 1.5 0 1 0 0-.1M18 7a1.5 1.5 0 1 0 0-.1',
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7',
  progress: 'M4 20V4M4 20h16M9 20v-6M13 20V9M17 20v-9',
};

export function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

export default function Sidebar({ tabs, tab, onTab, file, loading, error, onUpload }) {
  return (
    <aside className="side">
      <button className="brand" onClick={() => onTab('home')}>
        <span className="mark" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        VOX
      </button>
      <nav>
        {Object.entries({ home: 'Home', ...tabs }).map(([id, label]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}>
            <Icon name={id} />
            {label}
          </button>
        ))}
      </nav>
      <label className="side-file">
        <input type="file" accept=".pdf,.docx" disabled={loading} onChange={(e) => onUpload(e.target.files[0])} />
        <small>{file ? 'Your resume' : 'No resume yet'}</small>
        <strong>{loading ? 'Reading…' : file ? file.name : 'Upload resume'}</strong>
      </label>
      {error && <p className="error">{error}</p>}
    </aside>
  );
}

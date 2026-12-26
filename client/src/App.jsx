import { useEffect, useState } from 'react';
import Questions from './Questions.jsx';
import Hr from './Hr.jsx';
import Score from './Score.jsx';
import NoResume from './NoResume.jsx';
import Talk from './Talk.jsx';
import Group from './Group.jsx';
import Dashboard from './Dashboard.jsx';
import Sidebar from './Sidebar.jsx';
import Account from './Account.jsx';
import MeBar from './MeBar.jsx';
import Home from './Home.jsx';
import HomeStage from './HomeStage.jsx';
import { API } from './Gate.jsx';
import PageHeader from './PageHeader.jsx';

const TABS = {
  resume: 'Resume interview', hr: 'HR questions', score: 'Resume score',
  talk: 'English talk', group: 'Group discussion', progress: 'My progress', account: 'My account',
};

export default function App({ account, synced }) {
  const [file, setFile] = useState(null);
  const [resume, setResume] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // A shared room link (…/?room=CODE) opens straight on group discussion.
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).has('room') ? 'group' : 'home'));
  const [text, setText] = useState('');
  const [profile, setProfile] = useState({}); // saved phone number and photo

  useEffect(() => {
    if (!account.user) return;
    let gone = false;
    account.store.read(account.user.uid).then(
      // Anything saved while this was loading is newer, so it wins.
      (data) => !gone && setProfile((now) => ({ phone: data.phone, photo: data.photo, ...now })),
      (err) => console.warn(err)
    );
    return () => {
      gone = true;
    };
  }, []);
  const [replacing, setReplacing] = useState(false); // choosing another resume; the current one is kept until it loads
  const [version, setVersion] = useState(0); // a new resume starts the interview and score afresh

  async function upload(chosen) {
    if (!chosen) return;
    setLoading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('resume', chosen);
      const res = await fetch(`${API}/api/resumes`, { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const { text, ...parsed } = data;
      setFile(chosen);
      setText(text || '');
      setResume(parsed);
      setVersion((v) => v + 1);
      setReplacing(false);
      setTab((current) => (current === 'home' ? 'resume' : current)); // go straight to the interview
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Cannot reach the server. Is it running?' : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`shell inner page-${tab}`}>
      <Sidebar tabs={TABS} tab={tab} onTab={(next) => { setReplacing(false); setTab(next); }} file={file} loading={loading} error={error} onUpload={upload} />

      <main className="wrap">
        {account.user && (
          <MeBar account={account} profile={profile} onOpen={() => { setReplacing(false); setTab('account'); }} />
        )}
        {tab === 'home' ? (
          <section className="welcome">
            <HomeStage onTab={setTab} />
            <Home account={account} onTab={setTab} />
          </section>
        ) : (
          // The interview room and the scanner are full scenes, so they have no header.
          !((tab === 'resume' && (!resume || replacing)) || (tab === 'score' && (!text || replacing))) && <PageHeader tab={tab} />
        )}

        {(tab === 'resume' || tab === 'score') && resume && (
          <div className="resume-bar">
            <span>{replacing ? 'Still using' : 'Using'} <b>{file.name}</b></span>
            <button onClick={() => { setError(''); setReplacing(!replacing); }} disabled={loading}>
              {replacing ? 'Keep this resume' : 'Use another resume'}
            </button>
          </div>
        )}

        <div hidden={tab !== 'resume'}>
          {resume && <div hidden={replacing}><Questions key={version} api={API} resume={resume} /></div>}
          {tab === 'resume' && (!resume || replacing) && <NoResume kind="interview" loading={loading} error={error} onUpload={upload} />}
        </div>
        {tab === 'hr' && <Hr api={API} resume={resume} />}
        <div hidden={tab !== 'score'}>
          {text && <div hidden={replacing}><Score key={version} api={API} text={text} /></div>}
          {tab === 'score' && (!text || replacing) && <NoResume kind="score" loading={loading} error={error} onUpload={upload} />}
        </div>
        {tab === 'talk' && <Talk api={API} />}
        {tab === 'group' && <Group api={API} />}
        {tab === 'progress' && <Dashboard />}
        {tab === 'account' && <Account account={account} synced={synced} profile={profile}
            onProfile={(change) => setProfile((now) => ({ ...now, ...change }))} />}
      </main>
    </div>
  );
}

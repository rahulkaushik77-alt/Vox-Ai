// Kept in this browser, and copied to the user's account when signed in.
const BASE = 'vox-history';
let KEY = BASE;
let copy = null; // saves to the account

// Called on sign-in and sign-out. "saved" is the copy from the account, if there is one.
export function openHistory(uid, saved, writeToAccount) {
  KEY = uid ? `${BASE}:${uid}` : BASE;
  copy = writeToAccount || null;
  if (!uid) return;
  try {
    if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
    else if (copy && !localStorage.getItem(KEY) && localStorage.getItem(BASE)) {
      // Progress made before accounts existed moves to the first account that signs in here.
      localStorage.setItem(KEY, localStorage.getItem(BASE));
      localStorage.removeItem(BASE);
      copy(loadHistory()).catch((err) => console.warn(err));
    }
  } catch {
    // Storage is blocked: the app still works.
  }
}

export function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return { asked: saved?.asked || [], results: saved?.results || [], activities: saved?.activities || [] };
  } catch {
    return { asked: [], results: [], activities: [] };
  }
}

function save(history) {
  try {
    localStorage.setItem(KEY, JSON.stringify(history));
  } catch {
    // Storage is full or blocked: the app still works, without history.
  }
  copy?.(history).catch((err) => console.warn(err));
}

export function rememberQuestions(questions) {
  const history = loadHistory();
  const added = questions.filter((q) => q.about !== 'Introduction').map((q) => q.question);
  history.asked = [...new Set([...history.asked, ...added])].slice(-100);
  save(history);
}

export function rememberResult(result) {
  const history = loadHistory();
  history.results = [...history.results, result].slice(-20);
  save(history);
}

// Resume scores, English sessions and group discussions (scores out of 100).
export function rememberActivity(type, score, improvements) {
  const history = loadHistory();
  history.activities = [...history.activities, { type, score, improvements, date: new Date().toISOString() }].slice(-60);
  save(history);
}

export function clearHistory() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
  copy?.({ asked: [], results: [], activities: [] }).catch((err) => console.warn(err));
}

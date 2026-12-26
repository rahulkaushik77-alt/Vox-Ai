// Firebase sign-in, and the user's saved details in Firestore.
import { useEffect, useState } from 'react';

let loading;
function load(api) {
  loading ||= (async () => {
    const res = await fetch(`${api}/api/config`);
    if (!res.ok) throw new Error('config');
    const { firebase } = await res.json();
    if (!firebase) return {};
    const [{ initializeApp }, sdk, fs] = await Promise.all([
      import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite'),
    ]);
    const app = initializeApp(firebase);
    const auth = sdk.getAuth(app);
    auth.useDeviceLanguage();
    const db = fs.getFirestore(app);
    sendTokenWithRequests(api, auth);
    const userDoc = (uid) => fs.doc(db, 'users', uid);
    const reviewDoc = (uid) => fs.doc(db, 'reviews', uid);
    const memberDoc = (uid) => fs.doc(db, 'members', uid);
    const store = {
      read: async (uid) => (await fs.getDoc(userDoc(uid))).data() || {},
      write: (uid, data) => fs.setDoc(userDoc(uid), { ...data, updatedAt: new Date().toISOString() }, { merge: true }),
      // Removes everything saved for this user, including their review and member entry.
      remove: async (uid) => {
        await fs.deleteDoc(userDoc(uid));
        for (const ref of [reviewDoc(uid), memberDoc(uid)]) {
          await fs.deleteDoc(ref).catch((err) => {
            if (err.code !== 'permission-denied') throw err; // rules not published yet, so nothing is there
          });
        }
      },
      // The member list holds no personal details. It exists only to count who has registered.
      join: (uid) => fs.setDoc(memberDoc(uid), { joined: true }),
      community: async (uid) => {
        const reviews = fs.collection(db, 'reviews');
        const [members, totals, latest, own] = await Promise.all([
          fs.getCount(fs.collection(db, 'members')),
          fs.getAggregate(reviews, { total: fs.count(), average: fs.average('rating') }),
          fs.getDocs(fs.query(reviews, fs.orderBy('updatedAt', 'desc'), fs.limit(12))),
          fs.getDoc(reviewDoc(uid)),
        ]);
        return {
          members: members.data().count,
          total: totals.data().total,
          average: totals.data().average || 0,
          reviews: latest.docs.map((d) => ({ id: d.id, ...d.data() })),
          mine: own.data() || null,
        };
      },
      saveReview: (uid, review) => fs.setDoc(reviewDoc(uid), { ...review, updatedAt: new Date().toISOString() }),
      removeReview: (uid) => fs.deleteDoc(reviewDoc(uid)),
    };
    return { sdk, auth, store };
  })().catch((err) => {
    loading = undefined; // allow another try
    throw err;
  });
  return loading;
}

// Adds the signed-in user's token to every request to our own server.
function sendTokenWithRequests(api, auth) {
  const plain = window.fetch.bind(window);
  window.fetch = async (url, options = {}) => {
    if (!auth.currentUser || !String(url).startsWith(`${api}/api/`)) return plain(url, options);
    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${await auth.currentUser.getIdToken()}`);
    return plain(url, { ...options, headers });
  };
}

export async function getToken() {
  const loaded = await loading;
  return (await loaded?.auth?.currentUser?.getIdToken()) || '';
}

// While a Google sign-in is being checked, VOX stays on the sign-in page.
let holding = false;
let publish = () => {};

// On "Sign in", a Google address without a VOX account is turned away (Google would otherwise create one).
export async function signInWithGoogle(sdk, auth, store, creating) {
  holding = true;
  try {
    const result = await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider());
    if (!sdk.getAdditionalUserInfo(result)?.isNewUser) return 'signed-in';
    if (!creating) {
      await sdk.deleteUser(result.user);
      return 'no-account';
    }
    const { uid, displayName, email } = result.user;
    store.write(uid, { name: displayName || '', email }).catch((err) => console.warn(err));
    return 'created';
  } finally {
    holding = false;
    publish();
  }
}

export function useAccount(api) {
  const [state, setState] = useState({ ready: false, user: null });

  useEffect(() => {
    let stop;
    let gone = false;
    load(api).then(
      (loaded) => {
        if (gone) return;
        if (!loaded.auth) return setState({ ready: true, user: null });
        publish = () => !gone && setState({ ...loaded, ready: true, user: loaded.auth.currentUser });
        stop = loaded.sdk.onAuthStateChanged(loaded.auth, () => !holding && publish());
      },
      () => !gone && setState({ ready: true, user: null, failed: true })
    );
    return () => {
      gone = true;
      stop?.();
    };
  }, [api]);

  return state;
}

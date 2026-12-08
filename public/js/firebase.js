// כל הגישה ל-Firebase מרוכזת כאן.
// ההגדרות נטענות אוטומטית מ-/__/firebase/init.json כשהאתר רץ על Firebase Hosting,
// כך שאין צורך להדביק את apiKey בקוד. מקומית אפשר למלא את FALLBACK_CONFIG.apiKey.
// אם Firebase לא זמין – המשחק ממשיך לעבוד במצב לא מקוון.

const SDK = 'https://www.gstatic.com/firebasejs/10.14.1';

const FALLBACK_CONFIG = {
  apiKey: '', // לא חובה: ב-Firebase Hosting נטען אוטומטית
  authDomain: 'game1-7f17e.firebaseapp.com',
  projectId: 'game1-7f17e',
  storageBucket: 'game1-7f17e.firebasestorage.app',
  messagingSenderId: '740408303751',
  appId: '1:740408303751:web:2a4b4febdd1cc1e0c4d822',
};

let fb = null;        // מודולי SDK
let auth = null;
let db = null;
let readyPromise = null;
let user = null;

async function loadConfig() {
  try {
    const res = await fetch('/__/firebase/init.json', { cache: 'no-store' });
    if (res.ok && (res.headers.get('content-type') || '').includes('json')) {
      const cfg = await res.json();
      if (cfg && cfg.apiKey) return cfg;
    }
  } catch { /* לא על Firebase Hosting */ }
  return FALLBACK_CONFIG.apiKey ? FALLBACK_CONFIG : null;
}

/** מאתחל את Firebase ומתחבר אנונימית. מחזיר true אם הצליח. */
export function initFirebase() {
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    try {
      const config = await loadConfig();
      if (!config) throw new Error('אין הגדרות Firebase (מצב מקומי)');
      const [app, a, f] = await Promise.all([
        import(`${SDK}/firebase-app.js`),
        import(`${SDK}/firebase-auth.js`),
        import(`${SDK}/firebase-firestore.js`),
      ]);
      fb = { ...a, ...f };
      const fbApp = app.initializeApp(config);
      auth = a.getAuth(fbApp);
      db = f.getFirestore(fbApp);
      const cred = await a.signInAnonymously(auth);
      user = cred.user;
      return true;
    } catch (err) {
      console.warn('[firebase] מצב לא מקוון:', err && err.message);
      fb = null;
      return false;
    }
  })();
  return readyPromise;
}

export function isOnline() { return !!(fb && user); }
export function currentUid() { return user ? user.uid : null; }

/**
 * שומר תוצאה אם היא שיא אישי חדש.
 * @returns {Promise<{saved:boolean, improved:boolean, best:number}>}
 */
export async function saveScore({ nickname, score, distance, coins, character }) {
  const ok = await initFirebase();
  if (!ok) return { saved: false, improved: false, best: 0 };
  const { doc, runTransaction, serverTimestamp } = fb;
  const ref = doc(db, 'scores', user.uid);
  let improved = false;
  let best = score;
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists() && snap.data().score >= score) {
      best = snap.data().score;
      improved = false;
      return;
    }
    improved = true;
    best = score;
    tx.set(ref, {
      uid: user.uid,
      nickname,
      score: Math.floor(score),
      distance: Math.floor(distance),
      coins: Math.floor(coins),
      character,
      updatedAt: serverTimestamp(),
    });
  });
  return { saved: true, improved, best };
}

/** טופ 10 */
export async function getTopScores(n = 10) {
  const ok = await initFirebase();
  if (!ok) throw new Error('offline');
  const { collection, query, orderBy, limit, getDocs } = fb;
  const q = query(collection(db, 'scores'), orderBy('score', 'desc'), limit(n));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}

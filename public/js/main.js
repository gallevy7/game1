// זרימת המסכים וחיבור כל החלקים.
import { Game } from './game.js';
import { bindInput } from './input.js';
import { CHARACTERS, CHARACTER_IDS, drawCharacter } from './characters.js';
import { initFirebase, saveScore, getTopScores, currentUid } from './firebase.js';

const $ = (id) => document.getElementById(id);
const LS = { nick: 'soradash.nick', char: 'soradash.char', best: 'soradash.best' };
const NICK_RE = /^[A-Za-z0-9_א-ת](?:[A-Za-z0-9_ א-ת]{0,14})[A-Za-z0-9_א-ת]$/;

const state = {
  screen: 'start',
  nick: localStorage.getItem(LS.nick) || '',
  char: CHARACTERS[localStorage.getItem(LS.char)] ? localStorage.getItem(LS.char) : 'hikari',
  best: Number(localStorage.getItem(LS.best)) || 0,
};

// ---------- משחק ----------
const canvas = $('game-canvas');
const game = new Game(canvas, {
  onHud: ({ score, distance, coins }) => {
    $('hud-score').textContent = score;
    $('hud-distance').textContent = distance;
    $('hud-coins').textContent = coins;
  },
  onGameOver: handleGameOver,
});

bindInput(canvas, (a) => {
  if (a === 'pause') { togglePause(); return; }
  game.action(a);
}, () => state.screen === 'game' || (state.screen === 'pause'));

// ---------- ניווט ----------
function show(name) {
  state.screen = name;
  for (const s of document.querySelectorAll('[data-screen]')) s.hidden = s.id !== `screen-${name}`;
  $('hud').hidden = !(name === 'game' || name === 'pause' || name === 'over');
  if (name === 'nick') {
    $('nick-input').value = state.nick;
    $('nick-error').textContent = '';
    setTimeout(() => $('nick-input').focus(), 50);
  }
  if (name === 'select') renderCards();
  if (name === 'board') loadBoard();
  if (name === 'start' || name === 'nick' || name === 'select' || name === 'board') {
    if (game.mode !== 'menu') game.toMenu();
  }
  const focusBtn = document.querySelector(`#screen-${name} .btn.primary`);
  if (focusBtn && name !== 'nick') focusBtn.focus({ preventScroll: true });
}

document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go) show(go.dataset.go);
});

// ---------- כינוי ----------
$('nick-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('nick-input').value.trim().replace(/\s+/g, ' ');
  if (!NICK_RE.test(v)) {
    $('nick-error').textContent = 'כינוי של 2–16 תווים: אותיות בעברית או באנגלית, ספרות, רווח או _';
    return;
  }
  state.nick = v;
  localStorage.setItem(LS.nick, v);
  show('select');
});

// ---------- בחירת דמות ----------
const previews = [];
function renderCards() {
  const wrap = $('char-cards');
  if (!wrap.childElementCount) {
    for (const id of CHARACTER_IDS) {
      const ch = CHARACTERS[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card';
      btn.setAttribute('role', 'radio');
      btn.dataset.char = id;
      const cv = document.createElement('canvas');
      cv.width = 140; cv.height = 170;
      const b = document.createElement('b'); b.textContent = ch.name;
      const s = document.createElement('small'); s.textContent = ch.desc;
      btn.append(cv, b, s);
      btn.addEventListener('click', () => selectChar(id));
      btn.addEventListener('dblclick', startRun);
      wrap.append(btn);
      previews.push({ id, cv });
    }
  }
  selectChar(state.char);
}

function selectChar(id) {
  state.char = id;
  localStorage.setItem(LS.char, id);
  for (const b of $('char-cards').children) b.setAttribute('aria-checked', String(b.dataset.char === id));
}

function animatePreviews(t) {
  if (state.screen === 'select') {
    for (const { id, cv } of previews) {
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      ctx.beginPath(); ctx.ellipse(70, 158, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(70, 156);
      ctx.scale(1.35, 1.35);
      drawCharacter(ctx, id, { view: 'front', pose: id === state.char ? 'run' : 'idle', t: t / 1000 });
      ctx.restore();
    }
  }
  if (state.screen === 'start') drawHero(t / 1000);
  requestAnimationFrame(animatePreviews);
}

function drawHero(t) {
  const cv = $('hero-canvas');
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  CHARACTER_IDS.forEach((id, i) => {
    ctx.save();
    ctx.translate(90 + i * 90, 142 - Math.abs(Math.sin(t * 3 + i)) * 6);
    ctx.scale(1.15, 1.15);
    drawCharacter(ctx, id, { view: 'front', pose: 'idle', t: t + i });
    ctx.restore();
  });
}
requestAnimationFrame(animatePreviews);

// ---------- ריצה ----------
function startRun() {
  show('game');
  $('hud-score').textContent = '0';
  game.start(state.char);
  canvas.focus?.();
}
$('btn-run').addEventListener('click', startRun);
$('btn-again').addEventListener('click', startRun);

function togglePause() {
  if (state.screen === 'game') { game.pause(); show('pause'); }
  else if (state.screen === 'pause') { show('game'); game.resume(); }
}
$('btn-pause').addEventListener('click', togglePause);
$('btn-resume').addEventListener('click', togglePause);
$('btn-quit').addEventListener('click', () => { game.toMenu(); show('start'); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.screen === 'game') togglePause();
});

// ---------- סוף משחק ----------
async function handleGameOver({ score, distance, coins, character }) {
  $('over-score').textContent = score;
  $('over-distance').textContent = distance;
  $('over-coins').textContent = coins;
  const newLocal = score > state.best;
  if (newLocal) { state.best = score; localStorage.setItem(LS.best, String(score)); }
  $('over-best').textContent = newLocal ? `🎉 שיא אישי חדש!` : `השיא שלך: ${state.best}`;
  $('over-save').textContent = 'שומר תוצאה…';
  show('over');

  try {
    const res = await saveScore({ nickname: state.nick || 'רץ אלמוני', score, distance, coins, character });
    if (!res.saved) { $('over-save').textContent = 'מצב לא מקוון – התוצאה לא נשמרה בלוח.'; return; }
    if (res.best > state.best) { state.best = res.best; localStorage.setItem(LS.best, String(res.best)); $('over-best').textContent = `השיא שלך: ${state.best}`; }
    if (!res.improved) { $('over-save').textContent = 'לא שברת את השיא השמור שלך – נסו שוב!'; return; }
    const top = await getTopScores(10);
    const inTop = top.some((r) => r.uid === currentUid());
    $('over-save').textContent = inTop ? '🏆 נכנסת לטופ 10!' : 'השיא החדש נשמר ✔';
  } catch (err) {
    console.warn(err);
    $('over-save').textContent = 'שגיאה בשמירה – נסו שוב מאוחר יותר.';
  }
}

// ---------- לוח מובילים ----------
async function loadBoard() {
  const list = $('board-list');
  list.replaceChildren();
  $('board-status').textContent = 'טוען…';
  try {
    const rows = await getTopScores(10);
    const me = currentUid();
    rows.forEach((r, i) => {
      const li = document.createElement('li');
      if (r.uid === me) li.className = 'me';
      const cells = [
        ['rank', i < 3 ? ['🥇', '🥈', '🥉'][i] : String(i + 1)],
        ['name', r.nickname],
        ['char', (CHARACTERS[r.character] || {}).name || ''],
        ['pts', String(r.score)],
      ];
      for (const [cls, text] of cells) {
        const span = document.createElement('span');
        span.className = cls;
        span.textContent = text;
        li.append(span);
      }
      list.append(li);
    });
    $('board-status').textContent = rows.length ? '' : 'עוד אין תוצאות – היו הראשונים!';
  } catch {
    $('board-status').textContent = 'לוח המובילים לא זמין כרגע (מצב לא מקוון).';
  }
}

// ---------- אתחול ----------
initFirebase().then((ok) => {
  $('net-status').textContent = ok
    ? '🟢 מחובר – התוצאות נשמרות בלוח המובילים'
    : '🟡 מצב לא מקוון – אפשר לשחק, אבל התוצאות לא יישמרו';
});
show('start');


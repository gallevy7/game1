// קלט: מקלדת והחלקות אצבע. הכיוונים הם כיווני המסך (לא תלויים ב-RTL).

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  ArrowDown: 'slide', KeyS: 'slide',
  KeyP: 'pause', Escape: 'pause',
};

const SWIPE_MIN = 30; // פיקסלים

/**
 * @param {HTMLElement} surface אזור המגע
 * @param {(action:string)=>void} handler
 * @param {()=>boolean} isActive האם להעביר קלט כרגע
 */
export function bindInput(surface, handler, isActive) {
  function onKey(e) {
    if (!isActive()) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const a = KEYS[e.code];
    if (!a) return;
    e.preventDefault();
    if (e.repeat && a !== 'left' && a !== 'right') return;
    handler(a);
  }

  let sx = 0, sy = 0, tracking = false;
  function start(x, y) { sx = x; sy = y; tracking = true; }
  function move(x, y) {
    if (!tracking) return;
    const dx = x - sx, dy = y - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return;
    tracking = false; // פעולה אחת לכל החלקה
    if (Math.abs(dx) > Math.abs(dy)) handler(dx > 0 ? 'right' : 'left');
    else handler(dy < 0 ? 'jump' : 'slide');
  }

  function onTouchStart(e) {
    if (!isActive()) return;
    const t = e.changedTouches[0];
    start(t.clientX, t.clientY);
  }
  function onTouchMove(e) {
    if (!isActive()) return;
    e.preventDefault();
    const t = e.changedTouches[0];
    move(t.clientX, t.clientY);
  }
  function onTouchEnd(e) {
    if (!isActive()) return;
    const t = e.changedTouches[0];
    move(t.clientX, t.clientY);
    tracking = false;
  }

  // תמיכה גם בגרירת עכבר (שימושי לבדיקות במחשב)
  function onMouseDown(e) { if (isActive()) start(e.clientX, e.clientY); }
  function onMouseMove(e) { if (isActive() && e.buttons) move(e.clientX, e.clientY); }
  function onMouseUp() { tracking = false; }

  window.addEventListener('keydown', onKey);
  surface.addEventListener('touchstart', onTouchStart, { passive: true });
  surface.addEventListener('touchmove', onTouchMove, { passive: false });
  surface.addEventListener('touchend', onTouchEnd, { passive: true });
  surface.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
}

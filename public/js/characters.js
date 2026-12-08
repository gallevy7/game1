// שלוש דמויות מקוריות, מצוירות בקוד בלבד.
// מערכת צירים: הראשית בין כפות הרגליים, y שלילי כלפי מעלה, גובה דמות ≈ 100 יחידות.

export const CHARACTERS = {
  hikari: {
    name: 'היקארי',
    desc: 'מאוזנת – טובה בהכול',
    jump: 1,
    pickup: 1,
    c: {
      hair: '#ff8fc8', hairDark: '#d9559c', skin: '#ffe2cf', top: '#5b6cff',
      bottom: '#2c2f6e', accent: '#ffd23f', shoe: '#ff5a5a', eye: '#c2185b', leg: '#ffe2cf',
    },
  },
  ren: {
    name: 'רן',
    desc: 'קופץ גבוה יותר',
    jump: 1.05,
    pickup: 1,
    c: {
      hair: '#4a86ff', hairDark: '#1d3fa8', skin: '#f6d2b8', top: '#ff6b35',
      bottom: '#2b2b3a', accent: '#ffffff', shoe: '#f2f2f2', eye: '#1e88e5', leg: '#2b2b3a',
    },
  },
  momo: {
    name: 'מומו',
    desc: 'אוספת מטבעות מרחוק',
    jump: 1,
    pickup: 1.6,
    c: {
      hair: '#ffffff', hairDark: '#c9c3ea', skin: '#ffe6d6', top: '#9b5de5',
      bottom: '#7a3fc4', accent: '#ffd166', shoe: '#5a2a8a', eye: '#7b2cbf', leg: '#ffe6d6',
    },
  },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS);

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry, color, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} id
 * @param {{view?:'front'|'back', pose?:'run'|'jump'|'slide'|'idle'|'crash', t?:number}} o
 */
export function drawCharacter(ctx, id, o = {}) {
  const ch = CHARACTERS[id] || CHARACTERS.hikari;
  const c = ch.c;
  const view = o.view || 'front';
  const pose = o.pose || 'idle';
  const t = o.t || 0;
  const front = view === 'front';

  ctx.save();

  let p = t * 11; // פאזת ריצה
  let bob = 0;
  if (pose === 'run') bob = -Math.abs(Math.sin(p)) * 4;
  if (pose === 'idle') { p = 0; bob = Math.sin(t * 3) * 1.5; }
  if (pose === 'slide') { ctx.scale(1.18, 0.55); }
  if (pose === 'crash') { ctx.rotate(-0.35); }
  ctx.translate(0, bob);

  const sway = Math.sin(t * (pose === 'idle' ? 3 : 9)) * (pose === 'idle' ? 2 : 5);
  const flap = Math.sin(t * 14);

  // ----- מאחור (בתצוגת חזית): קוקו / זנב -----
  if (front) {
    if (id === 'hikari') drawPonytail(ctx, c, 16, -90, 30 + sway, -56, 9);
    if (id === 'momo') drawTail(ctx, c, -14, -30, -34 - sway, -44);
    if (id === 'momo') ellipse(ctx, 0, -64, 22, 26, c.hairDark); // שיער ארוך מאחור
  }

  // ----- רגליים -----
  let lfy = 0, rfy = 0, lfx = -7, rfx = 7;
  if (pose === 'run') {
    lfy = -Math.max(0, Math.sin(p)) * 12;
    rfy = -Math.max(0, -Math.sin(p)) * 12;
  } else if (pose === 'jump' || pose === 'slide') {
    lfy = -12; rfy = -8; lfx = -9; rfx = 9;
  }
  const legColor = id === 'ren' ? c.bottom : c.leg;
  limb(ctx, -6, -28, lfx, lfy - 3, 8, legColor);
  limb(ctx, 6, -28, rfx, rfy - 3, 8, legColor);
  ellipse(ctx, lfx, lfy - 2, 6, 4, c.shoe);
  ellipse(ctx, rfx, rfy - 2, 6, 4, c.shoe);

  // ----- גוף -----
  if (id === 'hikari') {
    roundRect(ctx, -13, -55, 26, 22, 7, c.top);
    // חצאית
    ctx.fillStyle = c.bottom;
    ctx.beginPath();
    ctx.moveTo(-13, -36); ctx.lineTo(13, -36); ctx.lineTo(17, -24); ctx.lineTo(-17, -24);
    ctx.closePath(); ctx.fill();
    // צווארון לבן
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-10, -55); ctx.lineTo(10, -55); ctx.lineTo(0, front ? -46 : -50); ctx.closePath(); ctx.fill();
  } else if (id === 'ren') {
    roundRect(ctx, -14, -55, 28, 28, 7, c.top);
    ctx.fillStyle = c.bottom;
    ctx.fillRect(-12, -30, 24, 6);
    if (front) {
      limb(ctx, 0, -54, 0, -30, 2, '#c94a1c');
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-6, -55); ctx.lineTo(6, -55); ctx.lineTo(0, -47); ctx.closePath(); ctx.fill();
    } else {
      // מספר על הגב
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('7', 0, -37);
    }
  } else {
    // קימונו קצר
    ctx.fillStyle = c.top;
    ctx.beginPath();
    ctx.moveTo(-13, -55); ctx.lineTo(13, -55); ctx.lineTo(17, -24); ctx.lineTo(-17, -24);
    ctx.closePath(); ctx.fill();
    roundRect(ctx, -14, -42, 28, 7, 2, c.accent); // אובי
    if (front) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-8, -55); ctx.lineTo(3, -42); ctx.moveTo(8, -55); ctx.lineTo(-3, -42); ctx.stroke();
    } else {
      ellipse(ctx, 0, -38.5, 8, 6, '#ffb703'); // קשר אובי מאחור
    }
  }

  // זנב בתצוגת גב – מעל הגוף
  if (!front && id === 'momo') drawTail(ctx, c, 0, -30, 16 + sway, -16);

  // ----- ידיים -----
  let lhx = -18, lhy = -36, rhx = 18, rhy = -36;
  if (pose === 'run') {
    lhy = -36 - Math.sin(p) * 8;
    rhy = -36 + Math.sin(p) * 8;
  } else if (pose === 'jump') {
    lhx = -22; rhx = 22; lhy = -66; rhy = -66;
  } else if (pose === 'slide') {
    lhx = -24; rhx = 24; lhy = -44; rhy = -44;
  } else if (pose === 'crash') {
    lhx = -24; rhx = 24; lhy = -62; rhy = -58;
  }
  const sleeve = c.top;
  limb(ctx, -13, -51, lhx, lhy, 7, sleeve);
  limb(ctx, 13, -51, rhx, rhy, 7, sleeve);
  ellipse(ctx, lhx, lhy, 3.6, 3.6, c.skin);
  ellipse(ctx, rhx, rhy, 3.6, 3.6, c.skin);

  // צוואר
  roundRect(ctx, -4, -58, 8, 6, 2, c.skin);

  // ----- ראש -----
  const hx = 0, hy = -76, hr = 21;
  if (front) {
    if (id !== 'momo') ellipse(ctx, hx, hy - 1, hr + 3, hr + 2, c.hairDark);
    ellipse(ctx, hx, hy, hr, hr, c.skin);
    drawFace(ctx, c, hx, hy, pose, t);
    drawBangs(ctx, id, c, hx, hy, hr);
  } else {
    ellipse(ctx, hx, hy, hr, hr, c.skin);
    drawBackHair(ctx, id, c, hx, hy, hr);
  }

  // ----- אביזרים -----
  if (id === 'hikari') {
    if (!front) drawPonytail(ctx, c, 0, -92, sway * 0.6, -50, 10);
    // צעיף
    roundRect(ctx, -11, -58, 22, 6, 3, c.accent);
    if (!front || pose !== 'idle') {
      const dir = front ? 1 : -1;
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(6 * dir, -56);
      ctx.quadraticCurveTo(18 * dir, -50 + flap * 3, 26 * dir, -46 + flap * 5);
      ctx.lineTo(24 * dir, -41 + flap * 5);
      ctx.quadraticCurveTo(14 * dir, -46 + flap * 2, 3 * dir, -53);
      ctx.closePath();
      ctx.fill();
    }
    // סיכת כוכב
    drawStar(ctx, front ? -14 : 14, -92, 4, c.accent);
  }
  if (id === 'momo') {
    drawEar(ctx, c, -13, -93, -1);
    drawEar(ctx, c, 13, -93, 1);
  }

  ctx.restore();
}

function drawFace(ctx, c, hx, hy, pose, t) {
  const blink = (t % 3.2) > 3.08;
  if (pose === 'crash') {
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
    for (const ex of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(hx + ex - 4, hy + 1); ctx.lineTo(hx + ex + 4, hy + 7);
      ctx.moveTo(hx + ex + 4, hy + 1); ctx.lineTo(hx + ex - 4, hy + 7);
      ctx.stroke();
    }
  } else if (blink) {
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
    for (const ex of [-8, 8]) {
      ctx.beginPath(); ctx.moveTo(hx + ex - 4, hy + 4); ctx.lineTo(hx + ex + 4, hy + 4); ctx.stroke();
    }
  } else {
    for (const ex of [-8, 8]) {
      ellipse(ctx, hx + ex, hy + 3, 5.2, 7, '#fff');
      ellipse(ctx, hx + ex, hy + 4, 4.2, 5.8, c.eye);
      ellipse(ctx, hx + ex, hy + 5, 2.2, 3, '#1a1030');
      ellipse(ctx, hx + ex - 1.5, hy + 1.5, 1.6, 1.8, '#fff');
      ellipse(ctx, hx + ex + 1.5, hy + 7, 0.9, 0.9, '#fff');
    }
  }
  // לחיים
  ctx.globalAlpha = 0.45;
  ellipse(ctx, hx - 13, hy + 11, 4, 2.4, '#ff7aa8');
  ellipse(ctx, hx + 13, hy + 11, 4, 2.4, '#ff7aa8');
  ctx.globalAlpha = 1;
  // פה
  ctx.strokeStyle = '#8a3a3a'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (pose === 'crash') ctx.arc(hx, hy + 16, 2.5, 0, Math.PI * 2);
  else ctx.arc(hx, hy + 12, 3, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

function drawBangs(ctx, id, c, hx, hy, hr) {
  ctx.fillStyle = c.hair;
  if (id === 'ren') {
    drawSpikes(ctx, c, hx, hy, hr, Math.PI * 1.02, Math.PI * 1.98, 9);
    ctx.beginPath();
    ctx.moveTo(hx - hr, hy - 2);
    ctx.lineTo(hx - 12, hy - 7); ctx.lineTo(hx - 8, hy + 1); ctx.lineTo(hx - 3, hy - 8);
    ctx.lineTo(hx + 3, hy - 1); ctx.lineTo(hx + 8, hy - 9); ctx.lineTo(hx + 13, hy - 1);
    ctx.lineTo(hx + hr, hy - 4);
    ctx.arc(hx, hy - 2, hr, 0, Math.PI, true);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(hx - hr - 2, hy + 6);
  ctx.lineTo(hx - 14, hy - 4); ctx.lineTo(hx - 10, hy + 2); ctx.lineTo(hx - 5, hy - 6);
  ctx.lineTo(hx, hy + 1); ctx.lineTo(hx + 5, hy - 6); ctx.lineTo(hx + 10, hy + 2);
  ctx.lineTo(hx + 14, hy - 4); ctx.lineTo(hx + hr + 2, hy + 6);
  ctx.arc(hx, hy - 2, hr + 2, 0.1, Math.PI - 0.1, true);
  ctx.closePath();
  ctx.fill();
  // ברק בשיער
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy - 4, hr - 4, 1.2 * Math.PI, 1.45 * Math.PI); ctx.stroke();
  if (id === 'momo') {
    // קווצות צד ארוכות
    ellipse(ctx, hx - hr, hy + 10, 5, 14, c.hair);
    ellipse(ctx, hx + hr, hy + 10, 5, 14, c.hair);
  }
}

function drawBackHair(ctx, id, c, hx, hy, hr) {
  if (id === 'ren') {
    ellipse(ctx, hx, hy, hr + 2, hr + 2, c.hair);
    drawSpikes(ctx, c, hx, hy, hr, Math.PI * 0.85, Math.PI * 2.15, 12);
    ctx.strokeStyle = c.hairDark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx, hy - 16); ctx.lineTo(hx - 4, hy + 8); ctx.moveTo(hx + 8, hy - 12); ctx.lineTo(hx + 10, hy + 6); ctx.stroke();
    return;
  }
  if (id === 'momo') {
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.moveTo(hx - hr - 2, hy);
    ctx.arc(hx, hy, hr + 2, Math.PI, 0);
    ctx.lineTo(hx + hr, hy + 26); ctx.lineTo(hx + 10, hy + 22); ctx.lineTo(hx, hy + 28);
    ctx.lineTo(hx - 10, hy + 22); ctx.lineTo(hx - hr, hy + 26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = c.hairDark; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(hx - 6, hy - 10); ctx.lineTo(hx - 6, hy + 22); ctx.moveTo(hx + 6, hy - 10); ctx.lineTo(hx + 6, hy + 22); ctx.stroke();
    return;
  }
  ellipse(ctx, hx, hy, hr + 2, hr + 2, c.hair);
  ctx.strokeStyle = c.hairDark; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(hx, hy - 20); ctx.quadraticCurveTo(hx - 8, hy, hx - 10, hy + 18);
  ctx.moveTo(hx, hy - 20); ctx.quadraticCurveTo(hx + 8, hy, hx + 10, hy + 18); ctx.stroke();
}

function drawSpikes(ctx, c, hx, hy, hr, a0, a1, n) {
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  for (let i = 0; i <= n * 2; i++) {
    const a = a0 + (a1 - a0) * (i / (n * 2));
    const r = i % 2 === 0 ? hr + 1 : hr + 11;
    const x = hx + Math.cos(a) * r, y = hy - 2 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.lineTo(hx, hy);
  ctx.closePath();
  ctx.fill();
}

function drawPonytail(ctx, c, x0, y0, x1, y1, w) {
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.moveTo(x0 - w * 0.6, y0);
  ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.2 - w, (y0 + y1) / 2, x1, y1);
  ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.6 + w, (y0 + y1) / 2, x0 + w * 0.6, y0);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, x0, y0, 4, 3, c.accent);
}

function drawTail(ctx, c, x0, y0, x1, y1) {
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(ang);
  ellipse(ctx, len * 0.55, 0, len * 0.6, 9, c.hair);
  ellipse(ctx, len * 1.0, 0, len * 0.22, 7, c.hairDark);
  ctx.restore();
}

function drawEar(ctx, c, x, y, dir) {
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.moveTo(x - 7, y + 6); ctx.lineTo(x + dir * 4, y - 13); ctx.lineTo(x + 7, y + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb3d1';
  ctx.beginPath();
  ctx.moveTo(x - 3.5, y + 4); ctx.lineTo(x + dir * 3, y - 7); ctx.lineTo(x + 3.5, y + 4);
  ctx.closePath(); ctx.fill();
}

export function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

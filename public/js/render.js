// ציור העולם: שמיים בשקיעה, ים עננים, גשר אור בפרספקטיבה, מכשולים, מטבעות ושחקן.
import { drawCharacter, drawStar } from './characters.js';

export const LANE_W = 2.2;      // רוחב מסלול ביחידות עולם
const CAM_H = 3.2;              // גובה המצלמה
const CAM_BACK = 5;             // מרחק המצלמה מאחורי השחקן
export const FAR = 72;          // טווח ראייה
const SEG = 3;                  // אורך מקטע גשר
const BRIDGE_HALF = LANE_W * 1.5 + 0.35;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, focal = 1, horizonY = 0, cx = 0;
  let skyGrad = null, seaGrad = null;

  const stars = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random() * 0.8, p: Math.random() * 6 }));
  const clouds = Array.from({ length: 9 }, (_, i) => ({
    x: Math.random(), y: 0.25 + Math.random() * 0.6, s: 0.6 + Math.random() * 0.9, v: 0.004 + Math.random() * 0.01, layer: i % 3,
  }));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    focal = Math.min(0.8 * h, (w * 0.3 * CAM_BACK) / LANE_W);
    horizonY = Math.max(h * 0.2, Math.min(h * 0.42, h * 0.84 - (CAM_H * focal) / CAM_BACK));
    cx = w / 2;
    skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#1d1450');
    skyGrad.addColorStop(0.45, '#5a2f8f');
    skyGrad.addColorStop(0.8, '#e0607e');
    skyGrad.addColorStop(1, '#ffb470');
    seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    seaGrad.addColorStop(0, '#ffc89a');
    seaGrad.addColorStop(0.25, '#e58fb5');
    seaGrad.addColorStop(1, '#5d3a9c');
  }

  function project(x, y, dz) {
    const d = dz + CAM_BACK;
    if (d < 0.4) return null;
    const s = focal / d;
    return { x: cx + x * s, y: horizonY + (CAM_H - y) * s, s };
  }

  function drawSky(time) {
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 1);
    // כוכבים
    for (const st of stars) {
      const a = 0.35 + 0.35 * Math.sin(time * 2 + st.p);
      ctx.globalAlpha = a * (1 - st.y);
      ctx.fillStyle = '#fff';
      ctx.fillRect(st.x * w, st.y * horizonY * 0.7, 2, 2);
    }
    ctx.globalAlpha = 1;
    // שמש
    const r = Math.min(w, h) * 0.16;
    const sg = ctx.createRadialGradient(cx, horizonY, r * 0.2, cx, horizonY, r * 2.2);
    sg.addColorStop(0, 'rgba(255,240,200,1)');
    sg.addColorStop(0.35, 'rgba(255,190,120,.85)');
    sg.addColorStop(1, 'rgba(255,140,120,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(cx, horizonY, r * 2.2, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(cx, horizonY, r * 0.75, Math.PI, 0); ctx.fill();
    // פסי שמש (בתוך העיגול בלבד)
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, horizonY, r * 0.75, Math.PI, 0); ctx.clip();
    ctx.fillStyle = 'rgba(240,110,140,.6)';
    for (let i = 1; i <= 3; i++) ctx.fillRect(cx - r, horizonY - r * 0.12 * i * 1.4, r * 2, r * 0.045 * i);
    ctx.restore();
  }

  function cloudShape(x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 60 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 30 * s, y - 6 * s, 28 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 22 * s, y - 10 * s, 32 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawClouds(time) {
    for (const c of clouds) {
      const x = (((c.x + time * c.v) % 1.3) - 0.15) * w;
      const y = horizonY * c.y;
      const col = c.layer === 0 ? 'rgba(255,200,220,.35)' : c.layer === 1 ? 'rgba(255,170,200,.28)' : 'rgba(190,140,230,.3)';
      cloudShape(x, y, c.s * Math.max(0.7, w / 900), col);
    }
  }

  function drawSea(distance) {
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);
    // פסי עננים זורמים
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    for (let i = 0; i < 14; i++) {
      const z = ((i * 6 - (distance * 0.6) % 6) + 84) % 84;
      const p = project(0, -6, z);
      if (!p) continue;
      const rw = w * 1.4 * (p.s / focal) * 4;
      ctx.beginPath();
      ctx.ellipse(cx + Math.sin(i * 2.1) * w * 0.3, p.y, rw, Math.max(1, rw * 0.04), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBridge(distance) {
    const k0 = Math.floor((distance - CAM_BACK + 0.5) / SEG);
    const k1 = Math.ceil((distance + FAR) / SEG);
    for (let k = k1; k >= k0; k--) {
      const zA = Math.max(k * SEG - distance, -CAM_BACK + 0.7);
      const zB = Math.min((k + 1) * SEG - distance, FAR);
      if (zB <= zA) continue;
      const a = project(-BRIDGE_HALF, 0, zA), b = project(BRIDGE_HALF, 0, zA);
      const c = project(BRIDGE_HALF, 0, zB), d = project(-BRIDGE_HALF, 0, zB);
      if (!a || !c) continue;
      const fog = Math.min(1, Math.max(0, (FAR - zA) / 18));
      ctx.globalAlpha = 0.35 + 0.65 * fog;
      ctx.fillStyle = k % 2 ? '#3a2a7c' : '#46338f';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
      // עובי הגשר
      ctx.fillStyle = '#251a55';
      const a2 = project(-BRIDGE_HALF, -0.5, zA), b2 = project(BRIDGE_HALF, -0.5, zA);
      const c2 = project(BRIDGE_HALF, -0.5, zB), d2 = project(-BRIDGE_HALF, -0.5, zB);
      poly([a, a2, d2, d]);
      poly([b, b2, c2, c]);
      // קווי מסלול מקווקווים
      if (k % 2 === 0) {
        ctx.strokeStyle = 'rgba(180,230,255,.55)';
        for (const lx of [-LANE_W / 2, LANE_W / 2]) {
          const p1 = project(lx, 0, zA), p2 = project(lx, 0, zB);
          ctx.lineWidth = Math.min(6, Math.max(1, p1.s * 0.08));
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        }
      }
      // קצוות זוהרים
      for (const ex of [-BRIDGE_HALF, BRIDGE_HALF]) {
        const p1 = project(ex, 0.05, zA), p2 = project(ex, 0.05, zB);
        ctx.strokeStyle = 'rgba(120,240,255,.35)';
        ctx.lineWidth = Math.min(28, Math.max(2, p1.s * 0.35));
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        ctx.strokeStyle = '#c8fbff';
        ctx.lineWidth = Math.min(8, Math.max(1, p1.s * 0.1));
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
      // פנסי אור לאורך הגשר
      if (k % 4 === 0) {
        for (const ex of [-BRIDGE_HALF, BRIDGE_HALF]) {
          const p = project(ex, 0.9, zA);
          const base = project(ex, 0, zA);
          ctx.strokeStyle = '#2a1e5c'; ctx.lineWidth = Math.max(1, p.s * 0.1);
          ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(p.x, p.y); ctx.stroke();
          ctx.fillStyle = 'rgba(255,220,140,.35)';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.45, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffe9b0';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.16, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // תיבה תלת-ממדית פשוטה
  function drawBox(x, y0, y1, dz, hw, depth, col) {
    const zf = dz - depth / 2, zb = dz + depth / 2;
    const fBL = project(x - hw, y0, zf), fBR = project(x + hw, y0, zf);
    const fTL = project(x - hw, y1, zf), fTR = project(x + hw, y1, zf);
    const bTL = project(x - hw, y1, zb), bTR = project(x + hw, y1, zb);
    const bBL = project(x - hw, y0, zb), bBR = project(x + hw, y0, zb);
    if (!fBL || !bTL) return;
    ctx.fillStyle = col.side;
    if (x - hw > 0) { poly([fBL, fTL, bTL, bBL]); }
    if (x + hw < 0) { poly([fBR, fTR, bTR, bBR]); }
    if (y1 < CAM_H) { ctx.fillStyle = col.top; poly([fTL, fTR, bTR, bTL]); }
    if (y0 > CAM_H) { ctx.fillStyle = col.side; poly([project(x - hw, y0, zf), project(x + hw, y0, zf), bBR, bBL]); }
    const g = ctx.createLinearGradient(0, fTL.y, 0, fBL.y);
    g.addColorStop(0, col.front[0]); g.addColorStop(1, col.front[1]);
    ctx.fillStyle = g;
    poly([fBL, fBR, fTR, fTL]);
    return { fBL, fBR, fTL, fTR };
  }

  function poly(pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fill();
  }

  function drawObstacle(o, dz, time) {
    const x = o.lane * LANE_W;
    const fog = Math.min(1, Math.max(0, (FAR - dz) / 14));
    ctx.globalAlpha = fog;
    // צל
    const sp = project(x, 0, dz);
    if (sp) {
      ctx.fillStyle = 'rgba(20,10,50,.35)';
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y, LANE_W * 0.48 * sp.s, 0.25 * sp.s, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (o.type === 'low') {
      // גדר קריסטל נמוכה – קופצים מעליה
      const f = drawBox(x, 0, 0.85, dz, LANE_W * 0.42, 0.5, { front: ['#ff9de2', '#b33bb5'], top: '#ffd1f2', side: '#8a2a90' });
      if (f) {
        ctx.strokeStyle = 'rgba(255,255,255,.7)';
        ctx.lineWidth = Math.max(1, f.fBL.s * 0.06);
        ctx.beginPath();
        const n = 4;
        for (let i = 0; i < n; i++) {
          const a = f.fBL.x + ((f.fBR.x - f.fBL.x) * (i + 0.2)) / n;
          ctx.moveTo(a, f.fBL.y); ctx.lineTo(a + (f.fBR.x - f.fBL.x) / n * 0.6, f.fTL.y);
        }
        ctx.stroke();
      }
    } else if (o.type === 'high') {
      // באנר על שני עמודים – מחליקים מתחתיו
      const hw = LANE_W * 0.46;
      drawBox(x - hw, 0, 2.7, dz, 0.08, 0.16, { front: ['#ffe0a0', '#c98a2a'], top: '#fff', side: '#a06a1a' });
      drawBox(x + hw, 0, 2.7, dz, 0.08, 0.16, { front: ['#ffe0a0', '#c98a2a'], top: '#fff', side: '#a06a1a' });
      const f = drawBox(x, 1.15, 2.45, dz, hw, 0.12, { front: ['#ff5d73', '#c2185b'], top: '#ff9aa8', side: '#8e1245' });
      if (f) {
        const mx = (f.fBL.x + f.fBR.x) / 2, my = (f.fTL.y + f.fBL.y) / 2;
        drawStar(ctx, mx, my, (f.fBL.y - f.fTL.y) * 0.32, '#ffd23f');
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(1, f.fBL.s * 0.05);
        ctx.strokeRect(f.fTL.x + 3, f.fTL.y + 3, f.fTR.x - f.fTL.x - 6, f.fBL.y - f.fTL.y - 6);
      }
    } else {
      // מונולית ענן-אבן – עוקפים במסלול אחר
      const f = drawBox(x, 0, 2.9, dz, LANE_W * 0.44, 1.2, { front: ['#5ee7ff', '#3a3fb0'], top: '#b9f6ff', side: '#2b2d80' });
      if (f) {
        ctx.strokeStyle = 'rgba(220,255,255,.75)';
        ctx.lineWidth = Math.max(1, f.fBL.s * 0.06);
        const mx = (f.fBL.x + f.fBR.x) / 2, top = f.fTL.y, bot = f.fBL.y, hh = bot - top;
        ctx.beginPath();
        ctx.moveTo(mx, top + hh * 0.2); ctx.lineTo(mx - hh * 0.12, top + hh * 0.45);
        ctx.lineTo(mx + hh * 0.08, top + hh * 0.55); ctx.lineTo(mx - hh * 0.04, top + hh * 0.8);
        ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.2 * Math.sin(time * 4 + o.z)})`;
        ctx.beginPath(); ctx.arc(mx, top + hh * 0.2, hh * 0.05, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawCoin(cn, dz, time) {
    const p = project(cn.lane * LANE_W, cn.y + 0.45, dz);
    if (!p) return;
    const fog = Math.min(1, Math.max(0, (FAR - dz) / 14));
    ctx.globalAlpha = fog;
    const r = 0.36 * p.s;
    const sx = Math.abs(Math.cos(time * 5 + cn.z * 0.7));
    ctx.fillStyle = 'rgba(255,220,120,.3)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e09b16';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(1, r * sx), r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(0.5, r * 0.78 * sx), r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
    if (sx > 0.4 && r > 4) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sx, 1);
      drawStar(ctx, 0, 0, r * 0.5, '#fff5c0');
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(pl, time) {
    const x = pl.x * LANE_W;
    const g = project(x, 0, 0);
    const p = project(x, pl.y, 0);
    if (!p) return;
    // צל
    const sh = Math.max(0.3, 1 - pl.y / 3);
    ctx.fillStyle = `rgba(20,10,50,${0.4 * sh})`;
    ctx.beginPath(); ctx.ellipse(g.x, g.y, 0.55 * g.s * sh, 0.18 * g.s * sh, 0, 0, Math.PI * 2); ctx.fill();
    const scale = (1.75 * p.s) / 100;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(scale, scale);
    ctx.rotate(pl.tilt || 0);
    drawCharacter(ctx, pl.char, { view: 'back', pose: pl.pose, t: time });
    ctx.restore();
  }

  function drawParticles(parts) {
    for (const pt of parts) {
      const p = project(pt.x * LANE_W, pt.y, pt.z);
      if (!p) continue;
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, pt.r * p.s), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSpeedLines(speedRatio, time) {
    if (speedRatio < 0.35) return;
    ctx.strokeStyle = `rgba(255,255,255,${(speedRatio - 0.35) * 0.35})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      const ph = (time * 3 + i * 0.37) % 1;
      const r0 = Math.max(w, h) * (0.35 + ph * 0.4);
      const r1 = r0 + Math.max(w, h) * 0.08;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, horizonY + Math.sin(a) * r0 * 0.6);
      ctx.lineTo(cx + Math.cos(a) * r1, horizonY + Math.sin(a) * r1 * 0.6);
      ctx.stroke();
    }
  }

  /** ציור פריים מלא */
  function render(state) {
    const { distance, time, obstacles, coins, player, particles, shake, flash, speedRatio } = state;
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 18, (Math.random() - 0.5) * shake * 18);
    drawSky(time);
    drawClouds(time);
    drawSea(distance);
    drawBridge(distance);

    // מיון לפי עומק – רחוק קודם
    const items = [];
    for (const o of obstacles) {
      const dz = o.z - distance;
      if (dz < FAR && dz > -CAM_BACK + 0.6) items.push({ k: 0, o, dz: dz + (o.type === 'block' ? 0.6 : 0.2) });
    }
    for (const cn of coins) {
      if (cn.taken) continue;
      const dz = cn.z - distance;
      if (dz < FAR && dz > -CAM_BACK + 0.6) items.push({ k: 1, o: cn, dz });
    }
    if (player) items.push({ k: 2, o: player, dz: 0.01 });
    items.sort((a, b) => b.dz - a.dz);
    for (const it of items) {
      if (it.k === 0) drawObstacle(it.o, it.o.z - distance, time);
      else if (it.k === 1) drawCoin(it.o, it.dz, time);
      else drawPlayer(it.o, time);
    }
    if (particles) drawParticles(particles);
    drawSpeedLines(speedRatio || 0, time);
    ctx.restore();
    if (flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flash})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  resize();
  return { render, resize, ctx };
}

// מנוע המשחק: לולאה, פיזיקה, ספאון והתנגשויות.
import { createRenderer, FAR } from './render.js';
import { CHARACTERS } from './characters.js';

export const CONFIG = {
  startSpeed: 12,        // יחידות (מטרים) לשנייה
  maxSpeed: 34,
  accel: 0.22,           // תוספת מהירות לשנייה
  gravity: 34,
  jumpV: 11.5,
  fastFallV: -18,
  slideTime: 0.62,
  laneSpeed: 9,          // מסלולים לשנייה
  firstRowZ: 38,
  spawnAhead: FAR + 6,
  gapTimeEasy: 1.25,     // שניות בין שורות מכשולים בהתחלה
  gapTimeHard: 0.78,
  minGap: 9,
  coinValue: 10,
  hitLane: 0.55,         // סבילות רוחבית להתנגשות (ביחידות מסלול)
  crashDelay: 0.9,
};

// מידות אנכיות של מכשולים (y תחתון, y עליון)
const OBST = {
  low: { y0: 0, y1: 0.85, depth: 0.5 },
  high: { y0: 1.1, y1: 2.6, depth: 0.35 },
  block: { y0: 0, y1: 2.9, depth: 1.2 },
};

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export class Game {
  constructor(canvas, { onHud, onGameOver } = {}) {
    this.canvas = canvas;
    this.r = createRenderer(canvas);
    this.onHud = onHud || (() => {});
    this.onGameOver = onGameOver || (() => {});
    this.mode = 'menu'; // menu | play | crash | over
    this.paused = false;
    this.time = 0;
    this.distance = 0;
    this.obstacles = [];
    this.coins = [];
    this.coinPool = [];
    this.particles = [];
    this.player = null;
    this.last = performance.now();
    this._frame = this._frame.bind(this);
    window.addEventListener('resize', () => this.r.resize());
    requestAnimationFrame(this._frame);
  }

  start(charId) {
    const ch = CHARACTERS[charId] || CHARACTERS.hikari;
    this.mode = 'play';
    this.paused = false;
    this.distance = 0;
    this.speed = CONFIG.startSpeed;
    this.coinCount = 0;
    this.shake = 0;
    this.flash = 0;
    for (const c of this.coins) this.coinPool.push(c);
    this.coins = [];
    this.obstacles = [];
    this.particles = [];
    this.nextRowZ = CONFIG.firstRowZ;
    this.player = {
      char: charId, stats: ch, lane: 0, x: 0, y: 0, vy: 0,
      grounded: true, slideT: 0, queuedSlide: false, pose: 'run', tilt: 0,
    };
    this._lastHud = '';
    this._emitHud();
  }

  toMenu() {
    this.mode = 'menu';
    this.player = null;
    this.obstacles = [];
    for (const c of this.coins) this.coinPool.push(c);
    this.coins = [];
    this.particles = [];
    this.paused = false;
  }

  pause() { if (this.mode === 'play') this.paused = true; }
  resume() { this.paused = false; this.last = performance.now(); }

  get score() { return Math.floor(this.distance) + this.coinCount * CONFIG.coinValue; }

  // פעולות שחקן: left | right | jump | slide
  action(a) {
    const p = this.player;
    if (this.mode !== 'play' || this.paused || !p) return;
    if (a === 'left') p.lane = Math.max(-1, p.lane - 1);
    else if (a === 'right') p.lane = Math.min(1, p.lane + 1);
    else if (a === 'jump') {
      if (p.grounded) {
        p.vy = CONFIG.jumpV * p.stats.jump;
        p.grounded = false;
        p.slideT = 0;
        p.queuedSlide = false;
      }
    } else if (a === 'slide') {
      if (p.grounded) p.slideT = CONFIG.slideTime;
      else { p.vy = Math.min(p.vy, CONFIG.fastFallV); p.queuedSlide = true; }
    }
  }

  _frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.paused) this._update(dt);
    this.r.render({
      distance: this.distance,
      time: this.time,
      obstacles: this.obstacles,
      coins: this.coins,
      player: this.player,
      particles: this.particles,
      shake: this.shake || 0,
      flash: this.flash || 0,
      speedRatio: this.mode === 'play' ? (this.speed - CONFIG.startSpeed) / (CONFIG.maxSpeed - CONFIG.startSpeed) : 0,
    });
    requestAnimationFrame(this._frame);
  }

  _update(dt) {
    this.time += dt;
    if (this.mode === 'menu' || this.mode === 'over') {
      this.distance += dt * 6; // רקע מתגלגל בתפריטים
      return;
    }
    if (this.mode === 'crash') {
      this.crashT -= dt;
      this.shake = Math.max(0, this.shake - dt * 2);
      this.flash = Math.max(0, this.flash - dt * 2);
      this._updateParticles(dt);
      if (this.crashT <= 0) {
        this.mode = 'over';
        this.shake = 0;
        this.onGameOver({ score: this.score, distance: Math.floor(this.distance), coins: this.coinCount, character: this.player.char });
      }
      return;
    }

    // ---- משחק ----
    this.speed = Math.min(CONFIG.maxSpeed, this.speed + CONFIG.accel * dt);
    this.distance += this.speed * dt;
    const p = this.player;

    // תנועה רוחבית
    const dx = p.lane - p.x;
    const step = CONFIG.laneSpeed * dt;
    p.x = Math.abs(dx) <= step ? p.lane : p.x + Math.sign(dx) * step;
    p.tilt = -dx * 0.25;

    // קפיצה וכוח משיכה
    if (!p.grounded) {
      p.vy -= CONFIG.gravity * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0; p.vy = 0; p.grounded = true;
        if (p.queuedSlide) { p.slideT = CONFIG.slideTime; p.queuedSlide = false; }
      }
    }
    if (p.slideT > 0) {
      p.slideT -= dt;
      if (Math.random() < 0.6) this._particle(p.x + rand(-0.2, 0.2), 0.05, rand(-0.5, 0.3), 0.12, '#e8d6ff', 0.35);
    }
    p.pose = !p.grounded ? 'jump' : p.slideT > 0 ? 'slide' : 'run';

    this._spawn();
    this._collide();
    this._cleanup();
    this._updateParticles(dt);
    this._emitHud();
  }

  _spawn() {
    while (this.nextRowZ < this.distance + CONFIG.spawnAhead) {
      this._spawnRow(this.nextRowZ);
      const diff = (this.speed - CONFIG.startSpeed) / (CONFIG.maxSpeed - CONFIG.startSpeed);
      const gapT = CONFIG.gapTimeEasy + (CONFIG.gapTimeHard - CONFIG.gapTimeEasy) * diff;
      this.nextRowZ += Math.max(CONFIG.minGap, this.speed * gapT * rand(0.85, 1.3));
    }
  }

  _spawnRow(z) {
    const diff = (this.speed - CONFIG.startSpeed) / (CONFIG.maxSpeed - CONFIG.startSpeed);
    const lanes = [-1, 0, 1].sort(() => Math.random() - 0.5);
    const n = Math.random() < 0.3 + 0.4 * diff ? 2 : 1; // תמיד נשאר מסלול פנוי
    const used = lanes.slice(0, n);
    const free = lanes.slice(n);
    for (const lane of used) {
      const r = Math.random();
      const type = r < 0.4 ? 'block' : r < 0.7 ? 'low' : 'high';
      this.obstacles.push({ lane, z, type });
      // קשת מטבעות מעל מחסום נמוך
      if (type === 'low' && Math.random() < 0.45) {
        for (let i = -2; i <= 2; i++) {
          const o = i * 1.3;
          this._coin(lane, z + o, 0.5 + 1.5 * (1 - (o / 3.2) ** 2));
        }
      }
    }
    // שורת מטבעות במסלול פנוי
    if (Math.random() < 0.65) {
      const lane = pick(free);
      const count = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) this._coin(lane, z - 3 - i * 1.7, 0.1);
    }
  }

  _coin(lane, z, y) {
    const c = this.coinPool.pop() || {};
    c.lane = lane; c.z = z; c.y = y; c.taken = false;
    this.coins.push(c);
  }

  _collide() {
    const p = this.player;
    const top = p.y + (p.slideT > 0 ? 0.8 : 1.7);
    for (const o of this.obstacles) {
      const d = OBST[o.type];
      if (Math.abs(o.z - this.distance) > d.depth / 2 + 0.3) continue;
      if (Math.abs(o.lane - p.x) > CONFIG.hitLane) continue;
      if (p.y < d.y1 && top > d.y0) { this._crash(); return; }
    }
    const pr = p.stats.pickup;
    for (const c of this.coins) {
      if (c.taken) continue;
      if (Math.abs(c.z - this.distance) > 0.9 * pr) continue;
      if (Math.abs(c.lane - p.x) > 0.5 * pr) continue;
      if (Math.abs(c.y + 0.45 - (p.y + 0.9)) > 1.3 * pr) continue;
      c.taken = true;
      this.coinCount++;
      for (let i = 0; i < 5; i++) this._particle(c.lane + rand(-0.2, 0.2), c.y + 0.5 + rand(-0.2, 0.3), c.z - this.distance, 0.08, '#ffe27a', 0.4);
    }
  }

  _crash() {
    this.mode = 'crash';
    this.crashT = CONFIG.crashDelay;
    this.shake = 1;
    this.flash = 0.7;
    this.player.pose = 'crash';
    for (let i = 0; i < 14; i++) this._particle(this.player.x + rand(-0.4, 0.4), rand(0.3, 1.6), rand(-0.2, 0.6), 0.12, pick(['#fff', '#ffd23f', '#ff8fc8', '#7ef3ff']), 0.7);
  }

  _cleanup() {
    const minZ = this.distance - 5;
    if (this.obstacles.length && this.obstacles[0].z < minZ) this.obstacles = this.obstacles.filter((o) => o.z >= minZ);
    let w = 0;
    for (const c of this.coins) {
      if (c.z >= minZ && !(c.taken && c.z < this.distance)) this.coins[w++] = c;
      else this.coinPool.push(c);
    }
    this.coins.length = w;
  }

  _particle(x, y, z, r, color, life) {
    if (this.particles.length > 120) return;
    this.particles.push({ x, y, z, r, color, life, max: life, vy: rand(0.5, 2.5), vx: rand(-0.6, 0.6) });
  }

  _updateParticles(dt) {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.y += pt.vy * dt;
      pt.x += pt.vx * dt;
      pt.z -= dt * 2;
    }
    if (this.particles.length) this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  _emitHud() {
    const s = `${this.score}|${Math.floor(this.distance)}|${this.coinCount}`;
    if (s === this._lastHud) return;
    this._lastHud = s;
    this.onHud({ score: this.score, distance: Math.floor(this.distance), coins: this.coinCount });
  }
}

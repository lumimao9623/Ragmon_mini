// ============================================================
// RAGMON MERGE DROP - game.js
// Poring-themed merge drop game
// ============================================================

// ---- SFX ENGINE (Web Audio API) ----
const SFX = {
  ctx: null,
  enabled: true,

  setEnabled(v) {
    this.enabled = !!v;
  },

  _getCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  drop() {
    const c = this._getCtx(); if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.connect(g); g.connect(c.destination);
    o.type = 'sine';
    o.frequency.setValueAtTime(600, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(300, c.currentTime + 0.1);
    g.gain.setValueAtTime(0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15);
    o.start(c.currentTime);
    o.stop(c.currentTime + 0.15);
  },

  merge(level) {
    const c = this._getCtx(); if (!c) return;
    const baseFreq = 400 + level * 60;
    const o1 = c.createOscillator();
    const g1 = c.createGain();
    o1.connect(g1); g1.connect(c.destination);
    o1.type = 'sine';
    o1.frequency.setValueAtTime(baseFreq, c.currentTime);
    o1.frequency.setValueAtTime(baseFreq * 1.4, c.currentTime + 0.05);
    g1.gain.setValueAtTime(0.1, c.currentTime);
    g1.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.2);
    o1.start(c.currentTime);
    o1.stop(c.currentTime + 0.2);
    // harmonic
    const o2 = c.createOscillator();
    const g2 = c.createGain();
    o2.connect(g2); g2.connect(c.destination);
    o2.type = 'sine';
    o2.frequency.setValueAtTime(baseFreq * 2, c.currentTime + 0.03);
    g2.gain.setValueAtTime(0.05, c.currentTime + 0.03);
    g2.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.18);
    o2.start(c.currentTime + 0.03);
    o2.stop(c.currentTime + 0.18);
  },

  combo(level) {
    const c = this._getCtx(); if (!c) return;
    // Quick ascending arpeggio that climbs with combo level
    const tier = Math.min(level, 6);
    const base = 500 + tier * 80;
    const steps = Math.min(2 + tier, 5);
    for (let i = 0; i < steps; i++) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.connect(g); g.connect(c.destination);
      o.type = 'square';
      const t = c.currentTime + i * 0.04;
      o.frequency.setValueAtTime(base * Math.pow(1.18, i), t);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.start(t);
      o.stop(t + 0.1);
    }
  },

  newBest() {
    const c = this._getCtx(); if (!c) return;
    // Triumphant chord: C-E-G-C arpeggio with sparkle
    const notes = [523, 659, 784, 1046];
    notes.forEach((freq, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.connect(g); g.connect(c.destination);
      o.type = 'triangle';
      const t = c.currentTime + i * 0.06;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      o.start(t);
      o.stop(t + 0.45);
    });
  },

  gameOver() {
    const c = this._getCtx(); if (!c) return;
    const notes = [440, 370, 330, 262];
    notes.forEach((freq, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.connect(g); g.connect(c.destination);
      o.type = 'triangle';
      const t = c.currentTime + i * 0.2;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.start(t);
      o.stop(t + 0.3);
    });
  },

  bomb() {
    const c = this._getCtx(); if (!c) return;
    const bufSize = c.sampleRate * 0.25;
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2);
    const src = c.createBufferSource();
    const g = c.createGain();
    src.buffer = buf;
    src.connect(g); g.connect(c.destination);
    g.gain.setValueAtTime(0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.25);
    src.start(c.currentTime);
  },
};

// ---- EXTERNAL COMMUNICATION (postMessage to host page) ----
const Comm = {
  SOURCE: 'ragmon-merge',

  send(type, data = {}) {
    const payload = { source: this.SOURCE, type, ts: Date.now(), ...data };
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*');
      }
      if (window.opener) {
        window.opener.postMessage(payload, '*');
      }
    } catch (e) { /* cross-origin or no host — ignore */ }
  },
};

// ---- CHARACTER DATA (Poring family) ----
// drawRadius: visual size, radius: collision (slightly smaller)
const CHARACTER_DATA = [
  { id: 0, name: 'PORING',      drawRadius: 28, radius: 23, color: '#ff88aa', eyeColor: '#333', score: 1  },
  { id: 1, name: 'DROPS',       drawRadius: 34, radius: 28, color: '#ffaa55', eyeColor: '#553', score: 3  },
  { id: 2, name: 'POPORING',    drawRadius: 41, radius: 34, color: '#66dd88', eyeColor: '#343', score: 6  },
  { id: 3, name: 'MARIN',       drawRadius: 49, radius: 40, color: '#66bbee', eyeColor: '#335', score: 10 },
  { id: 4, name: 'GHOSTRING',   drawRadius: 57, radius: 47, color: '#ddddee', eyeColor: '#669', score: 15 },
  { id: 5, name: 'METALING',    drawRadius: 66, radius: 54, color: '#aabbcc', eyeColor: '#445', score: 21 },
  { id: 6, name: 'ANGELING',    drawRadius: 75, radius: 62, color: '#ffeedd', eyeColor: '#558', score: 28 },
  { id: 7, name: 'DEVILING',    drawRadius: 85, radius: 70, color: '#9966cc', eyeColor: '#c33', score: 36 },
  { id: 8, name: 'MASTERING',   drawRadius: 96, radius: 79, color: '#ffcc44', eyeColor: '#653', score: 45 },
  { id: 9, name: 'KING PORING', drawRadius: 108, radius: 89, color: '#ff6699', eyeColor: '#333', score: 55 },
];

// Particle colors per character
const PARTICLE_COLORS = [
  '#ffaacc', '#ffcc88', '#88eebb', '#88ddff', '#eeeeff',
  '#ccddee', '#ffeecc', '#bb88dd', '#ffdd77', '#ff88bb',
];

// External images (loaded later, optional)
CHARACTER_DATA.forEach(c => { c.img = null; });

// ---- IMAGE LOADER ----
const ImageLoader = {
  loaded: 0,
  total: CHARACTER_DATA.length,
  onComplete: null,

  loadAll(callback) {
    this.onComplete = callback;
    this.loaded = 0;
    CHARACTER_DATA.forEach((char, i) => {
      const img = new Image();
      img.onload = () => {
        char.img = img;
        this.loaded++;
        if (this.loaded === this.total && this.onComplete) this.onComplete();
      };
      img.onerror = () => {
        // No image file — use pixel art fallback
        this.loaded++;
        if (this.loaded === this.total && this.onComplete) this.onComplete();
      };
      img.src = `char_${i}.png`;
    });
  }
};

// ---- SAVE DATA ----
const SaveData = {
  data: { bestScore: 0, soundEnabled: true },
  load() {
    try {
      const saved = JSON.parse(localStorage.getItem('ragmonMergeSave') || '{}');
      Object.assign(this.data, saved);
    } catch (e) {}
  },
  save() {
    try { localStorage.setItem('ragmonMergeSave', JSON.stringify(this.data)); } catch (e) {}
  },
};

// ---- PIXEL ART PORING RENDERER ----
const PixelArt = {
  drawCharacter(ctx, x, y, char, scale = 1, alpha = 1, angle = 0) {
    this.drawCharacterR(ctx, x, y, char, char.drawRadius * scale, alpha, angle);
  },

  drawCharacterR(ctx, x, y, char, r, alpha = 1, angle = 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);

    if (char.img) {
      // Use external image with circular clip
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(char.img, -r, -r, r * 2, r * 2);
    } else {
      // Pixel art Poring fallback
      this._drawPoring(ctx, char, r);
    }
    ctx.restore();
  },

  _drawPoring(ctx, char, r) {
    // Body - jelly blob shape
    const bodyColor = char.color;
    const highlight = this._lighten(bodyColor, 0.35);
    const shadow = this._darken(bodyColor, 0.2);

    // Main body (slightly squished circle)
    ctx.beginPath();
    ctx.ellipse(0, r * 0.05, r, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fillStyle = bodyColor;
    ctx.fill();

    // Body highlight (top-left)
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 0.2, r * 0.55, r * 0.45, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = highlight;
    ctx.globalAlpha *= 0.4;
    ctx.fill();
    ctx.globalAlpha /= 0.4;

    // Shiny spot
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.15, r * 0.12, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.globalAlpha *= 0.7;
    ctx.fill();
    ctx.globalAlpha /= 0.7;

    // Shadow bottom
    ctx.beginPath();
    ctx.ellipse(0, r * 0.5, r * 0.7, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = shadow;
    ctx.globalAlpha *= 0.25;
    ctx.fill();
    ctx.globalAlpha /= 0.25;

    // Eyes
    const eyeSize = Math.max(2, r * 0.12);
    const eyeY = -r * 0.08;
    const eyeSpacing = r * 0.28;

    // Left eye
    ctx.fillStyle = char.eyeColor;
    ctx.beginPath();
    ctx.ellipse(-eyeSpacing, eyeY, eyeSize, eyeSize * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Right eye
    ctx.beginPath();
    ctx.ellipse(eyeSpacing, eyeY, eyeSize, eyeSize * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye shine
    ctx.fillStyle = '#fff';
    const shineSize = eyeSize * 0.5;
    ctx.fillRect(-eyeSpacing - shineSize, eyeY - shineSize * 1.2, shineSize, shineSize);
    ctx.fillRect(eyeSpacing - shineSize, eyeY - shineSize * 1.2, shineSize, shineSize);

    // Mouth (small smile)
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.22, r * 0.12, 0.1, Math.PI - 0.1);
    ctx.strokeStyle = char.eyeColor;
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.stroke();

    // Special decorations per character
    this._drawDecoration(ctx, char, r);
  },

  _drawDecoration(ctx, char, r) {
    switch (char.id) {
      case 4: // Ghostring - transparency effect
        ctx.globalAlpha *= 0.3;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.7, r * 0.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.globalAlpha /= 0.3;
        break;
      case 6: // Angeling - halo
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.85, r * 0.4, r * 0.12, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffdd44';
        ctx.lineWidth = Math.max(1.5, r * 0.04);
        ctx.stroke();
        break;
      case 7: // Deviling - horns
        ctx.fillStyle = '#6633aa';
        // Left horn
        ctx.beginPath();
        ctx.moveTo(-r * 0.35, -r * 0.65);
        ctx.lineTo(-r * 0.5, -r * 1.0);
        ctx.lineTo(-r * 0.15, -r * 0.65);
        ctx.fill();
        // Right horn
        ctx.beginPath();
        ctx.moveTo(r * 0.35, -r * 0.65);
        ctx.lineTo(r * 0.5, -r * 1.0);
        ctx.lineTo(r * 0.15, -r * 0.65);
        ctx.fill();
        break;
      case 8: // Mastering - crown
        ctx.fillStyle = '#ffaa00';
        ctx.beginPath();
        ctx.moveTo(-r * 0.35, -r * 0.7);
        ctx.lineTo(-r * 0.4, -r * 1.05);
        ctx.lineTo(-r * 0.15, -r * 0.85);
        ctx.lineTo(0, -r * 1.1);
        ctx.lineTo(r * 0.15, -r * 0.85);
        ctx.lineTo(r * 0.4, -r * 1.05);
        ctx.lineTo(r * 0.35, -r * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#cc8800';
        ctx.lineWidth = Math.max(1, r * 0.03);
        ctx.stroke();
        break;
      case 9: // King Poring - crown + sparkle
        ctx.fillStyle = '#ff4477';
        ctx.beginPath();
        ctx.moveTo(-r * 0.4, -r * 0.7);
        ctx.lineTo(-r * 0.45, -r * 1.1);
        ctx.lineTo(-r * 0.15, -r * 0.9);
        ctx.lineTo(0, -r * 1.15);
        ctx.lineTo(r * 0.15, -r * 0.9);
        ctx.lineTo(r * 0.45, -r * 1.1);
        ctx.lineTo(r * 0.4, -r * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#cc2255';
        ctx.lineWidth = Math.max(1, r * 0.03);
        ctx.stroke();
        // Gem on crown
        ctx.fillStyle = '#ff3366';
        ctx.beginPath();
        ctx.arc(0, -r * 0.95, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        break;
    }
  },

  _lighten(hex, amount) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const nr = Math.min(255, r + (255 - r) * amount);
    const ng = Math.min(255, g + (255 - g) * amount);
    const nb = Math.min(255, b + (255 - b) * amount);
    return `rgb(${nr|0},${ng|0},${nb|0})`;
  },

  _darken(hex, amount) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgb(${(r * (1 - amount))|0},${(g * (1 - amount))|0},${(b * (1 - amount))|0})`;
  },

  drawParticle(ctx, particle) {
    ctx.save();
    ctx.globalAlpha = particle.alpha;
    ctx.fillStyle = particle.color;
    const s = particle.size;
    ctx.fillRect(Math.round(particle.x - s / 2), Math.round(particle.y - s / 2), s, s);
    ctx.restore();
  }
};

// ---- PHYSICS BALL ----
class Ball {
  constructor(x, y, charIndex) {
    this.x = x;
    this.y = y;
    this.charIndex = charIndex;
    this.char = CHARACTER_DATA[charIndex];
    this.radius = this.char.radius;
    this.drawR = this.char.drawRadius;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.merging = false;
    this.dropTimer = 10;
    this.alpha = 1;
    this.spawnScale = 0.3;
    this.spawning = true;
    this.angle = 0;
    const spinDir = Math.random() < 0.5 ? 1 : -1;
    this.angularVel = spinDir * (2.5 + Math.random() * 2.0);
    this.overlineTimer = 0;
  }

  update(dt, others, walls) {
    if (this.spawning) {
      this.spawnScale += 0.12;
      if (this.spawnScale >= 1) { this.spawnScale = 1; this.spawning = false; }
    }
    if (this.dropTimer > 0) { this.dropTimer--; return; }

    const GRAVITY = 980;
    const BOUNCE = 0.15;
    const FRICTION = 0.75;
    const WALL_DAMP = 0.20;

    this.vy += GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Wall collisions
    if (this.x - this.radius < walls.left) {
      this.x = walls.left + this.radius;
      this.vx = Math.abs(this.vx) * WALL_DAMP;
    }
    if (this.x + this.radius > walls.right) {
      this.x = walls.right - this.radius;
      this.vx = -Math.abs(this.vx) * WALL_DAMP;
    }
    // Floor collision
    if (this.y + this.radius > walls.bottom) {
      this.y = walls.bottom - this.radius;
      if (Math.abs(this.vy) > 60) {
        this.vy = -Math.abs(this.vy) * BOUNCE;
      } else {
        this.vy = 0;
        this.vx *= 0.5;
      }
      this.vx *= FRICTION;
      this.angularVel *= 0.70;
      this.grounded = true;
    }

    // Rotation
    this.angle += this.angularVel * dt;
    this.angularVel *= this.grounded ? 0.88 : 0.992;
    if (Math.abs(this.angularVel) < 0.01) this.angularVel = 0;

    // Ball-ball collision
    for (const other of others) {
      if (other === this || other.merging) continue;
      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minD = this.radius + other.radius;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        const pen = (minD - dist) * 0.5;

        this.x -= nx * pen;
        this.y -= ny * pen;
        other.x += nx * pen;
        other.y += ny * pen;

        const dvx = this.vx - other.vx;
        const dvy = this.vy - other.vy;
        const dot = dvx * nx + dvy * ny;
        if (dot > 0) {
          const imp = dot * (1 + BOUNCE);
          this.vx -= imp * 0.5 * nx;
          this.vy -= imp * 0.5 * ny;
          other.vx += imp * 0.5 * nx;
          other.vy += imp * 0.5 * ny;
        }
      }
    }
  }

  draw(ctx) {
    const r = this.spawning ? this.drawR * this.spawnScale : this.drawR;
    PixelArt.drawCharacterR(ctx, this.x, this.y, this.char, r, this.alpha, this.angle);

    // Danger outline if the ball has been over the danger line for >0.5s
    if (this.overlineTimer > 30 && !this.merging && !this.spawning) {
      const intensity = Math.min(1, (this.overlineTimer - 30) / 60);
      const pulse = 0.55 + 0.45 * Math.sin(performance.now() * 0.018);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 60, 90, ${0.35 + intensity * 0.5 * pulse})`;
      ctx.lineWidth = 2 + intensity * 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// ---- PARTICLE ----
class Particle {
  constructor(x, y, color) {
    this.x = x; this.y = y; this.color = color;
    const angle = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 180;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed - 120;
    this.size = 3 + Math.floor(Math.random() * 5);
    this.alpha = 1;
    this.life = 0.6 + Math.random() * 0.4;
    this.maxLife = this.life;
  }
  update(dt) {
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.vy += 250 * dt; this.life -= dt;
    this.alpha = Math.max(0, this.life / this.maxLife);
  }
  get dead() { return this.life <= 0; }
}

// ---- POP TEXT ----
class PopText {
  constructor(x, y, text = 'POP!', color = '#ffaa55') {
    this.x = x; this.y = y; this.text = text; this.color = color;
    this.alpha = 1; this.vy = -90; this.life = 1.0;
  }
  update(dt) {
    this.y += this.vy * dt; this.vy *= 0.95;
    this.life -= dt; this.alpha = Math.max(0, this.life);
  }
  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.font = '11px "Press Start 2P"';
    ctx.fillStyle = this.color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    ctx.strokeText(this.text, this.x, this.y);
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
  get dead() { return this.life <= 0; }
}

// ---- BANNER (large center text, e.g. NEW BEST!) ----
class Banner {
  constructor(text, color = '#ff4477') {
    this.text = text;
    this.color = color;
    this.maxLife = 1.8;
    this.life = this.maxLife;
    this.scale = 0;
  }
  update(dt) {
    this.life -= dt;
    const t = (this.maxLife - this.life) / this.maxLife;
    if (t < 0.18) this.scale = (t / 0.18) * 1.2;
    else if (t < 0.28) this.scale = 1.2 - (t - 0.18) * 2;
    else if (t < 0.82) this.scale = 1.0;
    else this.scale = 1.0 + (t - 0.82) * 0.8;
  }
  draw(ctx, W, H) {
    if (this.life <= 0) return;
    const alpha = this.life > 0.4 ? 1 : Math.max(0, this.life / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(W / 2, H / 2);
    ctx.scale(this.scale, this.scale);
    ctx.font = '20px "Press Start 2P"';
    ctx.fillStyle = this.color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(this.text, 0, 0);
    ctx.fillText(this.text, 0, 0);
    ctx.restore();
  }
  get dead() { return this.life <= 0; }
}

// ---- GAME ENGINE ----
const Game = {
  canvas: null, ctx: null, nextCanvas: null, nextCtx: null,
  balls: [], particles: [], popTexts: [], banners: [],
  score: 0, dropX: 180, currentCharIndex: 0, nextCharIndex: 0,
  canDrop: true, mergeQueue: [],
  walls: { left: 8, right: 352, bottom: 472 },
  lastTime: 0, animFrame: null, gameOver: false,
  bombMode: false,
  bombCount: 1,
  changeNextCount: 3,
  highestMerged: 0,
  comboCount: 0,
  comboTimer: 0,
  COMBO_WINDOW: 1.8,
  passedBest: false,
  previousBest: 0,
  keys: { left: false, right: false },
  KEY_MOVE_SPEED: 280,

  init() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.nextCanvas = document.getElementById('nextCanvas');
    this.nextCtx = this.nextCanvas.getContext('2d');
    this.setupInput();
  },

  setupInput() {
    const c = this.canvas;
    c.addEventListener('mousemove', (e) => {
      const rect = c.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (c.width / rect.width);
      if (this.bombMode) return;
      if (!this.canDrop || this.gameOver) return;
      this.dropX = Math.round(mx);
      this.clampDropX();
    });
    c.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (!this.canDrop || this.gameOver) return;
      const rect = c.getBoundingClientRect();
      this.dropX = Math.round((e.touches[0].clientX - rect.left) * (c.width / rect.width));
      this.clampDropX();
    }, { passive: false });
    c.addEventListener('click', (e) => {
      if (!this.canDrop || this.gameOver) return;
      const rect = c.getBoundingClientRect();
      this.dropX = Math.round((e.clientX - rect.left) * (c.width / rect.width));
      this.clampDropX();
      this.drop();
    });
    c.addEventListener('touchend', (e) => {
      e.preventDefault();
      if (!this.canDrop || this.gameOver) return;
      this.drop();
    }, { passive: false });

    const isGameActive = () => document.getElementById('gameScreen')?.classList.contains('active');
    window.addEventListener('keydown', (e) => {
      if (!isGameActive() || this.gameOver || this.bombMode) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.keys.left = true;
        e.preventDefault();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.keys.right = true;
        e.preventDefault();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        if (this.canDrop) this.drop();
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
    });
  },

  clampDropX() {
    const r = CHARACTER_DATA[this.currentCharIndex].radius;
    this.dropX = Math.max(this.walls.left + r, Math.min(this.walls.right - r, this.dropX));
  },

  start() {
    this.balls = []; this.particles = []; this.popTexts = []; this.banners = [];
    this.score = 0; this.gameOver = false; this.canDrop = true;
    this.dropX = 180; this.mergeQueue = [];
    this.bombMode = false;
    this.bombCount = 1;
    this.changeNextCount = 3;
    this.highestMerged = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.passedBest = false;
    this.previousBest = SaveData.data.bestScore || 0;
    this.keys.left = false; this.keys.right = false;
    this.updateBoosterUI();
    this.currentCharIndex = this.randomLowChar();
    this.nextCharIndex = this.randomLowChar();
    this.updateScoreUI();
    this.drawNextPreview();
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
    this.lastTime = performance.now();
    Comm.send('gameStart', { previousBest: this.previousBest });
    this.loop(this.lastTime);
  },

  spawnCap() {
    // Highest character index that may drop. Higher tiers only emerge from merges.
    const h = this.highestMerged;
    if (h >= 5) return 3; // MARIN unlocks once METALING is achieved
    if (h >= 3) return 2; // POPORING unlocks once MARIN is achieved
    return 1;             // Start: only PORING + DROPS
  },

  randomLowChar() {
    // Suika-style progressive spawn: pool grows as the player merges higher tiers.
    // Lv4 (GHOSTRING) and above never spawn directly.
    const cap = this.spawnCap();
    const allWeights = [50, 30, 14, 6]; // Lv0..Lv3
    const weights = allWeights.slice(0, cap + 1);
    const total = weights.reduce((a, b) => a + b, 0);
    let rnd = Math.random() * total;
    for (let i = 0; i < weights.length; i++) {
      rnd -= weights[i];
      if (rnd <= 0) return i;
    }
    return 0;
  },

  drop() {
    const dropY = CHARACTER_DATA[this.currentCharIndex].drawRadius + 5;
    const ball = new Ball(this.dropX, dropY, this.currentCharIndex);
    SFX.drop();
    this.balls.push(ball);
    this.currentCharIndex = this.nextCharIndex;
    this.nextCharIndex = this.randomLowChar();
    this.canDrop = false;
    this.drawNextPreview();
    setTimeout(() => { this.canDrop = true; }, 550);
  },

  checkMerges() {
    if (this.mergeQueue.length > 0) return;
    for (let i = 0; i < this.balls.length; i++) {
      const a = this.balls[i];
      if (a.merging || a.dropTimer > 0 || a.spawning) continue;
      for (let j = i + 1; j < this.balls.length; j++) {
        const b = this.balls[j];
        if (b.merging || b.dropTimer > 0 || b.spawning) continue;
        if (a.charIndex !== b.charIndex) continue;
        if (a.charIndex >= CHARACTER_DATA.length - 1) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < a.drawR + b.drawR) {
          this.mergeQueue.push({ a, b });
          a.merging = true; b.merging = true;
          break; // a is now claimed; move to next outer ball
        }
      }
    }
  },

  processMerges() {
    if (this.mergeQueue.length === 0) return;
    const { a, b } = this.mergeQueue.shift();
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const newIndex = a.charIndex + 1;
    const newChar = CHARACTER_DATA[newIndex];
    if (newIndex > this.highestMerged) this.highestMerged = newIndex;

    const colors = [PARTICLE_COLORS[a.charIndex], PARTICLE_COLORS[newIndex], '#ffdd44', '#ffffff'];
    const count = 14 + newIndex * 3;
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(mx, my, colors[i % colors.length]));
    }
    this.popTexts.push(new PopText(mx, my - 15, 'POP!', '#ff88aa'));
    SFX.merge(newIndex);

    // Combo: chain merges within COMBO_WINDOW seconds
    if (this.comboTimer > 0) this.comboCount++;
    else this.comboCount = 1;
    this.comboTimer = this.COMBO_WINDOW;

    const basePts = newChar.score;
    const comboBonus = this.comboCount >= 2
      ? Math.max(1, Math.round(basePts * (this.comboCount - 1) * 0.5))
      : 0;
    const totalPts = basePts + comboBonus;
    this.score += totalPts;
    this.popTexts.push(new PopText(mx, my - 38, `+${totalPts}`, newChar.color));

    if (this.comboCount >= 2) {
      this.popTexts.push(new PopText(mx, my - 60, `COMBO x${this.comboCount}!`, '#ffaa22'));
      // Sparkle burst on combo
      const sparkColors = ['#ffdd44', '#ffaa22', '#ffffff', '#ffeebb'];
      for (let i = 0; i < 8 + this.comboCount * 2; i++) {
        this.particles.push(new Particle(mx, my, sparkColors[i % sparkColors.length]));
      }
      SFX.combo(this.comboCount);
    }

    // First-time pass of previous best within this run
    if (!this.passedBest && this.previousBest > 0 && this.score >= this.previousBest) {
      this.passedBest = true;
      this.banners.push(new Banner('NEW BEST!', '#ff4477'));
      const goldColors = ['#ffdd44', '#ffaa22', '#ff88aa', '#ffffff'];
      for (let i = 0; i < 36; i++) {
        this.particles.push(new Particle(mx, my, goldColors[i % goldColors.length]));
      }
      SFX.newBest();
      Comm.send('newBest', { score: this.score, previousBest: this.previousBest });
    }

    this.updateScoreUI();

    this.balls = this.balls.filter(ball => ball !== a && ball !== b);
    const merged = new Ball(mx, my, newIndex);
    merged.vy = -80;
    this.balls.push(merged);
  },

  checkGameOver() {
    for (const ball of this.balls) {
      if (ball.merging || ball.spawning || ball.dropTimer > 0) continue;
      if (ball.y - ball.radius < 15) {
        ball.overlineTimer = (ball.overlineTimer || 0) + 1;
        if (ball.overlineTimer > 90) {
          this.triggerGameOver(); return;
        }
      } else {
        ball.overlineTimer = 0;
      }
    }
  },

  triggerGameOver() {
    if (this.gameOver) return;
    this.gameOver = true; this.canDrop = false;
    SFX.gameOver();
    cancelAnimationFrame(this.animFrame);
    const isNewBest = this.score > (this.previousBest || 0);
    if (isNewBest) {
      SaveData.data.bestScore = this.score; SaveData.save();
    }
    Comm.send('gameOver', {
      score: this.score,
      bestScore: SaveData.data.bestScore,
      previousBest: this.previousBest,
      isNewBest,
      highestTier: this.highestMerged,
    });
    setTimeout(() => {
      document.getElementById('finalScore').textContent = this.score;
      document.getElementById('finalBest').textContent = SaveData.data.bestScore;
      const badge = document.getElementById('newBestBadge');
      if (badge) badge.style.display = isNewBest ? 'block' : 'none';
      // Draw sad poring on game over screen
      drawGameOverPoring();
      showScreen('gameOverScreen');
    }, 800);
  },

  loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;
    this.update(dt); this.render();
    this.animFrame = requestAnimationFrame((t) => this.loop(t));
  },

  update(dt) {
    if (this.canDrop && !this.gameOver && !this.bombMode && (this.keys.left || this.keys.right)) {
      const dir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      this.dropX += dir * this.KEY_MOVE_SPEED * dt;
      this.clampDropX();
    }
    for (const ball of this.balls) ball.update(dt, this.balls, this.walls);
    this.checkMerges(); this.processMerges();
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter(p => !p.dead);
    for (const t of this.popTexts) t.update(dt);
    this.popTexts = this.popTexts.filter(t => !t.dead);
    for (const b of this.banners) b.update(dt);
    this.banners = this.banners.filter(b => !b.dead);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.balls.length > 1) this.checkGameOver();
  },

  render() {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;

    // Background - bright sky gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#d4eef8');
    bgGrad.addColorStop(0.5, '#e8f4f8');
    bgGrad.addColorStop(1, '#fff5ee');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle grid pattern
    ctx.strokeStyle = 'rgba(170, 210, 230, 0.3)';
    ctx.lineWidth = 1;
    for (let gx = this.walls.left; gx <= this.walls.right; gx += 20) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, this.walls.bottom);
      ctx.stroke();
    }
    for (let gy = 0; gy <= this.walls.bottom; gy += 20) {
      ctx.beginPath();
      ctx.moveTo(this.walls.left, gy);
      ctx.lineTo(this.walls.right, gy);
      ctx.stroke();
    }

    // Wall panels
    ctx.fillStyle = 'rgba(200, 230, 245, 0.8)';
    ctx.fillRect(0, 0, this.walls.left, H);
    ctx.fillRect(this.walls.right, 0, W - this.walls.right, H);

    // Floor panel
    ctx.fillStyle = 'rgba(200, 230, 245, 0.6)';
    ctx.fillRect(0, this.walls.bottom, W, H - this.walls.bottom);

    // Wall borders - soft pink
    ctx.fillStyle = '#ffbbcc';
    ctx.fillRect(this.walls.left - 3, 0, 3, H);
    ctx.fillRect(this.walls.right, 0, 3, H);

    // Floor line
    ctx.fillStyle = '#ffbbcc';
    ctx.fillRect(this.walls.left, this.walls.bottom, this.walls.right - this.walls.left, 3);

    // Danger line — pulses harder when any ball lingers above it
    let maxOver = 0;
    for (const ball of this.balls) {
      if (ball.overlineTimer > maxOver) maxOver = ball.overlineTimer;
    }
    const dangerT = Math.min(1, maxOver / 90);
    const dangerPulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.014);
    const dlAlpha = 0.3 + dangerT * 0.55 * dangerPulse;
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = `rgba(255, ${100 - dangerT * 40}, 110, ${dlAlpha})`;
    ctx.lineWidth = 1 + dangerT * 1.8;
    ctx.beginPath();
    ctx.moveTo(this.walls.left, 15);
    ctx.lineTo(this.walls.right, 15);
    ctx.stroke();
    if (dangerT > 0.2) {
      // Soft red glow above the line when danger is high
      const grad = ctx.createLinearGradient(0, 0, 0, 60);
      grad.addColorStop(0, `rgba(255, 80, 110, ${0.18 * dangerT * dangerPulse})`);
      grad.addColorStop(1, 'rgba(255, 80, 110, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(this.walls.left, 0, this.walls.right - this.walls.left, 60);
    }
    ctx.restore();

    // Drop guide
    if (this.canDrop && !this.gameOver) {
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(255, 136, 170, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(this.dropX, 0);
      ctx.lineTo(this.dropX, this.walls.bottom);
      ctx.stroke();
      ctx.restore();
      const char = CHARACTER_DATA[this.currentCharIndex];
      PixelArt.drawCharacterR(ctx, this.dropX, char.drawRadius + 5, char, char.drawRadius, 0.35, 0);
    }

    for (const ball of this.balls) ball.draw(ctx);
    for (const p of this.particles) PixelArt.drawParticle(ctx, p);
    for (const t of this.popTexts) t.draw(ctx);
    for (const b of this.banners) b.draw(ctx, W, H);

    if (this.gameOver) {
      ctx.fillStyle = 'rgba(255, 200, 210, 0.15)';
      ctx.fillRect(0, 0, W, H);
    }
  },

  drawNextPreview() {
    const ctx = this.nextCtx;
    const W = this.nextCanvas.width, H = this.nextCanvas.height;
    ctx.clearRect(0, 0, W, H);
    // Light background
    ctx.fillStyle = '#f0f8ff';
    ctx.fillRect(0, 0, W, H);
    const char = CHARACTER_DATA[this.nextCharIndex];
    PixelArt.drawCharacterR(ctx, W / 2, H / 2, char, W * 0.46, 1, 0);
  },

  updateScoreUI() {
    document.getElementById('scoreDisplay').textContent = this.score;
    document.getElementById('bestDisplay').textContent = Math.max(this.score, SaveData.data.bestScore);
    Comm.send('scoreUpdate', {
      score: this.score,
      bestScore: Math.max(this.score, SaveData.data.bestScore),
      combo: this.comboCount,
      highestTier: this.highestMerged,
    });
  },

  toggleBombMode() {
    if (this.bombCount <= 0 || this.gameOver) return;
    this.bombMode = !this.bombMode;
    const btn = document.getElementById('bombBtn');
    const overlay = document.getElementById('bombOverlay');
    if (this.bombMode) {
      btn.classList.add('active');
      overlay.style.display = 'block';
      this.canDrop = false;
    } else {
      btn.classList.remove('active');
      overlay.style.display = 'none';
      this.canDrop = true;
    }
  },

  useBombAt(x, y) {
    const BOMB_RADIUS = 70;
    const removed = [];
    this.balls = this.balls.filter(ball => {
      const dx = ball.x - x;
      const dy = ball.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < BOMB_RADIUS + ball.radius) {
        removed.push(ball);
        return false;
      }
      return true;
    });

    if (removed.length === 0) {
      this.toggleBombMode();
      return;
    }

    const colors = ['#ff88aa', '#ffaa55', '#ffdd44', '#66dd88', '#ffffff'];
    for (let i = 0; i < 30; i++) {
      this.particles.push(new Particle(x, y, colors[i % colors.length]));
    }
    this.popTexts.push(new PopText(x, y - 10, 'BOOM!', '#ff6688'));
    SFX.bomb();

    this.bombCount--;
    this.bombMode = false;
    document.getElementById('bombBtn').classList.remove('active');
    document.getElementById('bombOverlay').style.display = 'none';
    this.canDrop = true;
    this.updateBoosterUI();
  },

  changeNext() {
    if (this.changeNextCount <= 0) return;
    this.changeNextCount--;
    this.nextCharIndex = this.randomLowChar();
    this.drawNextPreview();
    this.updateBoosterUI();
  },

  updateBoosterUI() {
    const bombBtn = document.getElementById('bombBtn');
    const changeBtn = document.getElementById('changeNextBtn');
    const bombCount = document.getElementById('bombCount');
    const changeCount = document.getElementById('changeNextCount');
    if (bombCount) bombCount.textContent = this.bombCount;
    if (changeCount) changeCount.textContent = this.changeNextCount;
    if (bombBtn) bombBtn.disabled = this.bombCount <= 0;
    if (changeBtn) changeBtn.disabled = this.changeNextCount <= 0;
  },

  resumeLoop() {
    if (this.gameOver) return;
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }
};

// ---- STAGE BAR ----
function buildStageBar() {
  const bar = document.getElementById('stageBar');
  bar.innerHTML = '';
  CHARACTER_DATA.forEach((char, i) => {
    if (i > 0) {
      const arrow = document.createElement('div');
      arrow.className = 'stage-arrow';
      arrow.textContent = '\u25B8';
      bar.appendChild(arrow);
    }
    const wrap = document.createElement('div');
    wrap.className = 'stage-icon';
    const sz = i === CHARACTER_DATA.length - 1 ? 30 : 24;
    const cnv = document.createElement('canvas');
    cnv.width = sz; cnv.height = sz;
    cnv.style.width = sz + 'px'; cnv.style.height = sz + 'px';
    const ctx = cnv.getContext('2d');
    ctx.fillStyle = '#f0f8ff';
    ctx.fillRect(0, 0, sz, sz);
    PixelArt.drawCharacterR(ctx, sz / 2, sz / 2, char, sz * 0.46, 1, 0);
    wrap.appendChild(cnv);
    bar.appendChild(wrap);
  });
}

function refreshStageBar() {
  const stageIcons = document.querySelectorAll('.stage-icon canvas');
  CHARACTER_DATA.forEach((char, i) => {
    if (!stageIcons[i]) return;
    const cnv = stageIcons[i];
    const ctx = cnv.getContext('2d');
    const sz = cnv.width;
    ctx.fillStyle = '#f0f8ff';
    ctx.fillRect(0, 0, sz, sz);
    PixelArt.drawCharacterR(ctx, sz / 2, sz / 2, char, sz * 0.46, 1, 0);
  });
}

// ---- TITLE PORING ----
function drawTitlePoring() {
  const container = document.getElementById('titlePoring');
  if (!container) return;
  const cnv = document.createElement('canvas');
  cnv.width = 80; cnv.height = 80;
  cnv.style.width = '80px'; cnv.style.height = '80px';
  const ctx = cnv.getContext('2d');
  PixelArt.drawCharacterR(ctx, 40, 42, CHARACTER_DATA[0], 36, 1, 0);
  container.appendChild(cnv);
}

// ---- GAME OVER PORING ----
function drawGameOverPoring() {
  const container = document.getElementById('gameoverPoring');
  if (!container) return;
  container.innerHTML = '';
  const cnv = document.createElement('canvas');
  cnv.width = 60; cnv.height = 60;
  cnv.style.width = '60px'; cnv.style.height = '60px';
  const ctx = cnv.getContext('2d');
  // Draw a sad poring
  const char = { ...CHARACTER_DATA[0] };
  PixelArt.drawCharacterR(ctx, 30, 32, char, 26, 1, 0.1);
  container.appendChild(cnv);
}

// ---- SOUND TOGGLE ICON ----
function drawSoundIcon(canvas, enabled) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const s = canvas.width;
  ctx.clearRect(0, 0, s, s);

  const cx = s * 0.34;
  const cy = s / 2;
  const u = s / 28; // unit scale relative to 28px reference

  // Speaker base (small square) + cone (trapezoid)
  ctx.fillStyle = '#556';
  ctx.fillRect(cx - 5 * u, cy - 3 * u, 4 * u, 6 * u);
  ctx.beginPath();
  ctx.moveTo(cx - 1 * u, cy - 6 * u);
  ctx.lineTo(cx + 4 * u, cy - 8 * u);
  ctx.lineTo(cx + 4 * u, cy + 8 * u);
  ctx.lineTo(cx - 1 * u, cy + 6 * u);
  ctx.closePath();
  ctx.fill();
  // Speaker highlight
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(cx - 5 * u, cy - 3 * u, 1.2 * u, 6 * u);

  if (enabled) {
    // Sound waves
    ctx.strokeStyle = '#ff88aa';
    ctx.lineWidth = 1.8 * u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx + 6 * u, cy, 4 * u, -0.6, 0.6);
    ctx.stroke();
    ctx.strokeStyle = '#66bbee';
    ctx.beginPath();
    ctx.arc(cx + 6 * u, cy, 7.5 * u, -0.7, 0.7);
    ctx.stroke();
  } else {
    // Red X
    ctx.strokeStyle = '#ff5566';
    ctx.lineWidth = 2.4 * u;
    ctx.lineCap = 'round';
    const xc = cx + 7 * u;
    ctx.beginPath();
    ctx.moveTo(xc - 3 * u, cy - 3 * u);
    ctx.lineTo(xc + 3 * u, cy + 3 * u);
    ctx.moveTo(xc + 3 * u, cy - 3 * u);
    ctx.lineTo(xc - 3 * u, cy + 3 * u);
    ctx.stroke();
  }
}

function refreshSoundIcons() {
  const enabled = SFX.enabled;
  ['iconSoundMain', 'iconSoundGame'].forEach(id => {
    drawSoundIcon(document.getElementById(id), enabled);
  });
  ['soundToggleMain', 'soundToggleGame'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.classList.toggle('off', !enabled);
      btn.setAttribute('aria-label', enabled ? 'Sound on' : 'Sound off');
    }
  });
}

function toggleSound() {
  SFX.setEnabled(!SFX.enabled);
  SaveData.data.soundEnabled = SFX.enabled;
  SaveData.save();
  refreshSoundIcons();
  // Tiny audible blip on enable so the user knows it worked
  if (SFX.enabled) SFX.drop();
}

// ---- PIXEL BOOSTER ICONS ----
function drawBoosterIcons() {
  // Change Next icon (circular arrows)
  const cc = document.getElementById('iconChange');
  if (cc) {
    const ctx = cc.getContext('2d');
    const s = 28;
    ctx.clearRect(0, 0, s, s);
    ctx.strokeStyle = '#ff88aa';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    // Top arc (clockwise arrow)
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, 9, -Math.PI * 0.8, Math.PI * 0.1);
    ctx.stroke();
    // Arrow head top
    ctx.fillStyle = '#ff88aa';
    ctx.beginPath();
    ctx.moveTo(20, 8);
    ctx.lineTo(23, 13);
    ctx.lineTo(17, 13);
    ctx.closePath();
    ctx.fill();
    // Bottom arc (counter-clockwise arrow)
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, 9, Math.PI * 0.2, Math.PI * 1.1);
    ctx.stroke();
    // Arrow head bottom
    ctx.beginPath();
    ctx.moveTo(8, 20);
    ctx.lineTo(5, 15);
    ctx.lineTo(11, 15);
    ctx.closePath();
    ctx.fill();
  }

  // Bomb icon
  const bc = document.getElementById('iconBomb');
  if (bc) {
    const ctx = bc.getContext('2d');
    const s = 28;
    ctx.clearRect(0, 0, s, s);
    // Bomb body
    ctx.fillStyle = '#556';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2 + 2, 9, 0, Math.PI * 2);
    ctx.fill();
    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(s / 2 - 3, s / 2 - 1, 4, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Fuse stem
    ctx.strokeStyle = '#886644';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s / 2 + 2, 7);
    ctx.lineTo(s / 2 + 5, 3);
    ctx.stroke();
    // Spark
    ctx.fillStyle = '#ffaa33';
    ctx.beginPath();
    ctx.arc(s / 2 + 5, 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffee77';
    ctx.beginPath();
    ctx.arc(s / 2 + 5, 3, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- SCREEN MANAGEMENT ----
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active'); s.style.display = 'none';
  });
  const target = document.getElementById(id);
  target.style.display = 'flex'; target.classList.add('active');
}

// ---- SCREEN SCALE ----
function fitScreen() {
  const BASE_W = 360;
  const BASE_H = 640;
  const scaleX = window.innerWidth / BASE_W;
  const scaleY = window.innerHeight / BASE_H;
  const scale = Math.min(scaleX, scaleY);

  document.querySelectorAll('.screen').forEach(s => {
    s.style.transform = `scale(${scale})`;
  });
}

// ---- INIT ----
window.addEventListener('DOMContentLoaded', () => {
  fitScreen();
  window.addEventListener('resize', fitScreen);

  SaveData.load();
  SFX.setEnabled(SaveData.data.soundEnabled !== false);
  document.getElementById('mainBestScore').textContent = SaveData.data.bestScore;
  showScreen('mainScreen');

  Game.init();
  buildStageBar();

  drawBoosterIcons();
  refreshSoundIcons();

  document.getElementById('soundToggleMain')?.addEventListener('click', toggleSound);
  document.getElementById('soundToggleGame')?.addEventListener('click', toggleSound);

  // Title screen poring
  const titleCnv = document.getElementById('titlePoring');
  if (titleCnv) {
    const tCtx = titleCnv.getContext('2d');
    PixelArt.drawCharacterR(tCtx, 40, 42, CHARACTER_DATA[0], 36, 1, 0);
  }

  // Load external images (optional, falls back to pixel art)
  ImageLoader.loadAll(() => {
    refreshStageBar();
  });

  // Navigation
  document.getElementById('playBtn').addEventListener('click', () => {
    showScreen('gameScreen');
    Game.start();
  });

  const quitOverlay = document.getElementById('quitConfirmOverlay');

  document.getElementById('backBtn').addEventListener('click', () => {
    if (Game.animFrame) {
      cancelAnimationFrame(Game.animFrame);
      Game.animFrame = null;
    }
    quitOverlay.style.display = 'flex';
  });

  document.getElementById('quitYesBtn').addEventListener('click', () => {
    quitOverlay.style.display = 'none';
    showScreen('mainScreen');
    document.getElementById('mainBestScore').textContent = SaveData.data.bestScore;
  });

  document.getElementById('quitNoBtn').addEventListener('click', () => {
    quitOverlay.style.display = 'none';
    Game.resumeLoop();
  });

  const helpOverlay = document.getElementById('helpOverlay');

  document.getElementById('helpBtn').addEventListener('click', () => {
    if (Game.animFrame) {
      cancelAnimationFrame(Game.animFrame);
      Game.animFrame = null;
    }
    helpOverlay.style.display = 'flex';
  });

  document.getElementById('helpCloseBtn').addEventListener('click', () => {
    helpOverlay.style.display = 'none';
    Game.resumeLoop();
  });

  document.getElementById('retryBtn').addEventListener('click', () => {
    showScreen('gameScreen');
    Game.start();
  });

  document.getElementById('homeBtn').addEventListener('click', () => {
    showScreen('mainScreen');
    document.getElementById('mainBestScore').textContent = SaveData.data.bestScore;
  });

  // Boosters
  document.getElementById('bombBtn').addEventListener('click', () => Game.toggleBombMode());
  document.getElementById('changeNextBtn').addEventListener('click', () => Game.changeNext());

  // Bomb overlay
  document.getElementById('bombOverlay').addEventListener('click', (e) => {
    const canvas = document.getElementById('gameCanvas');
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    Game.useBombAt(x, y);
  });

  document.getElementById('bombOverlay').addEventListener('touchend', (e) => {
    e.preventDefault();
    const canvas = document.getElementById('gameCanvas');
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const touch = e.changedTouches[0];
    const x = (touch.clientX - rect.left) * scaleX;
    const y = (touch.clientY - rect.top) * scaleY;
    Game.useBombAt(x, y);
  }, { passive: false });
});

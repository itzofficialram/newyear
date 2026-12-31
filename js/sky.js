/* ═══════════════════════════════════════════════════════════
   THE SKY — fireworks for the hero and wish lanterns for later
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const PALETTES = {
    gold: ['#ffe8b3', '#ffd27d', '#fff4d9', '#f4b860'],
    rose: ['#ffc2d2', '#ff96b0', '#ffe0e7', '#ffb38a'],
    lilac: ['#e0c4ff', '#bb98ff', '#f5dcff', '#ffd1e6'],
    champagne: ['#fff3dc', '#ffe3b5', '#ffd9df', '#ffeec9'],
    ice: ['#c8e4ff', '#fff3dc', '#e6d4ff', '#ffd6e2'],
    mix: ['#ffe2a8', '#ffb3c4', '#fff2de', '#f6c26e', '#ff96b0']
  };

  /* ─────────────────────────────────────────────────────────
     FIREWORKS
     ───────────────────────────────────────────────────────── */
  class Fireworks {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.hero = canvas.closest('.hero') || canvas.parentElement;
      this.particles = [];
      this.rockets = [];
      this.flashes = [];
      this.w = 1;
      this.h = 1;
      this.dpr = 1;
      this.raf = null;
      this.running = false;
      this.visible = true;
      this.last = 0;
      this.nextLaunch = 0;
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.isMobile = window.matchMedia('(max-width: 720px)').matches;
      this.loop = this.loop.bind(this);
      this.resize = this.resize.bind(this);

      this.resize();
      window.addEventListener('resize', this.resize);
      if ('ResizeObserver' in window) {
        new ResizeObserver(this.resize).observe(this.hero);
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            this.visible = entry.isIntersecting;
            this.sync();
          });
        }, { threshold: 0.02 }).observe(this.hero);
      }
      document.addEventListener('visibilitychange', () => this.sync());
    }

    resize() {
      const rect = this.hero.getBoundingClientRect();
      this.w = Math.max(1, rect.width);
      this.h = Math.max(1, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.isMobile = this.w < 720;
      this.clear();
    }

    clear() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.restore();
    }

    sync() {
      if (this.visible && !document.hidden && !this.reduced) {
        this.start();
      } else {
        this.stop();
      }
    }

    start() {
      if (this.running || this.reduced) return;
      this.running = true;
      this.last = performance.now();
      if (!this.nextLaunch) this.nextLaunch = this.last + 900;
      this.raf = requestAnimationFrame(this.loop);
    }

    stop() {
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = null;
    }

    loop(now) {
      if (!this.running) return;
      let dt = (now - this.last) / 1000;
      this.last = now;
      if (dt > 0.05) dt = 0.05;
      if (dt <= 0) dt = 0.016;

      if (now >= this.nextLaunch) {
        if (this.rockets.length < 2 && this.particles.length < 820) this.spawnRocket();
        this.nextLaunch = now + rand(this.isMobile ? 1500 : 1050, this.isMobile ? 2900 : 2200);
      }

      this.update(dt);
      this.draw(dt, now);
      this.raf = requestAnimationFrame(this.loop);
    }

    /* — rockets — */
    spawnRocket(fromX, targetY) {
      if (this.reduced) return;
      const x = fromX == null ? rand(this.w * 0.12, this.w * 0.88) : fromX;
      const y = this.h + 10;
      const ty = targetY == null ? rand(this.h * 0.14, this.h * 0.46) : clamp(targetY, this.h * 0.1, this.h * 0.62);
      const dur = rand(0.85, 1.2);
      const gravity = 190;
      const vx = rand(-38, 38);
      const vy = (ty - y - 0.5 * gravity * dur * dur) / dur;
      const types = ['peony', 'peony', 'peony', 'ring', 'willow', 'peony', 'heart'];
      const palettes = ['gold', 'rose', 'champagne', 'lilac', 'mix', 'gold', 'rose'];
      this.rockets.push({
        x, y, px: x, py: y, vx, vy, gravity,
        elapsed: 0, dur,
        color: pick(PALETTES.gold),
        type: pick(types),
        palette: pick(palettes)
      });
    }

    /* — bursts — */
    burst(x, y, type, opts) {
      if (this.reduced) return;
      opts = opts || {};
      const sf = this.isMobile ? 0.76 : 1;
      const palName = opts.palette || pick(['gold', 'rose', 'champagne', 'lilac', 'mix']);
      const colors = Array.isArray(palName) ? palName : (PALETTES[palName] || PALETTES.gold);
      const paletteName = typeof palName === 'string' ? palName : 'gold';

      const add = (vx, vy, color, life, size, extra) => {
        extra = extra || {};
        this.particles.push({
          x: x + (extra.ox || 0), y: y + (extra.oy || 0), px: x + (extra.ox || 0), py: y + (extra.oy || 0),
          vx, vy, color, life, maxLife: life, size,
          friction: extra.friction || 0.952,
          gravity: extra.gravity == null ? 56 : extra.gravity,
          sparkle: !!extra.sparkle,
          phase: rand(0, TAU)
        });
      };

      if (type === 'willow') {
        const count = this.isMobile ? 42 : 68;
        const gold = PALETTES.gold.concat(PALETTES.champagne);
        for (let i = 0; i < count; i++) {
          const ang = rand(0, TAU);
          const sp = Math.sqrt(Math.random()) * rand(90, 255) * sf;
          add(Math.cos(ang) * sp, Math.sin(ang) * sp * 0.92 - 12, pick(gold), rand(1.75, 2.65), rand(1.3, 2.1), {
            friction: 0.966, gravity: 80, sparkle: Math.random() < 0.35
          });
        }
      } else if (type === 'ring') {
        const count = this.isMobile ? 36 : 58;
        const two = [pick(colors), pick(colors)];
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * TAU + rand(-0.022, 0.022);
          const sp = rand(165, 190) * sf;
          add(Math.cos(ang) * sp, Math.sin(ang) * sp, two[i % 2], rand(1.15, 1.6), rand(1.5, 2.2), {
            friction: 0.959, gravity: 42, sparkle: i % 5 === 0
          });
        }
        const inner = this.isMobile ? 18 : 30;
        for (let i = 0; i < inner; i++) {
          const ang = rand(0, TAU);
          const sp = Math.sqrt(Math.random()) * 72 * sf;
          add(Math.cos(ang) * sp, Math.sin(ang) * sp, pick(colors), rand(0.7, 1.05), rand(1, 1.6), {
            friction: 0.95, gravity: 38, sparkle: Math.random() < 0.3
          });
        }
      } else if (type === 'heart') {
        const size = Math.min(this.w, this.h) * (this.isMobile ? 0.245 : 0.205);
        const scale = size / 4.4;
        const heartColors = ['#ffb3c6', '#ff8fab', '#ffd6df', '#ffe0b2', '#fff0cf'];
        const count = this.isMobile ? 54 : 84;
        for (let i = 0; i < count; i++) {
          const t = (i / count) * TAU;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          const jitter = rand(0.93, 1.07);
          add(hx * scale * jitter, hy * scale * jitter, heartColors[i % heartColors.length], rand(1.35, 1.85), rand(1.5, 2.3), {
            friction: 0.948, gravity: 26, sparkle: i % 4 === 0
          });
        }
        for (let i = 0; i < (this.isMobile ? 14 : 22); i++) {
          const t = rand(0, TAU);
          const k = Math.sqrt(Math.random()) * 0.5;
          const hx = 16 * Math.pow(Math.sin(t), 3) * k;
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k;
          add(hx * scale, hy * scale, pick(heartColors), rand(0.9, 1.45), rand(1, 1.6), {
            friction: 0.948, gravity: 28, sparkle: Math.random() < 0.4
          });
        }
      } else if (type === 'lilac') {
        const count = this.isMobile ? 44 : 76;
        for (let i = 0; i < count; i++) {
          const ang = rand(0, TAU);
          const sp = Math.sqrt(Math.random()) * rand(130, 330) * sf;
          add(Math.cos(ang) * sp, Math.sin(ang) * sp, pick(PALETTES.lilac), rand(1.05, 1.8), rand(1.2, 2.1), {
            friction: 0.951, gravity: 48, sparkle: Math.random() < 0.25
          });
        }
      } else {
        const count = this.isMobile ? 46 : 82;
        for (let i = 0; i < count; i++) {
          const ang = rand(0, TAU);
          const sp = Math.sqrt(Math.random()) * rand(155, 335) * sf;
          add(Math.cos(ang) * sp, Math.sin(ang) * sp, pick(colors), rand(1.05, 1.8), rand(1.25, 2.2), {
            friction: 0.951, gravity: 54, sparkle: Math.random() < 0.2
          });
        }
        if (paletteName === 'mix' || Math.random() < 0.35) {
          const second = paletteName === 'mix' ? PALETTES.rose : pick(Object.values(PALETTES));
          const inner = this.isMobile ? 22 : 36;
          for (let i = 0; i < inner; i++) {
            const ang = rand(0, TAU);
            const sp = Math.sqrt(Math.random()) * rand(65, 150) * sf;
            add(Math.cos(ang) * sp, Math.sin(ang) * sp, pick(second), rand(0.85, 1.35), rand(1.1, 1.8), {
              friction: 0.95, gravity: 44, sparkle: Math.random() < 0.3
            });
          }
        }
      }

      this.flashes.push({ x, y, life: 0.42, maxLife: 0.42 });
    }

    celebrate() {
      if (this.reduced) return;
      this.start();
      const w = this.w, h = this.h;
      const sequence = [
        { x: w * 0.24, y: h * 0.33, type: 'peony', palette: 'gold' },
        { x: w * 0.77, y: h * 0.29, type: 'heart', palette: 'rose' },
        { x: w * 0.5, y: h * 0.23, type: 'ring', palette: 'champagne' },
        { x: w * 0.34, y: h * 0.43, type: 'willow', palette: 'gold' },
        { x: w * 0.67, y: h * 0.41, type: 'lilac', palette: 'lilac' }
      ];
      sequence.forEach((b, i) => {
        window.setTimeout(() => {
          if (this.visible && !document.hidden) this.burst(b.x, b.y, b.type, { palette: b.palette });
        }, 160 + i * 300);
      });
      window.setTimeout(() => { if (this.visible) this.spawnRocket(w * 0.18); }, 520);
      window.setTimeout(() => { if (this.visible) this.spawnRocket(w * 0.84, h * 0.3); }, 1050);
      this.nextLaunch = performance.now() + 3100;
    }

    update(dt) {
      const ps = this.particles;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.px = p.x;
        p.py = p.y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        const damp = Math.pow(p.friction, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.life -= dt;
        if (p.life <= 0 || p.y > this.h + 50 || p.x < -80 || p.x > this.w + 80) {
          ps[i] = ps[ps.length - 1];
          ps.pop();
        }
      }

      const rs = this.rockets;
      for (let i = rs.length - 1; i >= 0; i--) {
        const r = rs[i];
        r.elapsed += dt;
        r.px = r.x;
        r.py = r.y;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += r.gravity * dt;
        if (r.elapsed >= r.dur) {
          this.burst(r.x, r.y, r.type, { palette: r.palette });
          rs.splice(i, 1);
          continue;
        }
        if (Math.random() < 0.8 && ps.length < 880) {
          const life = rand(0.3, 0.65);
          ps.push({
            x: r.x + rand(-1.5, 1.5), y: r.y + rand(0, 5), px: r.x, py: r.y + 5,
            vx: rand(-12, 12), vy: rand(18, 48), color: r.color,
            life, maxLife: life, size: rand(0.8, 1.4), friction: 0.94, gravity: 20,
            sparkle: false, phase: 0
          });
        }
      }

      for (let i = this.flashes.length - 1; i >= 0; i--) {
        this.flashes[i].life -= dt;
        if (this.flashes[i].life <= 0) this.flashes.splice(i, 1);
      }
    }

    draw(dt, now) {
      const ctx = this.ctx;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.pow(0.8, dt * 60)).toFixed(3) + ')';
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      // soft flash at each burst
      for (const f of this.flashes) {
        const a = Math.max(0, f.life / f.maxLife);
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 140);
        g.addColorStop(0, 'rgba(255,246,226,' + (0.7 * a).toFixed(3) + ')');
        g.addColorStop(0.35, 'rgba(255,212,164,' + (0.22 * a).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,190,140,0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 140, 0, TAU);
        ctx.fill();
      }

      // rockets
      for (const r of this.rockets) {
        ctx.globalAlpha = 0.95;
        const g = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, 13);
        g.addColorStop(0, 'rgba(255,248,229,.95)');
        g.addColorStop(0.4, 'rgba(255,213,143,.55)');
        g.addColorStop(1, 'rgba(255,190,120,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 13, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.px, r.py);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
        ctx.fillStyle = '#fff8e8';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.1, 0, TAU);
        ctx.fill();
      }

      // sparks
      const ps = this.particles;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        const lr = Math.max(0, p.life / p.maxLife);
        let a = Math.min(1, lr * 1.5);
        a *= 0.55 + 0.45 * lr;
        if (p.sparkle) a *= 0.58 + 0.42 * Math.sin(p.phase + now * 0.018);
        if (a <= 0.01) continue;
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(0.55, p.size * (0.45 + 0.55 * lr));
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        if (lr > 0.35) {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.85 * lr, 0, TAU);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* ─────────────────────────────────────────────────────────
     WISH SKY — tap the night to release glowing lanterns
     ───────────────────────────────────────────────────────── */
  const HUES = [
    { glow: '255,184,104', core: '255,247,212', mid: '255,196,118', edge: '244,138,86', spark: '#ffd68f' },
    { glow: '255,140,168', core: '255,242,226', mid: '255,168,172', edge: '232,100,132', spark: '#ffb3c4' },
    { glow: '255,158,98', core: '255,244,202', mid: '255,174,104', edge: '222,112,72', spark: '#ffc48a' },
    { glow: '214,168,255', core: '255,244,228', mid: '214,170,250', edge: '152,108,222', spark: '#e0c4ff' }
  ];

  class WishSky {
    constructor(sky, canvas, opts) {
      this.sky = sky;
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cursorEl = opts && opts.cursor;
      this.onSpawn = opts && opts.onSpawn;
      this.lanterns = [];
      this.particles = [];
      this.motes = [];
      this.w = 1;
      this.h = 1;
      this.dpr = 1;
      this.raf = null;
      this.running = false;
      this.visible = true;
      this.last = 0;
      this.time = 0;
      this.wishTotal = 0;
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      this.loop = this.loop.bind(this);
      this.resize = this.resize.bind(this);

      this.resize();
      window.addEventListener('resize', this.resize);
      if ('ResizeObserver' in window) new ResizeObserver(this.resize).observe(this.sky);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            this.visible = entry.isIntersecting;
            this.sync();
          });
        }, { threshold: 0.02 }).observe(this.sky);
      }
      document.addEventListener('visibilitychange', () => this.sync());

      this.sky.addEventListener('click', (e) => {
        if (e.target.closest('button, a, input, textarea, select')) return;
        const rect = this.sky.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.spawn(x, y, 1);
        if (this.cursorEl) this.cursorEl.classList.remove('is-visible');
        this.notify(1);
      });

      if (this.finePointer) {
        this.sky.addEventListener('pointermove', (e) => {
          if (!this.cursorEl) return;
          const rect = this.sky.getBoundingClientRect();
          this.cursorEl.style.left = (e.clientX - rect.left) + 'px';
          this.cursorEl.style.top = (e.clientY - rect.top) + 'px';
          const overButton = !!e.target.closest('button, a');
          this.cursorEl.classList.toggle('is-visible', !overButton);
        });
        this.sky.addEventListener('pointerleave', () => {
          if (this.cursorEl) this.cursorEl.classList.remove('is-visible');
        });
      }
    }

    notify(count) {
      this.wishTotal += count;
      if (this.onSpawn) this.onSpawn(count, this.wishTotal);
    }

    resize() {
      const rect = this.sky.getBoundingClientRect();
      this.w = Math.max(1, rect.width);
      this.h = Math.max(1, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.seedMotes();
    }

    seedMotes() {
      const count = this.w < 600 ? 14 : 24;
      this.motes = [];
      for (let i = 0; i < count; i++) {
        this.motes.push({
          x: rand(0, this.w),
          y: rand(this.h * 0.28, this.h * 0.94),
          r: rand(0.8, 2.1),
          vy: rand(5, 14),
          drift: rand(5, 14),
          phase: rand(0, TAU),
          speed: rand(0.4, 1.1),
          color: pick(['255,214,150', '255,170,190', '222,194,255'])
        });
      }
    }

    sync() {
      if (this.visible && !document.hidden && !this.reduced) this.start();
      else this.stop();
    }

    start() {
      if (this.running || this.reduced) return;
      this.running = true;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    }

    stop() {
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = null;
    }

    spawn(x, y, count) {
      for (let i = 0; i < count; i++) {
        this.addLantern(
          clamp(x + (count > 1 ? rand(-46, 46) : rand(-14, 14)), 22, this.w - 22),
          clamp(y + (count > 1 ? rand(-16, 16) : rand(-6, 6)), this.h * 0.14, this.h * 0.86),
          count > 1
        );
      }
      this.start();
    }

    release(count) {
      const cx = this.w * 0.5;
      const by = this.h * 0.82;
      for (let i = 0; i < count; i++) {
        const x = clamp(cx + rand(-this.w * 0.16, this.w * 0.16), 30, this.w - 30);
        this.addLantern(x, by + rand(-34, 10), true);
      }
      this.start();
      this.notify(count);
    }

    addLantern(x, y, fromCluster) {
      const small = this.w < 600;
      const size = rand(small ? 21 : 27, small ? 31 : 41);
      const topLimit = rand(this.h * 0.06, this.h * 0.2);
      const l = {
        baseX: x, x, y,
        targetY: Math.min(topLimit, y - 60),
        speed: rand(34, 52) * (size / 29),
        age: 0,
        swayAmp: rand(9, 22),
        swaySpeed: rand(0.7, 1.35),
        phase: rand(0, TAU),
        size,
        alpha: 0,
        hue: pick(HUES),
        emitTimer: rand(0, 0.14)
      };
      this.lanterns.push(l);
      if (this.lanterns.length > 48) this.lanterns.shift();

      // little burst of sparks at the birth of a wish
      const sparks = fromCluster ? 8 : 11;
      for (let i = 0; i < sparks; i++) {
        const ang = rand(0, TAU);
        const sp = rand(18, 72);
        const life = rand(0.45, 1.05);
        this.particles.push({
          x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 10,
          life, maxLife: life, size: rand(0.8, 1.8), color: l.hue.spark,
          gravity: -8, friction: 0.96, twinkle: Math.random() < 0.45, phase: rand(0, TAU)
        });
      }
    }

    loop(now) {
      if (!this.running) return;
      let dt = (now - this.last) / 1000;
      this.last = now;
      if (dt > 0.05) dt = 0.05;
      if (dt <= 0) dt = 0.016;
      this.time += dt;
      this.update(dt);
      this.draw(now);
      this.raf = requestAnimationFrame(this.loop);
    }

    update(dt) {
      const ms = this.motes;
      for (const m of ms) {
        m.y -= m.vy * dt;
        m.x += Math.sin(this.time * m.speed + m.phase) * m.drift * dt;
        if (m.y < this.h * 0.2) {
          m.y = this.h * rand(0.88, 0.98);
          m.x = rand(0, this.w);
        }
      }

      const ls = this.lanterns;
      for (let i = ls.length - 1; i >= 0; i--) {
        const l = ls[i];
        l.age += dt;
        l.y -= l.speed * dt;
        l.x = l.baseX + Math.sin(l.phase + l.age * l.swaySpeed) * l.swayAmp * Math.min(1, l.age * 0.8);
        const fadeIn = Math.min(1, l.age / 0.75);
        const fadeOut = clamp((l.y - l.targetY) / 80, 0, 1);
        l.alpha = fadeIn * fadeOut;
        l.emitTimer -= dt;
        if (l.emitTimer <= 0 && l.alpha > 0.15 && this.particles.length < 420) {
          l.emitTimer = rand(0.1, 0.19);
          const life = rand(0.55, 1.25);
          this.particles.push({
            x: l.x + rand(-l.size * 0.24, l.size * 0.24),
            y: l.y + l.size * 0.52,
            vx: rand(-5, 5), vy: rand(5, 17),
            life, maxLife: life, size: rand(0.7, 1.55), color: l.hue.spark,
            gravity: -3, friction: 0.985, twinkle: true, phase: rand(0, TAU)
          });
        }
        if (l.y <= l.targetY || l.age > 44) ls.splice(i, 1);
      }

      const ps = this.particles;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        const damp = Math.pow(p.friction, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.life -= dt;
        if (p.life <= 0) {
          ps[i] = ps[ps.length - 1];
          ps.pop();
        }
      }
    }

    draw(now) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.globalCompositeOperation = 'lighter';

      // fireflies
      for (const m of this.motes) {
        const a = 0.22 + 0.28 * (0.5 + 0.5 * Math.sin(m.phase + this.time * m.speed * 1.8));
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 6);
        g.addColorStop(0, 'rgba(' + m.color + ',' + (a * 0.9).toFixed(3) + ')');
        g.addColorStop(0.4, 'rgba(' + m.color + ',' + (a * 0.32).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + m.color + ',0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 6, 0, TAU);
        ctx.fill();
      }

      // embers
      for (const p of this.particles) {
        const lr = Math.max(0, p.life / p.maxLife);
        let a = Math.min(1, lr * 1.6) * 0.8;
        if (p.twinkle) a *= 0.55 + 0.45 * Math.sin(p.phase + now * 0.012);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * lr), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // lanterns
      for (const l of this.lanterns) {
        const a = l.alpha;
        if (a <= 0.005) continue;
        const s = l.size;
        const hue = l.hue;
        const tilt = Math.sin(l.phase + l.age * l.swaySpeed) * 0.055;
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(tilt);

        // halo
        const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 3.1);
        halo.addColorStop(0, 'rgba(' + hue.glow + ',' + (0.38 * a).toFixed(3) + ')');
        halo.addColorStop(0.42, 'rgba(' + hue.glow + ',' + (0.13 * a).toFixed(3) + ')');
        halo.addColorStop(1, 'rgba(' + hue.glow + ',0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, s * 3.1, 0, TAU);
        ctx.fill();

        const topW = s * 0.31;
        const botW = s * 0.43;
        const halfH = s * 0.56;

        // paper body
        ctx.beginPath();
        ctx.moveTo(-topW, -halfH);
        ctx.quadraticCurveTo(-botW * 1.02, -halfH * 0.12, -botW * 0.72, halfH);
        ctx.lineTo(botW * 0.72, halfH);
        ctx.quadraticCurveTo(botW * 1.02, -halfH * 0.12, topW, -halfH);
        ctx.closePath();
        const body = ctx.createRadialGradient(0, halfH * 0.22, 0, 0, 0, halfH * 1.18);
        body.addColorStop(0, 'rgba(' + hue.core + ',' + (0.95 * a).toFixed(3) + ')');
        body.addColorStop(0.5, 'rgba(' + hue.mid + ',' + (0.82 * a).toFixed(3) + ')');
        body.addColorStop(1, 'rgba(' + hue.edge + ',' + (0.6 * a).toFixed(3) + ')');
        ctx.fillStyle = body;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255,234,196,' + (0.58 * a).toFixed(3) + ')';
        ctx.stroke();

        // top rim
        ctx.beginPath();
        ctx.ellipse(0, -halfH, topW, s * 0.065, 0, 0, TAU);
        ctx.fillStyle = 'rgba(255,232,188,' + (0.6 * a).toFixed(3) + ')';
        ctx.fill();

        // flame heart
        const flame = ctx.createRadialGradient(0, halfH * 0.42, 0, 0, halfH * 0.42, s * 0.28);
        flame.addColorStop(0, 'rgba(255,252,235,' + (0.95 * a).toFixed(3) + ')');
        flame.addColorStop(0.4, 'rgba(255,228,164,' + (0.6 * a).toFixed(3) + ')');
        flame.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = flame;
        ctx.beginPath();
        ctx.arc(0, halfH * 0.42, s * 0.28, 0, TAU);
        ctx.fill();

        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  window.NYFireworks = Fireworks;
  window.NYWishSky = WishSky;
})();

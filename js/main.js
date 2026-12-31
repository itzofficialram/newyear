/* ═══════════════════════════════════════════════════════════
   MAIN — orchestrates the love story
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const WISH_YEAR = 2027;
  const TARGET_TIME = new Date(WISH_YEAR, 0, 1, 0, 0, 0, 0).getTime();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  const REASONS = [
    { month: 'January', icon: 'snow', text: 'For the way your smile turns the most ordinary day into something worth remembering.' },
    { month: 'February', icon: 'heart', text: 'For making love feel like home — safe, warm, and exactly where I belong.' },
    { month: 'March', icon: 'flower', text: 'For your patience on my difficult days, and the softness that always brings me back to myself.' },
    { month: 'April', icon: 'star', text: 'For the way your eyes light up when you talk about what you love. I could listen forever.' },
    { month: 'May', icon: 'music', text: 'For your laugh — my favourite sound in the entire world, and the one I’d cross any distance to hear.' },
    { month: 'June', icon: 'sun', text: 'For being my biggest cheerleader, and for believing in the man I’m still becoming.' },
    { month: 'July', icon: 'moon', text: 'For every long conversation, every silly joke, and every plan we’ve whispered under the stars.' },
    { month: 'August', icon: 'leaf', text: 'For the way you care for everyone around you — so gently, so generously, never keeping score.' },
    { month: 'September', icon: 'wind', text: 'For the peace I feel the moment your hand finds mine. Like the whole world finally slows down.' },
    { month: 'October', icon: 'home', text: 'For the way we can be completely ourselves with each other — no masks, no pretending, just us.' },
    { month: 'November', icon: 'flame', text: 'For standing beside me through every season, and making me want to be better because you’re mine.' },
    { month: 'December', icon: 'infinity', text: 'For saying yes to forever, and for being my favourite beginning, my safest place, my always.' }
  ];

  const SEAL_MESSAGES = [
    'I love you more than words could ever hold.',
    'You are my favourite miracle, Neetu.',
    'Still my biggest crush. Always will be.',
    'My heart chose you — and it keeps choosing you.',
    'You plus me. Forever and then some.'
  ];

  const HEART_COLORS = ['#ffb3c6', '#ff8fab', '#ffd6a5', '#ffe6b0', '#ffc2d1', '#ff9fb2', '#f6d79b'];

  const WISH_MESSAGES = [
    'For your happiest year yet ✦',
    'For every dream tucked inside your heart ✦',
    'For a lifetime of slow dances and silly laughs ✦',
    'For a thousand more sunsets together ✦',
    'For your smile — today and every day ✦',
    'For us, my love. Always us ✦'
  ];

  const WISH_SPECIAL = [
    'Wish received, my love — I’ll spend forever trying to make it come true.',
    'The sky heard you. And I’ll spend my whole life loving you.',
    'Another wish? For you, I’d lasso every star.',
    'Every wish you make is already safe in my heart.'
  ];

  const HEART_CAPTIONS = [
    'Every beat says Neetu.',
    'It’s yours — every beat, every year.',
    'My heart still skips a beat for you.',
    'Loving you is my favourite thing to do.',
    'And it will beat for you forever.'
  ];

  const state = {
    opened: false,
    cdDone: false,
    cdNums: null,
    heartClicks: 0,
    wishMsgIndex: 0,
    wishSpecialIndex: 0,
    sealIndex: 0,
    toastTimer: null,
    sealTimer: null
  };

  let fireworks = null;
  let wishSky = null;

  /* ───────────── floating hearts ───────────── */
  function spawnHearts(x, y, count, opts) {
    if (reduceMotion) return;
    opts = opts || {};
    const layer = document.getElementById('heartRain');
    if (!layer) return;
    for (let i = 0; i < count; i++) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      el.setAttribute('class', 'floating-heart');
      el.setAttribute('viewBox', '0 0 24 24');
      el.setAttribute('aria-hidden', 'true');
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#i-heart');
      el.appendChild(use);
      const size = rand(opts.minSize || 13, opts.maxSize || 28);
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.color = pick(HEART_COLORS);
      layer.appendChild(el);

      if (typeof el.animate !== 'function') { el.remove(); continue; }

      const angle = opts.upward === false ? rand(0, Math.PI * 2) : rand(-Math.PI * 0.86, -Math.PI * 0.14);
      const dist = rand(opts.minDist || 55, opts.maxDist || 175);
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      const drop = opts.gravity == null ? 42 : opts.gravity;
      const rot = rand(-70, 70);
      const base = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
      const anim = el.animate([
        { transform: base + ' translate(0px,0px) scale(.25) rotate(0deg)', opacity: 0 },
        { offset: 0.14, transform: base + ' translate(' + (dx * 0.24).toFixed(1) + 'px,' + (dy * 0.24).toFixed(1) + 'px) scale(1) rotate(' + (rot * 0.25).toFixed(1) + 'deg)', opacity: 1 },
        { offset: 1, transform: base + ' translate(' + dx.toFixed(1) + 'px,' + (dy + drop).toFixed(1) + 'px) scale(.55) rotate(' + rot.toFixed(1) + 'deg)', opacity: 0 }
      ], {
        duration: rand(opts.minDur || 1350, opts.maxDur || 2200),
        easing: 'cubic-bezier(.16,.72,.3,1)',
        delay: opts.stagger ? rand(0, opts.stagger) : 0,
        fill: 'both'
      });
      anim.onfinish = () => el.remove();
    }
  }

  function announce(text) {
    const live = document.getElementById('liveRegion');
    if (!live) return;
    live.textContent = '';
    window.setTimeout(() => { live.textContent = text; }, 40);
  }

  /* ───────────── twelve reasons ───────────── */
  function buildReasons() {
    const grid = document.getElementById('reasonsGrid');
    const countEl = document.getElementById('flippedCount');
    const flipAllBtn = document.getElementById('flipAllBtn');
    if (!grid) return;

    grid.innerHTML = REASONS.map((r, i) => {
      const num = String(i + 1).padStart(2, '0');
      const delay = ((i % 4) * 0.06).toFixed(2);
      return (
        '<button class="reason-card" type="button" aria-pressed="false" data-reveal style="--d:' + delay + 's" aria-label="' + r.month + ': ' + r.text + '">' +
          '<span class="reason-card__inner" aria-hidden="true">' +
            '<span class="reason-card__face reason-card__front">' +
              '<span class="reason-card__top"><span class="reason-card__month">' + r.month + '</span><span class="reason-card__no">' + num + '</span></span>' +
              '<span class="reason-card__icon"><svg class="icon"><use href="#i-' + r.icon + '"/></svg></span>' +
              '<span class="reason-card__hint">Tap to reveal <svg class="icon"><use href="#i-heart"/></svg></span>' +
            '</span>' +
            '<span class="reason-card__face reason-card__back">' +
              '<span class="reason-card__month">' + r.month + ' &middot; ' + num + '</span>' +
              '<svg class="icon"><use href="#i-heart"/></svg>' +
              '<span class="reason-card__text">' + r.text + '</span>' +
            '</span>' +
          '</span>' +
        '</button>'
      );
    }).join('');

    const cards = Array.from(grid.querySelectorAll('.reason-card'));

    function updateCount() {
      const flipped = cards.filter((c) => c.classList.contains('is-flipped')).length;
      if (countEl) countEl.textContent = String(flipped);
      if (flipAllBtn) flipAllBtn.textContent = flipped === cards.length ? 'Turn them back' : 'Reveal all twelve';
    }

    cards.forEach((card) => {
      card.addEventListener('click', () => {
        const flipped = card.classList.toggle('is-flipped');
        card.setAttribute('aria-pressed', String(flipped));
        updateCount();
      });
    });

    if (flipAllBtn) {
      flipAllBtn.addEventListener('click', () => {
        const allFlipped = cards.every((c) => c.classList.contains('is-flipped'));
        const next = !allFlipped;
        cards.forEach((c) => {
          c.classList.toggle('is-flipped', next);
          c.setAttribute('aria-pressed', String(next));
        });
        updateCount();
      });
    }
    updateCount();
  }

  /* ───────────── scroll reveals ───────────── */
  function initReveals() {
    const items = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -7% 0px' });
    items.forEach((el) => io.observe(el));
  }

  /* ───────────── countdown ───────────── */
  function buildCountdown() {
    const el = document.getElementById('countdown');
    if (!el) return;
    el.setAttribute('aria-live', 'off');
    const units = [
      ['Days', 'cdDays'], ['Hours', 'cdHours'], ['Minutes', 'cdMinutes'], ['Seconds', 'cdSeconds']
    ];
    el.innerHTML =
      '<span class="countdown__label">Our next chapter begins in</span>' +
      '<div class="countdown__units" aria-hidden="true">' +
      units.map((u, i) =>
        '<span class="countdown__unit"><span class="countdown__num" data-cd="' + i + '">00</span><small>' + u[0] + '</small></span>' +
        (i < units.length - 1 ? '<span class="countdown__sep">:</span>' : '')
      ).join('') +
      '</div>' +
      '<span class="sr-only" id="countdownSr"></span>';
    state.cdNums = Array.from(el.querySelectorAll('[data-cd]'));
  }

  function showNewYearHere(announceIt) {
    const el = document.getElementById('countdown');
    if (!el) return;
    state.cdDone = true;
    state.cdNums = null;
    el.setAttribute('aria-live', announceIt ? 'polite' : 'off');
    el.innerHTML =
      '<div class="countdown__here">' +
        '<strong>' + WISH_YEAR + ' is finally here.</strong>' +
        '<span>Happy New Year, my love</span>' +
      '</div>';
  }

  function ringInNewYear() {
    if (state.cdDone) return;
    showNewYearHere(true);
    if (fireworks) fireworks.celebrate();
    spawnHearts(window.innerWidth / 2, window.innerHeight * 0.55, 22, { minDist: 90, maxDist: 320, minDur: 1700, maxDur: 2900, minSize: 14, maxSize: 30 });
    announce('Happy New Year, Neetu! ' + WISH_YEAR + ' is here.');
  }

  function renderCountdown() {
    const diff = TARGET_TIME - Date.now();
    if (diff <= 0) {
      if (!state.cdDone) showNewYearHere(false);
      return;
    }
    if (!state.cdNums) buildCountdown();
    const total = Math.floor(diff / 1000);
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const vals = [days, hours, minutes, seconds];
    state.cdNums.forEach((node, i) => {
      node.textContent = String(vals[i]).padStart(2, '0');
    });
    const sr = document.getElementById('countdownSr');
    if (sr) sr.textContent = 'New Year ' + WISH_YEAR + ' begins in ' + days + ' days, ' + hours + ' hours, ' + minutes + ' minutes and ' + seconds + ' seconds.';
  }

  function initCountdown() {
    if (TARGET_TIME - Date.now() <= 0) {
      showNewYearHere(false);
      return;
    }
    renderCountdown();
    const timer = window.setInterval(() => {
      if (TARGET_TIME - Date.now() <= 0) {
        clearInterval(timer);
        ringInNewYear();
        return;
      }
      renderCountdown();
    }, 1000);
  }

  /* ───────────── header & nav ───────────── */
  function initHeader() {
    const header = document.getElementById('siteHeader');
    if (!header) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        header.classList.toggle('is-scrolled', window.scrollY > 36);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const links = Array.from(document.querySelectorAll('.nav a'));
    const map = new Map();
    links.forEach((link) => {
      const id = link.getAttribute('href');
      const section = id && id.length > 1 ? document.querySelector(id) : null;
      if (section) map.set(section, link);
    });
    if ('IntersectionObserver' in window && map.size) {
      // also watch the hero so no section stays highlighted when we're back at the top
      const observed = new Map(map);
      const home = document.getElementById('home');
      if (home && !observed.has(home)) observed.set(home, null);
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const active = observed.get(entry.target) || null;
            links.forEach((l) => l.classList.toggle('is-active', l === active));
          }
        });
      }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
      observed.forEach((link, section) => io.observe(section));
    }
  }

  /* ───────────── prelude ───────────── */
  function initPrelude() {
    const prelude = document.getElementById('prelude');
    const page = document.getElementById('page');
    const openBtn = document.getElementById('openBtn');
    const envStage = document.getElementById('envStage');
    if (!prelude || !page || !openBtn) return;

    function open() {
      if (state.opened) return;
      state.opened = true;
      prelude.classList.add('is-opening');
      if (envStage) envStage.classList.add('is-open');
      if (window.RomanticMusic && window.RomanticMusic.supported) {
        window.RomanticMusic.start();
      } else {
        const hint = prelude.querySelector('.prelude__hint');
        if (hint) hint.textContent = 'Tap the envelope to open';
      }

      const openDelay = reduceMotion ? 90 : 760;
      const leaveDelay = reduceMotion ? 60 : 1000;

      window.setTimeout(() => {
        prelude.classList.add('is-leaving');
        page.removeAttribute('inert');
        page.inert = false;
        document.body.classList.remove('is-locked');
        document.body.classList.add('is-entered');
        window.setTimeout(() => {
          if (fireworks) fireworks.celebrate();
        }, reduceMotion ? 0 : 420);
      }, openDelay);

      window.setTimeout(() => {
        prelude.remove();
        const main = document.getElementById('main');
        if (main) {
          main.setAttribute('tabindex', '-1');
          main.focus({ preventScroll: true });
          main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true });
        }
      }, openDelay + leaveDelay + 180);
    }

    openBtn.addEventListener('click', open);
    if (envStage) envStage.addEventListener('click', open);
  }

  /* ───────────── music toggle ───────────── */
  function initMusic() {
    const toggle = document.getElementById('musicToggle');
    const music = window.RomanticMusic;
    if (!toggle || !music) return;

    function reflect(playing) {
      toggle.setAttribute('aria-pressed', String(playing));
      toggle.setAttribute('aria-label', playing ? 'Turn background music off' : 'Turn background music on');
    }

    if (!music.supported) {
      toggle.hidden = true;
      return;
    }
    reflect(music.isPlaying());
    music.onChange(reflect);
    toggle.addEventListener('click', () => {
      music.toggle();
    });
  }

  /* ───────────── wax seal ───────────── */
  function initSeal() {
    const sealBtn = document.getElementById('sealBtn');
    const sealNote = document.getElementById('sealNote');
    if (!sealBtn || !sealNote) return;
    sealBtn.addEventListener('click', () => {
      sealBtn.classList.remove('is-pressed');
      void sealBtn.offsetWidth;
      sealBtn.classList.add('is-pressed');
      clearTimeout(state.sealTimer);
      state.sealTimer = setTimeout(() => sealBtn.classList.remove('is-pressed'), 800);

      const message = SEAL_MESSAGES[state.sealIndex % SEAL_MESSAGES.length];
      state.sealIndex += 1;
      sealNote.textContent = message;
      sealNote.classList.add('is-visible');
      announce(message);

      const rect = sealBtn.getBoundingClientRect();
      spawnHearts(rect.left + rect.width / 2, rect.top + rect.height / 2, 12, {
        minDist: 65, maxDist: 170, minDur: 1300, maxDur: 2100, minSize: 12, maxSize: 25
      });
    });
  }

  /* ───────────── wish sky ───────────── */
  function initWish() {
    const sky = document.getElementById('wishSky');
    const canvas = document.getElementById('wishCanvas');
    const btn = document.getElementById('wishBtn');
    const countEl = document.getElementById('wishCount');
    const wordEl = document.getElementById('wishCountWord');
    const toast = document.getElementById('wishToast');
    const cursor = document.getElementById('wishCursor');
    if (!sky || !canvas || !window.NYWishSky) return;

    function showToast(text, duration) {
      if (!toast) return;
      clearTimeout(state.toastTimer);
      toast.textContent = text;
      toast.classList.add('is-visible');
      state.toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), duration || 3000);
    }

    wishSky = new window.NYWishSky(sky, canvas, {
      cursor: cursor,
      onSpawn: function (count, total) {
        if (countEl) countEl.textContent = String(total);
        if (wordEl) wordEl.textContent = total === 1 ? 'wish' : 'wishes';
        const before = total - count;
        const crossed = Math.floor(total / 5) > Math.floor(before / 5);
        if (crossed) {
          showToast(WISH_SPECIAL[state.wishSpecialIndex++ % WISH_SPECIAL.length], 4400);
          const rect = sky.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) {
            spawnHearts(rect.left + rect.width / 2, rect.top + rect.height * 0.48, 10, {
              minDist: 90, maxDist: 280, minDur: 1700, maxDur: 2800, minSize: 13, maxSize: 26
            });
          }
        } else {
          showToast(WISH_MESSAGES[state.wishMsgIndex++ % WISH_MESSAGES.length], 2900);
        }
        announce(total + (total === 1 ? ' wish' : ' wishes') + ' sent into our sky.');
      }
    });

    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        wishSky.release(3);
      });
    }
  }

  /* ───────────── finale ───────────── */
  function initFinale() {
    const heartBtn = document.getElementById('heartBtn');
    const caption = document.getElementById('heartCaption');
    const replayBtn = document.getElementById('replayBtn');

    if (heartBtn) {
      heartBtn.addEventListener('click', () => {
        heartBtn.classList.remove('is-beating');
        void heartBtn.offsetWidth;
        heartBtn.classList.add('is-beating');
        window.setTimeout(() => heartBtn.classList.remove('is-beating'), 950);

        const rect = heartBtn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        spawnHearts(cx, cy, 15, {
          minDist: 80, maxDist: 280, minDur: 1500, maxDur: 2700, minSize: 14, maxSize: 30, stagger: 90
        });
        if (caption) {
          caption.style.opacity = '0';
          window.setTimeout(() => {
            caption.textContent = HEART_CAPTIONS[state.heartClicks % HEART_CAPTIONS.length];
            state.heartClicks += 1;
            caption.style.opacity = '1';
          }, 180);
        }
      });
    }

    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        const trigger = () => {
          if (triggered) return;
          triggered = true;
          window.removeEventListener('scroll', onScrollReplay);
          clearTimeout(fallback);
          window.setTimeout(() => { if (fireworks) fireworks.celebrate(); }, reduceMotion ? 0 : 380);
        };
        let triggered = false;
        let fallback = null;
        const onScrollReplay = () => { if (window.scrollY < 24) trigger(); };

        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        if (window.scrollY < 24) { trigger(); return; }
        window.addEventListener('scroll', onScrollReplay, { passive: true });
        fallback = window.setTimeout(trigger, 1700);
      });
    }
  }

  /* ───────────── boot ───────────── */
  function init() {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    if (window.NYFireworks) {
      const canvas = document.getElementById('fireworks');
      if (canvas) fireworks = new window.NYFireworks(canvas);
    }

    buildReasons();
    initReveals();
    initCountdown();
    initHeader();
    initMusic();
    initWish();
    initSeal();
    initFinale();
    initPrelude();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

(() => {
  'use strict';

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const clocks = all('[data-clock]');
  const date = $('[data-date]');
  const seconds = $('.clock-progress');
  const dateFormat = new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
  });
  let clockTimer;

  function tick() {
    clearTimeout(clockTimer);
    if (document.hidden) return;
    const now = new Date();
    const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map(n => String(n).padStart(2, '0')).join(':');
    for (const clock of clocks) {
      clock.textContent = time;
      if (clock.tagName === 'TIME') clock.dateTime = time;
    }
    if (date) date.textContent = dateFormat.format(now);
    if (seconds) {
      seconds.style.transition = now.getSeconds() ? '' : 'none';
      seconds.style.transform = 'scaleX(' + now.getSeconds() / 60 + ')';
    }
    clockTimer = setTimeout(tick, 1008 - now.getMilliseconds());
  }
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('pageshow', tick);
  tick();

  // Keep same-document links and history entirely in the browser's hands.
  // Cross-document wipes use CSS View Transitions, without a navigation timeout.
  const progress = $('.scroll-progress');
  function updateProgress() {
    const range = document.documentElement.scrollHeight - innerHeight;
    const fraction = range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0;
    progress.style.transform = 'scaleX(' + fraction + ')';
  }
  window.addEventListener('scroll', updateProgress, {passive: true});
  window.addEventListener('resize', updateProgress);
  window.addEventListener('pageshow', updateProgress);
  updateProgress();

  const cards = all('.gallery-card');
  const random = $('[data-random]');
  if (random && cards.length) {
    random.hidden = false;
    random.addEventListener('click', () => {
      const card = cards[Math.floor(Math.random() * cards.length)];
      location.assign(card.href);
    });
    if (!motion.matches && 'IntersectionObserver' in window) {
      const arrival = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const card = entry.target;
          if (!card.matches(':target, :focus') && !motion.matches && card.animate) {
            card.animate([
              {opacity: .25, translate: '0 20px'},
              {opacity: 1, translate: '0 0'}
            ], {duration: 620, easing: 'cubic-bezier(.16,1,.3,1)'});
          }
          arrival.unobserve(card);
        }
      }, {rootMargin: '80px'});
      cards.forEach(card => arrival.observe(card));
    }
  }
  const current = $('.nav-links a[aria-current]');
  if (document.body.dataset.page === 'index') {
    const collection = $('.nav-links a[href="#collection"]');
    const markSection = () => {
      const inGallery = location.hash === '#collection' || location.hash.startsWith('#work-');
      const [oldLink, newLink] = inGallery ? [current, collection] : [collection, current];
      oldLink.removeAttribute('aria-current');
      newLink.setAttribute('aria-current', inGallery ? 'location' : 'page');
    };
    addEventListener('hashchange', markSection);
    markSection();
  }

  function buildSign(scene) {
    const rotor = scene.querySelector('.rotor');
    const texture = document.createElement('canvas');
    const width = texture.width = 3072;
    const height = texture.height = 600;
    const c = texture.getContext('2d');
    if (!c) return;
    c.fillStyle = '#0d110c';
    c.fillRect(0, 0, width, height);
    const copy = [
      [' ABSOLUTELY NOTHING  • ', 175, 150, '#dbff41'],
      [' NO NEWS IS GOOD NEWS  / ', 346, 131, '#eff3dc'],
      [' EVERYTHING IS FINE  + ', 522, 141, '#dbff41']
    ];
    for (const [text, y, size, ink] of copy) {
      c.save();
      c.font = '900 ' + size + 'px monospace';
      c.scale(width / (2 * c.measureText(text).width), 1);
      c.fillStyle = ink;
      c.shadowColor = ink;
      c.shadowBlur = 5;
      c.fillText(text + text, 0, y);
      c.restore();
    }
    c.fillStyle = '#050b0870';
    for (let y = 0; y < height; y += 8) c.fillRect(0, y, width, 2);
    for (let x = 0; x < width; x += 8) c.fillRect(x, 0, 1, height);
    c.fillStyle = '#5a6540';
    for (const y of [12, height - 15]) c.fillRect(0, y, width, 3);

    const n = 64;
    rotor.style.setProperty('--texture', 'url(' + texture.toDataURL() + ')');
    for (let i = 0; i < n; i++) {
      const panel = document.createElement('i');
      panel.className = 'panel';
      panel.style.setProperty('--angle', i * 360 / n + 'deg');
      panel.style.setProperty('--offset', 'calc(-' + i + ' * var(--step))');
      rotor.append(panel);
    }
    function fit() {
      const r = Math.min(190, scene.clientWidth * .335, scene.clientHeight * .37);
      scene.style.setProperty('--r', r + 'px');
      scene.style.setProperty('--h', r * 1.25 + 'px');
      scene.style.setProperty('--step', 2 * r * Math.tan(Math.PI / n) + 'px');
    }
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(scene);
    else window.addEventListener('resize', fit);
    fit();

    const toggle = $('[data-motion]');
    let stopped = motion.matches;
    const showState = () => {
      document.body.dataset.motion = stopped ? 'still' : 'play';
      toggle.textContent = stopped ? '▶' : 'Ⅱ';
      toggle.setAttribute('aria-label', '電光掲示板と帯の動きを' + (stopped ? '再開する' : '止める'));
    };
    toggle.hidden = false;
    toggle.addEventListener('click', () => { stopped = !stopped; showState(); });
    motion.addEventListener?.('change', () => { stopped = motion.matches; showState(); });
    showState();
    if ('IntersectionObserver' in window) {
      const visibility = new IntersectionObserver(entries => {
        for (const entry of entries) entry.target.classList.toggle('offscreen', !entry.isIntersecting);
      });
      visibility.observe(scene);
      visibility.observe($('.marquee'));
    }
  }

  const scene = $('.scene');
  if (scene) buildSign(scene);

  const button = $('.big-button');
  if (!button) return;
  const countLabel = $('[data-count]');
  const message = $('[data-result]');
  const responses = ['何も起こりませんでした。', '今回も異常なし。', '見事に無意味です。', '完璧な無駄でした。'];
  const storageKey = 'pd-count';
  let count = 0;
  function paintCount() {
    countLabel.textContent = String(count).padStart(6, '0');
  }
  function restoreCount() {
    try {
      const saved = Number(localStorage.getItem(storageKey));
      count = Number.isSafeInteger(saved) && saved >= 0 ? saved : 0;
    } catch { /* Keep the counter usable when storage is blocked. */ }
    paintCount();
  }
  function saveCount() {
    try {
      if (count) localStorage.setItem(storageKey, String(count));
      else localStorage.removeItem(storageKey);
    } catch { /* Session-only count. */ }
    paintCount();
  }
  restoreCount();
  addEventListener('pageshow', event => { if (event.persisted) restoreCount(); });
  addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) restoreCount();
  });
  button.addEventListener('click', () => {
    count++;
    saveCount();
    message.textContent = responses[(count - 1) % responses.length];
    if (motion.matches || !button.animate) return;
    const ring = document.createElement('span');
    ring.className = 'pulse';
    button.parentElement.append(ring);
    const animation = ring.animate([
      {transform: 'scale(1)', opacity: .8}, {transform: 'scale(3)', opacity: 0}
    ], {duration: 1100, easing: 'cubic-bezier(.17,.81,.26,1)'});
    animation.onfinish = animation.oncancel = () => ring.remove();
  });
  $('[data-reset]').addEventListener('click', () => {
    count = 0;
    saveCount();
    message.textContent = '何もしない準備ができました。';
    all('.pulse').forEach(el => el.remove());
  });
})();

// Shared by the launcher and every game on the platform.
// It does five things: lets in only the people on ALLOW, opens Telegram full screen,
// exposes the screen insets as CSS variables, drives Telegram's Back button,
// and gives each game its own namespaced cloud save in Telegram CloudStorage.
//
// A game uses it like this:
//   <script src="../../platform/tg.js"></script>
//   const me = await Platform.boot();          // null if this person may not play
//   const save = Platform.cloud('mygame');      // keys get the "mygame_" prefix
//   await save.set('progress', {level: 3});
//   const p = await save.get('progress');
//   Platform.back(() => Platform.home());       // Telegram's Back button returns to the library
(function () {
  // Telegram user ids allowed to play: @properbirb, @antonsega
  const ALLOW = [7191742371, 1096444366];

  // where the platform lives, worked out from this script's own URL (…/platform/tg.js)
  const ROOT = new URL('..', document.currentScript.src).href;

  const P = (window.Platform = { ALLOW, ROOT, tg: null, user: null });

  function loadScript(src, ms) {
    return new Promise(res => {
      const s = document.createElement('script');
      const t = setTimeout(() => res(false), ms);
      s.src = src;
      s.onload = () => { clearTimeout(t); res(true); };
      s.onerror = () => { clearTimeout(t); res(false); };
      document.head.appendChild(s);
    });
  }

  // a full-screen message, used while connecting and when access is refused
  function gate(text) {
    let el = document.getElementById('pf-gate');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pf-gate';
      el.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;' +
        'background:#0a0a0a;color:#f4f4f2;font:500 15px/1.6 Inter,system-ui,-apple-system,sans-serif;text-align:center;padding:24px';
      document.body.appendChild(el);
    }
    el.textContent = '';
    text.split('\n').forEach((line, i) => {
      if (i) el.appendChild(document.createElement('br'));
      el.appendChild(document.createTextNode(line));
    });
    el.style.display = 'flex';
  }
  function ungate() { const el = document.getElementById('pf-gate'); if (el) el.style.display = 'none'; }

  // notch and Telegram's floating buttons, as CSS variables --ti --li --ri --bi (px)
  function insets() {
    const tg = P.tg, a = tg.safeAreaInset || {}, c = tg.contentSafeAreaInset || {}, fs = !!tg.isFullscreen;
    const r = document.documentElement.style;
    r.setProperty('--ti', (fs ? (a.top || 0) + (c.top || 0) : 0) + 'px');
    r.setProperty('--li', ((a.left || 0) + (c.left || 0)) + 'px');
    r.setProperty('--ri', ((a.right || 0) + (c.right || 0)) + 'px');
    r.setProperty('--bi', (a.bottom || 0) + 'px');
    window.dispatchEvent(new Event('platform-insets'));
  }

  // quiet: the page shows its own splash while connecting, only errors cover it
  P.boot = async function (opts) {
    if (!(opts && opts.quiet)) gate('Подключение к Telegram...');
    let ok = !!(window.Telegram && window.Telegram.WebApp);
    if (!ok) ok = (await loadScript(ROOT + 'telegram-web-app.js', 8000)) && !!window.Telegram;
    if (!ok) ok = (await loadScript('https://telegram.org/js/telegram-web-app.js', 8000)) && !!window.Telegram;
    if (!ok) { gate('Не удалось подключиться к Telegram.\nЗакрой и открой снова.'); return null; }
    const tg = (P.tg = window.Telegram.WebApp);
    if (!tg.initData) { gate('Это открывается только\nчерез Telegram-бота.'); return null; }
    try {
      tg.ready(); tg.expand();
      tg.disableVerticalSwipes && tg.disableVerticalSwipes();
      tg.setHeaderColor && tg.setHeaderColor('#0b0806');
      tg.setBackgroundColor && tg.setBackgroundColor('#0b0806');
    } catch (e) {}
    const u = (tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
    if (!ALLOW.includes(Number(u.id))) {
      gate('Нет доступа.\nТвой Telegram ID: ' + String(u.id || '?').replace(/\D/g, ''));
      return null;
    }
    for (const ev of ['safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged', 'viewportChanged']) {
      try { tg.onEvent(ev, insets); } catch (e) {}
    }
    try {
      if (['ios', 'android', 'android_x'].includes(tg.platform) && tg.isVersionAtLeast && tg.isVersionAtLeast('8.0') && !tg.isFullscreen)
        tg.requestFullscreen();
    } catch (e) {}
    insets();
    ungate();
    P.user = { id: u.id, name: u.first_name || u.username || 'Игрок', username: u.username || '', photo: u.photo_url || '' };
    return P.user;
  };

  P.home = () => { location.href = ROOT; };
  P.back = fn => {
    const b = P.tg && P.tg.BackButton;
    if (!b) return;
    if (fn) { b.offClick && b.offClick(P._backFn); P._backFn = fn; b.onClick(fn); b.show(); } else b.hide();
  };
  P.haptic = (kind = 'light') => {
    try {
      const h = P.tg && P.tg.HapticFeedback;
      if (!h) return;
      kind === 'select' ? h.selectionChanged() : h.impactOccurred(kind);
    } catch (e) {}
  };

  // CloudStorage keeps at most 4096 characters per key, so values are split into chunks.
  // Each game gets its own prefix, so games never overwrite each other's saves.
  P.cloud = function (ns) {
    const cs = P.tg && P.tg.CloudStorage;
    const call = (fn, ...a) => new Promise((res, rej) => cs[fn](...a, (err, v) => (err ? rej(err) : res(v))));
    // allowed key characters: letters, digits, _ and -
    const k = key => (ns + '_' + key).replace(/[^\w-]/g, '_').slice(0, 100);
    return {
      async get(key) {
        if (!cs) return null;
        const n = +(await call('getItem', k(key) + '_n')) || 0;
        if (!n) return null;
        const keys = Array.from({ length: n }, (_, i) => k(key) + '_' + i);
        const parts = await call('getItems', keys);
        try { return JSON.parse(keys.map(x => parts[x] || '').join('')); } catch (e) { return null; }
      },
      async set(key, value) {
        if (!cs) return;
        const txt = JSON.stringify(value), n = Math.max(1, Math.ceil(txt.length / 4000));
        for (let i = 0; i < n; i++) await call('setItem', k(key) + '_' + i, txt.slice(i * 4000, (i + 1) * 4000));
        await call('setItem', k(key) + '_n', String(n));
      },
    };
  };
})();

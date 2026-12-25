/* Overflow on PlayMeen: access check, cloud save, Telegram's Back button, insets and haptics.
   The game itself is plain scripts that share globals, so they are loaded in order after the save has arrived. */
const FILES = ['songs.js', 'songs2.js', 'audio.js', 'world.js', 'scenery.js', 'lands.js', 'cat.js', 'beasts.js', 'levels.js', 'levels2.js', 'journey.js', 'road2.js', 'views.js', 'road3.js', 'levels30.js', 'levels35.js', 'foes.js', 'game.js', 'bosses.js', 'bosses2.js', 'bosses35.js', 'plane.js', 'progs.js', 'rivals.js', 'meta.js', 'menu.js', 'cut.js', 'foes2.js', 'render.js', 'story.js', 'tale.js', 'arena.js', 'arenabot.js', 'arenaui.js', 'input.js'];
const KEY_ = 'ovf6', AT_ = 'ovf6at';

(async () => {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const me = local ? { id: 0 } : await Platform.boot();
  if (!me) return;

  // Telegram's own buttons lie over the page: keep the game out from under them
  const read = () => {
    const v = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;
    window.INS = { t: v('--ti'), r: v('--ri'), b: v('--bi') * 0.4, l: v('--li') };
  };
  read();

  // the newest save wins: this phone's copy or the one in Telegram CloudStorage
  const cloud = local ? null : Platform.cloud('overflow');
  let sent = null;
  try {
    const c = cloud && await Promise.race([cloud.get('save'), new Promise(r => setTimeout(() => r(null), 4000))]);
    if (c && c.s && c.at > (+localStorage.getItem(AT_) || 0)) {
      localStorage.setItem(KEY_, c.s);
      localStorage.setItem(AT_, c.at);
    }
    sent = localStorage.getItem(KEY_);
  } catch (e) {}

  for (const f of FILES) {
    await new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = f; s.onload = ok; s.onerror = bad;
      document.body.appendChild(s);
    });
  }

  let busy = false;
  const push = async () => {
    try {
      const s = localStorage.getItem(KEY_);
      if (busy || !s || s === sent) return;
      const at = Date.now();
      localStorage.setItem(AT_, at);
      busy = true;
      if (cloud) await cloud.set('save', { s, at });
      sent = s;
    } catch (e) {} finally { busy = false; }
  };
  setInterval(push, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
  addEventListener('platform-insets', () => { read(); size(); });

  // Back: out of a screen, then out of the game
  Platform.back(async () => {
    if (ld) return;
    if (scr === 'home') { await push(); Platform.home(); } else if (st) storyNext(); else backKey();
  });

  for (const [k, kind] of [['hurt', 'heavy'], ['boom', 'medium'], ['hit', 'light'], ['wall', 'light'], ['check', 'medium']]) {
    const f = S[k];
    S[k] = (...a) => { f(...a); Platform.haptic(kind); };
  }
})();

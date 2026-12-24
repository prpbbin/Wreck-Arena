/* After the game: save every file on the phone, and say so on the title screen. */
(async () => {
  const BUILD = 6;
  const say = document.createElement('div');
  say.id = 'off';
  $('app').appendChild(say);
  const show = (en, ru) => { say.textContent = (en ? en + ' · ' : '') + 'version ' + BUILD; $('ok').textContent = ru; };
  setInterval(() => { say.hidden = !(scr === 'home' && boot); }, 300);
  if (!('serviceWorker' in navigator)) return show('', 'Этот браузер не умеет сохранять игру. Открой ссылку в Safari.');
  const had = !!navigator.serviceWorker.controller;
  // a new version has just been saved: start it at once if the game has not begun
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && scr === 'home' && boot) location.reload(); });
  if (!had) show('Saving the game on this phone...', 'Сохраняю игру…');
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    const w = reg.installing;
    if (w && !had) w.addEventListener('statechange', () => {
      if (w.state === 'redundant') show('Not saved yet. Turn the VPN off and open the game again', 'Не сохранилось. Выключи VPN и открой страницу ещё раз.');
    });
    await navigator.serviceWorker.ready;
    show(had ? '' : 'Saved. Now it works without internet', 'Готово, теперь добавь игру на экран.');
  } catch (e) {
    show(had ? '' : 'Not saved yet. Turn the VPN off and open the game again', 'Не сохранилось. Выключи VPN и открой страницу ещё раз.');
  }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
})();

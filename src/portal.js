// Portal page only. A portal shows the game in a frame inside its own page, which
// must not scroll or open menus while someone plays.
(function () {
  const stop = (event) => event.preventDefault();
  window.addEventListener('wheel', stop, { passive: false });
  window.addEventListener('contextmenu', stop);
  // A click inside the frame gives the game the keyboard.
  window.addEventListener('pointerdown', () => {
    window.focus();
    const canvas = document.getElementById('game');
    if (canvas) canvas.focus({ preventScroll: true });
  });
})();

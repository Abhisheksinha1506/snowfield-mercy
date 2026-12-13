(() => {
  const cv = document.getElementById('game');
  const LW = 960, LH = 540;
  function fit() {
    const d = Math.min(2, window.devicePixelRatio || 1);
    const s = Math.min(window.innerWidth / LW, window.innerHeight / LH);
    const w = Math.round(LW * s), h = Math.round(LH * s);
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.style.position = 'fixed';
    cv.style.left = Math.round((window.innerWidth - w) / 2) + 'px';
    cv.style.top = Math.round((window.innerHeight - h) / 2) + 'px';
    cv._dpr = d * (w / LW);
  }
  fit();
  addEventListener('resize', fit);
  const ctx = cv.getContext('2d');
  let s = UNP_SIM.newGame();
  const keys = {};
  let prevZ = false, prevX = false, prevW = false, prevS = false;

  function input() {
    return {
      // field movement (WASD)
      up: !!(keys['w'] || keys['arrowup']), down: !!(keys['s'] || keys['arrowdown']),
      left: !!(keys['a'] || keys['arrowleft']), right: !!(keys['d'] || keys['arrowright']),
      // battle soul (arrows)
      mup: !!keys['arrowup'], mdown: !!keys['arrowdown'], mleft: !!keys['arrowleft'], mright: !!keys['arrowright'],
      // menu edges: W/S navigate, Z confirm, X cancel
      upEdge: !!keys['w'] && !prevW, downEdge: !!keys['s'] && !prevS,
      confirmEdge: (keys['z'] || keys['enter'] || keys[' ']) && !prevZ,
      cancelEdge: (keys['x'] || keys['escape']) && !prevX,
    };
  }

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    keys[k] = true;
    keys[e.key] = true;

    if (s.scene === 'title' && (k === 'z' || k === 'enter' || k === ' ')) { s.scene = 'field'; }
    else if (s.scene === 'dialog' && (k === 'z' || k === 'enter' || k === ' ')) { UNP_SIM.advanceDialog(s); }
    else if (s.scene === 'gameover' && k === 'r') { s = UNP_SIM.retry(s); }
    else if (s.scene === 'gameover' && k === 'enter') { s = UNP_SIM.newGame(); }
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; keys[e.key] = false; });

  let last = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const inp = input();
    prevZ = !!(keys['z'] || keys['enter'] || keys[' ']);
    prevX = !!(keys['x'] || keys['escape']);
    prevW = !!keys['w']; prevS = !!keys['s'];
    UNP_SIM.update(s, dt, inp);
    UNP_RENDER.draw(s, cv);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

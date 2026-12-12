const UNP_RENDER = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).UNP_DATA;
  const T = D.TILE;

  function draw(s, cv) {
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    if (s.scene === 'title') return drawTitle(ctx, W, H);
    if (s.scene === 'gameover') { drawField(s, ctx, W, H); drawGameOver(ctx, W, H); return; }
    if (s.scene === 'field') { drawField(s, ctx, W, H); drawHUD(s, ctx, W, H); return; }
    if (s.scene === 'dialog') { drawDialog(ctx, W, H, s.dialog); return; }
    if (s.scene === 'battle') return drawBattle(s, ctx, W, H);
  }

  // ---------- field ----------
  function drawField(s, ctx, W, H) {
    // camera centers player
    const camX = Math.max(0, Math.min(SIM_W() - W, s.px - W / 2));
    const camY = Math.max(0, Math.min(SIM_H() - H, s.py - H / 2));
    function SIM_W() { return D.MAP[0].length * T; }
    function SIM_H() { return D.MAP.length * T; }
    ctx.fillStyle = '#0e1420'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-camX, -camY);
    for (let y = 0; y < D.MAP.length; y++) for (let x = 0; x < D.MAP[0].length; x++) {
      const ch = D.MAP[y][x];
      let c;
      if (ch === '#') c = '#1a2436';
      else if (ch === '~') c = '#14304a';
      else if (ch === ',') c = '#dfe8f2';
      else c = '#dfe8f2';
      ctx.fillStyle = c; ctx.fillRect(x * T, y * T, T, T);
      if (ch === ',') { ctx.fillStyle = '#cdd8e6'; ctx.fillRect(x * T, y * T + T - 2, T, 2); }
      if (ch === 'E' || ch === 'B') {
        const key = x + ',' + y;
        if (!s.defeated.has(key)) {
          ctx.fillStyle = ch === 'B' ? '#ffd76a' : '#7fd4ff';
          ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
          ctx.fillText(ch === 'B' ? '◆' : '●', x * T + T / 2, y * T + T / 2 + 4);
        }
      }
    }
    // player (Wren — small white figure)
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(s.px, s.py - 4, 5, 0, Math.PI * 2); ctx.fill(); // head
    ctx.fillStyle = '#8899bb';
    ctx.fillRect(s.px - 4, s.py - 1, 8, 9); // body
    // hp bar
    ctx.fillStyle = '#333'; ctx.fillRect(s.px - 12, s.py + 12, 24, 4);
    ctx.fillStyle = s.hp / s.hpMax > 0.3 ? '#6f6' : '#f66';
    ctx.fillRect(s.px - 12, s.py + 12, 24 * (s.hp / s.hpMax), 4);
    ctx.restore();
  }

  function drawHUD(s, ctx, W, H) {
    ctx.fillStyle = '#aab4c8'; ctx.font = '12px monospace'; ctx.textAlign = 'left';
    ctx.fillText('HP ' + Math.ceil(s.hp) + '/' + s.hpMax, 10, 20);
    ctx.fillText('Items: ' + Object.keys(s.items).filter(k => s.items[k] > 0).map(k => D.ITEMS[k].name + '×' + s.items[k]).join('  '), 10, 36);
    ctx.fillStyle = '#667'; ctx.font = '11px monospace';
    ctx.fillText('WASD move · find the glowing markers', 10, H - 10);
  }

  // ---------- dialog ----------
  function drawDialog(ctx, W, H, d) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    // letterbox field glimpse
    ctx.fillStyle = '#dfe8f2'; ctx.fillRect(0, 0, W, H * 0.45);
    ctx.fillStyle = '#1a2436';
    for (let i = 0; i < 8; i++) { const tx = 40 + i * 90; ctx.beginPath(); ctx.moveTo(tx, H * 0.45); ctx.lineTo(tx + 30, H * 0.45 - 60 - (i % 3) * 18); ctx.lineTo(tx + 60, H * 0.45); ctx.fill(); }
    // text box
    ctx.fillStyle = 'rgba(8,10,16,0.92)'; ctx.fillRect(20, H * 0.5, W - 40, H * 0.42);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; ctx.strokeRect(20, H * 0.5, W - 40, H * 0.42);
    ctx.fillStyle = '#ffe9a8'; ctx.font = '16px Georgia'; ctx.textAlign = 'left';
    const line = d.lines[d.idx];
    wrapText(ctx, line, 40, H * 0.5 + 34, W - 80, 24);
    ctx.fillStyle = '#889'; ctx.font = '12px monospace'; ctx.textAlign = 'right';
    ctx.fillText('Z ▸', W - 40, H * 0.5 + H * 0.42 - 14);
  }

  // ---------- battle ----------
  function drawBattle(s, ctx, W, H) {
    const b = s.battle;
    // background: white battle box bottom, dark top
    ctx.fillStyle = '#0a0d14'; ctx.fillRect(0, 0, W, H * 0.62);
    ctx.fillStyle = '#f4f6fa'; ctx.fillRect(0, H * 0.62, W, H * 0.38);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.strokeRect(0, H * 0.62, W, H * 0.38);

    // enemy (top center)
    const ex = W / 2, ey = H * 0.3;
    drawEnemy(ctx, b, ex, ey);
    // enemy name + hp
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
    ctx.fillText(b.name + '  LV ' + (b.boss ? '???' : '1'), ex, ey + (b.boss ? 90 : 60));
    const bw = 220;
    ctx.fillStyle = '#333'; ctx.fillRect(ex - bw / 2, ey + (b.boss ? 98 : 68), bw, 10);
    ctx.fillStyle = '#e05555'; ctx.fillRect(ex - bw / 2, ey + (b.boss ? 98 : 68), bw * Math.max(0, b.hp / b.hpMax), 10);
    ctx.fillStyle = '#889'; ctx.font = '11px monospace';
    ctx.fillText(Math.max(0, Math.ceil(b.hp)) + ' / ' + b.hpMax, ex, ey + (b.boss ? 122 : 92));

    // player hp (left)
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left';
    ctx.fillText('Wren', 20, H * 0.62 + 24);
    ctx.fillStyle = '#333'; ctx.fillRect(20, H * 0.62 + 32, 160, 10);
    ctx.fillStyle = s.hp / s.hpMax > 0.3 ? '#5ec85e' : '#e05555';
    ctx.fillRect(20, H * 0.62 + 32, 160 * Math.max(0, s.hp / s.hpMax), 10);
    ctx.fillStyle = '#667'; ctx.font = '10px monospace';
    ctx.fillText('LV 1', 20, H * 0.62 + 58);

    // soul box
    const bx = b.boxX, by = b.boxY;
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, b.boxW, b.boxH);
    // soul
    const sx = bx + b.boxW / 2 + b.soulX, sy = by + b.boxH / 2 + b.soulY;
    ctx.fillStyle = '#4aa8ff';
    ctx.beginPath(); ctx.arc(sx, sy, D.SOUL.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx - 1.5, sy - 1.5, 1.8, 0, Math.PI * 2); ctx.fill();

    // bullets
    for (const bl of b.bullets) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.5; ctx.stroke();
    }

    // menu / phases
    drawBattleUI(s, ctx, W, H, b);

    // message
    if (s.msg && s.msgT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(W / 2 - 200, H * 0.55, 400, 30);
      ctx.fillStyle = '#ffe9a8'; ctx.font = '14px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(s.msg, W / 2, H * 0.55 + 20);
    }
    if (s.hp <= 0) { /* gameover scene handles */ }
  }

  function drawEnemy(ctx, b, x, y) {
    ctx.save(); ctx.translate(x, y);
    if (b.enemyKey === 'puff') {
      ctx.fillStyle = b.color;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((i - 2) * 18, Math.sin(i * 2.3) * 6, 16 + (i % 2) * 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#222'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
      ctx.fillText('· ·', 0, 8);
    } else if (b.enemyKey === 'frosty') {
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.ellipse(0, 10, 26, 20, 0, 0, Math.PI * 2); ctx.fill(); // body
      ctx.beginPath(); ctx.arc(0, -14, 14, 0, Math.PI * 2); ctx.fill(); // head
      // antlers
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(-14, -40); ctx.moveTo(6, -24); ctx.lineTo(14, -40); ctx.stroke();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-5, -15, 2, 0, Math.PI * 2); ctx.arc(5, -15, 2, 0, Math.PI * 2); ctx.fill();
    } else { // boss
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.ellipse(0, 20, 44, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -22, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-10, -38); ctx.lineTo(-26, -64); ctx.moveTo(-10, -40); ctx.lineTo(-4, -62); ctx.moveTo(10, -38); ctx.lineTo(26, -64); ctx.moveTo(10, -40); ctx.lineTo(4, -62); ctx.stroke();
      // hollow eyes
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(-9, -24, 5, 0, Math.PI * 2); ctx.arc(9, -24, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-9, -24, 2, 0, Math.PI * 2); ctx.arc(9, -24, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawBattleUI(s, ctx, W, H, b) {
    const y0 = H * 0.66;
    if (b.phase === 'enemy') {
      ctx.fillStyle = '#c0392b'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
      ctx.fillText('* ' + b.name + ' attacks! *', W / 2, y0 + 10);
      return;
    }
    if (b.phase === 'fight') {
      // attack bar
      const bx = W / 2 - 110, by = H - 60;
      ctx.fillStyle = '#333'; ctx.fillRect(bx, by, 220, 14);
      ctx.fillStyle = '#5ec85e'; ctx.fillRect(bx + 88, by, 44, 14); // sweet zone ~0.4-0.6
      ctx.fillStyle = '#ffd76a';
      const mx = bx + b.barT * 220;
      ctx.fillRect(mx - 2, by - 4, 4, 22);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
      ctx.fillText('Z — strike!', W / 2, by - 12);
      return;
    }
    // menu
    const MENU = UNP_SIM._internals ? null : null;
    const items = b.phase === 'act' ? D.ENEMIES[b.enemyKey].acts.map(a => a.name)
      : b.phase === 'item' ? Object.keys(s.items).filter(k => s.items[k] > 0).map(k => D.ITEMS[k].name + ' ×' + s.items[k])
      : b.phase === 'mercy' ? ['Spare ' + b.name]
      : ['FIGHT', 'ACT', 'ITEM', 'MERCY'];
    const sel = b.phase === 'menu' ? b.menuIdx : b.phase === 'act' ? b.actIdx : b.phase === 'item' ? b.itemIdx : 0;
    ctx.font = 'bold 16px monospace'; ctx.textAlign = 'left';
    items.forEach((it, i) => {
      const x = W / 2 - 200 + (i % 2) * 210, y = y0 + 26 + Math.floor(i / 2) * 30;
      if (i === sel) { ctx.fillStyle = '#ffd76a'; ctx.fillText('▶ ' + it, x, y); }
      else { ctx.fillStyle = '#cfd8ea'; ctx.fillText('  ' + it, x, y); }
    });
    // act description
    if (b.phase === 'act') {
      const a = D.ENEMIES[b.enemyKey].acts[b.actIdx];
      ctx.fillStyle = '#889'; ctx.font = '12px Georgia'; ctx.textAlign = 'center';
      wrapText(ctx, a.desc, W / 2, y0 + 100, W - 120, 18);
    }
    ctx.fillStyle = '#778'; ctx.font = '11px monospace'; ctx.textAlign = 'right';
    ctx.fillText('W/S select · Z confirm · X back', W - 14, H - 10);
  }

  function drawTitle(ctx, W, H) {
    ctx.fillStyle = '#07090f'; ctx.fillRect(0, 0, W, H);
    // snow
    ctx.fillStyle = '#dfe8f2';
    for (let i = 0; i < 60; i++) {
      const x = (i * 137.5) % W, y = (i * 89.3 + performance.now() * 0.02 * (i % 5 + 1)) % H;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('SNOWFIELD MERCY', W / 2, H / 2 - 60);
    ctx.fillStyle = '#7fd4ff'; ctx.font = '20px Georgia';
    ctx.fillText('Snow Stag', W / 2, H / 2 - 28);
    ctx.fillStyle = '#8899aa'; ctx.font = '13px monospace';
    ctx.fillText('Fight, talk or show mercy', W / 2, H / 2 + 8);
    ctx.fillText('Bullet-hell battles · ACT · ITEM · MERCY · spare what you can', W / 2, H / 2 + 34);
    ctx.fillStyle = '#ffe9a8'; ctx.font = '15px monospace';
    ctx.fillText('PRESS Z', W / 2, H / 2 + 90);
    ctx.fillStyle = '#556'; ctx.font = '11px monospace';
    ctx.fillText('Field: WASD · Battle: arrows move soul · W/S menu · Z confirm · X cancel', W / 2, H - 24);
  }

  function drawGameOver(ctx, W, H) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e05555'; ctx.font = 'bold 30px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', W / 2, H / 2 - 10);
    ctx.fillStyle = '#aab'; ctx.font = '14px monospace';
    ctx.fillText('The nihilism prevails.', W / 2, H / 2 + 22);
    ctx.fillStyle = '#ffe9a8'; ctx.font = '14px monospace';
    ctx.fillText('Press R to try again', W / 2, H / 2 + 56);
  }

  function wrapText(ctx, text, x, y, maxW, lh) {
    const words = text.split(' '); let line = '', yy = y;
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; }
      else line = t;
    }
    ctx.fillText(line, x, yy);
  }

  return { draw };
})();
if (typeof window !== 'undefined') window.UNP_RENDER = UNP_RENDER;
if (typeof module !== 'undefined') module.exports = UNP_RENDER;

// Snowfield Mercy — canvas renderer.
// The field is a snowy pine forest seen from above: trodden paths, frozen
// ice, a stone-ringed clearing for the stag, glowing wisps where encounters
// wait and Wren in a red scarf. Falling snow drifts over everything. Talks
// show the enemy in a moonlit clearing above a frosted text box. Battles
// show the enemy under an aurora, a glowing soul arena where ice shards
// fly, a command panel, Wren's status and the strike meter. Reads the state
// and draws it; it never changes the rules.
//
// game.js gives a 960x540 logical screen scaled to the window; drawing uses
// those logical units so the sim's battle box and bullets line up.
const UNP_RENDER = (() => {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const D = G.UNP_DATA;
  const T = D.TILE, MW = D.MAP[0].length * T, MH = D.MAP.length * T;
  const LW = 960, LH = 540;
  const FONT = "Georgia,'Times New Roman',serif";
  const UI = "'Trebuchet MS','Segoe UI',system-ui,sans-serif";
  const INK = '#070a12';
  const MENU = ['FIGHT', 'ACT', 'ITEM', 'MERCY'];
  const MENU_ICON = { FIGHT: '⚔', ACT: '✎', ITEM: '✚', MERCY: '❄' };
  const SNOWFLAKES = 90;
  const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const look = { last: 0, field: null, face: 1, px: null, step: 0 };
  let ctx = null;

  function begin(cv) {
    ctx = cv.getContext('2d');
    const v = FX.view, now = performance.now() / 1000;
    v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now; v.t += v.dt; v.calm = calmQuery.matches;
    const k = cv.width / LW;
    v.k = k; v.x = 0; v.y = 0; v.w = LW; v.h = LH;
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = 1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    return { W: LW, H: LH, t: v.t, dt: v.dt };
  }
  const fill = (c, lw) => FX.ink(ctx, c, lw == null ? 2 : lw, INK);
  const pulse = t => FX.view.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;

  function snow(W, H, t, n, alpha) {
    ctx.fillStyle = `rgba(240,246,255,${alpha})`;
    for (let i = 0; i < n; i++) {
      const sp = 14 + FX.rnd(i) * 30, sz = 1 + FX.rnd(i * 7) * 2.2;
      const x = (FX.rnd(i * 3) * W + (FX.view.calm ? 0 : Math.sin(t * 0.7 + i) * 14)) % W;
      const y = (FX.rnd(i * 5) * H + (FX.view.calm ? 0 : t * sp)) % H;
      FX.disc(ctx, x, y, sz); ctx.fill();
    }
  }
  function pine(x, y, s, dark) {
    FX.disc(ctx, x + s * 0.25, y + s * 0.85, s * 0.55, s * 0.18); ctx.fillStyle = 'rgba(30,50,80,.25)'; ctx.fill();
    ctx.fillStyle = '#4e342e'; ctx.fillRect(x - s * 0.06, y + s * 0.4, s * 0.12, s * 0.45);
    for (let i = 0; i < 3; i++) {
      const w = s * (0.55 - i * 0.12), top = y - s * 0.55 + i * s * 0.3;
      FX.poly(ctx, [x, top - s * 0.25, x + w, top + s * 0.35, x - w, top + s * 0.35]); fill(dark ? '#16303a' : ['#1f4a3e', '#24574a', '#2b6354'][i], 1.4);
      FX.poly(ctx, [x, top - s * 0.25, x + w * 0.55, top + s * 0.08, x - w * 0.55, top + s * 0.08]); ctx.fillStyle = 'rgba(240,248,255,.85)'; ctx.fill();
    }
  }
  function aurora(W, H, t) {
    for (let b = 0; b < 3; b++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) { const y = H * (0.12 + b * 0.06) + Math.sin(x * 0.008 + (FX.view.calm ? 0 : t * 0.5) + b) * 22; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.strokeStyle = ['rgba(80,255,190,.18)', 'rgba(120,180,255,.14)', 'rgba(200,120,255,.10)'][b]; ctx.lineWidth = 26 - b * 6; ctx.stroke();
    }
  }

  // ---------- field ----------
  function fieldImage() {
    if (look.field) return look.field;
    const c = document.createElement('canvas'); c.width = MW * 2; c.height = MH * 2;
    const g = c.getContext('2d'); g.scale(2, 2); g.lineJoin = 'round'; g.lineCap = 'round';
    const prev = ctx; ctx = g;
    g.fillStyle = FX.fade(g, 0, 0, MW, MH, ['#e9f1fa', '#dbe6f2', '#e4edf7']); g.fillRect(0, 0, MW, MH);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(150,175,210,${0.08 + FX.rnd(i) * 0.1})`; FX.disc(g, FX.rnd(i * 3) * MW, FX.rnd(i * 5) * MH, 3 + FX.rnd(i * 7) * 9, 2 + FX.rnd(i * 11) * 4); g.fill(); }
    for (let y = 0; y < D.MAP.length; y++) for (let x = 0; x < D.MAP[0].length; x++) {
      const ch = D.MAP[y][x], px = x * T, py = y * T;
      if (ch === ',') { g.fillStyle = 'rgba(170,190,215,.28)'; g.fillRect(px, py + 4, T, T - 8); if ((x + y) % 3 === 0) { g.fillStyle = 'rgba(120,140,170,.35)'; FX.disc(g, px + 7, py + 9, 2, 3); g.fill(); FX.disc(g, px + 15, py + 15, 2, 3); g.fill(); } }
      if (ch === '.' || ch === 'B') { g.fillStyle = 'rgba(200,215,235,.9)'; g.fillRect(px, py, T, T); }
      if (ch === '~') { g.fillStyle = FX.fade(g, px, py, px + T, py + T, ['#9fd3f0', '#cbe9fb']); g.fillRect(px, py, T, T); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px + 3, py + 18); g.lineTo(px + 14, py + 6); g.stroke(); }
    }
    // stone ring around the clearing
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, cx = 19 * T, cy = 19.5 * T; FX.disc(g, cx + Math.cos(a) * 4.2 * T, cy + Math.sin(a) * 2.2 * T, 7, 5); FX.ink(g, '#8a94a6', 1.5, INK); }
    for (let y = 0; y < D.MAP.length; y++) for (let x = 0; x < D.MAP[0].length; x++) if (D.MAP[y][x] === '#') pine(x * T + T / 2, y * T + T / 2, T * 1.1, y === 0 || y === D.MAP.length - 1 || x === 0 || x === D.MAP[0].length - 1);
    ctx = prev;
    return (look.field = c);
  }
  function wren(x, y, t, moving, scale) {
    const bob = moving && !FX.view.calm ? Math.abs(Math.sin(t * 10)) * 2 : 0, f = look.face;
    ctx.save(); ctx.translate(x, y - bob); ctx.scale(f * scale, scale);
    FX.disc(ctx, 0, 10 + bob, 8, 3); ctx.fillStyle = 'rgba(40,60,100,.25)'; ctx.fill();
    const leg = moving && !FX.view.calm ? Math.sin(t * 10) * 3 : 0;
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(-2 + leg, 10); ctx.moveTo(2, 4); ctx.lineTo(2 - leg, 10); ctx.stroke();
    FX.box(ctx, -5, -4, 10, 10, 3); fill('#5c6f99', 1.5);
    FX.disc(ctx, 0, -9, 5.5); fill('#f3d7bf', 1.5);
    FX.poly(ctx, [-6, -11, 6, -11, 4, -16, -4, -16]); fill('#3b4a6b', 1.2);         // hat
    FX.box(ctx, -6, -5, 12, 3, 1.5); fill('#d84343', 1);                              // scarf
    ctx.fillStyle = '#d84343'; ctx.fillRect(-7 - (moving && !FX.view.calm ? Math.sin(t * 12) * 1.5 : 0), -4, 3, 6);
    ctx.fillStyle = INK; ctx.fillRect(1.5, -10, 1.5, 1.5);
    ctx.restore();
  }
  function field(s, W, H, t, dt) {
    const camX = Math.max(0, Math.min(MW - W, s.px - W / 2)), camY = Math.max(0, Math.min(MH - H, s.py - H / 2));
    const ox = MW < W ? (W - MW) / 2 : -camX, oy = MH < H ? (H - MH) / 2 : -camY;
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, H, ['#0e1628', '#18233a']); ctx.fillRect(0, 0, W, H);
    snow(W, H, t, 30, 0.25);
    ctx.save(); ctx.translate(ox, oy);
    ctx.drawImage(fieldImage(), 0, 0, MW, MH);
    for (let y = 0; y < D.MAP.length; y++) for (let x = 0; x < D.MAP[0].length; x++) {
      const ch = D.MAP[y][x]; if (ch !== 'E' && ch !== 'B') continue;
      if (s.defeated.has(x + ',' + y)) continue;
      const cx = x * T + T / 2, cy = y * T + T / 2 + (FX.view.calm ? 0 : Math.sin(t * 2 + x) * 3), boss = ch === 'B';
      FX.glow(ctx, cx, cy, boss ? 26 : 18, boss ? '#ffd76a' : '#7fd4ff', 0.55 * pulse(t + x));
      FX.disc(ctx, cx, cy, boss ? 5 : 4); ctx.fillStyle = boss ? '#fff2c0' : '#e8f8ff'; ctx.fill();
      if (boss) { ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 3, cy - 4); ctx.lineTo(cx - 7, cy - 11); ctx.moveTo(cx + 3, cy - 4); ctx.lineTo(cx + 7, cy - 11); ctx.stroke(); }
    }
    const moving = look.px != null && Math.hypot(s.px - look.px, s.py - look.py) > 0.05;
    if (look.px != null && Math.abs(s.px - look.px) > 0.05) look.face = s.px > look.px ? 1 : -1;
    look.px = s.px; look.py = s.py;
    wren(s.px, s.py, t, moving, 1.2);
    ctx.restore();
    snow(W, H, t, SNOWFLAKES, 0.8);
    FX.vignette(ctx, 0.3);
    void dt;
  }
  function hud(s, W, H, t) {
    FX.box(ctx, 14, 14, 250, 44, 10); fill('rgba(10,16,30,.82)', 2);
    FX.text(ctx, 'WREN', 30, 34, { size: 13, weight: 900, font: UI, color: '#ffe9a8', align: 'left' });
    FX.text(ctx, `HP ${Math.ceil(s.hp)}/${s.hpMax}`, 248, 34, { size: 12, weight: 800, font: UI, color: '#e3ecf8', align: 'right' });
    FX.bar(ctx, 30, 42, 218, 8, Math.max(0, s.hp / s.hpMax), s.hp / s.hpMax > 0.3 ? ['#b9f6ca', '#43a047'] : ['#ff8a80', '#d32f2f']);
    const items = Object.keys(s.items).filter(k => s.items[k] > 0);
    items.forEach((k, i) => {
      const x = 14 + i * 140;
      FX.box(ctx, x, 64, 132, 24, 12); fill('rgba(10,16,30,.75)', 1.5);
      FX.text(ctx, `${D.ITEMS[k].name} ×${s.items[k]}`, x + 66, 80, { size: 11, weight: 700, font: UI, color: '#cfe3ff', fit: 120 });
    });
    const left = countLeft(s);
    FX.box(ctx, W - 194, 14, 180, 30, 10); fill('rgba(10,16,30,.82)', 2);
    FX.text(ctx, `Spared ${s.spared.length} · Fought ${s.kills} · ${left} left`, W - 104, 34, { size: 11, weight: 700, font: UI, color: '#cfe3ff', fit: 168 });
    if (s.msg && s.msgT > 0) { ctx.globalAlpha = Math.min(1, s.msgT * 2); FX.box(ctx, W / 2 - 200, H - 72, 400, 30, 15); fill('rgba(10,16,30,.85)', 2); FX.text(ctx, s.msg, W / 2, H - 52, { size: 14, weight: 400, font: FONT, color: '#ffe9a8', fit: 380 }); ctx.globalAlpha = 1; }
    FX.text(ctx, 'WASD move · walk into the glowing wisps', 14, H - 12, { size: 11, weight: 400, font: UI, color: '#9fb0cc', align: 'left' });
    void t;
  }
  function countLeft(s) { let n = 0; D.MAP.forEach((row, y) => row.split('').forEach((ch, x) => { if ((ch === 'E' || ch === 'B') && !s.defeated.has(x + ',' + y)) n++; })); return n; }

  // ---------- enemies ----------
  function enemy(key, color, x, y, t, scale, hurt) {
    const bob = FX.view.calm ? 0 : Math.sin(t * 2) * 4;
    ctx.save(); ctx.translate(x + (hurt ? Math.sin(t * 60) * 4 : 0), y + bob); ctx.scale(scale, scale);
    FX.glow(ctx, 0, 0, 90, color, 0.3);
    if (key === 'puff') {
      FX.disc(ctx, 0, 54, 40, 7); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
      const puffs = [[-26, 6, 18], [-10, -8, 22], [12, -6, 21], [28, 8, 17], [0, 12, 24]];
      for (const [px, py, r] of puffs) { FX.disc(ctx, px, py, r); fill(FX.fade(ctx, 0, -30, 0, 30, ['#ffffff', color, '#a6bfd8']), 2.5); }
      for (const [px, py, r] of puffs) { FX.disc(ctx, px - r * 0.2, py - r * 0.3, r * 0.6); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); }
      ctx.fillStyle = INK; FX.disc(ctx, -9, 6, 3, 1.4); ctx.fill(); FX.disc(ctx, 9, 6, 3, 1.4); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-5, 18); ctx.lineTo(5, 18); ctx.stroke();
      if (!FX.view.calm) for (let i = 0; i < 5; i++) { const yy = 34 + ((t * 30 + i * 9) % 30); ctx.fillStyle = 'rgba(200,220,240,.7)'; FX.disc(ctx, -20 + i * 10, yy, 1.6); ctx.fill(); }
    } else {
      const boss = key === 'boss', s = boss ? 1.3 : 1;
      ctx.scale(s, s);
      FX.disc(ctx, 0, 58, 44, 8); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
      for (const lx of [-20, -8, 8, 20]) { FX.box(ctx, lx - 3, 26, 6, 30, 3); fill(boss ? '#b38b46' : '#c9e6f7', 1.8); }
      FX.disc(ctx, 0, 18, 32, 20); fill(FX.fade(ctx, 0, 0, 0, 40, boss ? ['#ffe39a', color, '#9c7a34'] : ['#eaf7ff', color, '#7fb3d4']), 2.5);
      FX.disc(ctx, -6, 12, 18, 8); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
      FX.poly(ctx, [-10, 4, -6, -16, 6, -16, 10, 4]); fill(boss ? '#d9b465' : '#b6dcf2', 2);   // neck
      FX.disc(ctx, 0, -22, 13, 11); fill(boss ? '#ffe39a' : '#eaf7ff', 2.2);
      FX.disc(ctx, 0, -14, 6, 4); fill(boss ? '#c49a4a' : '#cfe6f5', 1.5);
      ctx.fillStyle = INK; FX.disc(ctx, 0, -12, 2); ctx.fill();
      if (boss) { ctx.fillStyle = '#000'; FX.disc(ctx, -6, -24, 3.5); ctx.fill(); FX.disc(ctx, 6, -24, 3.5); ctx.fill(); ctx.fillStyle = '#fff'; FX.disc(ctx, -6, -24, 1.3); ctx.fill(); FX.disc(ctx, 6, -24, 1.3); ctx.fill(); }
      else { ctx.fillStyle = INK; FX.disc(ctx, -5, -24, 2); ctx.fill(); FX.disc(ctx, 5, -24, 2); ctx.fill(); }
      ctx.strokeStyle = boss ? '#fff7e0' : '#ffffff'; ctx.lineWidth = boss ? 3.5 : 2.5;
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sd * 6, -32); ctx.quadraticCurveTo(sd * 14, -48, sd * 26, -58); ctx.moveTo(sd * 12, -44); ctx.lineTo(sd * 4, -56); ctx.moveTo(sd * 18, -51); ctx.lineTo(sd * 22, -66);
        if (boss) { ctx.moveTo(sd * 22, -55); ctx.lineTo(sd * 34, -60); } ctx.stroke();
      }
      if (!FX.view.calm) for (let i = 0; i < (boss ? 6 : 3); i++) { const a = t * 3 + i * 1.7, r = 30 + (i % 2) * 10; ctx.strokeStyle = boss ? 'rgba(255,230,140,.8)' : 'rgba(170,230,255,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, -60 + Math.sin(a) * 8); ctx.lineTo(Math.cos(a) * r + 5, -64 + Math.sin(a) * 8); ctx.stroke(); }
    }
    ctx.restore();
  }

  // ---------- dialog ----------
  function backdrop(W, H, t, topH) {
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, topH, ['#0b1226', '#1b2c4a', '#33476b']); ctx.fillRect(0, 0, W, topH);
    aurora(W, topH, t);
    FX.disc(ctx, W * 0.82, topH * 0.22, 26); ctx.fillStyle = '#f4f1e0'; ctx.fill(); FX.glow(ctx, W * 0.82, topH * 0.22, 80, '#f4f1e0', 0.2);
    for (let i = 0; i < 14; i++) pine(i * 74 + 20, topH - 30 - FX.rnd(i) * 30, 46 + FX.rnd(i * 3) * 20, true);
    ctx.fillStyle = FX.fade(ctx, 0, topH - 30, 0, topH, ['#c7d6ea', '#eef4fb']); ctx.fillRect(0, topH - 24, W, 24);
  }
  function dialog(s, W, H, t) {
    const d = s.dialog, topH = H * 0.5;
    backdrop(W, H, t, topH);
    if (d && d.enemy) enemy(d.enemy, D.ENEMIES[d.enemy].color, W / 2, topH - 80, t, 1, false);
    snow(W, topH, t, 50, 0.7);
    ctx.fillStyle = '#05070d'; ctx.fillRect(0, topH, W, H - topH);
    const bx = 30, by = topH + 24, bw = W - 60, bh = H - topH - 50;
    FX.box(ctx, bx, by, bw, bh, 14); fill('rgba(12,18,32,.96)', 2.5);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; FX.box(ctx, bx + 6, by + 6, bw - 12, bh - 12, 10); ctx.stroke();
    if (!d) return;
    const line = typeof d.lines === 'string' ? d.lines : d.lines[d.idx];   // the after-battle line is a plain string
    if (d.enemy) { FX.box(ctx, bx + 24, by - 14, 190, 28, 14); fill('#1f2c46', 2); FX.text(ctx, D.ENEMIES[d.enemy].name, bx + 119, by + 5, { size: 13, weight: 800, font: UI, color: '#ffe9a8', fit: 176 }); }
    ctx.font = `20px ${FONT}`; ctx.fillStyle = '#f3ead2'; ctx.textAlign = 'left';
    wrapText(line || '', bx + 34, by + 52, bw - 68, 30);
    ctx.globalAlpha = pulse(t); FX.text(ctx, 'Z ▸', bx + bw - 34, by + bh - 20, { size: 14, weight: 800, font: UI, color: '#c9a86a', align: 'right' }); ctx.globalAlpha = 1;
  }

  // ---------- battle ----------
  function battle(s, W, H, t) {
    const b = s.battle, panelY = 340;
    backdrop(W, H, t, panelY);
    const hurt = s.msgT > 0 && /damage/.test(s.msg || '');
    enemy(b.enemyKey, b.color, W / 2, b.boss ? 170 : 190, t, b.boss ? 1.15 : 1.25, hurt);
    snow(W, panelY, t, 40, 0.6);
    shards(b);                                   // shards fly over the scene; the panels below cover the harmless ones
    // enemy plate
    const pw = 280, px = W / 2 - pw / 2, py = 18;
    FX.box(ctx, px, py, pw, 44, 12); fill('rgba(10,16,30,.86)', 2);
    FX.text(ctx, `${b.name}  ·  LV ${b.boss ? '???' : '1'}`, W / 2, py + 18, { size: 13, weight: 900, font: UI, color: b.boss ? '#ffd76a' : '#e8f4ff', fit: pw - 20 });
    FX.bar(ctx, px + 14, py + 26, pw - 28, 8, Math.max(0, b.hp / b.hpMax), ['#ff8a80', '#c62828']);
    FX.text(ctx, `${Math.max(0, Math.ceil(b.hp))} / ${b.hpMax}`, px + pw + 8, py + 34, { size: 10, weight: 700, font: UI, color: '#9fb0cc', align: 'left' });
    const fl = b.flags || {}, tags = [fl.defDown && 'DEF ▼', fl.atkDown && 'ATK ▼', fl.ribbon && 'RIBBON'].filter(Boolean);
    tags.forEach((tg, i) => { FX.box(ctx, px + i * 74, py + 50, 68, 20, 10); fill('rgba(40,60,100,.85)', 1.5); FX.text(ctx, tg, px + i * 74 + 34, py + 64, { size: 10, weight: 800, font: UI, color: '#cfe3ff' }); });
    // panel
    ctx.fillStyle = FX.fade(ctx, 0, panelY, 0, H, ['#0d1424', '#070b14']); ctx.fillRect(0, panelY, W, H - panelY);
    ctx.fillStyle = 'rgba(201,168,106,.6)'; ctx.fillRect(0, panelY, W, 2);
    // soul arena
    const enemyTurn = b.phase === 'enemy';
    ctx.globalAlpha = enemyTurn ? 1 : 0.45;
    FX.box(ctx, b.boxX, b.boxY, b.boxW, b.boxH, 4); ctx.fillStyle = 'rgba(4,8,18,.95)'; ctx.fill();
    ctx.strokeStyle = enemyTurn ? '#e8f4ff' : '#8aa0c0'; ctx.lineWidth = 3; ctx.stroke();
    if (enemyTurn) FX.glow(ctx, b.boxX + b.boxW / 2, b.boxY + b.boxH / 2, b.boxW * 0.7, '#7fd4ff', 0.15);
    ctx.globalAlpha = 1;
    const sx = b.boxX + b.boxW / 2 + b.soulX, sy = b.boxY + b.boxH / 2 + b.soulY;
    FX.glow(ctx, sx, sy, 16, '#4aa8ff', 0.7);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(FX.view.calm ? 0 : t * 1.5);
    ctx.strokeStyle = '#bfe4ff'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-D.SOUL.r - 1, 0); ctx.lineTo(D.SOUL.r + 1, 0); ctx.stroke(); }
    ctx.restore(); FX.disc(ctx, sx, sy, 2.4); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.save(); FX.box(ctx, b.boxX, b.boxY, b.boxW, b.boxH, 4); ctx.clip(); shards(b); ctx.restore();
    commands(s, b, W, H, panelY, t);
    status(s, W, H, panelY, t);
    if (s.msg && s.msgT > 0) {
      ctx.globalAlpha = Math.min(1, s.msgT * 2);
      const mw = Math.min(520, W - 40);
      FX.box(ctx, W / 2 - mw / 2, panelY - 46, mw, 32, 16); fill('rgba(10,16,30,.9)', 2);
      FX.text(ctx, s.msg, W / 2, panelY - 25, { size: 14, weight: 400, font: FONT, color: '#ffe9a8', fit: mw - 20 });
      ctx.globalAlpha = 1;
    }
  }
  function shards(b) {
    for (const bl of b.bullets) {
      FX.glow(ctx, bl.x, bl.y, bl.r * 2.6, '#9fd8ff', 0.45);
      ctx.save(); ctx.translate(bl.x, bl.y); ctx.rotate(Math.atan2(bl.vy, bl.vx));
      FX.poly(ctx, [bl.r * 1.6, 0, 0, bl.r * 0.8, -bl.r * 1.2, 0, 0, -bl.r * 0.8]); FX.ink(ctx, '#f4fbff', 1.2, '#3a7bd5');
      ctx.restore();
    }
  }
  function commands(s, b, W, H, top, t) {
    const x = 24, y = top + 16, w = 350, h = H - top - 32;
    FX.box(ctx, x, y, w, h, 12); fill('rgba(14,22,40,.9)', 2);
    if (b.phase === 'enemy') {
      FX.text(ctx, `${b.name} attacks!`, x + w / 2, y + 40, { size: 17, weight: 900, font: UI, color: '#ff8a80' });
      FX.text(ctx, 'Arrow keys move your soul', x + w / 2, y + 66, { size: 12, weight: 700, font: UI, color: '#9fb0cc' });
      FX.bar(ctx, x + 30, y + 90, w - 60, 8, Math.min(1, b.phaseT / b.phaseDur), ['#90caf9', '#1e88e5']);
      return;
    }
    if (b.phase === 'fight') {
      FX.text(ctx, 'Z — strike!', x + w / 2, y + 36, { size: 17, weight: 900, font: UI, color: '#ffe9a8' });
      const bx = x + 25, by = y + 60, bw = w - 50;
      FX.box(ctx, bx, by, bw, 22, 6); fill('#1b2438', 2);
      FX.box(ctx, bx + bw * 0.4, by + 2, bw * 0.2, 18, 4); ctx.fillStyle = '#43a047'; ctx.fill();
      FX.text(ctx, 'PERFECT', bx + bw * 0.5, by + 38, { size: 10, weight: 900, font: UI, color: '#81c784' });
      const mx = bx + b.barT * bw;
      FX.box(ctx, mx - 3, by - 6, 6, 34, 3); fill('#ffd76a', 1.5);
      FX.text(ctx, 'X back', x + w - 14, y + h - 12, { size: 10, weight: 700, font: UI, color: '#7f8ba0', align: 'right' });
      return;
    }
    const items = b.phase === 'act' ? D.ENEMIES[b.enemyKey].acts.map(a => a.name)
      : b.phase === 'item' ? Object.keys(s.items).filter(k => s.items[k] > 0).map(k => `${D.ITEMS[k].name} ×${s.items[k]}`)
      : b.phase === 'mercy' ? [`Spare ${b.name}`] : MENU;
    const sel = b.phase === 'menu' ? b.menuIdx : b.phase === 'act' ? b.actIdx : b.phase === 'item' ? b.itemIdx : 0;
    const title = b.phase === 'menu' ? 'WHAT WILL WREN DO?' : b.phase.toUpperCase();
    FX.text(ctx, title, x + 16, y + 22, { size: 11, weight: 900, font: UI, color: '#c9a86a', align: 'left' });
    const cols = b.phase === 'menu' ? 2 : 1, cw = (w - 32 - (cols - 1) * 10) / cols, ch = b.phase === 'menu' ? 38 : 28;
    items.forEach((it, i) => {
      const cx = x + 16 + (i % cols) * (cw + 10), cy = y + 32 + Math.floor(i / cols) * (ch + 8), on = i === sel;
      FX.box(ctx, cx, cy, cw, ch, 8); fill(on ? 'rgba(255,215,106,.22)' : 'rgba(30,42,68,.9)', on ? 2 : 1.5);
      if (on) { ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.stroke(); }
      const label = b.phase === 'menu' ? `${MENU_ICON[it]}  ${it}` : (on ? '▸ ' : '  ') + it;
      FX.text(ctx, label, b.phase === 'menu' ? cx + cw / 2 : cx + 12, cy + ch / 2 + 5, { size: b.phase === 'menu' ? 15 : 13, weight: 800, font: UI, color: on ? '#ffe9a8' : '#cfd8ea', align: b.phase === 'menu' ? 'center' : 'left', fit: cw - 16 });
    });
    if (!items.length) FX.text(ctx, 'Nothing left', x + w / 2, y + 60, { size: 13, weight: 700, font: UI, color: '#7f8ba0' });
    if (b.phase === 'act') {
      const a = D.ENEMIES[b.enemyKey].acts[b.actIdx];
      ctx.font = `italic 12px ${FONT}`; ctx.fillStyle = '#9fb0cc'; ctx.textAlign = 'left';
      wrapText(a.desc, x + 16, y + 40 + items.length * 36, w - 32, 16);
    }
    FX.text(ctx, 'W/S select · Z confirm · X back', x + w - 14, y + 22, { size: 10, weight: 700, font: UI, color: '#7f8ba0', align: 'right' });
    void t;
  }
  function status(s, W, H, top, t) {
    const x = W - 374, y = top + 16, w = 350;
    FX.box(ctx, x, y, w, 96, 12); fill('rgba(14,22,40,.9)', 2);
    ctx.save(); ctx.translate(x + 40, y + 52); wren(0, 0, t, false, 2.2); ctx.restore();
    FX.text(ctx, 'WREN', x + 84, y + 30, { size: 15, weight: 900, font: UI, color: '#ffe9a8', align: 'left' });
    FX.text(ctx, 'LV 1', x + w - 16, y + 30, { size: 12, weight: 800, font: UI, color: '#9fb0cc', align: 'right' });
    FX.bar(ctx, x + 84, y + 42, w - 100, 12, Math.max(0, s.hp / s.hpMax), s.hp / s.hpMax > 0.3 ? ['#b9f6ca', '#43a047'] : ['#ff8a80', '#d32f2f']);
    FX.text(ctx, `HP ${Math.ceil(s.hp)} / ${s.hpMax}`, x + 84, y + 76, { size: 12, weight: 800, font: UI, color: '#e3ecf8', align: 'left' });
    FX.text(ctx, `Spared ${s.spared.length}`, x + w - 16, y + 76, { size: 11, weight: 700, font: UI, color: '#a5d6a7', align: 'right' });
  }

  // ---------- title / game over ----------
  function title(W, H, t) {
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, H, ['#050814', '#101b33', '#24365a']); ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + FX.rnd(i) * 0.6})`; ctx.fillRect(FX.rnd(i * 3) * W, FX.rnd(i * 5) * H * 0.5, 1.5, 1.5); }
    aurora(W, H, t);
    // hill and stag silhouette
    ctx.fillStyle = '#d7e3f2'; ctx.beginPath(); ctx.moveTo(0, H * 0.78); ctx.quadraticCurveTo(W * 0.5, H * 0.55, W, H * 0.78); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    ctx.save(); ctx.translate(W * 0.5, H * 0.6); ctx.fillStyle = '#0b1222';
    ctx.beginPath(); ctx.ellipse(0, 0, 36, 16, 0, 0, Math.PI * 2); ctx.fill();
    for (const lx of [-24, -12, 14, 26]) ctx.fillRect(lx, 6, 5, 26);
    ctx.beginPath(); ctx.moveTo(24, -6); ctx.lineTo(36, -32); ctx.lineTo(46, -30); ctx.lineTo(36, -2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(42, -34, 10, 7, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0b1222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, -40); ctx.quadraticCurveTo(34, -58, 22, -66); ctx.moveTo(34, -54); ctx.lineTo(42, -66); ctx.moveTo(44, -40); ctx.quadraticCurveTo(52, -58, 62, -66); ctx.moveTo(52, -54); ctx.lineTo(48, -68); ctx.stroke();
    ctx.restore();
    FX.glow(ctx, W * 0.5 + 40, H * 0.6 - 60, 70, '#ffd76a', 0.25 * pulse(t));
    for (let i = 0; i < 9; i++) pine(i < 4 ? 40 + i * 60 : W - 40 - (i - 4) * 60, H * 0.82 + FX.rnd(i) * 20, 60 + FX.rnd(i * 3) * 30, true);
    snow(W, H, t, SNOWFLAKES, 0.9);
    FX.text(ctx, 'SNOWFIELD MERCY', W / 2, 108, { size: 50, weight: 700, font: FONT, color: '#ffe9a8', line: INK, width: 7 });
    FX.text(ctx, 'Snow Stag', W / 2, 146, { size: 22, weight: 400, font: FONT, color: '#9fd8ff' });
    FX.text(ctx, 'Fight, talk or show mercy', W / 2, 180, { size: 15, weight: 700, font: UI, color: '#cfe3ff' });
    FX.text(ctx, 'Bullet-hell battles · ACT · ITEM · MERCY · spare what you can', W / 2, 202, { size: 13, weight: 400, font: UI, color: '#9fb0cc' });
    ctx.globalAlpha = pulse(t); FX.text(ctx, 'PRESS Z', W / 2, H - 70, { size: 20, weight: 900, font: UI, color: '#ffe9a8', line: INK, width: 4 }); ctx.globalAlpha = 1;
    FX.text(ctx, 'Field: WASD · Battle: arrows move soul · W/S menu · Z confirm · X cancel', W / 2, H - 22, { size: 12, weight: 400, font: UI, color: '#3b4a6b' });
  }
  function gameOver(W, H, t) {
    ctx.fillStyle = 'rgba(4,6,12,.78)'; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2 - 80;
    ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = '#4aa8ff'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.moveTo(0, -20); ctx.lineTo(-8, -28); ctx.moveTo(0, -20); ctx.lineTo(8, -28); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#05070d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 6, cy - 40); ctx.lineTo(cx + 4, cy - 8); ctx.lineTo(cx - 4, cy + 10); ctx.lineTo(cx + 6, cy + 40); ctx.stroke();
    FX.text(ctx, 'GAME OVER', W / 2, H / 2 + 10, { size: 46, weight: 700, font: FONT, color: '#ff6b6b', line: INK, width: 6 });
    FX.text(ctx, 'The nihilism prevails.', W / 2, H / 2 + 46, { size: 17, weight: 400, font: FONT, color: '#cfd8ea' });
    ctx.globalAlpha = pulse(t); FX.text(ctx, 'Press R to try again', W / 2, H / 2 + 92, { size: 16, weight: 800, font: UI, color: '#ffe9a8' }); ctx.globalAlpha = 1;
  }

  function wrapText(text, x, y, maxW, lh) {
    const words = String(text).split(' '); let line = '', yy = y;
    for (const w of words) { const tt = line ? line + ' ' + w : w; if (ctx.measureText(tt).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = tt; }
    ctx.fillText(line, x, yy);
  }

  function draw(s, cv) {
    const { W, H, t, dt } = begin(cv);
    if (s.scene === 'title') { title(W, H, t); return; }
    if (s.scene === 'field') { field(s, W, H, t, dt); hud(s, W, H, t); return; }
    if (s.scene === 'gameover') { field(s, W, H, t, dt); gameOver(W, H, t); return; }
    if (s.scene === 'dialog') { dialog(s, W, H, t); return; }
    if (s.scene === 'battle') battle(s, W, H, t);
  }

  return { draw };
})();
if (typeof window !== 'undefined') window.UNP_RENDER = UNP_RENDER;
if (typeof module !== 'undefined') module.exports = UNP_RENDER;

// Snowfield Mercy — canvas renderer.
// Snowy overworld + Undertale-style battle: layered winter field,
// pine forest, encounter beacons, and a battle screen with detailed
// enemy art (Nihilist Puff, Snow Fawn, SNOW STAG), glowing bullet
// patterns, soul box and styled menus. Same draw(s, cv) API.
const UNP_RENDER = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).UNP_DATA;
  const T = D.TILE;
  let TT = 0;

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >> 13)) * 1274126177;
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
  }

  function draw(s, cv) {
    const ctx = cv.getContext('2d');
    const d = cv._dpr || 1;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const W = cv.width / d, H = cv.height / d;
    TT += 1 / 60;
    if (s.scene === 'title') return drawTitle(ctx, W, H);
    if (s.scene === 'gameover') { drawField(s, ctx, W, H); drawGameOver(ctx, W, H); return; }
    if (s.scene === 'field') { drawField(s, ctx, W, H); drawHUD(s, ctx, W, H); return; }
    if (s.scene === 'dialog') { drawFieldDim(s, ctx, W, H); drawDialog(ctx, W, H, s.dialog); return; }
    if (s.scene === 'battle') return drawBattle(s, ctx, W, H);
  }

  // ---------- field ----------
  function drawField(s, ctx, W, H) {
    const simW = D.MAP[0].length * T, simH = D.MAP.length * T;
    const camX = simW <= W ? (simW - W) / 2 : Math.max(0, Math.min(simW - W, s.px - W / 2));
    const camY = simH <= H ? (simH - H) / 2 : Math.max(0, Math.min(simH - H, s.py - H / 2));
    // night-snow sky base
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-camX, -camY);

    const x0 = Math.max(0, Math.floor(camX / T) - 1), x1 = Math.min(D.MAP[0].length - 1, Math.ceil((camX + W) / T) + 1);
    const y0 = Math.max(0, Math.floor(camY / T) - 1), y1 = Math.min(D.MAP.length - 1, Math.ceil((camY + H) / T) + 1);

    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = D.MAP[y][x];
      const px = x * T, py = y * T;
      const h = hash(x, y);
      if (ch === '#') {
        // pine forest floor — dark moss under snow
        ctx.fillStyle = h < 0.5 ? '#16240f' : '#1a2c12';
        ctx.fillRect(px, py, T, T);
      } else if (ch === '~') {
        // frozen water — pale ice with cracks
        ctx.fillStyle = '#9fc4e0'; ctx.fillRect(px, py, T, T);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        if (h > 0.6) { ctx.beginPath(); ctx.moveTo(px + h * 20, py); ctx.lineTo(px + h * 15 + 5, py + T); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(200,230,250,0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px, py + T * h); ctx.lineTo(px + T, py + T * (1 - h)); ctx.stroke();
      } else if (ch === ',') {
        // packed path — brown under snow
        ctx.fillStyle = '#b89a78'; ctx.fillRect(px, py, T, T);
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(px, py, T, T * 0.4);
        ctx.fillStyle = '#8a7050'; ctx.fillRect(px, py + T - 3, T, 3);
      } else {
        // open snow — soft drifts
        ctx.fillStyle = h < 0.5 ? '#e8eef6' : '#dfe7f0';
        ctx.fillRect(px, py, T, T);
        if (h > 0.7) {
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.beginPath(); ctx.ellipse(px + T * 0.5, py + T * 0.6, T * 0.4, 3, 0, 0, 7); ctx.fill();
        }
      }
      // trees on '#' — layered pines with snow caps
      if (ch === '#') {
        drawPine(ctx, px + T / 2, py + T / 2, T * 0.95, h);
      }
      // encounter markers
      if (ch === 'E' || ch === 'B') {
        const key = x + ',' + y;
        if (!s.defeated.has(key)) {
          const pulse = 0.6 + 0.4 * Math.sin(TT * 4 + x);
          const col = ch === 'B' ? '#ffd76a' : '#7fd4ff';
          // beacon glow
          const g = ctx.createRadialGradient(px + T / 2, py + T / 2, 2, px + T / 2, py + T / 2, T * 1.4);
          g.addColorStop(0, col + Math.round(pulse * 90).toString(16).padStart(2, '0'));
          g.addColorStop(1, col + '00');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px + T / 2, py + T / 2, T * 1.4, 0, 7); ctx.fill();
          // marker
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(px + T / 2, py + T / 2, 5 + pulse * 2, 0, 7); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(px + T / 2, py + T / 2, 9 + pulse * 3, 0, 7); ctx.stroke();
          // light pillar
          ctx.fillStyle = col + '33';
          ctx.fillRect(px + T / 2 - 2, py - T * 2.5, 4, T * 2.5);
        }
      }
    }

    // player — Wren in winter gear
    drawWren(ctx, s.px, s.py, TT);
    ctx.restore();

    // snowfall particles overlay (screen space)
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 50; i++) {
      const fx = (i * 173 + TT * (12 + (i % 5) * 6)) % W;
      const fy = (i * 97 + TT * (18 + (i % 4) * 8)) % H;
      ctx.globalAlpha = 0.3 + 0.5 * hash(i, Math.floor(TT * 2));
      ctx.fillRect(fx, fy, i % 4 === 0 ? 2.5 : 1.5, i % 4 === 0 ? 2.5 : 1.5);
    }
    ctx.globalAlpha = 1;
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.85);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,8,16,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  function drawFieldDim(s, ctx, W, H) {
    drawField(s, ctx, W, H);
    ctx.fillStyle = 'rgba(4,8,14,0.55)'; ctx.fillRect(0, 0, W, H);
  }

  function drawPine(ctx, x, y, r, h) {
    // trunk
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 1.5, y, 3, r * 0.3);
    // three foliage tiers
    const tiers = [[1, '#12300e'], [0.78, '#17401a'], [0.55, '#1e5222']];
    for (const [k, col] of tiers) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.9 * k);
      ctx.lineTo(x - r * 0.55 * k, y + r * 0.05 * k);
      ctx.lineTo(x + r * 0.55 * k, y + r * 0.05 * k);
      ctx.closePath(); ctx.fill();
    }
    // snow caps
    ctx.fillStyle = 'rgba(230,240,250,0.85)';
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.9); ctx.lineTo(x - r * 0.22, y - r * 0.62); ctx.lineTo(x + r * 0.22, y - r * 0.62); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.62); ctx.lineTo(x - r * 0.34, y - r * 0.38); ctx.lineTo(x + r * 0.34, y - r * 0.38); ctx.closePath(); ctx.fill();
    if (h > 0.7) { // snow mound at base
      ctx.fillStyle = 'rgba(230,240,250,0.5)';
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.35, r * 0.5, r * 0.18, 0, 0, 7); ctx.fill();
    }
  }

  function drawWren(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y);
    const bob = Math.sin(t * 6) * 1.2;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 6, 7, 3, 0, 0, 7); ctx.fill();
    ctx.translate(0, bob);
    // legs
    ctx.strokeStyle = '#2a3444'; ctx.lineWidth = 2.5;
    const step = Math.sin(t * 8) * 2;
    ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(-2 + step, 8); ctx.moveTo(2, 4); ctx.lineTo(2 - step, 8); ctx.stroke();
    // body — puffy winter coat
    ctx.fillStyle = '#c8d4e4';
    ctx.beginPath(); ctx.ellipse(0, -2, 6, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8f0fa'; ctx.beginPath(); ctx.ellipse(0, -4, 5, 5, 0, 0, 7); ctx.fill();
    // hood
    ctx.fillStyle = '#8899bb'; ctx.beginPath(); ctx.arc(0, -8, 5, 0, 7); ctx.fill();
    // face
    ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(0, -7, 3.5, 0, 7); ctx.fill();
    // eyes
    ctx.fillStyle = '#2a3444'; ctx.beginPath(); ctx.arc(-1.2, -8, 0.7, 0, 7); ctx.arc(1.2, -8, 0.7, 0, 7); ctx.fill();
    // scarf
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-4, -4, 8, 2.5);
    ctx.restore();
  }

  function drawHUD(s, ctx, W, H) {
    // top-left status panel
    ctx.fillStyle = 'rgba(6,10,18,0.8)'; ctx.fillRect(12, 12, 300, 46);
    ctx.strokeStyle = 'rgba(127,212,255,0.35)'; ctx.strokeRect(12.5, 12.5, 299, 45);
    // HP
    ctx.fillStyle = '#7fd4ff'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`HP ${Math.ceil(s.hp)}/${s.hpMax}`, 22, 30);
    ctx.fillStyle = '#1a2436'; ctx.fillRect(22, 34, 140, 8);
    ctx.fillStyle = s.hp / s.hpMax > 0.3 ? '#6fdf7f' : '#ff6a5a';
    ctx.fillRect(22, 34, 140 * Math.max(0, s.hp / s.hpMax), 8);
    // items
    const itemStr = Object.keys(s.items).filter(k => s.items[k] > 0).map(k => D.ITEMS[k].name + '×' + s.items[k]).join('  ');
    ctx.fillStyle = '#8899bb'; ctx.font = '11px monospace';
    ctx.fillText(itemStr || '(no items)', 22, 52);
    // bottom hint
    ctx.fillStyle = 'rgba(140,160,190,0.8)'; ctx.font = '11px monospace'; ctx.textAlign = 'center';
    ctx.fillText('WASD move · find the glowing markers · Z to confirm', W / 2, H - 12);
  }

  // ---------- dialog ----------
  function drawDialog(ctx, W, H, d) {
    // dark backdrop with blurred field hint
    ctx.fillStyle = '#04060c'; ctx.fillRect(0, 0, W, H);
    // aurora bands
    for (let i = 0; i < 3; i++) {
      const ag = ctx.createLinearGradient(0, H * (0.08 + i * 0.06), 0, H * (0.2 + i * 0.06));
      ag.addColorStop(0, 'rgba(80,200,160,0)'); ag.addColorStop(0.5, `rgba(${90 + i * 40},${220 - i * 20},180,${0.06 + i * 0.02})`); ag.addColorStop(1, 'rgba(80,200,160,0)');
      ctx.fillStyle = ag; ctx.fillRect(0, H * (0.08 + i * 0.06), W, H * 0.14);
    }
    // text box — parchment
    const bx = W * 0.08, by = H * 0.55, bw = W * 0.84, bh = H * 0.36;
    ctx.fillStyle = 'rgba(10,14,24,0.95)'; ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(201,168,106,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(bx + 5, by + 5, bw - 10, bh - 10);
    // speaker diamond
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath(); ctx.moveTo(bx + 24, by + 22); ctx.lineTo(bx + 36, by + 34); ctx.lineTo(bx + 24, by + 46); ctx.lineTo(bx + 12, by + 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'left';
    ctx.fillText('*', bx + 19, by + 41);
    const line = d.lines[d.idx];
    wrapText(ctx, line, bx + 50, by + 40, bw - 80, 24);
    ctx.fillStyle = '#778'; ctx.font = '12px monospace'; ctx.textAlign = 'right';
    ctx.fillText('Z ▸', bx + bw - 20, by + bh - 16);
  }

  // ---------- battle ----------
  function drawBattle(s, ctx, W, H) {
    const b = s.battle;
    // upper stage — cold gradient + aurora
    const bg = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    bg.addColorStop(0, '#060a14'); bg.addColorStop(0.7, '#0e1a2e'); bg.addColorStop(1, '#16263e');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H * 0.62);
    // aurora ribbons
    for (let i = 0; i < 2; i++) {
      ctx.strokeStyle = `rgba(${100 + i * 60},220,${160 + i * 40},${0.1 + 0.05 * Math.sin(TT * 1.5 + i)})`;
      ctx.lineWidth = 30 + i * 20;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 40) {
        const y = H * (0.1 + i * 0.08) + Math.sin(x * 0.008 + TT * 0.8 + i * 2) * 30;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // stars
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 211) % W, sy = (i * 97) % (H * 0.4);
      ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(TT * 2 + i));
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;
    // snow ground line
    ctx.fillStyle = '#dfe8f2'; ctx.fillRect(0, H * 0.58, W, H * 0.04);
    ctx.fillStyle = '#c8d4e4';
    for (let x = 0; x < W; x += 30) ctx.fillRect(x, H * 0.62, 15, 3);
    // white battle box bottom
    ctx.fillStyle = '#f2f5fa'; ctx.fillRect(0, H * 0.62, W, H * 0.38);
    ctx.strokeStyle = '#3a4250'; ctx.lineWidth = 3; ctx.strokeRect(0, H * 0.62, W, H * 0.38);
    // soul box inner frame
    const bx = b.boxX, by = b.boxY;
    ctx.strokeStyle = '#8a94a8'; ctx.lineWidth = 1.5; ctx.strokeRect(bx + 4, by + 4, b.boxW - 8, b.boxH - 8);

    // enemy
    const ex = W / 2, ey = H * 0.3;
    drawEnemy(ctx, b, ex, ey);
    // enemy name + hp bar
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4;
    ctx.fillText(b.name + '  LV ' + (b.boss ? '???' : '1'), ex, ey + (b.boss ? 92 : 62));
    ctx.shadowBlur = 0;
    const bw = 230;
    const hpy = ey + (b.boss ? 100 : 70);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(ex - bw / 2 - 2, hpy - 2, bw + 4, 14);
    ctx.fillStyle = '#2a3038'; ctx.fillRect(ex - bw / 2, hpy, bw, 10);
    ctx.fillStyle = '#e05555'; ctx.fillRect(ex - bw / 2, hpy, bw * Math.max(0, b.hp / b.hpMax), 10);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(ex - bw / 2, hpy, bw, 10);
    ctx.fillStyle = '#9aa4b8'; ctx.font = '11px monospace';
    ctx.fillText(Math.max(0, Math.ceil(b.hp)) + ' / ' + b.hpMax, ex, hpy + 24);

    // player status — left panel
    ctx.fillStyle = 'rgba(20,28,40,0.85)'; ctx.fillRect(14, H * 0.62 + 10, 170, 74);
    ctx.strokeStyle = 'rgba(127,212,255,0.4)'; ctx.strokeRect(14.5, H * 0.62 + 10.5, 169, 73);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left';
    ctx.fillText('Wren', 24, H * 0.62 + 32);
    ctx.fillStyle = '#1a2436'; ctx.fillRect(24, H * 0.62 + 38, 140, 9);
    ctx.fillStyle = s.hp / s.hpMax > 0.3 ? '#5ec85e' : '#e05555';
    ctx.fillRect(24, H * 0.62 + 38, 140 * Math.max(0, s.hp / s.hpMax), 9);
    ctx.fillStyle = '#778'; ctx.font = '10px monospace';
    ctx.fillText('LV 1', 24, H * 0.62 + 62);
    const items = Object.keys(s.items).filter(k => s.items[k] > 0);
    ctx.fillStyle = '#9aa4b8'; ctx.font = '10px monospace';
    ctx.fillText(items.map(k => D.ITEMS[k].name).join(' · ') || '—', 24, H * 0.62 + 80);

    // soul box — bordered arena
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, b.boxW, b.boxH);
    // soul — blue orb with trail
    const sx = bx + b.boxW / 2 + b.soulX, sy = by + b.boxH / 2 + b.soulY;
    ctx.fillStyle = 'rgba(74,168,255,0.3)';
    ctx.beginPath(); ctx.arc(sx, sy, D.SOUL.r * 2.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#4aa8ff';
    ctx.beginPath(); ctx.arc(sx, sy, D.SOUL.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#dff0ff'; ctx.beginPath(); ctx.arc(sx - 1.5, sy - 1.5, 1.8, 0, 7); ctx.fill();

    // bullets — glowing orbs with trails
    for (const bl of b.bullets) {
      const pulse = 0.7 + 0.3 * Math.sin(TT * 6 + bl.x);
      ctx.fillStyle = `rgba(255,80,80,${0.25 * pulse})`;
      ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r * 2.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd0c0'; ctx.beginPath(); ctx.arc(bl.x - bl.r * 0.3, bl.y - bl.r * 0.3, bl.r * 0.4, 0, 7); ctx.fill();
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r + 1.5, 0, 7); ctx.stroke();
    }

    drawBattleUI(s, ctx, W, H, b);

    // message
    if (s.msg && s.msgT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(W / 2 - 220, H * 0.55, 440, 34);
      ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(s.msg, W / 2, H * 0.55 + 23);
    }
  }

  function drawEnemy(ctx, b, x, y) {
    ctx.save(); ctx.translate(x, y);
    const t = TT;
    if (b.enemyKey === 'puff') {
      // Nihilist Puff — cluster of hollow gray-blue orbs, dead eyes
      const bob = Math.sin(t * 2) * 4;
      ctx.translate(0, bob);
      const blobs = [[-24, 4, 18], [-8, -6, 22], [12, 0, 20], [26, 8, 15], [0, 12, 19]];
      for (const [bx, by, br] of blobs) {
        const g = ctx.createRadialGradient(bx - 4, by - 6, 2, bx, by, br);
        g.addColorStop(0, '#e8f2ff'); g.addColorStop(1, b.color);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(60,90,120,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      // hollow void eyes
      ctx.fillStyle = '#0a0e18';
      ctx.beginPath(); ctx.arc(-10, -4, 4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(14, -2, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#4aa8ff';
      ctx.beginPath(); ctx.arc(-10, -4, 1.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(14, -2, 1.5, 0, 7); ctx.fill();
      // frown
      ctx.strokeStyle = '#0a0e18'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(2, 10, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (b.enemyKey === 'frosty') {
      // Snow Fawn — white fawn with crackling antlers
      const breathe = 1 + Math.sin(t * 3) * 0.03;
      ctx.scale(1, breathe);
      // legs
      ctx.strokeStyle = '#dfe8f2'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const lx of [-14, -6, 6, 14]) {
        ctx.beginPath(); ctx.moveTo(lx, 16); ctx.lineTo(lx + Math.sin(t * 4 + lx) * 2, 38); ctx.stroke();
      }
      // body
      const bg = ctx.createLinearGradient(0, -20, 0, 20);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, b.color);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(0, 8, 26, 18, 0, 0, 7); ctx.fill();
      // head
      ctx.beginPath(); ctx.ellipse(0, -14, 15, 13, 0, 0, 7); ctx.fill();
      // muzzle
      ctx.fillStyle = '#f0e8d8'; ctx.beginPath(); ctx.ellipse(0, -8, 8, 6, 0, 0, 7); ctx.fill();
      // ears
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(-12, -24, 5, 9, -0.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12, -24, 5, 9, 0.4, 0, 7); ctx.fill();
      // antlers — crackling
      ctx.strokeStyle = '#cfe0f0'; ctx.lineWidth = 3;
      const spark = Math.sin(t * 8) * 3;
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sgn * 6, -26);
        ctx.lineTo(sgn * 14, -44 + spark); ctx.lineTo(sgn * 22, -40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sgn * 12, -36); ctx.lineTo(sgn * 20, -34 + spark); ctx.stroke();
      }
      // eyes — gentle
      ctx.fillStyle = '#2a3444';
      ctx.beginPath(); ctx.arc(-6, -16, 2.5, 0, 7); ctx.arc(6, -16, 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-6.5, -16.5, 0.9, 0, 7); ctx.arc(5.5, -16.5, 0.9, 0, 7); ctx.fill();
      // nose
      ctx.fillStyle = '#8a7a6a'; ctx.beginPath(); ctx.arc(0, -9, 2, 0, 7); ctx.fill();
      // tail
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 26, 7, 0, 7); ctx.fill();
    } else {
      // SNOW STAG boss — majestic deer with massive antlers
      const breathe = 1 + Math.sin(t * 1.8) * 0.02;
      ctx.scale(1, breathe);
      // legs
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (const lx of [-20, -10, 10, 20]) {
        ctx.beginPath(); ctx.moveTo(lx, 22); ctx.lineTo(lx, 52); ctx.stroke();
      }
      // body
      const bg = ctx.createLinearGradient(0, -30, 0, 30);
      bg.addColorStop(0, '#f5ead0'); bg.addColorStop(1, b.color);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(0, 12, 40, 28, 0, 0, 7); ctx.fill();
      // neck + head
      ctx.beginPath(); ctx.ellipse(0, -18, 18, 22, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -40, 16, 13, 0, 0, 7); ctx.fill();
      // snout
      ctx.fillStyle = '#d8c8a8'; ctx.beginPath(); ctx.ellipse(0, -34, 9, 7, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(0, -36, 2.5, 0, 7); ctx.fill();
      // massive antlers — branching
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sgn * 8, -50);
        ctx.lineTo(sgn * 20, -72); ctx.lineTo(sgn * 34, -68); ctx.lineTo(sgn * 40, -78); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sgn * 16, -62); ctx.lineTo(sgn * 28, -58); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sgn * 24, -70); ctx.lineTo(sgn * 30, -60); ctx.stroke();
      }
      // hollow eyes — the nihilism
      ctx.fillStyle = '#0a0a0a';
      ctx.beginPath(); ctx.arc(-7, -44, 4.5, 0, 7); ctx.arc(7, -44, 4.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-7, -44, 1.6, 0, 7); ctx.arc(7, -44, 1.6, 0, 7); ctx.fill();
      // crown markings
      ctx.strokeStyle = 'rgba(160,120,60,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(0, -8, 30, 0); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBattleUI(s, ctx, W, H, b) {
    const y0 = H * 0.68;
    if (b.phase === 'enemy') {
      // enemy attack banner — red flash
      ctx.fillStyle = `rgba(192,57,43,${0.12 + 0.06 * Math.sin(TT * 10)})`;
      ctx.fillRect(0, 0, W, H * 0.62);
      ctx.fillStyle = '#ff6a5a'; ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center';
      ctx.shadowColor = '#c0392b'; ctx.shadowBlur = 10;
      ctx.fillText('* ' + b.name + ' attacks! *', W / 2, y0 + 14);
      ctx.shadowBlur = 0;
      return;
    }
    if (b.phase === 'fight') {
      // attack timing bar
      const bx = W / 2 - 120, by = H - 58;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(bx - 6, by - 8, 252, 32);
      ctx.fillStyle = '#2a3038'; ctx.fillRect(bx, by, 240, 14);
      // sweet zone ~0.4-0.6
      ctx.fillStyle = '#3d8a4a'; ctx.fillRect(bx + 96, by, 48, 14);
      ctx.fillStyle = '#5ec85e'; ctx.fillRect(bx + 100, by + 2, 40, 10);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(bx, by, 240, 14);
      ctx.fillStyle = '#ffd76a';
      const mx = bx + b.barT * 240;
      ctx.fillRect(mx - 2, by - 6, 4, 26);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
      ctx.fillText('Z — strike!', W / 2, by - 16);
      return;
    }
    // menus
    const MENU = ['FIGHT', 'ACT', 'ITEM', 'MERCY'];
    const items = b.phase === 'menu' ? MENU
      : b.phase === 'act' ? D.ENEMIES[b.enemyKey].acts.map(a => a.name)
      : b.phase === 'item' ? Object.keys(s.items).filter(k => s.items[k] > 0).map(k => D.ITEMS[k].name + ' ×' + s.items[k])
      : b.phase === 'mercy' ? ['Spare ' + b.name]
      : [];
    const sel = b.phase === 'menu' ? b.menuIdx : b.phase === 'act' ? b.actIdx : b.phase === 'item' ? b.itemIdx : 0;
    // menu panel
    ctx.fillStyle = 'rgba(8,12,20,0.9)'; ctx.fillRect(W / 2 - 220, y0 + 8, 440, 110);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.5; ctx.strokeRect(W / 2 - 220, y0 + 8, 440, 110);
    ctx.font = 'bold 16px monospace'; ctx.textAlign = 'left';
    items.forEach((it, i) => {
      const x = W / 2 - 190 + (i % 2) * 200, y = y0 + 34 + Math.floor(i / 2) * 32;
      if (i === sel) {
        ctx.fillStyle = 'rgba(255,215,106,0.15)'; ctx.fillRect(x - 8, y - 15, 180, 24);
        ctx.fillStyle = '#ffd76a'; ctx.fillText('▶ ' + it, x, y);
      } else {
        ctx.fillStyle = '#cfd8ea'; ctx.fillText('  ' + it, x, y);
      }
    });
    if (b.phase === 'act') {
      const a = D.ENEMIES[b.enemyKey].acts[b.actIdx];
      ctx.fillStyle = '#889'; ctx.font = '12px Georgia'; ctx.textAlign = 'center';
      wrapText(ctx, a.desc, W / 2, y0 + 116, W - 140, 18);
    }
    ctx.fillStyle = '#667'; ctx.font = '11px monospace'; ctx.textAlign = 'right';
    ctx.fillText('W/S select · Z confirm · X back', W - 14, H - 10);
    ctx.textAlign = 'left';
  }

  function drawTitle(ctx, W, H) {
    // night snowfield — aurora + pines + falling snow
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#040810'); g.addColorStop(0.6, '#0a1626'); g.addColorStop(1, '#122030');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // aurora
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(${80 + i * 50},${220 - i * 30},${170 + i * 30},${0.08 + i * 0.03})`;
      ctx.lineWidth = 40 + i * 25;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 50) {
        const y = H * (0.12 + i * 0.07) + Math.sin(x * 0.006 + TT * 0.6 + i * 2) * 36;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // stars
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 197) % W, sy = (i * 89) % (H * 0.5);
      ctx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(TT * 1.5 + i));
      ctx.fillRect(sx, sy, i % 6 === 0 ? 2 : 1, i % 6 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    // moon
    ctx.fillStyle = '#e8e4d0'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.14, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#0a1626'; ctx.beginPath(); ctx.arc(W * 0.82 - 8, H * 0.14 - 6, 22, 0, 7); ctx.fill();
    // pine silhouettes
    ctx.fillStyle = '#060c08';
    for (let x = 0; x < W; x += 34) {
      const th = 50 + hash(x, 5) * 90;
      ctx.beginPath(); ctx.moveTo(x, H * 0.72); ctx.lineTo(x + 17, H * 0.72 - th); ctx.lineTo(x + 34, H * 0.72); ctx.closePath(); ctx.fill();
    }
    // snow ground
    ctx.fillStyle = '#dfe8f2'; ctx.fillRect(0, H * 0.72, W, H * 0.28);
    ctx.fillStyle = 'rgba(180,200,225,0.6)';
    for (let i = 0; i < 20; i++) ctx.fillRect((i * 173) % W, H * (0.75 + hash(i, 2) * 0.2), 30, 2);
    // falling snow
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 60; i++) {
      const fx = (i * 137 + TT * (10 + (i % 5) * 5)) % W;
      const fy = (i * 89 + TT * (20 + (i % 4) * 10)) % H;
      ctx.globalAlpha = 0.4 + 0.4 * hash(i, 3);
      ctx.fillRect(fx, fy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 40px Georgia';
    ctx.shadowColor = '#c9a86a'; ctx.shadowBlur = 20;
    ctx.fillText('SNOWFIELD MERCY', W / 2, H * 0.3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#7fd4ff'; ctx.font = 'italic 22px Georgia';
    ctx.fillText('Snow Stag', W / 2, H * 0.3 + 36);
    ctx.fillStyle = '#8899aa'; ctx.font = '13px monospace';
    ctx.fillText('Fight, talk or show mercy', W / 2, H * 0.48);
    ctx.fillText('Bullet-hell battles · ACT · ITEM · MERCY · spare what you can', W / 2, H * 0.48 + 24);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 16px monospace';
    const pulse = 0.6 + 0.4 * Math.sin(TT * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS Z', W / 2, H * 0.68);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#556'; ctx.font = '11px monospace';
    ctx.fillText('Field: WASD · Battle: arrows move soul · W/S menu · Z confirm · X cancel', W / 2, H - 24);
  }

  function drawGameOver(ctx, W, H) {
    ctx.fillStyle = 'rgba(4,6,10,0.7)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e05555'; ctx.font = 'bold 36px Georgia'; ctx.textAlign = 'center';
    ctx.shadowColor = '#801010'; ctx.shadowBlur = 18;
    ctx.fillText('GAME OVER', W / 2, H / 2 - 14);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#aab'; ctx.font = 'italic 15px Georgia';
    ctx.fillText('The nihilism prevails.', W / 2, H / 2 + 24);
    ctx.fillStyle = '#ffe9a8'; ctx.font = '14px monospace';
    const pulse = 0.6 + 0.4 * Math.sin(TT * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('Press R to try again', W / 2, H / 2 + 60);
    ctx.globalAlpha = 1;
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

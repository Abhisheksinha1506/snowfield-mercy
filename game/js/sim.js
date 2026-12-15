const UNP_SIM = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).UNP_DATA;
  const T = D.TILE, W = D.MAP[0].length, H = D.MAP.length;

  function tileAt(px, py) { return D.MAP[Math.floor(py / T)][Math.floor(px / T)]; }
  const solid = (px, py) => { const c = tileAt(px, py); return c === '#' || c === '~'; };

  function newGame() {
    return {
      scene: 'title', time: 0,
      px: D.PLAYER.x, py: D.PLAYER.y, pvx: 0, pvy: 0,
      hp: D.PLAYER.hp, hpMax: D.PLAYER.hpMax,
      items: { pie: 2, ribbon: 1, snowball: 1 },
      defeated: new Set(), // "x,y" trigger coords cleared
      // battle state
      battle: null,
      // ending
      spared: [], kills: 0, ended: false,
      msg: '', msgT: 0,
    };
  }

  // ---------- overworld ----------
  function updateField(s, dt, input) {
    s.time += dt;
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const m = Math.hypot(mx, my);
    if (m > 0) { mx /= m; my /= m; }
    const spd = 120;
    s.pvx = mx * spd; s.pvy = my * spd;
    const r = 7;
    const nx = s.px + s.pvx * dt, ny = s.py + s.pvy * dt;
    if (!solid(nx + Math.sign(s.pvx || 1) * r, s.py) && !solid(nx, s.py - r) && !solid(nx, s.py + r)) s.px = nx;
    if (!solid(s.px, ny + Math.sign(s.pvy || 1) * r) && !solid(s.px - r, ny) && !solid(s.px + r, ny)) s.py = ny;
    s.px = Math.max(r, Math.min(W * T - r, s.px));
    s.py = Math.max(r, Math.min(H * T - r, s.py));
    // encounter trigger?
    const tx = Math.floor(s.px / T), ty = Math.floor(s.py / T);
    const ch = D.MAP[ty] && D.MAP[ty][tx];
    const key = tx + ',' + ty;
    if ((ch === 'E' || ch === 'B') && !s.defeated.has(key)) {
      const pool = D.ENCOUNTERS[ch];
      // pick first undefeated enemy in pool
      let pick = null;
      for (const en of pool) {
        // each trigger uses its own enemy: map trigger -> enemy by index parity
      }
      pick = pool[(tx * 7 + ty * 13) % pool.length];
      startEncounter(s, pick, key);
    }
    s.msgT = Math.max(0, s.msgT - dt);
  }

  function startEncounter(s, enemyKey, tileKey) {
    const ed = D.ENEMIES[enemyKey];
    s.pendingTile = tileKey;
    s.scene = 'dialog';
    s.dialog = { lines: ed.intro.split('\n'), idx: 0, after: 'battle', enemy: enemyKey };
  }

  function advanceDialog(s) {
    const d = s.dialog;
    if (!d) return;
    if (d.idx < d.lines.length - 1) { d.idx++; return; }
    if (d.after === 'battle') {
      const ed = D.ENEMIES[d.enemy];
      s.battle = {
        enemyKey: d.enemy, name: ed.name, color: ed.color, boss: !!ed.boss,
        hp: ed.hp, hpMax: ed.hp, atk: ed.atk, pattern: ed.pattern,
        turn: 'player', phase: 'menu', // menu | fight | act | item | mercy | enemy
        menuIdx: 0, actIdx: 0, itemIdx: 0, sub: null,
        // attack bar
        barT: 0, barDir: 1,
        // soul box
        boxX: 395, boxY: 425, boxW: D.SOUL.box, boxH: D.SOUL.box * 0.72,
        soulX: 0, soulY: 0, // relative center
        bullets: [], spawnT: 0, phaseT: 0, phaseDur: 4.2,
        actUsed: {}, flags: {}, over: false, result: null,
        mercyT: 0,
      };
      // center soul
      s.battle.soulX = 0; s.battle.soulY = 0;
      s.scene = 'battle';
    } else if (d.after === 'field') {
      s.scene = 'field';
    }
    s.dialog = null;
  }

  // ---------- battle ----------
  const MENU = ['FIGHT', 'ACT', 'ITEM', 'MERCY'];

  function battleInput(s, input) {
    const b = s.battle;
    if (!b || b.over) return;
    if (input.upEdge) moveMenu(s, -1);
    if (input.downEdge) moveMenu(1);
    if (input.leftEdge || input.rightEdge) { /* submenu nav handled per-phase */ }
    if (input.confirmEdge) confirm(s);
    if (input.cancelEdge && b.sub) { b.sub = null; }
    // soul movement always allowed during enemy phase (and menu for safety)
    const bx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const by = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    // note: arrows also navigate menu — use soul keys Z/X? Use arrows for soul, Z confirm, X cancel.
    // Re-map: soul uses arrow keys; menu nav uses W/S? To keep simple: soul = arrows; menu selection also arrows but only in menu phase.
    void bx; void by;
  }

  function moveMenu(s, dir) {
    const b = s.battle;
    if (b.phase === 'menu') {
      b.menuIdx = (b.menuIdx + dir + MENU.length) % MENU.length;
    } else if (b.phase === 'act') {
      const acts = D.ENEMIES[b.enemyKey].acts;
      b.actIdx = (b.actIdx + dir + acts.length) % acts.length;
    } else if (b.phase === 'item') {
      const keys = Object.keys(s.items).filter(k => s.items[k] > 0);
      if (!keys.length) { b.sub = null; return; }
      b.itemIdx = (b.itemIdx + dir + keys.length) % keys.length;
    }
  }

  function confirm(s) {
    const b = s.battle;
    if (b.phase === 'menu') {
      const choice = MENU[b.menuIdx];
      if (choice === 'FIGHT') { b.phase = 'fight'; }
      else if (choice === 'ACT') { b.phase = 'act'; b.actIdx = 0; }
      else if (choice === 'ITEM') { b.phase = 'item'; b.itemIdx = 0; }
      else if (choice === 'MERCY') { b.phase = 'mercy'; }
    } else if (b.phase === 'fight') {
      // resolve attack bar
      const t = b.barT;
      const dist = Math.abs(t - 0.5);
      let mult = 0.3, label = 'miss';
      if (dist < 0.07) { mult = 1.6; label = 'PERFECT!'; }
      else if (dist < 0.18) { mult = 1.0; label = 'good'; }
      const dmg = Math.max(1, Math.round(10 * mult * (1 - (b.flags.defDown ? 0.3 : 0))));
      b.hp -= dmg;
      s.msg = label + ' — ' + dmg + ' damage'; s.msgT = 1.4;
      if (b.hp <= 0) { endBattle(s, 'kill'); return; }
      startEnemyPhase(s);
    } else if (b.phase === 'act') {
      const acts = D.ENEMIES[b.enemyKey].acts;
      const act = acts[b.actIdx];
      applyAct(s, act);
      startEnemyPhase(s);
    } else if (b.phase === 'item') {
      const keys = Object.keys(s.items).filter(k => s.items[k] > 0);
      if (!keys.length) { b.phase = 'menu'; return; }
      const k = keys[b.itemIdx % keys.length];
      useItem(s, k);
      startEnemyPhase(s);
    } else if (b.phase === 'mercy') {
      trySpare(s);
    }
  }

  function applyAct(s, act) {
    const b = s.battle;
    b.actUsed[act.id] = true;
    const ed = D.ENEMIES[b.enemyKey];
    let result = act.desc;
    if (act.effect === 'defDown') { b.flags.defDown = true; result += '\nIts guard drops. (enemy ATK -30%)'; }
    else if (act.effect === 'atkDown') { b.flags.atkDown = true; result += '\nIt falters. (enemy ATK -30%)'; }
    else if (act.effect === 'heal') { s.hp = Math.min(s.hpMax, s.hp + 25); result += '\nYou feel a little better. (+25 HP)'; }
    else if (act.effect === 'spareHint') { b.flags.spareHint = true; result += '\n"...the void is cold," it says. It does not move to stop you.'; }
    s.msg = ed.name + ' — ' + act.name + ': ' + result; s.msgT = 3;
  }

  function useItem(s, k) {
    const b = s.battle;
    s.items[k]--;
    const it = D.ITEMS[k];
    if (it.heal) { s.hp = Math.min(s.hpMax, s.hp + it.heal); s.msg = it.name + ': +' + it.heal + ' HP'; }
    else if (k === 'ribbon') { b.flags.ribbon = true; s.msg = 'Caution Ribbon! Next attack blocked.'; }
    else { s.msg = it.name + ': ' + it.desc; }
    s.msgT = 2;
  }

  function trySpare(s) {
    const b = s.battle;
    const ed = D.ENEMIES[b.enemyKey];
    b.mercyT += 1;
    if (ed.spareOk && (b.enemyKey !== 'boss' || b.flags.spareHint || b.hp < b.hpMax * 0.5)) {
      endBattle(s, 'spare');
    } else {
      s.msg = '* ' + ed.name + ' is unmoved.'; s.msgT = 1.6;
      startEnemyPhase(s);
    }
  }

  function endBattle(s, result) {
    const b = s.battle;
    b.over = true; b.result = result;
    const ed = D.ENEMIES[b.enemyKey];
    if (result === 'kill') { s.kills++; s.msg = 'You defeated ' + ed.name + '!'; }
    else { s.spared.push(b.enemyKey); s.msg = 'You spared ' + ed.name + '.'; }
    s.msgT = 3;
    s.scene = 'dialog';
    s.dialog = { lines: [(result === 'kill' ? '✦ Victory! ' : '✦ You let it go. ') + ed.name + ' fades into the snow.'], idx: 0, after: 'field', enemy: b.enemyKey };
    s.battle = null;
    // clear trigger so it can't re-trigger
    if (s.pendingTile) s.defeated.add(s.pendingTile);
    s.pendingTile = null;
  }

  // ---------- enemy phase ----------
  function startEnemyPhase(s) {
    const b = s.battle;
    b.phase = 'enemy'; b.phaseT = 0;
    b.bullets = [];
    b.spawnT = 0;
    // ribbon blocks the whole phase once
    if (b.flags.ribbon) { b.flags.ribbon = false; s.msg = 'The Caution Ribbon absorbs the attack!'; s.msgT = 2; finishEnemyPhase(s); return; }
  }
  function finishEnemyPhase(s) {
    const b = s.battle;
    if (b.over) return;
    b.bullets = [];
    b.phase = 'menu'; b.menuIdx = 0; b.barT = 0; b.barDir = 1;
  }

  function atkMult(s) {
    const b = s.battle;
    let m = 1;
    if (b.flags.defDown) m *= 0.7;
    if (b.flags.atkDown) m *= 0.7;
    return m;
  }

  function spawnBullet(s, x, y, vx, vy, r) {
    s.battle.bullets.push({ x, y, vx, vy, r: r || 6 });
  }

  function updateBattle(s, dt, input) {
    const b = s.battle;
    s.time += dt;
    // soul movement (arrow keys) — always during battle
    const spd = D.SOUL.speed;
    const mx = (input.mright ? 1 : 0) - (input.mleft ? 1 : 0);
    const my = (input.mdown ? 1 : 0) - (input.mup ? 1 : 0);
    const m = Math.hypot(mx, my);
    if (m > 0) { b.soulX += (mx / m) * spd * dt; b.soulY += (my / m) * spd * dt; }
    const hw = b.boxW / 2 - D.SOUL.r - 4, hh = b.boxH / 2 - D.SOUL.r - 4;
    b.soulX = Math.max(-hw, Math.min(hw, b.soulX));
    b.soulY = Math.max(-hh, Math.min(hh, b.soulY));
    // menu input (W/S navigate, Z confirm, X cancel)
    if (input.upEdge) menuNav(s, -1);
    if (input.downEdge) menuNav(s, 1);
    if (input.confirmEdge) confirm(s);
    if (input.cancelEdge && (b.phase === 'act' || b.phase === 'item' || b.phase === 'mercy' || b.phase === 'fight')) {
      if (b.phase === 'fight') { b.phase = 'menu'; }
      else { b.phase = 'menu'; }
    }
    // attack bar oscillation
    if (b.phase === 'fight') {
      b.barT += b.barDir * dt * 1.4;
      if (b.barT > 1) { b.barT = 1; b.barDir = -1; }
      if (b.barT < 0) { b.barT = 0; b.barDir = 1; }
    }
    // enemy phase
    if (b.phase === 'enemy') {
      b.phaseT += dt;
      spawnPattern(s, dt);
      // move bullets
      for (const bl of b.bullets) { bl.x += bl.vx * dt; bl.y += bl.vy * dt; }
      b.bullets = b.bullets.filter(bl => bl.x > -40 && bl.x < W * T + 40 && bl.y > -40 && bl.y < H * T + 40);
      // soul collision (bullet vs soul rect)
      const sxw = b.boxX + b.boxW / 2 + b.soulX, syw = b.boxY + b.boxH / 2 + b.soulY;
      for (const bl of b.bullets) {
        if (Math.abs(bl.x - sxw) < bl.r + D.SOUL.r + 2 && Math.abs(bl.y - syw) < bl.r + D.SOUL.r + 2) {
          // hit!
          const dmg = Math.round(D.ENEMIES[b.enemyKey].atk * atkMult(s));
          s.hp -= dmg;
          bl.dead = true;
          s.msg = '-' + dmg + ' HP'; s.msgT = 0.8;
          if (s.hp <= 0) { s.hp = 0; gameOver(s); return; }
        }
      }
      b.bullets = b.bullets.filter(bl => !bl.dead);
      // also bullets vs box border? (bullets pass over box edge — they die outside)
      if (b.phaseT >= b.phaseDur) finishEnemyPhase(s);
    }
    s.msgT = Math.max(0, s.msgT - dt);
  }

  function menuNav(s, dir) {
    const b = s.battle;
    if (b.phase === 'menu') b.menuIdx = (b.menuIdx + dir + MENU.length) % MENU.length;
    else if (b.phase === 'act') { const n = D.ENEMIES[b.enemyKey].acts.length; b.actIdx = (b.actIdx + dir + n) % n; }
    else if (b.phase === 'item') { const k = itemKeys(s); if (k.length) b.itemIdx = (b.itemIdx + dir + k.length) % k.length; }
  }
  function itemKeys(s) { return Object.keys(s.items).filter(k => s.items[k] > 0); }

  // bullet pattern spawner — the "AI"
  function spawnPattern(s, dt) {
    const b = s.battle;
    const ex = 480, ey = 140; // enemy position (top center area)
    b.spawnT -= dt;
    const interval = b.boss ? 0.16 : 0.22;
    if (b.spawnT > 0) return;
    b.spawnT = interval;
    const pat = b.pattern;
    const soulSX = b.boxX + b.boxW / 2 + b.soulX, soulSY = b.boxY + b.boxH / 2 + b.soulY;
    if (pat === 'orb') {
      // aimed orb at soul + occasional ring
      const a = Math.atan2(soulSY - ey, soulSX - ex);
      spawnBullet(s, ex, ey, Math.cos(a) * 130, Math.sin(a) * 130);
      if (Math.random() < 0.3) {
        for (let i = 0; i < 8; i++) { const aa = i / 8 * Math.PI * 2 + b.phaseT; spawnBullet(s, ex, ey, Math.cos(aa) * 90, Math.sin(aa) * 90); }
      }
    } else if (pat === 'ring') {
      // expanding rings from enemy
      const n = 10 + Math.floor(b.phaseT * 4);
      for (let i = 0; i < n; i++) { const aa = i / n * Math.PI * 2 + b.phaseT * 2; spawnBullet(s, ex, ey, Math.cos(aa) * 110, Math.sin(aa) * 110, 5); }
      if (Math.random() < 0.4) {
        const a = Math.atan2(soulSY - ey, soulSX - ex);
        spawnBullet(s, ex, ey, Math.cos(a) * 160, Math.sin(a) * 160);
      }
    } else if (pat === 'deer') {
      // boss: spirals + aimed bursts + sweeping waves
      const arms = 3;
      for (let i = 0; i < arms; i++) {
        const aa = b.phaseT * 2.4 + i / arms * Math.PI * 2;
        spawnBullet(s, ex, ey, Math.cos(aa) * 120, Math.sin(aa) * 120, 5);
      }
      if (Math.floor(b.phaseT * 2) % 3 === 0 && Math.random() < 0.5) {
        // aimed 3-shot burst
        const a = Math.atan2(soulSY - ey, soulSX - ex);
        for (let k = -1; k <= 1; k++) spawnBullet(s, ex, ey, Math.cos(a + k * 0.12) * 170, Math.sin(a + k * 0.12) * 170, 6);
      }
      // sweeping horizontal wave occasionally
      if (Math.random() < 0.08) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        for (let i = 0; i < 12; i++) spawnBullet(s, 40 + i * 20, ey + 60 + dir * 20, 0, dir * 150, 5);
      }
    }
  }

  function gameOver(s) {
    s.scene = 'gameover';
    s.msg = 'You died. The nihilism wins.';
    s.msgT = 999;
  }

  function retry(s) {
    const keep = { items: s.items };
    const ns = newGame();
    ns.items = keep.items;
    ns.defeated = s.defeated;
    ns.spared = s.spared; ns.kills = s.kills;
    ns.scene = 'field';
    return ns;
  }

  function update(s, dt, input) {
    if (s.scene === 'field') updateField(s, dt, input);
    else if (s.scene === 'battle') updateBattle(s, dt, input);
    else if (s.scene === 'dialog') { /* waits for confirm */ }
    else if (s.scene === 'gameover') { /* waits */ }
    else if (s.scene === 'title') { s.time += dt; }
    // global msg timer
    if (s.scene !== 'battle') s.msgT = Math.max(0, s.msgT - dt);
  }

  return {
    newGame, update, advanceDialog, retry, D,
    TILE: T, WORLD_W: W * T, WORLD_H: H * T, tileAt, solid,
    _internals: { startEncounter, applyAct, useItem, trySpare, confirm, menuNav, startEnemyPhase, finishEnemyPhase, spawnPattern, atkMult, endBattle, MENU },
  };
})();
if (typeof window !== 'undefined') window.UNP_SIM = UNP_SIM;
if (typeof module !== 'undefined') module.exports = UNP_SIM;

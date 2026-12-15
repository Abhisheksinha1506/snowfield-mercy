globalThis.UNP_DATA = require('../js/data.js');
const SIM = require('../js/sim.js');
const D = SIM.D;
let pass = 0, fail = 0;
function ok(c, n) { if (c) pass++; else { fail++; console.log('  FAIL', n); } }
const NOP = { up:false,down:false,left:false,right:false,mup:false,mdown:false,mleft:false,mright:false,upEdge:false,downEdge:false,confirmEdge:false,cancelEdge:false };
function step(s, secs, inp) {
  const i = Object.assign({}, NOP, inp || {});
  const edges = ['upEdge','downEdge','confirmEdge','cancelEdge','leftEdge','rightEdge'];
  let first = true;
  for (let t = 0; t < secs; t += 0.016) {
    if (!first) for (const e of edges) i[e] = false;
    first = false;
    SIM.update(s, 0.016, i);
  }
}
function tpField(s, tx, ty) { s.px = tx * D.TILE + 12; s.py = ty * D.TILE + 12; }
function startBattle(s, enemyKey) {
  s.scene = 'field';
  SIM._internals.startEncounter(s, enemyKey, '9,9');
  while (s.scene === 'dialog') SIM.advanceDialog(s); // dialog -> battle
}

// ---------- setup ----------
{
  const s = SIM.newGame();
  ok(s.scene === 'title', 'starts at title');
  s.scene = 'field';
  ok(s.hp === D.PLAYER.hp, 'player hp');
  ok(s.items.pie === 2 && s.items.ribbon === 1, 'starting items');
}

// ---------- field movement & collision ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  const x0 = s.px;
  step(s, 1, { right: true });
  ok(s.px > x0 + 50, 'field movement right');
  // walk into top wall area — spawn near top; try moving up into border
  tpField(s, 3, 1); step(s, 0.5, { up: true });
  ok(s.py >= D.TILE - 8, 'cannot leave map top');
  // water is solid
  tpField(s, 5, 18); step(s, 0.5, { down: true });
  ok(s.py < 19 * D.TILE, 'water blocks');
}

// ---------- encounter trigger ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  // find an E tile
  let ex, ey;
  D.MAP.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'E' && ex === undefined) { ex = x; ey = y; } }));
  tpField(s, ex, ey); step(s, 0.05, {});
  ok(s.scene === 'dialog', 'E tile triggers dialog');
  ok(s.dialog.lines.length > 0, 'intro text shown');
  while (s.scene === 'dialog') SIM.advanceDialog(s);
  ok(s.scene === 'battle', 'dialog advances to battle');
  ok(!!s.battle, 'battle state created');
}

// ---------- battle menu ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  const b = s.battle;
  ok(b.phase === 'menu', 'starts in menu phase');
  ok(b.name === 'Nihilist Puff', 'enemy name');
  ok(b.hp === D.ENEMIES.puff.hp, 'enemy hp');
  // navigate menu
  step(s, 0.05, { downEdge: true });
  ok(b.menuIdx === 1, 'menu down -> ACT');
  step(s, 0.05, { downEdge: true });
  ok(b.menuIdx === 2, 'menu down -> ITEM');
  step(s, 0.05, { downEdge: true });
  ok(b.menuIdx === 3, 'menu down -> MERCY');
  step(s, 0.05, { upEdge: true });
  ok(b.menuIdx === 2, 'menu up -> ITEM');
}

// ---------- FIGHT attack bar ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  const b = s.battle;
  // select FIGHT (idx 0) — already 0
  step(s, 0.05, { confirmEdge: true });
  ok(b.phase === 'fight', 'FIGHT opens attack bar');
  // set bar near perfect
  b.barT = 0.52;
  const hp0 = b.hp;
  step(s, 0.05, { confirmEdge: true });
  ok(b.hp < hp0, 'attack deals damage');
  ok(b.phase === 'enemy', 'enemy phase follows attack');
}

// ---------- ACT effects ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  const b = s.battle;
  s.hp = 9999;
  // ACT -> act 0 (Check: defDown)
  step(s, 0.05, { downEdge: true }); // menuIdx 1 = ACT
  step(s, 0.05, { confirmEdge: true });
  ok(b.phase === 'act', 'ACT submenu opens');
  ok(b.actIdx === 0, 'first act selected');
  step(s, 0.05, { confirmEdge: true });
  ok(b.flags.defDown === true, 'Check applies defDown');
  ok(b.phase === 'enemy', 'act triggers enemy phase');
  step(s, 5.0, {});
  ok(b.phase === 'menu', 'enemy phase returns to menu');
}

// ---------- ITEM heal ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  s.hp = 40;
  const b = s.battle;
  step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true }); // ITEM
  step(s, 0.05, { confirmEdge: true });
  ok(b.phase === 'item', 'ITEM submenu opens');
  const pie0 = s.items.pie;
  step(s, 0.05, { confirmEdge: true }); // use first item (pie if first key)
  ok(s.items.pie === pie0 - 1 || s.hp > 40, 'item consumed & effect applied');
  ok(b.phase === 'enemy', 'item triggers enemy phase');
}

// ---------- enemy patterns spawn bullets ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  const b = s.battle;
  SIM._internals.startEnemyPhase(s);
  step(s, 1.0, {});
  ok(b.bullets.length > 0, 'orb pattern spawns bullets');
  // bullets move
  const y0 = b.bullets[0].y;
  step(s, 0.2, {});
  ok(b.bullets.some(bl => bl.y !== y0), 'bullets move');
}

// ---------- bullet kills soul -> damage ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'frosty');
  const b = s.battle;
  SIM._internals.startEnemyPhase(s);
  // park soul in bullet path: place a bullet on soul
  b.soulX = 0; b.soulY = 0;
  const sx = b.boxX + b.boxW / 2, sy = b.boxY + b.boxH / 2;
  b.bullets.push({ x: sx, y: sy, vx: 0, vy: 0, r: 6 });
  const hp0 = s.hp;
  step(s, 0.05, {});
  ok(s.hp < hp0, 'bullet hit damages player');
}

// ---------- soul confined to box ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  const b = s.battle;
  step(s, 0.1, { mright: true, mdown: true });
  const maxX = b.boxW / 2 - D.SOUL.r - 4, maxY = b.boxH / 2 - D.SOUL.r - 4;
  ok(Math.abs(b.soulX) <= maxX + 0.01 && Math.abs(b.soulY) <= maxY + 0.01, 'soul stays in box');
}

// ---------- kill enemy -> victory ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  const b = s.battle;
  b.hp = 5;
  // fight with perfect bar
  step(s, 0.05, { confirmEdge: true });
  b.barT = 0.5;
  step(s, 0.05, { confirmEdge: true });
  ok(s.scene === 'dialog', 'kill -> dialog');
  ok(s.kills === 1, 'kill counted');
  while (s.scene === 'dialog') SIM.advanceDialog(s);
  ok(s.scene === 'field', 'returns to field');
}

// ---------- spare enemy ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'frosty');
  const b = s.battle;
  s.hp = 9999;
  step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true }); // MERCY
  step(s, 0.05, { confirmEdge: true }); // open mercy submenu
  step(s, 0.05, { confirmEdge: true }); // Spare!
  ok(s.scene === 'dialog', 'successful spare -> dialog');
  ok(s.spared.includes('frosty'), 'frosty spared');
  while (s.scene === 'dialog') SIM.advanceDialog(s);
  ok(s.scene === 'field', 'back to field after spare');
}

// ---------- failed spare on puff ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  const b = s.battle;
  s.hp = 9999;
  step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true });
  step(s, 0.05, { confirmEdge: true }); // open mercy submenu
  step(s, 0.05, { confirmEdge: true }); // spare fails (spareOk false)
  ok(b.phase === 'enemy', 'failed spare -> enemy phase');
  step(s, 5, {});
  ok(b.phase === 'menu', 'returns to menu');
}

// ---------- boss battle ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'boss');
  const b = s.battle;
  s.hp = 9999;
  ok(b.boss === true, 'boss flag');
  ok(b.pattern === 'deer', 'boss pattern');
  // deer pattern spawns
  SIM._internals.startEnemyPhase(s);
  step(s, 1.5, {});
  ok(b.bullets.length > 10, 'deer pattern dense bullets (' + b.bullets.length + ')');
}

// ---------- boss spare requires hint ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'boss');
  const b = s.battle;
  s.hp = 9999;
  // try spare without hint, full hp
  step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true });
  step(s, 0.05, { confirmEdge: true });
  step(s, 0.05, { confirmEdge: true });
  ok(b.phase === 'enemy', 'boss spare blocked without hint/hp condition');
  step(s, 5, {});
  // use ACT question (idx 2)
  step(s, 0.05, { downEdge: true }); step(s, 0.05, { confirmEdge: true }); // ACT
  step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true }); // to idx2
  step(s, 0.05, { confirmEdge: true }); // Ask Why
  ok(b.flags.spareHint === true, 'Ask Why sets spareHint');
  step(s, 5, {});
  // now mercy spare works
  step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true });
  step(s, 0.05, { confirmEdge: true });
  step(s, 0.05, { confirmEdge: true });
  ok(s.scene === 'dialog', 'boss spare succeeds after hint');
  ok(s.spared.includes('boss'), 'boss spared');
}

// ---------- player death ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'frosty');
  s.hp = 3;
  const b = s.battle;
  SIM._internals.startEnemyPhase(s);
  b.soulX = 0; b.soulY = 0;
  const sx = b.boxX + b.boxW / 2, sy = b.boxY + b.boxH / 2;
  b.bullets.push({ x: sx, y: sy, vx: 0, vy: 0, r: 6 });
  step(s, 0.1, {});
  ok(s.scene === 'gameover', 'lethal hit -> game over');
  const ns = SIM.retry(s);
  ok(ns.scene === 'field', 'retry returns to field');
  ok(ns.hp === ns.hpMax, 'retry restores hp');
}

// ---------- ribbon blocks enemy phase ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  const b = s.battle;
  s.items.pie = 0; s.items.snowball = 0; // only ribbon left
  step(s, 0.05, { downEdge: true }); step(s, 0.05, { downEdge: true });
  step(s, 0.05, { confirmEdge: true }); // open ITEM
  step(s, 0.05, { confirmEdge: true }); // use ribbon
  ok(s.items.ribbon === 0, 'ribbon consumed');
  step(s, 0.02, {});
  // enemy phase should have been skipped
  ok(b.phase === 'menu', 'ribbon skips enemy phase');
}

// ---------- long stability: full auto-battle ----------
{
  const s = SIM.newGame(); s.scene = 'field';
  startBattle(s, 'puff');
  const b = s.battle;
  let guard = 0;
  while (s.scene === 'battle' && guard++ < 4000) {
    // dumb bot: attack when bar near center, else dodge randomly
    if (b.phase === 'menu') step(s, 0.05, { confirmEdge: true });
    else if (b.phase === 'fight') { b.barT = 0.5; step(s, 0.05, { confirmEdge: true }); }
    else if (b.phase === 'enemy') step(s, 0.1, { mright: Math.random() < 0.5, mup: Math.random() < 0.5 });
    else step(s, 0.05, { confirmEdge: true });
    if (s.hp <= 20) { /* use pie when possible */ }
  }
  ok(guard < 4000, 'auto-battle terminates (kill or death)');
  ok(s.scene === 'dialog' || s.scene === 'gameover', 'battle resolves to dialog or gameover');
}

// post-battle dialog is one line: a single confirm returns to the field
{
  for (const result of ['kill', 'spare']) {
    const s = SIM.newGame();
    startBattle(s, 'puff');
    SIM._internals.endBattle(s, result);
    ok(Array.isArray(s.dialog.lines) && s.dialog.lines.length === 1, `after-battle dialog is one line (${result})`);
    SIM.advanceDialog(s);
    ok(s.scene === 'field' && !s.dialog, `one confirm leaves after-battle dialog (${result})`);
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

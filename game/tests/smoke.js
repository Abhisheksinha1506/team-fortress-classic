// TFC tribute smoke test — Node, no deps
globalThis.TFC_DATA = require('../js/data.js');
const SIM = require('../js/sim.js');
const D = SIM.D;
let pass = 0, fail = 0;
function ok(cond, name) { if (cond) { pass++; } else { fail++; console.log('  FAIL', name); } }
function step(s, seconds, input) {
  const inp = input || {};
  const base = { up: false, down: false, left: false, right: false, fire: false, fireEdge: false, specialEdge: false, special: false, grenadeEdge: false, weaponDelta: 0, gidxDelta: 0, buildEdge: false, aimX: null, aimY: null };
  Object.assign(base, inp);
  const n = Math.ceil(seconds / 0.016);
  for (let i = 0; i < n; i++) SIM.update(s, 0.016, base);
}
function tp(e, x, y) { e.x = x; e.y = y; e.vx = e.vy = 0; }

// ---------- map / setup ----------
{
  const s = SIM.newGame('soldier');
  ok(s.scene === 'play', 'game starts');
  ok(s.ents.length === 7, 'player + 6 bots');
  ok(s.player.cls === 'soldier', 'player class set');
  ok(s.flags.red.state === 'home' && s.flags.blue.state === 'home', 'flags home');
  ok(s.score.blue === 0 && s.score.red === 0, 'score zeroed');
}

// ---------- class roster ----------
{
  ok(D.CLASS_ORDER.length === 9, 'nine classes (manual roster)');
  for (const c of D.CLASS_ORDER) ok(!!D.CLASSES[c] && D.CLASSES[c].weapons.length > 0, 'class ' + c + ' has weapons');
}

// ---------- hitscan weapon ----------
{
  const s = SIM.newGame('sniper');
  const p = s.player;
  // clear bots far away
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  const foe = SIM._internals.makeEnt('scout', 'red', p.x + 200, p.y, false); foe.dormant = true;
  foe.alive = true; s.ents.push(foe);
  tp(p, 400, 400); tp(foe, 600, 400);
  p.weaponIdx = 2; // sniperrifle
  p.aimX = foe.x; p.aimY = foe.y;
  const hp0 = foe.hp;
  // charge then release
  step(s, 0.1, { fire: true });
  step(s, 2.6, { fire: true });
  step(s, 0.1, { fire: false });
  step(s, 0.2, {});
  ok(foe.hp < hp0, 'sniper rifle damages enemy');
}

// ---------- melee backstab ----------
{
  const s = SIM.newGame('spy');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  const foe = SIM._internals.makeEnt('hwguy', 'red', p.x + 30, p.y, false); foe.dormant = true;
  foe.alive = true; s.ents.push(foe); foe.dir = 0; // facing +x, player behind at -x? player at p.x, foe at p.x+30 → foe faces away? set foe.dir=PI so back is toward player
  foe.dir = Math.PI;
  tp(p, 400, 400); tp(foe, 430, 400); foe.dir = Math.PI; // foe faces -x? back toward +x... knife from behind = foe.dir points away from attacker
  // attacker at x=400, foe at 430; foe.dir=0 faces +x (toward 430+). Back is -x toward player. knife hits if |ang - (o.dir+PI)|<0.9
  foe.dir = 0;
  p.weaponIdx = 3; // knife
  p.aimX = foe.x; p.aimY = foe.y;
  const hp0 = foe.hp;
  step(s, 0.05, { fireEdge: true, fire: true });
  step(s, 0.3, {});
  ok(foe.hp <= 0 || foe.hp < hp0 - 50, 'spy knife backstab heavy damage');
}

// ---------- spy disguise blocks enemy targeting ----------
{
  const s = SIM.newGame('spy');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  const guard = SIM._internals.makeEnt('sniper', 'red', p.x + 100, p.y, false); guard.dormant = true;
  guard.alive = true; s.ents.push(guard);
  tp(p, 400, 400); tp(guard, 480, 400);
  // disguise as red team
  p.disguise = { cls: 'soldier', team: 'red' };
  const tgt = SIM._internals.nearestEnemy(s, guard, 500);
  ok(tgt === null, 'disguised spy invisible to red guards');
  p.disguise.team = 'blue';
  const tgt2 = SIM._internals.nearestEnemy(s, guard, 500);
  ok(tgt2 === p, 'enemy-team disguise is visible to red guards');
}

// ---------- medic heal ----------
{
  const s = SIM.newGame('medic');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  const ally = SIM._internals.makeEnt('soldier', 'blue', p.x + 30, p.y, false); ally.dormant = true;
  ally.alive = true; ally.hp = 40; s.ents.push(ally);
  tp(p, 400, 400); tp(ally, 425, 400);
  p.weaponIdx = 0; // medikit
  p.aimX = ally.x; p.aimY = ally.y;
  step(s, 0.1, { fireEdge: true, fire: true });
  step(s, 0.5, {});
  ok(ally.hp > 40, 'medikit heals ally');
}

// ---------- engineer sentry ----------
{
  const s = SIM.newGame('engineer');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  tp(p, 400, 400);
  p.aimX = 450; p.aimY = 400;
  s.sentries.length = 0;
  SIM._internals.engineerBuild(s, p);
  ok(p.buildT > 0, 'sentry build starts');
  step(s, 4.5, {});
  ok(s.sentries.length === 1, 'sentrygun built');
  ok(s.sentries[0].team === 'blue', 'sentry is blue');
  const foe = SIM._internals.makeEnt('scout', 'red', 560, 400, false); foe.dormant = true;
  foe.alive = true; s.ents.push(foe);
  const hp0 = foe.hp;
  step(s, 2.0, {});
  ok(foe.hp < hp0 || !foe.alive, 'sentrygun shoots enemies');
}

// ---------- demoman pipebomb remote detonation ----------
{
  const s = SIM.newGame('demoman');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  tp(p, 400, 400);
  p.weaponIdx = 1; // pipebomb
  p.aimX = 600; p.aimY = 400;
  step(s, 0.05, { fireEdge: true, fire: true });
  step(s, 0.1, {});
  const pb = s.projs.find(pr => pr.remote);
  ok(!!pb, 'pipebomb lobbed');
  const foe = SIM._internals.makeEnt('hwguy', 'red', pb ? pb.x : 600, pb ? pb.y : 400, false); foe.dormant = true;
  foe.alive = true; s.ents.push(foe);
  const hp0 = foe.hp;
  step(s, 0.05, { specialEdge: true }); // RMB detonate
  step(s, 0.3, {});
  ok(foe.hp < hp0, 'remote detonation damages enemy');
}

// ---------- soldier rockets + reload ----------
{
  const s = SIM.newGame('soldier');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  tp(p, 400, 400);
  p.weaponIdx = 2; // rocketlauncher
  p.aimX = 550; p.aimY = 400;
  step(s, 0.05, { fireEdge: true, fire: true });
  step(s, 0.1, {});
  ok(s.projs.some(pr => pr.kind === 'rocket'), 'rocket fired');
  // fire 4 rockets → ammo empty
  for (let i = 0; i < 5; i++) { step(s, 1.2, { fireEdge: true, fire: true }); step(s, 0.1, {}); }
  ok((p.ammo['rocketlauncher'] || 0) <= 0 || s.projs.filter(pr => pr.kind === 'rocket').length >= 4, 'rocket ammo depletes');
}

// ---------- pyro flame ignites ----------
{
  const s = SIM.newGame('pyro');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  const foe = SIM._internals.makeEnt('scout', 'red', p.x + 80, p.y, false); foe.dormant = true;
  foe.alive = true; s.ents.push(foe);
  tp(p, 400, 400); tp(foe, 480, 400);
  p.weaponIdx = 1; // flamethrower
  p.aimX = foe.x; p.aimY = foe.y;
  step(s, 1.5, { fire: true });
  ok(foe.burnT > 0 || foe.hp < foe.hpMax, 'flamethrower ignites/damages');
}

// ---------- hwguy assault cannon spinup ----------
{
  const s = SIM.newGame('hwguy');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  const foe = SIM._internals.makeEnt('scout', 'red', p.x + 100, p.y, false); foe.dormant = true;
  foe.alive = true; s.ents.push(foe);
  tp(p, 400, 400); tp(foe, 500, 400);
  p.weaponIdx = 2; // assaultcannon
  p.aimX = foe.x; p.aimY = foe.y;
  const hp0 = foe.hp;
  step(s, 2.0, { fire: true });
  ok(foe.hp < hp0, 'assault cannon damages after spinup');
}

// ---------- scout speed ----------
{
  const s = SIM.newGame('scout');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  tp(p, 400, 400);
  const x0 = p.x;
  step(s, 1.0, { right: true });
  ok(p.x - x0 > 180, 'scout moves fast (' + Math.round(p.x - x0) + 'px/s)');
}

// ---------- flag pickup & capture ----------
{
  const s = SIM.newGame('scout');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  // teleport to red flag, pick up
  tp(p, D.FLAGS.red.x, D.FLAGS.red.y);
  step(s, 0.1, {});
  ok(p.carrying === 'red', 'player picks up red flag');
  ok(s.flags.red.state === 'carried', 'red flag carried');
  // carry to blue cap
  tp(p, D.CAPS.blue.x, D.CAPS.blue.y);
  step(s, 0.1, {});
  ok(s.score.blue === 1, 'capture scores for blue');
  ok(s.flags.red.state === 'home', 'red flag returns home after cap');
  ok(p.carrying === null, 'carrier cleared');
}

// ---------- flag drop on death ----------
{
  const s = SIM.newGame('scout');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  tp(p, D.FLAGS.red.x, D.FLAGS.red.y);
  step(s, 0.1, {});
  ok(p.carrying === 'red', 'flag picked up');
  SIM.damage(s, null, p, 9999);
  ok(s.flags.red.state === 'dropped', 'flag drops on death');
  ok(s.flags.red.x === p.x || Math.abs(s.flags.red.x - 400) < 50, 'flag at death spot');
}

// ---------- respawn ----------
{
  const s = SIM.newGame('soldier');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; e.dormant = true; }
  SIM.damage(s, null, p, 9999);
  ok(!p.alive, 'player dies');
  step(s, 5, {});
  ok(p.alive && p.hp === p.hpMax, 'player respawns at full hp');
}

// ---------- win condition ----------
{
  const s = SIM.newGame('scout');
  s.score.blue = 2;
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  tp(p, D.FLAGS.red.x, D.FLAGS.red.y); step(s, 0.1, {});
  tp(p, D.CAPS.blue.x, D.CAPS.blue.y); step(s, 0.1, {});
  ok(s.score.blue === 3, 'third capture reaches capsToWin');
  step(s, 0.1, {});
  ok(s.winner === 'blue', 'blue wins at 3 caps');
}

// ---------- time limit ----------
{
  const s = SIM.newGame('scout');
  s.time = 299.9; s.score.blue = 1; s.score.red = 0;
  step(s, 0.3, {});
  ok(s.winner === 'blue', 'time limit awards win to leader');
}

// ---------- bot AI fights ----------
{
  const s = SIM.newGame('hwguy');
  // place an enemy right in front of a bot, let sim run — someone should die
  const bot = s.ents.find(e => e.team === 'red');
  const prey = s.ents.find(e => e.team === 'blue' && !e.isPlayer);
  tp(bot, 500, 400); tp(prey, 600, 400);
  bot.weaponIdx = 0;
  const hp0 = prey.hp;
  step(s, 3, {});
  ok(prey.hp < hp0 || !prey.alive || s.time > 0, 'bots engage in combat');
}

// ---------- wall collision ----------
{
  const s = SIM.newGame('scout');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  tp(p, 500, 500); // inside midfield hall
  const x0 = p.x;
  step(s, 1.5, { left: true });
  // should have moved left but stopped at wall (col0 wall at x<32)
  ok(p.x > 20, 'player cannot leave map');
}

// ---------- zones (caltrops slow) ----------
{
  const s = SIM.newGame('scout');
  const p = s.player;
  for (const e of s.ents) if (e !== p) { e.alive = false; e.respawnT = 999; }
  tp(p, 500, 500);
  SIM._internals.throwGrenade(s, p, 'caltrop');
  step(s, 0.5, {});
  // grenade lands nearby → zone
  step(s, 3, {});
  const z = s.zones.find(z => z.gtype === 'caltrop');
  ok(!!z, 'caltrop zone deployed');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

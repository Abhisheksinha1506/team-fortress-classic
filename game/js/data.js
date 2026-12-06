// Team Fortress Classic tribute — data
// Class stats/weapons/abilities adapted from the official TFC Player's Guide
// (manual.zip in the source archive) and lanparty .cfg roster.
const TFC_DATA = (() => {
  const TILE = 32;
  // 2fort-inspired layout: Blue base west, Red base east, bridge mid.
  // # wall, . floor, B blue base floor, R red base floor, b blue flag room, r red flag room,
  // c blue capture point, C red capture point, ~ water trench (slow), o cover crate
  const MAP = [
    '################################',
    '################################',
    '################################',
    '################################',
    '#..............................#',
    '#..........oo..................#',
    '#...................oo.........#',
    '#..............................#',
    '#.......oo.....................#',
    '#...####..####..######oo#####..#',
    '#...####..####..######..#####..#',
    '#...####..####..######..#####..#',
    '#..............................#',
    '#..............................#',
    '#..............oo..............#',
    '#..............................#',
    '#.oo........................oo.#',
    '#..............................#',
    '#..............................#',
    '#.............~~...............#',
    '#.............~~...............#',
    '#.............~~...............#',
    '#.............~~...............#',
    '#..............................#',
    '#####..##################..#####',
    '#####..##################..#####',
    '#####b.##################.r#####',
    '#####b.##################.r#####',
    '#####bc##################cr#####',
    '#####bc##################cr#####',
    '#####bc##################cr#####',
    '#####bc##################cr#####',
  ];
  // flag positions (tile coords -> pixel centers)
  // flag rooms: blue bunker cols 5-6, red bunker cols 25-26 (map is 32 tiles wide)
  const FLAGS = {
    blue: { x: 5 * TILE + 16, y: 27 * TILE + 16 },
    red:  { x: 26 * TILE + 16, y: 27 * TILE + 16 },
  };
  // capture points in the south corridor outside each bunker ("battlements")
  const CAPS = {
    blue: { x: 5 * TILE + 16, y: 23 * TILE + 16 },
    red:  { x: 26 * TILE + 16, y: 23 * TILE + 16 },
  };
  const SPAWNS = {
    blue: [{ x: 160, y: 150 }, { x: 220, y: 120 }, { x: 120, y: 200 }],
    red:  [{ x: 860, y: 150 }, { x: 920, y: 120 }, { x: 800, y: 200 }, { x: 880, y: 220 }],
  };

  const CLASSES = {
    scout: {
      name: 'Scout', speed: 235, armorMax: 50, hp: 100,
      weapons: ['shotgun1', 'nailgun', 'crowbar'],
      grenades: ['caltrop', 'concussion'],
      desc: 'Very fast flag runner. Shotgun, nailgun, crowbar.',
      skill: 'Flag status',
    },
    sniper: {
      name: 'Sniper', speed: 185, armorMax: 50, hp: 100,
      weapons: ['nailgun', 'autorifle', 'sniperrifle', 'crowbar'],
      grenades: ['nade'],
      desc: 'Long-range killer. Hold fire to charge the rifle.',
      skill: 'Zoom (hold RMB)',
    },
    soldier: {
      name: 'Soldier', speed: 170, armorMax: 200, hp: 100,
      weapons: ['shotgun1', 'shotgun2', 'rocketlauncher', 'crowbar'],
      grenades: ['nade', 'nailnade'],
      desc: 'All-round fighter. Rockets + nail grenade.',
      skill: 'Reload (RMB)',
    },
    demoman: {
      name: 'Demoman', speed: 185, armorMax: 100, hp: 100,
      weapons: ['shotgun1', 'pipebomb', 'crowbar'],
      grenades: ['nade', 'mirv'],
      desc: 'Explosive expert. Pipebombs detonate remotely.',
      skill: 'Detonate pipebombs (RMB)',
    },
    medic: {
      name: 'Medic', speed: 215, armorMax: 100, hp: 100,
      weapons: ['medikit', 'shotgun1', 'shotgun2', 'supernailgun'],
      grenades: ['nade', 'concussion'],
      desc: 'Heals teammates, infects enemies.',
      skill: 'Medikit heal (aim at ally, fire)',
    },
    hwguy: {
      name: 'Heavy Weapons Guy', speed: 120, armorMax: 300, hp: 150,
      weapons: ['shotgun1', 'shotgun2', 'assaultcannon', 'crowbar'],
      grenades: ['nade', 'mirv'],
      desc: 'Walking tank. Spin-up assault cannon.',
      skill: 'Assault cannon (auto)',
    },
    pyro: {
      name: 'Pyro', speed: 185, armorMax: 150, hp: 100,
      weapons: ['shotgun1', 'flamethrower', 'incendiary', 'crowbar'],
      grenades: ['nade', 'napalm'],
      desc: 'Sets enemies on fire. Napalm zones.',
      skill: 'Flamethrower',
    },
    spy: {
      name: 'Spy', speed: 195, armorMax: 100, hp: 100,
      weapons: ['tranquilizer', 'shotgun2', 'nailgun', 'knife'],
      grenades: ['nade', 'hallugrenade'],
      desc: 'Infiltrator. Disguise, backstab, gas.',
      skill: 'Disguise (X)',
    },
    engineer: {
      name: 'Engineer', speed: 195, armorMax: 50, hp: 100,
      weapons: ['railgun', 'shotgun2', 'wrench'],
      grenades: ['nade', 'emp'],
      desc: 'Builds sentryguns, repairs, dispenses.',
      skill: 'Build sentry (E at cursor)',
    },
  };
  const CLASS_ORDER = ['scout', 'sniper', 'soldier', 'demoman', 'medic', 'hwguy', 'pyro', 'spy', 'engineer'];

  // weapon defs: hitscan unless proj
  const WEAPONS = {
    shotgun1:  { kind: 'hitscan', dmg: 9,  pellets: 7, spread: 0.28, range: 260, rate: 1.1, ammo: Infinity, name: 'Shotgun' },
    shotgun2:  { kind: 'hitscan', dmg: 6,  pellets: 10, spread: 0.34, range: 220, rate: 1.4, ammo: Infinity, name: 'Double Shotgun' },
    nailgun:   { kind: 'hitscan', dmg: 8,  pellets: 1,  spread: 0.03, range: 420, rate: 4.0, ammo: Infinity, name: 'Nailgun' },
    supernailgun:{kind:'hitscan', dmg: 11, pellets: 1,  spread: 0.03, range: 430, rate: 3.2, ammo: Infinity, name: 'Super Nailgun' },
    autorifle: { kind: 'hitscan', dmg: 10, pellets: 1,  spread: 0.02, range: 520, rate: 6.0, ammo: Infinity, name: 'Auto Rifle' },
    sniperrifle:{kind: 'hitscan', dmg: 60, pellets: 1, spread: 0.004,range: 700, rate: 0.9, ammo: Infinity, name: 'Sniper Rifle', charge: true },
    tranquilizer:{kind:'hitscan', dmg: 12, pellets: 1,  spread: 0.03, range: 380, rate: 2.2, ammo: Infinity, name: 'Tranquilizer', slow: true },
    crowbar:   { kind: 'melee',  dmg: 35, range: 52,  rate: 1.6, ammo: Infinity, name: 'Crowbar' },
    knife:     { kind: 'melee',  dmg: 150, range: 52, rate: 1.2, ammo: Infinity, name: 'Knife', backstab: true },
    wrench:    { kind: 'melee',  dmg: 20, range: 52,  rate: 1.8, ammo: Infinity, name: 'Wrench', build: true },
    medikit:   { kind: 'heal',   range: 60,  rate: 1.0, ammo: 30, name: 'Medikit' },
    rocketlauncher:{kind:'proj', proj:'rocket', dmg: 60, splash: 70, rate: 1.0, ammo: 4, name: 'Rocket Launcher', reloadable: true },
    pipebomb:  { kind: 'proj', proj:'pipebomb', dmg: 80, splash: 80, rate: 1.1, ammo: 6, name: 'Pipebomb Launcher', remote: true },
    assaultcannon:{kind:'stream', dmg: 7, rate: 8, ammo: Infinity, name: 'Assault Cannon', spinup: true },
    flamethrower:{kind:'stream', dmg: 5, rate: 12, ammo: Infinity, name: 'Flamethrower', flame: true, range: 190 },
    incendiary: { kind: 'proj', proj:'incgrenade', dmg: 40, splash: 55, rate: 0.8, ammo: Infinity, name: 'Incendiary Cannon', ignite: true, wallPen: true },
    railgun:   { kind: 'rail',   dmg: 65, range: 650, rate: 1.2, ammo: Infinity, name: 'Railgun', pierce: true },
  };
  const GRENADES = {
    nade:       { kind: 'nade',   dmg: 45, splash: 55, fuse: 1.6, name: 'Hand Grenade' },
    mirv:       { kind: 'nade',   dmg: 35, splash: 50, fuse: 1.4, name: 'MIRV Grenade', mirv: 3 },
    nailnade:   { kind: 'nade',   dmg: 30, splash: 60, fuse: 1.8, name: 'Nail Grenade', nailfield: true },
    caltrop:    { kind: 'zone',   slow: 0.45, dur: 8, name: 'Caltrops' },
    concussion: { kind: 'zone',   blind: 2.2, dur: 6, name: 'Concussion Grenade' },
    napalm:     { kind: 'zone',   burn: 6, dur: 7, name: 'Napalm Grenade', fire: true },
    hallugrenade:{ kind: 'zone',   confuse: 3, dur: 7, name: 'Hallucination Gas' },
    emp:        { kind: 'zone',   emp: 3, dur: 0, name: 'EMP Grenade' },
  };
  const PLAYER = { r: 11, grenadeSpeed: 300 };
  const BOT_NAMES = ['BotReaper', 'BotHavoc', 'BotNomad', 'BotRazor', 'BotFang', 'BotOnyx'];
  return { TILE, MAP, FLAGS, CAPS, SPAWNS, CLASSES, CLASS_ORDER, WEAPONS, GRENADES, PLAYER, BOT_NAMES };
})();
if (typeof window !== 'undefined') window.TFC_DATA = TFC_DATA;
if (typeof module !== 'undefined') module.exports = TFC_DATA;

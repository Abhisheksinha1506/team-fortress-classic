// Team Fortress Classic tribute — simulation core (DOM-free, Node-testable)
const TFC_SIM = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).TFC_DATA;
  const T = D.TILE, W = D.MAP[0].length, H = D.MAP.length;
  const WORLD_W = W * T, WORLD_H = H * T;
  let nextId = 1;

  function tileAt(px, py) {
    const tx = Math.floor(px / T), ty = Math.floor(py / T);
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return '#';
    return D.MAP[ty][tx];
  }
  const solid = (px, py) => { const c = tileAt(px, py); return c === '#' || c === 'o'; };
  const slowTile = (px, py) => tileAt(px, py) === '~';
  function losClear(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0, dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (solid(x0 + dx * t, y0 + dy * t)) return false;
    }
    return true;
  }
  function moveEnt(e, dt) {
    const spd = e.speed * (slowTile(e.x, e.y) ? 0.55 : 1) * (e.slowT > 0 ? 0.5 : 1);
    let nx = e.x + e.vx * dt, ny = e.y + e.vy * dt;
    const r = D.PLAYER.r;
    // axis-separated collision
    if (!solid(nx + Math.sign(e.vx || 1) * r, e.y) && !solid(nx, e.y - r * 0.7) && !solid(nx, e.y + r * 0.7)) e.x = nx;
    if (!solid(e.x, ny + Math.sign(e.vy || 1) * r) && !solid(e.x - r * 0.7, ny) && !solid(e.x + r * 0.7, ny)) e.y = ny;
    e.x = Math.max(r, Math.min(WORLD_W - r, e.x));
    e.y = Math.max(r, Math.min(WORLD_H - r, e.y));
    void spd;
  }

  function makeEnt(cls, team, x, y, isPlayer, name) {
    const cd = D.CLASSES[cls];
    return {
      id: nextId++, name: name || cd.name, cls, team, isPlayer: !!isPlayer,
      x, y, vx: 0, vy: 0, dir: team === 'blue' ? 0 : Math.PI,
      hp: cd.hp, hpMax: cd.hp, armor: cd.armorMax, armorMax: cd.armorMax,
      speed: cd.speed, alive: true, respawnT: 0,
      weaponIdx: 0, fireT: 0, reloadT: 0, ammo: {}, nadeCd: 0,
      aimX: x, aimY: y - 100, chargeT: 0, charging: false,
      disguise: null, revealed: false,
      burnT: 0, slowT: 0, blindT: 0, confuseT: 0, infectT: 0, empT: 0,
      carrying: null, lastHurtT: -99, kills: 0, deaths: 0,
      // bot brain
      thinkT: Math.random() * 0.3, strafeDir: 1, goalX: x, goalY: y,
      // engineer
      metal: 200, sentryCd: 0, buildT: 0, buildKind: null, buildX: 0, buildY: 0,
      // spy
      feignT: 0,
    };
  }

  function newGame(playerCls) {
    const s = {
      scene: 'play', time: 0, capsToWin: 3, timeLimit: 300,
      score: { blue: 0, red: 0 }, playerCls,
      ents: [], projs: [], zones: [], parts: [],
      flags: {
        blue: { state: 'home', carrier: null, x: D.FLAGS.blue.x, y: D.FLAGS.blue.y, dropT: 0 },
        red:  { state: 'home', carrier: null, x: D.FLAGS.red.x,  y: D.FLAGS.red.y,  dropT: 0 },
      },
      sentries: [], dispensers: [], msg: '', msgT: 0,
      winner: null, showFlagsT: 0,
      player: null,
    };
    // player + 2 blue bots + 4 red bots
    const bs = D.SPAWNS.blue, rs = D.SPAWNS.red;
    const p = makeEnt(playerCls, 'blue', bs[0].x, bs[0].y, true, 'YOU');
    s.ents.push(p); s.player = p;
    const botCls = ['medic', 'soldier', 'sniper', 'hwguy', 'pyro', 'engineer', 'demoman', 'scout', 'spy'];
    const blueBots = [botCls[0], botCls[1]];
    const redBots = ['sniper', 'soldier', 'hwguy', 'demoman'];
    let bi = 2;
    blueBots.forEach((c, i) => s.ents.push(makeEnt(c, 'blue', bs[i + 1].x, bs[i + 1].y, false, 'Blue-' + D.CLASSES[c].name)));
    redBots.forEach((c, i) => s.ents.push(makeEnt(c, 'red', rs[i].x, rs[i].y, false, 'Red-' + D.CLASSES[c].name + '-' + (i + 1))));
    void bi;
    return s;
  }

  function aliveEnemies(s, team) { return s.ents.filter(e => e.alive && e.team !== team); }
  function aliveAllies(s, e) { return s.ents.filter(x => x.alive && x.team === e.team && x !== e); }
  function nearestEnemy(s, e, maxD) {
    let best = null, bd = maxD || 1e9;
    for (const o of s.ents) {
      if (!o.alive || o.team === e.team || o.feignT > 0) continue;
      if (seesAsFriendly(e, o)) continue;
      const d = Math.hypot(o.x - e.x, o.y - e.y);
      if (d < bd && losClear(e.x, e.y, o.x, o.y)) { bd = d; best = o; }
    }
    return best;
  }
  // for the player's disguise: does enemy e see player as friendly?
  function seesAsFriendly(viewer, target) {
    if (!target.disguise || target.revealed) return false;
    const t = target.disguise.team;
    if (t === 'both') return true;
    return viewer.team === t;
  }

  function damage(s, src, dst, amount, opts) {
    if (!dst.alive) return;
    if (src && seesAsFriendly(src, dst)) return; // shot 'team' can't tell it's an enemy
    if (src && src.isPlayer) { dst.lastHurtT = s.time; if (dst.disguise && !dst.revealed) { dst.revealed = true; s.msg = dst.name + ' lost their disguise!'; s.msgT = 1.5; } }
    else if (dst.disguise && !dst.revealed) { dst.revealed = true; }
    // armor absorbs 60%
    let rem = amount;
    if (dst.armor > 0) {
      const absorbed = Math.min(dst.armor, rem * 0.6);
      dst.armor -= absorbed; rem -= absorbed;
    }
    dst.hp -= rem;
    if (dst.burnT <= 0 && opts && opts.ignite && dst.cls !== 'pyro') dst.burnT = 3;
    if (dst.hp <= 0) kill(s, src, dst);
  }

  function kill(s, src, dst) {
    dst.alive = false; dst.hp = 0; dst.deaths++;
    dst.respawnT = 4;
    dst.carrying = null;
    if (src && src !== dst) src.kills++;
    if (dst.isPlayer) s.msg = 'You were killed by ' + (src ? src.name : 'the map') + ' — respawning…';
    else if (src && src.isPlayer) s.msg = 'You killed ' + dst.name + '!';
    s.msgT = 2;
    // drop flag
    for (const fk of ['blue', 'red']) {
      const f = s.flags[fk];
      if (f.carrier === dst) {
        f.state = 'dropped'; f.carrier = null; f.x = dst.x; f.y = dst.y; f.dropT = 12;
        s.msg = (fk === 'red' ? 'RED' : 'BLUE') + ' flag dropped!'; s.msgT = 2;
      }
    }
    burst(s, dst.x, dst.y, dst.team === 'blue' ? '#4488ff' : '#ff4444', 14);
  }

  function burst(s, x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 120;
      s.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.4, color });
    }
  }

  function fireWeapon(s, e, wkey) {
    const w = D.WEAPONS[wkey];
    if (!w) return;
    const ammo = e.ammo[wkey] !== undefined ? e.ammo[wkey] : w.ammo;
    if (ammo <= 0) return;
    if (e.reloadT > 0) return;
    // ammo bookkeeping
    if (w.ammo !== Infinity) {
      if (e.ammo[wkey] === undefined) e.ammo[wkey] = w.ammo;
      if (e.ammo[wkey] <= 0) { e.reloadT = 1.6; e.ammo[wkey] = w.ammo; return; }
      e.ammo[wkey]--;
    }
    const dx = e.aimX - e.x, dy = e.aimY - e.y;
    const base = Math.atan2(dy, dx);
    e.dir = base;
    if (w.kind === 'melee' || w.kind === 'heal') {
      // arc hit
      for (const o of s.ents) {
        if (!o.alive || o === e) continue;
        const d = Math.hypot(o.x - e.x, o.y - e.y);
        if (d > w.range + D.PLAYER.r) continue;
        const ang = Math.atan2(o.y - e.y, o.x - e.x);
        let diff = Math.abs(ang - base); if (diff > Math.PI) diff = 2 * Math.PI - diff;
        if (diff > 1.1) continue;
        if (w.kind === 'heal') {
          const isAlly = o.team === e.team;
          if (isAlly && (o.hp < o.hpMax || o.armor < o.armorMax)) {
            o.hp = Math.min(o.hpMax, o.hp + 60); o.armor = Math.min(o.armorMax, o.armor + 40);
            burst(s, o.x, o.y, '#44ff88', 6);
          } else if (!isAlly) {
            o.infectT = 6; s.msg = o.name + ' is infected!'; s.msgT = 1.5;
          }
        } else {
          // knife backstab: bonus from behind
          let dmg = w.dmg;
          if (w.backstab && Math.abs(ang - (o.dir + Math.PI)) < 0.9) dmg = 400;
          damage(s, e, o, dmg);
          burst(s, o.x, o.y, '#ffcc66', 5);
        }
      }
      if (w.build) { /* wrench handled via build action */ }
      return;
    }
    if (w.kind === 'stream') {
      // handled continuously in update via e.streaming
      e.streaming = wkey;
      return;
    }
    if (w.kind === 'proj' || w.kind === 'rail') {
      const n = w.pellets || 1;
      for (let i = 0; i < n; i++) {
        const spread = (Math.random() - 0.5) * (w.spread || 0.05);
        const a = base + spread;
        const spd = w.proj === 'rocket' ? 420 : w.proj === 'pipebomb' ? 380 : w.proj === 'incgrenade' ? 360 : 340;
        s.projs.push({
          kind: w.proj || 'bullet', x: e.x + Math.cos(a) * 14, y: e.y + Math.sin(a) * 14,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          team: e.team, owner: e, dmg: w.dmg, splash: w.splash || 0,
          fuse: w.proj === 'pipebomb' ? 30 : w.proj === 'incgrenade' ? 1.8 : 1.4,
          remote: !!w.remote, wallPen: !!w.wallPen, ignite: !!w.ignite,
          pierce: !!w.pierce, life: 2.2, r: 4,
        });
      }
      return;
    }
    // hitscan
    const range = w.range * (e.cls === 'sniper' && e.charging ? 1 : 1);
    const spread = w.spread || 0.02;
    const pellets = w.pellets || 1;
    for (let i = 0; i < pellets; i++) {
      const a = base + (Math.random() - 0.5) * 2 * spread;
      const dx2 = Math.cos(a), dy2 = Math.sin(a);
      // wall distance
      let wallD = range;
      for (let d = 8; d < range; d += 8) {
        if (solid(e.x + dx2 * d, e.y + dy2 * d)) { wallD = d; break; }
      }
      // nearest entity hit
      let hit = null, hd = wallD;
      for (const o of s.ents) {
        if (!o.alive || o === e) continue;
        if (seesAsFriendly(e, o)) continue;
        // ray-circle
        const ox = o.x - e.x, oy = o.y - e.y;
        const t = ox * dx2 + oy * dy2;
        if (t < 0 || t > hd) continue;
        const px = e.x + dx2 * t, py = e.y + dy2 * t;
        if (Math.hypot(o.x - px, o.y - py) < D.PLAYER.r + 3) { hit = o; hd = t; }
      }
      if (hit) {
        let dmg = w.dmg;
        if (e.cls === 'sniper' && e.charging) dmg = w.dmg * (0.4 + e.chargeT / 2.5 * 1.6);
        if (w.slow) hit.slowT = Math.max(hit.slowT, 2);
        damage(s, e, hit, dmg);
        burst(s, hit.x, hit.y, '#ffdd88', 3);
      }
    }
  }

  function throwGrenade(s, e, gkey) {
    const g = D.GRENADES[gkey];
    if (!g || e.nadeCd > 0) return;
    e.nadeCd = 0.8;
    const a = Math.atan2(e.aimY - e.y, e.aimX - e.x);
    s.projs.push({
      kind: 'nade', gtype: gkey, x: e.x, y: e.y,
      vx: Math.cos(a) * D.PLAYER.grenadeSpeed, vy: Math.sin(a) * D.PLAYER.grenadeSpeed,
      team: e.team, owner: e, fuse: g.fuse || 1.4, dmg: g.dmg, splash: g.splash,
      slow: g.slow, blind: g.blind, burn: g.burn, confuse: g.confuse, emp: g.emp,
      fire: g.fire, mirv: g.mirv, nailfield: g.nailfield, dur: g.dur,
      life: 4, r: 5,
    });
  }

  function explode(s, p, silent) {
    if (!silent) burst(s, p.x, p.y, '#ff9944', 18);
    // direct + splash damage
    for (const o of s.ents) {
      if (!o.alive) continue;
      if (o.team === p.team && p.owner === o) continue;
      // pipebombs hurt everyone incl. owner? keep team-safe for friendlies
      if (o.team === p.team && p.kind !== 'nade') continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      const rad = p.splash || 55;
      if (d < rad + D.PLAYER.r) {
        const fall = 1 - (d / (rad + D.PLAYER.r)) * 0.6;
        let dmg = (p.dmg || 40) * fall;
        if (p.kind === 'nade' && o.team === p.team) dmg *= 0.5;
        damage(s, p.owner, o, dmg, { ignite: p.ignite });
        if (p.slow) o.slowT = Math.max(o.slowT, 2);
        if (p.burn) o.burnT = Math.max(o.burnT, 4);
        if (p.blind) o.blindT = Math.max(o.blindT, p.blind);
        if (p.confuse) o.confuseT = Math.max(o.confuseT, p.confuse);
        if (p.emp) o.empT = Math.max(o.empT, p.emp);
      }
    }
    // wallPen incendiary: ignite enemies near path — handled by proximity ignite below
    if (p.ignite) {
      for (const o of s.ents) {
        if (o.alive && Math.hypot(o.x - p.x, o.y - p.y) < 90 && o.cls !== 'pyro') o.burnT = Math.max(o.burnT, 3);
      }
    }
    if (p.nailfield) {
      s.zones.push({ kind: 'nailfield', x: p.x, y: p.y, r: 60, dur: 4, t: 0, tick: 0, team: p.team, dmg: 8 });
    }
    if (p.mirv) {
      for (let i = 0; i < p.mirv; i++) {
        const a = Math.random() * Math.PI * 2;
        s.projs.push({ kind: 'nade', x: p.x, y: p.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, team: p.team, owner: p.owner, fuse: 0.7, dmg: 25, splash: 40, life: 3, r: 4 });
      }
    }
    const gd = p.gtype && D.GRENADES[p.gtype];
    if (gd && gd.kind === 'zone') {
      s.zones.push({ kind: 'zone', gtype: p.gtype, x: p.x, y: p.y, r: 70, dur: p.dur || 6, t: 0, tick: 0, team: p.team, ...zoneFx(p) });
    }
  }
  function zoneFx(p) {
    if (p.slow) return { slow: p.slow };
    if (p.blind) return { blind: p.blind };
    if (p.burn || p.fire) return { burn: p.burn || 5, fire: true };
    if (p.confuse) return { confuse: p.confuse };
    if (p.emp) return { emp: p.emp };
    return {};
  }

  function updateProj(s, p, dt) {
    p.life -= dt; p.fuse -= dt;
    if (p.life <= 0) { p.dead = true; return; }
    // remote pipebombs don't auto-detonate until fuse nearly out
    if (p.fuse <= 0 && !(p.remote && p.fuse > -5)) { explode(s, p); p.dead = true; return; }
    if (p.remote && p.fuse <= -5) { explode(s, p); p.dead = true; return; }
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (p.kind === 'nade') {
      // grenades bounce off walls, friction
      if (solid(nx, p.y)) p.vx *= -0.4; else p.x = nx;
      if (solid(p.x, ny)) p.vy *= -0.4; else p.y = ny;
      p.vx *= 0.985; p.vy *= 0.985;
    } else {
      if (!p.wallPen && (solid(nx, p.y) || solid(p.x, ny))) { explode(s, p); p.dead = true; return; }
      p.x = nx; p.y = ny;
    }
    // proximity detonate for rockets/incgrenades
    if ((p.kind === 'rocket' || p.kind === 'incgrenade') && p.fuse > 0.3) {
      for (const o of s.ents) {
        if (o.alive && o.team !== p.team && Math.hypot(o.x - p.x, o.y - p.y) < 18) { explode(s, p); p.dead = true; return; }
      }
      if (p.life < 1.9 && p.fuse <= 0.3) { /* keep flying till fuse */ }
    }
    // incendiary wall-penetration ignite
    if (p.wallPen && p.ignite) {
      for (const o of s.ents) {
        if (o.alive && Math.hypot(o.x - p.x, o.y - p.y) < 26 && o.cls !== 'pyro') o.burnT = Math.max(o.burnT, 2.5);
      }
    }
  }

  function updateZone(s, z, dt) {
    z.t += dt; z.tick -= dt;
    if (z.t >= z.dur) { z.dead = true; return; }
    for (const o of s.ents) {
      if (!o.alive) continue;
      if (o.team === z.team && z.kind === 'zone') continue; // don't slow own team? actually caltrops hurt all — allow enemy only for gameplay
      const d = Math.hypot(o.x - z.x, o.y - z.y);
      if (d > z.r) continue;
      if (z.slow) o.slowT = Math.max(o.slowT, 0.4);
      if (z.blind) o.blindT = Math.max(o.blindT, 0.4);
      if (z.confuse) o.confuseT = Math.max(o.confuseT, 0.4);
      if (z.burn || z.fire) { if (z.tick <= 0) { damage(s, null, o, z.burn || 5, { ignite: true }); } }
      if (z.emp) { /* applied on entry via tick */ }
      if (z.nailfield && z.tick <= 0) damage(s, null, o, z.dmg);
    }
    if (z.tick <= 0) z.tick = 0.5;
    // EMP: disable sentries in radius once
    if (z.emp && !z.empDone) {
      z.empDone = true;
      for (const st of s.sentries) {
        if (Math.hypot(st.x - z.x, st.y - z.y) < z.r + 40) { st.empT = z.emp; st.hp = Math.max(1, st.hp - 60); }
      }
    }
  }

  function updateSentry(s, st, dt) {
    st.fireT -= dt; st.aimT -= dt;
    if (st.empT > 0) { st.empT -= dt; return; }
    if (st.hp <= 0) { st.dead = true; burst(s, st.x, st.y, '#ffaa33', 16); return; }
    // acquire target
    let best = null, bd = st.level >= 3 ? 460 : 380;
    for (const o of s.ents) {
      if (!o.alive || o.team === st.team || o.feignT > 0) continue;
      if (seesAsFriendly(st, o)) continue;
      const d = Math.hypot(o.x - st.x, o.y - st.y);
      if (d < bd && losClear(st.x, st.y, o.x, o.y)) { bd = d; best = o; }
    }
    if (best) {
      st.dir = Math.atan2(best.y - st.y, best.x - st.x);
      if (st.fireT <= 0) {
        st.fireT = st.level >= 3 ? 0.28 : st.level === 2 ? 0.4 : 0.55;
        const rate = st.level >= 3 ? 3 : st.level === 2 ? 2 : 1;
        for (let i = 0; i < rate; i++) {
          const a = st.dir + (Math.random() - 0.5) * 0.08;
          if (st.level >= 3) {
            s.projs.push({ kind: 'rocket', x: st.x, y: st.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, team: st.team, owner: null, dmg: 30, splash: 50, fuse: 1.2, life: 1.8, r: 4 });
          } else {
            // hitscan nail
            const dx = Math.cos(a), dy = Math.sin(a);
            let wallD = 400, hit = null, hd = 400;
            for (let dd = 8; dd < 400; dd += 8) if (solid(st.x + dx * dd, st.y + dy * dd)) { wallD = dd; break; }
            for (const o of s.ents) {
              if (!o.alive || o.team === st.team) continue;
              const ox = o.x - st.x, oy = o.y - st.y, t = ox * dx + oy * dy;
              if (t < 0 || t > wallD) continue;
              const px = st.x + dx * t, py = st.y + dy * t;
              if (Math.hypot(o.x - px, o.y - py) < D.PLAYER.r + 3) { hit = o; hd = t; }
            }
            if (hit) damage(s, null, hit, 9);
          }
        }
      }
    }
  }

  function updateDispenser(s, dp, dt) {
    dp.tick -= dt;
    if (dp.tick <= 0) { dp.tick = 0.5; }
    for (const o of s.ents) {
      if (!o.alive || o.team !== dp.team) continue;
      if (Math.hypot(o.x - dp.x, o.y - dp.y) < 70) {
        if (o.armor < o.armorMax) o.armor = Math.min(o.armorMax, o.armor + 4);
        if (o.hp < o.hpMax) o.hp = Math.min(o.hpMax, o.hp + 3);
      }
    }
  }

  function damageSentryByWrench(s, e) {
    for (const st of s.sentries) {
      if (st.team !== e.team || st.dead) continue;
      if (Math.hypot(st.x - e.x, st.y - e.y) < 46) {
        if (e.metal >= 60 && st.level < 3) { e.metal -= 60; st.level++; s.msg = 'Sentry upgraded to level ' + st.level; s.msgT = 1.5; }
        else if (e.metal >= 30) { e.metal -= 30; st.hp = Math.min(st.hpMax, st.hp + 120); }
        else { st.hp = Math.max(1, st.hp - 40); }
        return true;
      }
    }
    return false;
  }

  // ---------- bot AI ----------
  function botThink(s, e, dt) {
    e.thinkT -= dt;
    const enemy = nearestEnemy(s, e, 460);
    // flag duties
    const enemyFlag = s.flags[e.team === 'blue' ? 'red' : 'blue'];
    const ownFlag = s.flags[e.team];
    const isDefender = e.name.indexOf('Def') >= 0 || (e.id % 3 === 0);
    let gx = e.goalX, gy = e.goalY, wantFight = false;

    if (e.carrying) {
      const cap = D.CAPS[e.team];
      gx = cap.x; gy = cap.y;
    } else if (enemyFlag.state !== 'home' || true) {
      if (isDefender && ownFlag.state !== 'home') {
        // escort/defend dropped own flag
        gx = ownFlag.x; gy = ownFlag.y;
      } else if (!isDefender && enemyFlag.state !== 'home') {
        gx = enemyFlag.x + (Math.random() - 0.5) * 60; gy = enemyFlag.y + (Math.random() - 0.5) * 60;
      } else if (enemyFlag.state === 'home') {
        // attack enemy flag room
        gx = enemyFlag.x; gy = enemyFlag.y;
      } else {
        gx = ownFlag.x; gy = ownFlag.y;
      }
    }
    if (enemy) { gx = enemy.x; gy = enemy.y; wantFight = true; }
    if (e.confuseT > 0 && Math.random() < 0.02) { gx = e.x + (Math.random() - 0.5) * 300; gy = e.y + (Math.random() - 0.5) * 300; }

    // repath occasionally
    if (e.thinkT <= 0) {
      e.thinkT = 0.4 + Math.random() * 0.3;
      if (!enemy) { e.goalX = gx + (Math.random() - 0.5) * 40; e.goalY = gy + (Math.random() - 0.5) * 40; }
      else { e.goalX = enemy.x; e.goalY = enemy.y; }
      if (Math.random() < 0.3) e.strafeDir *= -1;
    }

    const dx = e.goalX - e.x, dy = e.goalY - e.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      let mx = dx / d, my = dy / d;
      if (wantFight && enemy && d < 200) { // strafe
        mx += -my * 0.6 * e.strafeDir; my += mx * 0.6 * e.strafeDir;
        const m = Math.hypot(mx, my); mx /= m; my /= m;
      }
      e.vx = mx * e.speed; e.vy = my * e.speed;
    } else { e.vx *= 0.8; e.vy *= 0.8; }

    // aim & fire
    if (enemy) {
      e.aimX = enemy.x + enemy.vx * 0.15; e.aimY = enemy.y + enemy.vy * 0.15;
      const wkey = D.CLASSES[e.cls].weapons[e.weaponIdx % D.CLASSES[e.cls].weapons.length];
      const w = D.WEAPONS[wkey];
      if (e.blindT > 0) { /* can't aim */ }
      else if (w.kind === 'stream') { e.streaming = wkey; }
      else if (e.fireT <= 0 && e.reloadT <= 0) {
        const dist = Math.hypot(enemy.x - e.x, enemy.y - e.y);
        const inRange = w.kind === 'melee' ? dist < w.range + 20 : dist < (w.range || 400);
        if (inRange && Math.random() < 0.75) {
          fireWeapon(s, e, wkey);
          e.fireT = (w.rate || 1) * (0.8 + Math.random() * 0.5);
        }
      }
      // spy bot disguises occasionally
      if (e.cls === 'spy' && !e.disguise && Math.random() < 0.01) e.disguise = pickDisguise(s, e);
      // engineer bot builds sentry near own flag
      if (e.cls === 'engineer' && e.metal >= 130 && !s.sentries.some(st => st.team === e.team && !st.dead) && Math.hypot(e.x - D.FLAGS[e.team].x, e.y - D.FLAGS[e.team].y) < 200 && Math.random() < 0.02) {
        e.metal -= 130;
        s.sentries.push({ x: e.x + 30, y: e.y, team: e.team, hp: 200, hpMax: 200, level: 1, fireT: 0, dir: 0, empT: 0, dead: false, isSentry: true });
      }
    } else {
      e.streaming = null;
      e.aimX = e.x + Math.cos(e.dir) * 100; e.aimY = e.y + Math.sin(e.dir) * 100;
    }
  }

  function pickDisguise(s, e) {
    const enemyCls = D.CLASS_ORDER[Math.floor(Math.random() * D.CLASS_ORDER.length)];
    const teams = ['red', 'blue', 'both'];
    return { cls: enemyCls, team: teams[Math.floor(Math.random() * 3)] };
  }

  // ---------- player actions ----------
  function playerFire(s, input) {
    const p = s.player;
    if (!p.alive) return;
    const cls = D.CLASSES[p.cls];
    const wkey = cls.weapons[p.weaponIdx % cls.weapons.length];
    const w = D.WEAPONS[wkey];
    if (p.fireT > 0 || p.reloadT > 0) return;
    if (w.charge) {
      if (input.fire && !p.charging) { p.charging = true; p.chargeT = 0; }
      if (p.charging) {
        p.chargeT = Math.min(2.5, p.chargeT + 0.016);
        if (!input.fire) { p.charging = false; fireWeapon(s, p, wkey); p.fireT = w.rate; }
      }
      return;
    }
    if (w.kind === 'stream') {
      if (input.fire) { p.streaming = wkey; }
      return; // stream applied in update
    }
    if (input.fire) {
      // weapon switch on number keys handled outside; fire once per press via edge — use fireT gate + input.fireHeld edge
      if (input.fireEdge) { fireWeapon(s, p, wkey); p.fireT = w.rate; }
    }
  }

  function update(s, dt, input) {
    s.time += dt;
    const p = s.player;
    // ---- player ----
    if (p && p.alive) {
      if (input.aimX != null) { p.aimX = input.aimX; p.aimY = input.aimY; }
      const cls = D.CLASSES[p.cls];
      let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      const m = Math.hypot(mx, my);
      if (m > 0) { mx /= m; my /= m; }
      p.vx = mx * p.speed; p.vy = my * p.speed;
      moveEnt(p, dt);
      // timers
      p.fireT -= dt; p.nadeCd -= dt; p.reloadT -= dt;
      if (p.charging) p.chargeT = Math.min(2.5, p.chargeT + dt);
      if (p.cls === 'sniper' && input.special) p.zoomT = (p.zoomT || 0) + dt; else p.zoomT = 0;
      // weapon switch
      if (input.weaponDelta) {
        p.weaponIdx = (p.weaponIdx + input.weaponDelta + cls.weapons.length) % cls.weapons.length;
      }
      if (input.specialEdge) {
        const wkey = cls.weapons[p.weaponIdx % cls.weapons.length];
        const w = D.WEAPONS[wkey];
        if (p.cls === 'soldier' && w.reloadable) { p.reloadT = 0; p.ammo[wkey] = w.ammo; }
        else if (p.cls === 'spy') {
          // cycle disguise
          if (!p.disguise) p.disguise = pickDisguise(s, p);
          else {
            const order = ['red', 'blue', 'both'];
            const ti = order.indexOf(p.disguise.team);
            if (ti < 2) p.disguise.team = order[ti + 1];
            else { p.disguise = null; }
          }
          p.revealed = false;
        }
        else if (p.cls === 'demoman') {
          // detonate all owned pipebombs
          for (const pr of s.projs) if (pr.remote && pr.owner === p && !pr.dead) { pr.fuse = -10; }
        }
        else if (p.cls === 'engineer') {
          // build/upgrade context action
          engineerBuild(s, p);
        }
        else if (p.cls === 'scout') { s.showFlagsT = 4; }
      }
      if (input.grenadeEdge) {
        const gkeys = D.CLASSES[p.cls].grenades;
        const gk = gkeys[p.gIdx % gkeys.length];
        throwGrenade(s, p, gk);
      }
      if (input.gidxDelta) { p.gIdx = ((p.gIdx || 0) + input.gidxDelta + D.CLASSES[p.cls].grenades.length) % D.CLASSES[p.cls].grenades.length; }
      if (input.buildEdge && p.cls === 'engineer') engineerBuild(s, p);
      // engineer build channel
      if (p.buildT > 0) {
        p.buildT -= dt;
        p.vx = 0; p.vy = 0;
        if (p.buildT <= 0) finishBuild(s, p);
      }
      // charge release handled in playerFire
      playerFire(s, input);
      // stream weapons continuous
      if (p.streaming && input.fire) applyStream(s, p, p.streaming, dt);
      else p.streaming = null;
      // status effects
      if (p.burnT > 0) { p.burnT -= dt; p.hp -= 6 * dt; if (p.hp <= 0) kill(s, null, p); }
      if (p.infectT > 0) {
        p.infectT -= dt; p.hp -= 4 * dt;
        if (Math.random() < dt * 0.5) for (const a of aliveAllies(s, p)) if (Math.hypot(a.x - p.x, a.y - p.y) < 120) a.infectT = Math.max(a.infectT, 4);
        if (p.hp <= 0) kill(s, null, p);
      }
      p.slowT = Math.max(0, p.slowT - dt); p.blindT = Math.max(0, p.blindT - dt);
      p.confuseT = Math.max(0, p.confuseT - dt); p.empT = Math.max(0, p.empT - dt);
      // flag pickup
      flagLogic(s, p);
    } else if (p) {
      p.respawnT -= dt;
      if (p.respawnT <= 0) respawn(s, p);
    }

    // ---- bots ----
    for (const e of s.ents) {
      if (!e.alive && !e.isPlayer) { e.respawnT -= dt; if (e.respawnT <= 0) respawn(s, e); continue; }
      if (e.isPlayer || !e.alive || e.dormant) continue;
      botThink(s, e, dt);
      moveEnt(e, dt);
      e.fireT -= dt; e.nadeCd -= dt; e.reloadT -= dt;
      if (e.streaming && nearestEnemy(s, e, 250)) applyStream(s, e, e.streaming, dt);
      else e.streaming = null;
      if (e.burnT > 0) { e.burnT -= dt; e.hp -= 6 * dt; if (e.hp <= 0) kill(s, null, e); }
      if (e.infectT > 0) { e.infectT -= dt; e.hp -= 4 * dt; if (e.hp <= 0) kill(s, null, e); }
      e.slowT = Math.max(0, e.slowT - dt); e.blindT = Math.max(0, e.blindT - dt);
      e.confuseT = Math.max(0, e.confuseT - dt);
      flagLogic(s, e);
    }
    // player respawn check duplicated above is fine

    // ---- projectiles ----
    for (const pr of s.projs) if (!pr.dead) updateProj(s, pr, dt);
    s.projs = s.projs.filter(pr => !pr.dead);
    // ---- zones ----
    for (const z of s.zones) if (!z.dead) updateZone(s, z, dt);
    s.zones = s.zones.filter(z => !z.dead);
    // ---- sentries ----
    for (const st of s.sentries) if (!st.dead) updateSentry(s, st, dt);
    s.sentries = s.sentries.filter(st => !st.dead);
    // ---- dispensers ----
    for (const dp of s.dispensers) updateDispenser(s, dp, dt);
    // ---- flags ----
    for (const fk of ['blue', 'red']) {
      const f = s.flags[fk];
      if (f.state === 'dropped') {
        f.dropT -= dt;
        if (f.dropT <= 0) { f.state = 'home'; f.x = D.FLAGS[fk].x; f.y = D.FLAGS[fk].y; }
      }
    }
    // ---- particles ----
    for (const pt of s.parts) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.92; pt.vy *= 0.92; pt.life -= dt; }
    s.parts = s.parts.filter(pt => pt.life > 0);
    s.msgT = Math.max(0, s.msgT - dt);
    s.showFlagsT = Math.max(0, (s.showFlagsT || 0) - dt);

    // ---- win check ----
    if (!s.winner) {
      for (const t of ['blue', 'red']) if (s.score[t] >= s.capsToWin) s.winner = t;
      if (s.time >= s.timeLimit) s.winner = s.score.blue === s.score.red ? 'draw' : (s.score.blue > s.score.red ? 'blue' : 'red');
    }
  }

  function engineerBuild(s, p) {
    if (p.buildT > 0) return;
    // find own sentry near aim
    for (const st of s.sentries) {
      if (st.team === p.team && !st.dead && Math.hypot(st.x - p.aimX, st.y - p.aimY) < 60) {
        if (p.metal >= 60 && st.level < 3) { p.metal -= 60; st.level++; s.msg = 'Sentry upgraded to level ' + st.level; }
        else if (p.metal >= 30) { p.metal -= 30; st.hp = Math.min(st.hpMax, st.hp + 120); s.msg = 'Sentry repaired'; }
        s.msgT = 1.5; return;
      }
    }
    const hasSentry = s.sentries.some(st => st.team === p.team && !st.dead);
    if (!hasSentry && p.metal >= 130) {
      p.buildT = 4; p.buildKind = 'sentry'; p.buildX = p.aimX; p.buildY = p.aimY;
      s.msg = 'Building sentrygun…'; s.msgT = 1.5;
    } else if (p.dispensers && p.dispensers.some(d => d.team === p.team && !d.dead) === false && p.metal >= 100) {
      p.buildT = 3; p.buildKind = 'dispenser'; p.buildX = p.aimX; p.buildY = p.aimY;
      s.msg = 'Building dispenser…'; s.msgT = 1.5;
    }
  }
  function finishBuild(s, p) {
    if (p.buildKind === 'sentry') {
      p.metal -= 130;
      s.sentries.push({ x: p.buildX, y: p.buildY, team: p.team, hp: 200, hpMax: 200, level: 1, fireT: 0, dir: 0, empT: 0, dead: false, isSentry: true });
      s.msg = 'Sentrygun online!';
    } else if (p.buildKind === 'dispenser') {
      p.metal -= 100;
      s.dispensers.push({ x: p.buildX, y: p.buildY, team: p.team, hp: 100, hpMax: 100, tick: 0, dead: false });
      s.msg = 'Dispenser online!';
    }
    p.buildKind = null; s.msgT = 1.5;
  }

  function flagLogic(s, e) {
    if (!e.alive) return;
    for (const fk of ['blue', 'red']) {
      const f = s.flags[fk];
      const d = Math.hypot(e.x - f.x, e.y - f.y);
      // pickup: enemy flag (or dropped flag of either team)
      if (f.state !== 'home' || fk !== e.team) {
        if (!e.carrying && f.state !== 'carried' && d < 22) {
          // can't pick own flag that's home; can pick dropped own flag to return
          if (fk === e.team && f.state === 'home') continue;
          if (fk === e.team && f.state === 'dropped') {
            // return own flag
            f.state = 'home'; f.x = D.FLAGS[fk].x; f.y = D.FLAGS[fk].y;
            s.msg = e.team.toUpperCase() + ' flag returned!'; s.msgT = 1.5;
            continue;
          }
          // spy loses disguise when grabbing flag
          if (e.disguise) { e.disguise = null; e.revealed = true; }
          e.carrying = fk; f.state = 'carried'; f.carrier = e;
          s.msg = e.name + ' grabbed the ' + fk.toUpperCase() + ' FLAG!'; s.msgT = 2;
        }
      }
      // capture: carrier of enemy flag enters own cap
      if (e.carrying === fk && fk !== e.team) {
        const cap = D.CAPS[e.team];
        if (Math.hypot(e.x - cap.x, e.y - cap.y) < 40) {
          s.score[e.team]++;
          s.msg = e.team.toUpperCase() + ' TEAM SCORES! ' + s.score.blue + ' - ' + s.score.red;
          s.msgT = 3;
          burst(s, cap.x, cap.y, e.team === 'blue' ? '#4488ff' : '#ff4444', 30);
          // reset both flags home
          for (const k2 of ['blue', 'red']) {
            s.flags[k2].state = 'home'; s.flags[k2].carrier = null;
            s.flags[k2].x = D.FLAGS[k2].x; s.flags[k2].y = D.FLAGS[k2].y;
          }
          e.carrying = null;
        }
      }
    }
  }

  function respawn(s, e) {
    const sp = D.SPAWNS[e.team];
    const i = e.id % sp.length;
    e.x = sp[i].x + (Math.random() - 0.5) * 40; e.y = sp[i].y + (Math.random() - 0.5) * 40;
    e.hp = e.hpMax; e.armor = e.armorMax; e.alive = true;
    e.burnT = e.slowT = e.blindT = e.confuseT = e.infectT = e.empT = 0;
    e.disguise = null; e.revealed = false; e.carrying = null;
    e.weaponIdx = 0; e.ammo = {};
  }

  function applyStream(s, e, wkey, dt) {
    const w = D.WEAPONS[wkey];
    const cls = D.CLASSES[e.cls];
    // spinup for HWGuy
    if (w.spinup) {
      e.spinT = (e.spinT || 0) + dt;
      if (e.spinT < 0.8) return;
    }
    const range = w.range || 240;
    const arc = w.flame ? 0.5 : 0.18;
    for (const o of s.ents) {
      if (!o.alive || o === e || o.team === e.team) continue;
      if (seesAsFriendly(e, o)) continue;
      const d = Math.hypot(o.x - e.x, o.y - e.y);
      if (d > range) continue;
      const ang = Math.atan2(o.y - e.y, o.x - e.x);
      let diff = Math.abs(ang - e.dir); if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff > arc) continue;
      if (!losClear(e.x, e.y, o.x, o.y) && !w.flame) continue;
      damage(s, e, o, w.dmg * dt * (w.flame ? 6 : 10), { ignite: w.flame });
    }
    if (w.flame && Math.random() < dt * 20) {
      const a = e.dir + (Math.random() - 0.5) * arc * 2;
      s.parts.push({ x: e.x + Math.cos(a) * 30, y: e.y + Math.sin(a) * 30, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.3, color: '#ff7722' });
    }
  }

  function switchWeapon(s, idx) {
    const p = s.player;
    const cls = D.CLASSES[p.cls];
    p.weaponIdx = ((idx % cls.weapons.length) + cls.weapons.length) % cls.weapons.length;
  }
  function cycleWeapon(s, dir) {
    const p = s.player;
    const n = D.CLASSES[p.cls].weapons.length;
    p.weaponIdx = (p.weaponIdx + dir + n) % n;
  }

  return {
    newGame, update, switchWeapon, cycleWeapon, D,
    TILE: T, WORLD_W, WORLD_H,
    tileAt, solid, losClear, damage, kill, seesAsFriendly,
    _internals: { makeEnt, botThink, nearestEnemy, throwGrenade, fireWeapon, engineerBuild, finishBuild, flagLogic, respawn, applyStream, updateSentry, updateZone, updateProj, moveEnt, zoneFx, pickDisguise, aliveEnemies, aliveAllies, burst },
  };
})();
if (typeof window !== 'undefined') window.TFC_SIM = TFC_SIM;
if (typeof module !== 'undefined') module.exports = TFC_SIM;

// Team Fortress Classic tribute — canvas renderer (top-down)
const TFC_RENDER = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).TFC_DATA;
  const T = D.TILE;

  const TEAM_COL = { blue: '#3a7bd5', red: '#d53a3a' };
  const CLS_COL = {
    scout: '#7ec850', sniper: '#c8c8c8', soldier: '#e8e8e8', demoman: '#8a6a4a',
    medic: '#f0e050', hwguy: '#b03a3a', pyro: '#e07020', spy: '#5a8a5a', engineer: '#b08a3a',
  };

  function draw(s, cv, mouse) {
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    if (s.scene === 'classselect') { drawSelect(s, ctx, W, H, mouse); return; }
    if (s.scene === 'over') { drawWorld(s, ctx, W, H); drawBanner(ctx, W, H, s.winner === 'blue' ? 'BLUE VICTORY' : s.winner === 'red' ? 'RED VICTORY' : 'DRAW', s.winner === 'blue' ? '#6aa8ff' : '#ff6a6a', 'ENTER for class select'); return; }
    drawWorld(s, ctx, W, H);
  }

  function drawWorld(s, ctx, W, H) {
    // camera follows player
    const p = s.player;
    let camX = 0, camY = 0;
    if (p && p.alive) { camX = Math.max(0, Math.min(SIM_W() - W, p.x - W / 2)); camY = Math.max(0, Math.min(SIM_H() - H, p.y - H / 2)); }
    function SIM_W() { return D.MAP[0].length * T; }
    function SIM_H() { return D.MAP.length * T; }

    ctx.fillStyle = '#14161c'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-camX, -camY);

    // tiles
    for (let y = 0; y < D.MAP.length; y++) for (let x = 0; x < D.MAP[0].length; x++) {
      const ch = D.MAP[y][x];
      let c;
      if (ch === '#') c = (y < 12 ? '#3d4454' : '#333a48');
      else if (ch === 'o') c = '#6a5a3a';
      else if (ch === '~') c = '#1e4a6a';
      else c = '#262b36';
      ctx.fillStyle = c; ctx.fillRect(x * T, y * T, T, T);
      if (ch === '~') { ctx.fillStyle = '#2a6088'; ctx.fillRect(x * T + 4, y * T + 4, T - 8, T - 8); }
      if (ch === 'o') { ctx.fillStyle = '#7a6a48'; ctx.fillRect(x * T + 3, y * T + 3, T - 6, T - 6); }
      if (ch === 'b' || ch === 'r' || ch === 'c') { ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(x * T, y * T, T, T); }
    }
    // base tints
    ctx.fillStyle = 'rgba(58,123,213,0.10)'; ctx.fillRect(0, 0, 8 * T, SIM_H());
    ctx.fillStyle = 'rgba(213,58,58,0.10)'; ctx.fillRect(24 * T, 0, 8 * T, SIM_H());

    // capture points
    for (const t of ['blue', 'red']) {
      const c = D.CAPS[t];
      ctx.strokeStyle = TEAM_COL[t]; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = TEAM_COL[t] + '33'; ctx.fill();
      ctx.fillStyle = TEAM_COL[t]; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
      ctx.fillText(t.toUpperCase() + ' CAP', c.x, c.y - 38);
    }
    // flags
    for (const t of ['blue', 'red']) {
      const f = s.flags[t];
      const fx = f.state === 'carried' && f.carrier ? f.carrier.x : f.x;
      const fy = f.state === 'carried' && f.carrier ? f.carrier.y : f.y;
      ctx.fillStyle = TEAM_COL[t];
      ctx.beginPath();
      ctx.moveTo(fx - 10, fy - 14); ctx.lineTo(fx + 10, fy - 14); ctx.lineTo(fx, fy + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
      ctx.fillText(t[0].toUpperCase(), fx, fy - 8);
      if (f.state === 'dropped') { ctx.fillStyle = '#ffcc44'; ctx.font = '10px monospace'; ctx.fillText('DROP ' + Math.ceil(f.dropT) + 's', fx, fy + 22); }
    }
    // zones
    for (const z of s.zones) {
      const col = z.fire ? '#ff6622' : z.gtype === 'caltrop' ? '#aaaaaa' : z.gtype === 'concussion' ? '#88ddff' : z.gtype === 'hallugrenade' ? '#cc88ff' : z.gtype === 'emp' ? '#66ffee' : '#ff8844';
      ctx.fillStyle = col + '44'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    }
    // sentries
    for (const st of s.sentries) {
      ctx.fillStyle = st.team === 'blue' ? '#888' : '#a55';
      ctx.beginPath(); ctx.arc(st.x, st.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#ffe'; ctx.beginPath(); ctx.moveTo(st.x, st.y); ctx.lineTo(st.x + Math.cos(st.dir) * 20, st.y + Math.sin(st.dir) * 20); ctx.stroke();
      // hp bar
      ctx.fillStyle = '#333'; ctx.fillRect(st.x - 14, st.y - 22, 28, 4);
      ctx.fillStyle = '#6f6'; ctx.fillRect(st.x - 14, st.y - 22, 28 * (st.hp / st.hpMax), 4);
      ctx.fillStyle = '#ffd76a'; ctx.font = '9px monospace'; ctx.textAlign = 'center';
      ctx.fillText('S' + st.level, st.x, st.y + 4);
    }
    // dispensers
    for (const dp of s.dispensers) {
      ctx.fillStyle = '#3a3a3a'; ctx.fillRect(dp.x - 10, dp.y - 10, 20, 20);
      ctx.strokeStyle = TEAM_COL[dp.team]; ctx.lineWidth = 2; ctx.strokeRect(dp.x - 10, dp.y - 10, 20, 20);
      ctx.fillStyle = TEAM_COL[dp.team]; ctx.beginPath(); ctx.arc(dp.x, dp.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    // projectiles
    for (const pr of s.projs) {
      const col = pr.team === 'blue' ? '#77bbff' : '#ff7777';
      ctx.fillStyle = pr.kind === 'nade' ? '#ffcc44' : pr.kind === 'rocket' ? '#ff6622' : col;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r || 4, 0, Math.PI * 2); ctx.fill();
    }
    // entities
    for (const e of s.ents) {
      if (!e.alive) { ctx.fillStyle = '#666'; ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillText('✕', e.x, e.y); continue; }
      const isP = e.isPlayer;
      // disguise: show as other team color
      let teamCol = TEAM_COL[e.team];
      let clsKey = e.cls;
      if (e.disguise && !e.revealed) {
        const dt = e.disguise.team === 'both' ? e.team : e.disguise.team;
        teamCol = TEAM_COL[dt]; clsKey = e.disguise.cls;
      }
      ctx.fillStyle = teamCol;
      ctx.beginPath(); ctx.arc(e.x, e.y, D.PLAYER.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isP ? '#fff' : '#0008'; ctx.lineWidth = isP ? 2.5 : 1.5; ctx.stroke();
      // direction tick
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.dir) * (D.PLAYER.r + 5), e.y + Math.sin(e.dir) * (D.PLAYER.r + 5)); ctx.stroke();
      // class initial
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
      ctx.fillText(D.CLASSES[clsKey].name[0], e.x, e.y + 3);
      if (e.carrying) { ctx.fillStyle = TEAM_COL[e.carrying]; ctx.font = 'bold 12px monospace'; ctx.fillText('⚑', e.x, e.y - D.PLAYER.r - 4); }
      // status icons
      let iy = e.y - D.PLAYER.r - 8;
      if (e.burnT > 0) { ctx.fillStyle = '#ff6622'; ctx.fillText('🔥', e.x - 8, iy); }
      if (e.infectT > 0) { ctx.fillStyle = '#66ff66'; ctx.fillText('☣', e.x + 8, iy); }
      if (e.slowT > 0) { ctx.fillStyle = '#88ddff'; ctx.fillText('❄', e.x, iy - 8); }
      if (e.blindT > 0) { ctx.fillStyle = '#bb88ff'; ctx.fillText('💫', e.x, iy - 16); }
      if (e.disguise && !e.revealed) { ctx.fillStyle = '#ffe'; ctx.font = '8px monospace'; ctx.fillText('DIS', e.x, e.y + D.PLAYER.r + 10); }
      // hp/armor bars for damaged or player
      if (isP || e.hp < e.hpMax || e.armor < e.armorMax) {
        const bw = 26;
        ctx.fillStyle = '#333'; ctx.fillRect(e.x - bw / 2, e.y + D.PLAYER.r + 4, bw, 3);
        ctx.fillStyle = '#6f6'; ctx.fillRect(e.x - bw / 2, e.y + D.PLAYER.r + 4, bw * (e.hp / e.hpMax), 3);
        ctx.fillStyle = '#3a7bd5'; ctx.fillRect(e.x - bw / 2, e.y + D.PLAYER.r + 8, bw * (e.armor / e.armorMax), 2);
      }
      // name for bots
      if (!isP && e.name) { ctx.fillStyle = '#aabbcc'; ctx.font = '8px monospace'; ctx.fillText(e.name.split('-').pop(), e.x, e.y - D.PLAYER.r - 12); }
    }
    // particles
    for (const pt of s.parts) {
      ctx.globalAlpha = Math.min(1, pt.life * 2);
      ctx.fillStyle = pt.color; ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // player aim line
    if (p && p.alive && p.aimX != null) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x - camX, p.y - camY); ctx.lineTo(p.aimX - camX, p.aimY - camY); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawHUD(s, ctx, W, H);
  }

  function drawHUD(s, ctx, W, H) {
    const p = s.player;
    ctx.textAlign = 'left';
    // score + timer
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace';
    ctx.fillText('BLUE ' + s.score.blue + ' — ' + s.score.red + ' RED', 10, 20);
    const t = Math.max(0, s.timeLimit - s.time);
    ctx.fillStyle = t < 30 ? '#ff8866' : '#aabbcc';
    ctx.fillText(Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), W - 60, 20);
    // caps progress
    ctx.fillStyle = '#889'; ctx.font = '10px monospace';
    ctx.fillText('First to ' + s.capsToWin, 10, 34);
    // player vitals
    if (p) {
      const bw = 160;
      ctx.fillStyle = '#333'; ctx.fillRect(10, H - 70, bw, 10);
      ctx.fillStyle = '#6f6'; ctx.fillRect(10, H - 70, bw * Math.max(0, p.hp / p.hpMax), 10);
      ctx.fillStyle = '#333'; ctx.fillRect(10, H - 56, bw, 6);
      ctx.fillStyle = '#3a7bd5'; ctx.fillRect(10, H - 56, bw * (p.armor / p.armorMax), 6);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace';
      ctx.fillText(D.CLASSES[p.cls].name + (p.disguise ? ' (disguised)' : ''), 10, H - 78);
      // weapon + ammo
      const cls = D.CLASSES[p.cls];
      const wkey = cls.weapons[p.weaponIdx % cls.weapons.length];
      const w = D.WEAPONS[wkey];
      ctx.fillStyle = '#cde'; ctx.font = '11px monospace';
      const ammoTxt = w.ammo === Infinity ? '∞' : (p.ammo[wkey] !== undefined ? p.ammo[wkey] : w.ammo);
      const gkeys = cls.grenades; const gk = gkeys[(p.gIdx || 0) % gkeys.length];
      ctx.fillText('[' + (p.weaponIdx % cls.weapons.length + 1) + '] ' + w.name + '  ammo ' + ammoTxt + '   [G] ' + D.GRENADES[gk].name, 10, H - 30);
      // charge bar
      if (p.charging) { ctx.fillStyle = '#ffcc44'; ctx.fillRect(10, H - 24, 120 * (p.chargeT / 2.5), 5); }
      // engineer metal
      if (p.cls === 'engineer') { ctx.fillStyle = '#b08a3a'; ctx.fillText('metal ' + p.metal, 10, H - 12); }
      if (p.cls === 'demoman') { ctx.fillStyle = '#cde'; ctx.fillText('RMB detonate pipebombs', 200, H - 30); }
    }
    // class skill hint
    ctx.fillStyle = '#778'; ctx.font = '10px monospace'; ctx.textAlign = 'right';
    if (p) ctx.fillText(D.CLASSES[p.cls].skill, W - 10, H - 10);
    // message
    if (s.msg && s.msgT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(W / 2 - 240, 12, 480, 30);
      ctx.strokeStyle = '#c9a86a'; ctx.strokeRect(W / 2 - 240, 12, 480, 30);
      ctx.fillStyle = '#ffe9a8'; ctx.font = '13px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(s.msg, W / 2, 32);
    }
    // controls
    ctx.fillStyle = '#667'; ctx.font = '10px monospace'; ctx.textAlign = 'right';
    ctx.fillText('WASD move · mouse aim · LMB fire · RMB special · 1-4 weapons · G grenade · X spy disguise', W - 10, H - 24);
  }

  function drawSelect(s, ctx, W, H, mouse) {
    ctx.fillStyle = '#10141d'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 30px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('TEAM FORTRESS CLASSIC', W / 2, 60);
    ctx.fillStyle = '#8899aa'; ctx.font = '13px monospace';
    ctx.fillText('Choose your class — 2fort-style Capture the Flag vs bots', W / 2, 88);
    const cols = 3, cw = 220, ch = 110, gx = 20, gy = 30;
    const startX = (W - (cols * cw + (cols - 1) * gx)) / 2, startY = 120;
    D.CLASS_ORDER.forEach((c, i) => {
      const cx = startX + (i % cols) * (cw + gx), cy = startY + Math.floor(i / cols) * (ch + gy);
      const cd = D.CLASSES[c];
      const hov = mouse && mouse.x >= cx && mouse.x <= cx + cw && mouse.y >= cy && mouse.y <= cy + ch;
      ctx.fillStyle = hov ? '#2a3450' : '#1a2133';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = hov ? '#ffd76a' : '#3a4a66'; ctx.lineWidth = hov ? 2 : 1; ctx.strokeRect(cx, cy, cw, ch);
      ctx.fillStyle = CLS_COL[c]; ctx.beginPath(); ctx.arc(cx + 24, cy + 26, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
      ctx.fillText(cd.name, cx + 48, cy + 22);
      ctx.fillStyle = '#99a'; ctx.font = '10px monospace';
      const words = cd.desc.split(' '); let line = '', ly = cy + 42;
      for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > cw - 60 && line) { ctx.fillText(line, cx + 14, ly); line = w; ly += 13; } else line = t; }
      ctx.fillText(line, cx + 14, ly);
      ctx.fillStyle = '#cde'; ctx.font = '10px monospace';
      ctx.fillText('SPD ' + cd.speed + ' · ARM ' + cd.armorMax + ' · ' + cd.skill, cx + 14, cy + ch - 10);
      ctx.fillStyle = '#667'; ctx.font = '10px monospace'; ctx.textAlign = 'right';
      ctx.fillText('[' + (i + 1) + ']', cx + cw - 10, cy + 18);
    });
    ctx.fillStyle = '#aab'; ctx.font = '12px monospace'; ctx.textAlign = 'center';
    ctx.fillText('Click a class or press 1-9', W / 2, H - 30);
  }

  function drawBanner(ctx, W, H, title, color, sub) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, H / 2 - 70, W, 140);
    ctx.fillStyle = color; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, H / 2 - 10);
    ctx.fillStyle = '#ccc'; ctx.font = '14px monospace';
    ctx.fillText(sub, W / 2, H / 2 + 28);
  }

  return { draw };
})();
if (typeof window !== 'undefined') window.TFC_RENDER = TFC_RENDER;
if (typeof module !== 'undefined') module.exports = TFC_RENDER;

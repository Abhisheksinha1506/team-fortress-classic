// Team Fortress Classic tribute — game shell (browser only)
(() => {
  const cv = document.getElementById('game');
  cv.width = Math.min(1024, innerWidth - 16); cv.height = Math.min(640, innerHeight - 16);
  const ctx = cv.getContext('2d');
  let s = { scene: 'classselect', ents: [], projs: [], zones: [], parts: [], flags: { blue: { state: 'home', x: 0, y: 0 }, red: { state: 'home', x: 0, y: 0 } }, score: { blue: 0, red: 0 }, sentries: [], dispensers: [], msg: '', msgT: 0, showFlagsT: 0, time: 0, timeLimit: 300, capsToWin: 3 };
  const keys = {};
  const mouse = { x: 0, y: 0, down: false, rdown: false };
  let prevFire = false, prevR = false;

  function toWorld(mx, my) {
    // inverse of camera transform used in render
    const p = s.player;
    const W = cv.width, H = cv.height, T = TFC_DATA.TILE;
    const worldW = TFC_DATA.MAP[0].length * T, worldH = TFC_DATA.MAP.length * T;
    let camX = 0, camY = 0;
    if (p && p.alive) { camX = Math.max(0, Math.min(worldW - W, p.x - W / 2)); camY = Math.max(0, Math.min(worldH - H, p.y - H / 2)); }
    return { x: mx + camX, y: my + camY };
  }

  function input() {
    const w = toWorld(mouse.x, mouse.y);
    return {
      up: !!(keys['w'] || keys['arrowup']), down: !!(keys['s'] || keys['arrowdown']),
      left: !!(keys['a'] || keys['arrowleft']), right: !!(keys['d'] || keys['arrowright']),
      fire: mouse.down, fireEdge: mouse.down && !prevFire,
      special: mouse.rdown, specialEdge: mouse.rdown && !prevR,
      grenadeEdge: !!keys['grenadeEdge'],
      weaponDelta: keys['weaponDelta'] || 0,
      gidxDelta: keys['gidxDelta'] || 0,
      buildEdge: !!keys['buildEdge'],
      aimX: w.x, aimY: w.y,
    };
  }

  cv.addEventListener('mousemove', e => {
    const r = cv.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  cv.addEventListener('mousedown', e => {
    if (e.button === 0) mouse.down = true;
    if (e.button === 2) mouse.rdown = true;
    if (s.scene === 'classselect') pickClass(mouse.x, mouse.y);
  });
  addEventListener('mouseup', e => {
    if (e.button === 0) mouse.down = false;
    if (e.button === 2) mouse.rdown = false;
  });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  function pickClass(mx, my) {
    const W = cv.width, H = cv.height;
    const cols = 3, cw = 220, ch = 110, gx = 20, gy = 30;
    const startX = (W - (cols * cw + (cols - 1) * gx)) / 2, startY = 120;
    const i = Math.floor((my - startY) / (ch + gy)) * cols + Math.floor((mx - startX) / (cw + gx));
    if (i >= 0 && i < TFC_DATA.CLASS_ORDER.length) startGame(TFC_DATA.CLASS_ORDER[i]);
  }

  function startGame(cls) {
    s = TFC_SIM.newGame(cls);
  }

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (s.scene === 'classselect') {
      if (k >= '1' && k <= '9') startGame(TFC_DATA.CLASS_ORDER[+k - 1]);
      if (k === 'enter') startGame('soldier');
      return;
    }
    if (s.scene === 'over') { if (k === 'enter') s = { scene: 'classselect' }; return; }
    if (k >= '1' && k <= '4') keys['weaponDelta'] = (+k - 1) - (s.player ? s.player.weaponIdx : 0);
    if (k === 'q') keys['weaponDelta'] = -1;
    if (k === 'e') keys['weaponDelta'] = 1;
    if (k === 'g') keys['grenadeEdge'] = true;
    if (k === ',') keys['gidxDelta'] = -1;
    if (k === '.') keys['gidxDelta'] = 1;
    if (k === 'x') keys['specialEdge'] = true; // spy disguise quick key
    if (k === 'b') keys['buildEdge'] = true;   // engineer dispenser
    setTimeout(() => { keys['grenadeEdge'] = keys['buildEdge'] = false; keys['weaponDelta'] = 0; keys['gidxDelta'] = 0; keys['specialEdge'] = false; }, 0);
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  let last = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (s.scene === 'play') {
      const inp = input();
      TFC_SIM.update(s, dt, inp);
      if (s.winner) s.scene = 'over';
    }
    prevFire = mouse.down; prevR = mouse.rdown;
    TFC_RENDER.draw(s, cv, mouse);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

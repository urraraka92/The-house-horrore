const IS_TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const TOUCH = { x: 0, y: 0, run: false };
// ===== config =====
// Plan de la maison : # mur, . sol, K clé, P départ, G Granny, E porte de sortie
const MAP = [
  "###############",
  "#P....#......K#",
  "#.....#.......#",
  "#.....#.......#",
  "###.#####.#####",
  "#.............#",
  "#..K.......G..#",
  "###.#####.#####",
  "#.....#.......#",
  "#K............#",
  "#######E#######"
];
const CELL = 4, WALL_H = 3.2;
const ROWS = MAP.length, COLS = MAP[0].length;

function cellAt(x, z) {
  const c = Math.floor(x / CELL), r = Math.floor(z / CELL);
  return (MAP[r] && MAP[r][c]) || '#';
}
const OBST = [];
function isSolid(x, z) {
  const ch = cellAt(x, z); if (ch === '#' || ch === 'E') return true;
  for (const o of OBST) if (Math.abs(x - o.x) < o.w && Math.abs(z - o.z) < o.d) return true;
  return false;
}
function toWorld(c, r) { return { x: (c + .5) * CELL, z: (r + .5) * CELL }; }

// ===== world =====
function makeTexture(base, specks, repX, repY, lines) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1100; i++) {
    g.fillStyle = specks[i % specks.length]; g.globalAlpha = Math.random() * .35;
    g.fillRect(Math.random() * 128, Math.random() * 128, Math.random() * 3 + 1, lines ? Math.random() * 40 + 4 : Math.random() * 3 + 1);
  }
  g.globalAlpha = .5; g.fillStyle = '#000';
  if (lines) for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 2, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repX, repY);
  return t;
}

function makeWallTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#4a3a30'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = 'rgba(20,5,5,.35)'; g.fillRect(x, 0, 14, 256); }
  g.fillStyle = 'rgba(120,90,60,.14)';
  for (let y = 10; y < 170; y += 24) for (let x = 7; x < 256; x += 32) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  g.fillStyle = '#24140c'; g.fillRect(0, 180, 256, 76);
  g.fillStyle = '#3a2216'; for (let x = 0; x < 256; x += 64) g.fillRect(x + 4, 192, 56, 52);
  g.fillStyle = '#120804'; g.fillRect(0, 176, 256, 6);
  for (let i = 0; i < 12; i++) {
    const x = Math.random() * 256, y = Math.random() * 50, h = 20 + Math.random() * 110;
    g.fillStyle = 'rgba(95,0,0,.6)'; g.fillRect(x, y, 2 + Math.random() * 2, h); g.beginPath(); g.arc(x + 1.5, y + h, 3.2, 0, 7); g.fill();
  }
  for (let i = 0; i < 800; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .25})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function makeStain() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(95,0,0,.75)'; g.beginPath(); g.arc(64 + (Math.random() - .5) * 60, 64 + (Math.random() - .5) * 60, 8 + Math.random() * 22, 0, 7); g.fill(); }
  return new THREE.CanvasTexture(c);
}
function makePortrait() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#1b130d'; g.fillRect(0, 0, 128, 160);
  g.fillStyle = '#6b5a50'; g.beginPath(); g.ellipse(64, 160, 52, 50, 0, 0, 7); g.fill();
  g.fillStyle = '#cdb9a0'; g.beginPath(); g.ellipse(64, 74, 30, 38, 0, 0, 7); g.fill();
  g.fillStyle = '#ddd'; g.beginPath(); g.ellipse(64, 50, 34, 26, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#000'; g.beginPath(); g.ellipse(52, 74, 7, 9, 0, 0, 7); g.ellipse(76, 74, 7, 9, 0, 0, 7); g.fill();
  g.strokeStyle = '#7a0000'; g.lineWidth = 3; g.beginPath(); g.moveTo(50, 98); g.quadraticCurveTo(64, 108, 78, 98); g.stroke();
  g.fillStyle = 'rgba(110,0,0,.6)'; g.fillRect(52, 84, 3, 40); g.fillRect(76, 84, 3, 28);
  return new THREE.CanvasTexture(c);
}

function buildWorld(scene) {
  OBST.length = 0;
  const W = COLS * CELL, D = ROWS * CELL;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D),
    new THREE.MeshLambertMaterial({ map: makeTexture('#3b2414', ['#1e1108', '#55361e'], COLS * 1.5, ROWS * 1.5, true) }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, D / 2); scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ color: 0x1a1210 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2, WALL_H, D / 2); scene.add(ceil);

  const wallMat = new THREE.MeshLambertMaterial({ map: makeWallTexture() });
  const doorMat = new THREE.MeshLambertMaterial({ color: 0x5b3414 });
  const keyMat = new THREE.MeshLambertMaterial({ color: 0xffc400, emissive: 0x886600 });
  const world = { keys: [], start: null, grannyStart: null, exit: null, dolls: [] };

  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = MAP[r][c], p = toWorld(c, r);
    if (ch === '#' || ch === 'E') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(CELL, WALL_H, CELL), ch === 'E' ? doorMat : wallMat);
      m.position.set(p.x, WALL_H / 2, p.z); scene.add(m);
      if (ch === 'E') world.exit = p;
    } else if (ch === 'K') {
      const k = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.18, .05, 8, 16), keyMat);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .5, 8), keyMat); stem.position.y = -.35;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(.15, .07, .05), keyMat); tooth.position.set(.08, -.5, 0);
      k.add(ring, stem, tooth); k.position.set(p.x, 1, p.z); scene.add(k);
      world.keys.push({ mesh: k, taken: false, x: p.x, z: p.z });
    } else if (ch === 'P') world.start = p;
    else if (ch === 'G') world.grannyStart = p;
  }
  const stain = makeStain(), portrait = makePortrait();
  const stainMat = new THREE.MeshLambertMaterial({ map: stain, transparent: true, depthWrite: false });
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x1a0e05 }), picMat = new THREE.MeshLambertMaterial({ map: portrait });
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = MAP[r][c], p = toWorld(c, r);
    if (ch !== '#' && ch !== 'E' && Math.random() < .22) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), stainMat);
      s.rotation.set(-Math.PI / 2, 0, Math.random() * 6); s.position.set(p.x + (Math.random() - .5) * 2, .02, p.z + (Math.random() - .5) * 2); scene.add(s);
    }
    if (ch === '#' && (c * 5 + r * 3) % 4 === 0) {
      const n = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([dc, dr]) => { const q = MAP[r + dr] && MAP[r + dr][c + dc]; return q && q !== '#' && q !== 'E'; });
      if (n) {
        const f = new THREE.Group(), fr = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.7, .08), frameMat), pic = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.45), picMat);
        pic.position.z = .05; f.add(fr, pic); f.position.set(p.x + n[0] * (CELL / 2 + .04), 1.9, p.z + n[1] * (CELL / 2 + .04));
        f.rotation.y = Math.atan2(n[0], n[1]); scene.add(f);
      }
    }
  }
  const wood = new THREE.MeshLambertMaterial({ color: 0x24150c }), gold = new THREE.MeshLambertMaterial({ color: 0x8a6a1a }),
    cloth = new THREE.MeshLambertMaterial({ color: 0x5a1a1a }), pale = new THREE.MeshLambertMaterial({ color: 0xcfc2ac }), blk = new THREE.MeshBasicMaterial({ color: 0x000000 }), red = new THREE.MeshBasicMaterial({ color: 0xaa0000 });
  const bx = (w, h2, d, m, x, y, z, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h2, d), m); o.position.set(x, y, z); par.add(o); return o; };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (MAP[r][c] !== '#') continue;
    const k = (c * 3 + r * 7) % 7; if (k !== 0 && k !== 3) continue;
    const n = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([dc, dr]) => MAP[r + dr] && MAP[r + dr][c + dc] === '.');
    if (!n) continue;
    const p = toWorld(c, r), lat = k === 0 ? 1 : -1, px = p.x + n[0] * (CELL / 2 + .42) + n[1] * lat, pz = p.z + n[1] * (CELL / 2 + .42) + n[0] * lat;
    const grp = new THREE.Group(); grp.position.set(px, 0, pz); scene.add(grp);
    if (k === 0) { // armoire
      grp.rotation.y = Math.atan2(n[0], n[1]);
      bx(1.2, 2.4, .84, wood, 0, 1.2, 0, grp); bx(.03, 2.2, .03, blk, 0, 1.2, .43, grp);
      for (const s of [-1, 1]) { const kb = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 6), gold); kb.position.set(s * .1, 1.15, .44); grp.add(kb); }
      OBST.push({ x: px, z: pz, w: n[0] ? .42 : .6, d: n[0] ? .6 : .42 });
    } else { // table + poupée qui suit du regard
      bx(1.1, .08, .9, wood, 0, .8, 0, grp);
      for (const sx of [-.45, .45]) for (const sz of [-.35, .35]) bx(.07, .8, .07, wood, sx, .4, sz, grp);
      const body = new THREE.Mesh(new THREE.ConeGeometry(.11, .3, 8), cloth); body.position.y = .99; grp.add(body);
      const head = new THREE.Group(); head.position.y = 1.2; grp.add(head);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), pale));
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.028, 6, 6), blk); e.position.set(s * .04, .02, .085); head.add(e); }
      bx(.07, .012, .01, red, 0, -.04, .097, head);
      world.dolls.push({ head, x: px, z: pz });
      OBST.push({ x: px, z: pz, w: n[0] ? .45 : .55, d: n[0] ? .55 : .45 });
    }
  }
  const N = 150, dp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { dp[i * 3] = Math.random() * COLS * CELL; dp[i * 3 + 1] = Math.random() * 3; dp[i * 3 + 2] = Math.random() * ROWS * CELL; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  world.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xbbaa99, size: .06, transparent: true, opacity: .5, depthWrite: false })); scene.add(world.dust);
  world.lamps = [];
  [[3, 2], [10, 2], [7, 5], [3, 8], [10, 8], [12, 5]].slice(0, IS_TOUCH ? 3 : 6).forEach(([c, r]) => {
    const p = toWorld(c, r), l = new THREE.PointLight(0xff9a4a, .8, 10, 2);
    l.position.set(p.x, 2.8, p.z); scene.add(l); world.lamps.push(l);
    const b = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a })); b.position.copy(l.position); scene.add(b);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .4, 4), frameMat); cord.position.set(p.x, 3, p.z); scene.add(cord);
  });
  return world;
}

// ===== player =====
class Player {
  constructor(camera, pos) {
    this.cam = camera; this.x = pos.x; this.z = pos.z;
    this.yaw = 0; this.pitch = 0; this.running = false; this.t = 0; this.keys = 0;
    camera.rotation.order = 'YXZ';
    const light = new THREE.SpotLight(0xfff1cc, 1.6, 22, Math.PI / 4.5, .5, 1.2);
    light.position.set(0, 0, 0); light.target.position.set(0, 0, -1);
    camera.add(light, light.target); this.light = light;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1cc, transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.z = -4.5; cone.rotation.x = Math.PI / 2; camera.add(cone); this.cone = cone;
    camera.add(new THREE.PointLight(0x553322, .6, 7));
  }
  collides(x, z) {
    const r = .35;
    return isSolid(x - r, z - r) || isSolid(x + r, z - r) || isSolid(x - r, z + r) || isSolid(x + r, z + r);
  }
  update(dt, input) {
    let f = (input.KeyW || input.KeyZ || input.ArrowUp ? 1 : 0) - (input.KeyS || input.ArrowDown ? 1 : 0);
    let s = (input.KeyD || input.ArrowRight ? 1 : 0) - (input.KeyA || input.KeyQ || input.ArrowLeft ? 1 : 0);
    f -= TOUCH.y; s += TOUCH.x;
    const moving = Math.abs(f) > .15 || Math.abs(s) > .15;
    this.running = !!(moving && (input.ShiftLeft || input.ShiftRight || TOUCH.run));
    const speed = this.running ? 5.5 : 3.2;
    if (moving) {
      const len = Math.hypot(f, s), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      const dx = (-sin * f + cos * s) / len * Math.min(1, len) * speed * dt, dz = (-cos * f - sin * s) / len * Math.min(1, len) * speed * dt;
      if (!this.collides(this.x + dx, this.z)) this.x += dx;
      if (!this.collides(this.x, this.z + dz)) this.z += dz;
      this.t += dt * (this.running ? 11 : 7);
    }
    this.cam.position.set(this.x, 1.6 + (moving ? Math.sin(this.t) * .05 : 0), this.z);
    this.cam.rotation.set(this.pitch, this.yaw, 0);
  }
  look(dx, dy) {
    this.yaw -= dx * .0022;
    this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch - dy * .0022));
  }
}

// ===== granny =====
class Granny {
  constructor(scene, pos) {
    this.x = pos.x; this.z = pos.z; this.mode = 'patrol'; this.lost = 0; this.goal = null; this.t = 0; this.jerk = 0;
    const M = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0 });
    const skin = M(0x8f9a86), dress = M(0x2f2233), cardi = M(0x2c3a2b), hair = M(0xc4c4b8), blood = M(0x7a0000, 0x330000),
      teeth = M(0xd8d0a0, 0x222211), wood = M(0x5a3a1e), metal = M(0x888888), nail = M(0x5a5030),
      dark = new THREE.MeshBasicMaterial({ color: 0x000000 }), eye = new THREE.MeshBasicMaterial({ color: 0xff2200 });
    const g = this.g = new THREE.Group();
    const mk = (geo, mat, x, y, z, par) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (par || g).add(m); return m; };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), S = r => new THREE.SphereGeometry(r, 10, 8);
    const body = this.body = new THREE.Group(); body.rotation.x = .3; g.add(body);
    mk(new THREE.CylinderGeometry(.3, .58, 1.2, 10), dress, 0, .7, 0, body);
    mk(B(.6, .55, .34), cardi, 0, 1.3, 0, body);
    mk(S(.3), cardi, 0, 1.45, -.18, body);
    for (let i = 0; i < 12; i++) { const a2 = i / 12 * 6.28, c = mk(new THREE.ConeGeometry(.09, .3 + Math.random() * .2, 4), dress, Math.sin(a2) * .56, .1, Math.cos(a2) * .56, body); c.rotation.x = Math.PI; }
    mk(B(.25, .4, .03), blood, .12, .75, .48, body); mk(B(.18, .3, .03), blood, -.15, .45, .52, body); mk(B(.3, .12, .3), blood, .1, 1.3, .12, body);
    const head = this.head = new THREE.Group(); head.position.set(0, 1.78, .22); body.add(head);
    mk(S(.22), skin, 0, 0, 0, head).scale.set(.9, 1.3, .95);
    mk(new THREE.SphereGeometry(.24, 10, 8, 0, Math.PI * 2, 0, 1.4), hair, 0, .1, -.03, head);
    for (const sx of [-1, 1]) { mk(S(.07), dark, sx * .085, .06, .16, head).scale.z = .6; mk(S(.028), eye, sx * .085, .06, .2, head); }
    this.eyeLight = new THREE.PointLight(0xff2200, 1, 7); this.eyeLight.position.set(0, .06, .35); head.add(this.eyeLight);
    const nose = mk(new THREE.ConeGeometry(.035, .16, 5), skin, 0, -.02, .21, head); nose.rotation.set(Math.PI / 2, 0, .2);
    mk(B(.13, .04, .02), dark, 0, -.125, .19, head);
    for (let i = -2; i <= 2; i++) mk(B(.02, .045, .02), teeth, i * .03, -.115, .19, head);
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -.12, .12); head.add(jaw);
    mk(B(.15, .04, .14), skin, 0, -.01, .07, jaw); mk(B(.05, .1, .02), blood, .03, -.06, .14, jaw);
    for (let i = -2; i <= 2; i++) mk(B(.02, .04, .02), teeth, i * .03, .03, .13, jaw);
    for (let i = 0; i < 14; i++) {
      const a2 = 1.2 + Math.random() * 4, L = .5 + Math.random() * .6;
      const s = mk(B(.012, L, .012), hair, Math.sin(a2) * .2, .07 - L / 2, Math.cos(a2) * .18 - .03, head);
      s.rotation.set((Math.random() - .5) * .3, 0, (Math.random() - .5) * .3);
    }
    const arm = (sx, rx) => {
      const a2 = new THREE.Group(); a2.position.set(sx * .36, 1.45, .02); body.add(a2);
      mk(B(.09, .85, .09), skin, 0, -.42, 0, a2); mk(B(.11, .5, .11), cardi, 0, -.12, 0, a2); mk(B(.1, .12, .06), skin, 0, -.9, 0, a2);
      for (let i = -1; i <= 1; i++) mk(B(.012, .17, .012), nail, i * .03, -1, 0, a2);
      a2.rotation.x = rx; return a2;
    };
    this.armL = arm(-1, -1.3); this.armR = arm(1, -1.1);
    const pv = new THREE.Group(); pv.position.set(0, -.9, 0); pv.rotation.x = 1.8; this.armR.add(pv);
    mk(B(.08, .85, .08), wood, 0, .3, 0, pv); mk(B(.1, .25, .1), blood, 0, .6, 0, pv);
    for (let i = 0; i < 4; i++) mk(B(.02, .02, .12), metal, 0, .3 + i * .1, 0, pv).rotation.y = i;
    for (const sx of [-.15, .15]) mk(B(.12, .08, .22), dark, sx, .05, .1);
    g.add(new THREE.PointLight(0xff0000, .5, 5)); g.scale.setScalar(1.12);
    scene.add(g);
    this.open = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (MAP[r][c] !== '#' && MAP[r][c] !== 'E') this.open.push([c, r]);
  }
  los(x, z) {
    for (let i = 1; i < 24; i++) {
      const f = i / 24;
      if (isSolid(this.x + (x - this.x) * f, this.z + (z - this.z) * f)) return false;
    }
    return true;
  }
  step(gx, gz) { // BFS sur la grille : renvoie le centre de la prochaine case
    const sc = Math.floor(this.x / CELL), sr = Math.floor(this.z / CELL);
    const gc = Math.floor(gx / CELL), gr = Math.floor(gz / CELL);
    if (sc === gc && sr === gr) return { x: gx, z: gz };
    const prev = new Map(), q = [[sc, sr]]; prev.set(sr * COLS + sc, null);
    while (q.length) {
      const [c, r] = q.shift();
      if (c === gc && r === gr) break;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr, k = nr * COLS + nc;
        if (prev.has(k) || MAP[nr] === undefined || MAP[nr][nc] === undefined || MAP[nr][nc] === '#' || MAP[nr][nc] === 'E') continue;
        prev.set(k, [c, r]); q.push([nc, nr]);
      }
    }
    let cur = [gc, gr];
    if (!prev.has(gr * COLS + gc)) return { x: this.x, z: this.z };
    while (true) {
      const p = prev.get(cur[1] * COLS + cur[0]);
      if (!p) break;
      if (p[0] === sc && p[1] === sr) break;
      cur = p;
    }
    return toWorld(cur[0], cur[1]);
  }
  update(dt, pl) {
    this.t += dt;
    const d = Math.hypot(pl.x - this.x, pl.z - this.z);
    const see = d < 14 && this.los(pl.x, pl.z), hear = pl.running && d < 10;
    if (see || hear) { this.mode = 'chase'; this.lost = 0; }
    else if (this.mode === 'chase') { this.lost += dt; if (this.lost > 5) this.mode = 'patrol'; }
    let target;
    if (this.mode === 'chase') target = see ? { x: pl.x, z: pl.z } : this.step(pl.x, pl.z);
    else {
      if (!this.goal || Math.hypot(this.goal.x - this.x, this.goal.z - this.z) < 1) {
        const [c, r] = this.open[Math.floor(Math.random() * this.open.length)];
        this.goal = toWorld(c, r);
      }
      target = this.step(this.goal.x, this.goal.z);
    }
    const dx = target.x - this.x, dz = target.z - this.z, len = Math.hypot(dx, dz) || 1;
    const sp = this.mode === 'chase' ? 3.4 : 1.5;
    this.x += dx / len * sp * dt; this.z += dz / len * sp * dt;
    this.g.position.set(this.x, Math.abs(Math.sin(this.t * (this.mode === 'chase' ? 9 : 4))) * .06, this.z);
    this.g.rotation.y = Math.atan2(dx, dz);
    const ch = this.mode === 'chase';
    this.armR.rotation.x = -1.1 + Math.sin(this.t * (ch ? 10 : 3)) * (ch ? .6 : .15);
    this.armL.rotation.x = -1.3 + Math.sin(this.t * (ch ? 9 : 2.5) + 1) * (ch ? .4 : .12);
    this.body.rotation.z = Math.sin(this.t * (ch ? 9 : 4)) * .07;
    if (Math.random() < .015) this.jerk = (Math.random() - .5) * 1.5;
    this.jerk *= .92; this.head.rotation.y = ch ? 0 : this.jerk;
    this.head.rotation.z = Math.sin(this.t * (ch ? 18 : 1.7)) * (ch ? .12 : .08);
    this.jaw.rotation.x = ch ? .5 + Math.abs(Math.sin(this.t * 14)) * .4 : .08 + Math.sin(this.t * 2) * .05;
    this.eyeLight.intensity = ch ? 1.6 + Math.random() * .8 : .7;
    return d;
  }
}

// ===== main =====
const $ = id => document.getElementById(id);
const input = {};
let renderer, scene, camera, world, player, granny, state = 'menu', last = 0, msgTimer, caught = 0, evt = 20, blackout = 0;

// gouttes de sang du titre
(function makeDrips() {
  const box = $('drips');
  for (let i = 0; i < 16; i++) {
    const d = document.createElement('i');
    d.style.cssText = `left:${4 + i * 6}%;--w:${4 + Math.random() * 6}px;--h:${20 + Math.random() * 70}px;--d:${3 + Math.random() * 4}s;--delay:${-Math.random() * 6}s`;
    box.appendChild(d);
  }
})();

function init() {
  renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: !IS_TOUCH });
  renderer.setPixelRatio(IS_TOUCH ? 1 : Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .1, 60);
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  });
}

function say(text, ms = 2800) {
  const m = $('msg'); m.textContent = text; m.classList.add('show');
  clearTimeout(msgTimer); msgTimer = setTimeout(() => m.classList.remove('show'), ms);
}

function start() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050000);
  scene.fog = new THREE.FogExp2(0x0a0202, .13);
  scene.add(new THREE.AmbientLight(0x1c0b0b, .5));
  world = buildWorld(scene);
  player = new Player(camera, world.start);
  scene.add(camera);
  granny = new Granny(scene, world.grannyStart);
  $('keyCount').textContent = '0';
  ['menu', 'gameover', 'win'].forEach(i => $(i).classList.add('hidden'));
  $('hud').classList.remove('hidden');
  if (IS_TOUCH) $('touch').classList.remove('hidden');
  state = 'playing';
  Sfx.init(); evt = 20; blackout = 0;
  say('Trouve les 3 clés… et ne fais pas de bruit.', 4000);
  if (IS_TOUCH) goFull(); else $('game').requestPointerLock && $('game').requestPointerLock();
  last = performance.now();
}

function end(kind) {
  state = kind; document.exitPointerLock && document.exitPointerLock();
  Sfx.stop(); if (kind === 'dead') Sfx.scream();
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
  $(kind === 'dead' ? 'gameover' : 'win').classList.remove('hidden');
}

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, .05); last = now;
  if (state === 'playing') {
    player.update(dt, input);
    const d = granny.update(dt, player);
    Sfx.update(dt, d, granny.mode === 'chase');
    $('vignette').classList.toggle('danger', granny.mode === 'chase' || d < 6);
    world.keys.forEach((k, i) => {
      if (k.taken) return;
      k.mesh.rotation.y += dt * 2; k.mesh.position.y = 1 + Math.sin(now / 400 + i) * .1;
      if (Math.hypot(player.x - k.x, player.z - k.z) < 1.3) {
        k.taken = true; scene.remove(k.mesh); player.keys++;
        $('keyCount').textContent = player.keys;
        say(player.keys === 3 ? 'Tu as les 3 clés ! Cours vers la porte !' : 'Clé trouvée !');
      }
    });
    if (world.exit && Math.hypot(player.x - world.exit.x, player.z - world.exit.z) < 3) {
      if (player.keys >= 3) end('won'); else say('La porte est verrouillée : il faut 3 clés.', 1500);
    }
    if (d < 1.1) { state = 'caught'; caught = 0; Sfx.scream(); document.exitPointerLock && document.exitPointerLock(); }
    if (scene.fog) scene.fog.density = .12 + Math.sin(now / 1500) * .01;
    world.lamps.forEach((l, i) => { l.intensity = Math.random() < .015 ? .05 : .75 + Math.sin(now / 130 + i * 3) * .12; });
    camera.rotation.z = granny.mode === 'chase' ? Math.sin(now / 45) * .012 : 0;
    const fear = Math.max(0, 1 - d / 14), fl = Math.random() < fear * .1 ? .12 : 1;
    player.light.intensity = 1.6 * fl; player.cone.material.opacity = .05 * fl;
    evt -= dt;
    if (evt <= 0) { evt = 22 + Math.random() * 25; blackout = 1.4; Sfx.bang(); say(WHISPERS[Math.floor(Math.random() * WHISPERS.length)], 2800); }
    if (blackout > 0) { blackout -= dt; world.lamps.forEach(l => { l.intensity = 0; }); player.light.intensity = 0; player.cone.material.opacity = 0; }
    world.dolls.forEach(dl => { if (Math.hypot(player.x - dl.x, player.z - dl.z) < 12) dl.head.rotation.y = Math.atan2(player.x - dl.x, player.z - dl.z); });
    world.dust.position.set(Math.sin(now / 4000) * .3, Math.sin(now / 3000) * .2, Math.cos(now / 5000) * .3);
  }
  if (state === 'caught') {
    caught += dt;
    const dx = player.x - granny.x, dz = player.z - granny.z, dd = Math.hypot(dx, dz) || 1;
    if (dd > .8) { granny.x += dx / dd * 3 * dt; granny.z += dz / dd * 3 * dt; }
    granny.g.position.set(granny.x, 0, granny.z); granny.g.rotation.y = Math.atan2(dx, dz); granny.jaw.rotation.x = .9;
    camera.position.set(player.x + (Math.random() - .5) * .07, 1.6 + (Math.random() - .5) * .07, player.z);
    camera.lookAt(granny.x, 1.8, granny.z);
    camera.fov = 75 - caught * 28; camera.updateProjectionMatrix();
    world.lamps.forEach(l => { l.intensity = Math.random() * 1.6; });
    if (caught > 1.1) { camera.fov = 75; camera.updateProjectionMatrix(); end('dead'); }
  }
  if (scene) renderer.render(scene, camera);
}

addEventListener('keydown', e => { input[e.code] = true; });
addEventListener('keyup', e => { input[e.code] = false; });
addEventListener('mousemove', e => { if (state === 'playing' && document.pointerLockElement) player.look(e.movementX, e.movementY); });
$('game').addEventListener('click', () => { if (state === 'playing') $('game').requestPointerLock(); });
['btnPlay', 'btnRetry', 'btnAgain'].forEach(id => $(id).addEventListener('click', start));

const WHISPERS = ["Elle t'écoute…", "Ne te retourne pas.", "Elle est tout près.", "Tu n'es pas seul.", "Elle connaît ton odeur…", "Les poupées te regardent."];
const Sfx = {
  ctx: null, beat: 0, step: 0, gain: null,
  init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ctx.resume();
    if (this.gain) return;
    const o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 46; f.type = 'lowpass'; f.frequency.value = 150; g.gain.value = .05;
    o.connect(f); f.connect(g); g.connect(this.ctx.destination); o.start(); this.gain = g;
  },
  thump(v) {
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(35, t + .15);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + .25);
  },
  update(dt, d, chase) {
    if (!this.ctx || !this.gain) return;
    const fear = Math.max(0, 1 - d / 14);
    this.gain.gain.value = .05 + fear * .08;
    this.beat -= dt; this.step -= dt;
    if (this.step <= 0 && fear > .02) { this.thump(fear * .45); this.step = chase ? .32 : .7; if (chase && Math.random() < .04) this.growl(); }
    if (this.beat <= 0 && fear > .05) { this.thump(.25 + fear * .5); setTimeout(() => this.thump(.18 + fear * .4), 140); this.beat = 1.1 - fear * .6; }
  },
  bang() {
    if (!this.ctx) return;
    const c = this.ctx, n = c.sampleRate * .5 | 0, buf = c.createBuffer(1, n, c.sampleRate), dat = buf.getChannelData(0);
    for (let i = 0; i < n; i++) dat[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; g.gain.value = .7; s.connect(g); g.connect(c.destination); s.start(); this.thump(.9);
  },
  growl() {
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(40, t + .9); f.type = 'lowpass'; f.frequency.value = 380;
    g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.3, t + .15); g.gain.exponentialRampToValueAtTime(.001, t + .9);
    o.connect(f); f.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + 1);
  },
  stop() { if (this.gain) this.gain.gain.value = 0; },
  scream() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(260, t + .9);
    g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + 1);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + 1);
  }
};

function goFull() {
  try {
    const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d);
    screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {});
  } catch (e) {}
}
function setupTouch() {
  const stick = $('stick'), knob = $('knob'), run = $('runBtn');
  let sid = null, lid = null, cx = 0, cy = 0, lx = 0, ly = 0;
  const reset = () => { TOUCH.x = TOUCH.y = 0; knob.style.transform = ''; stick.style.left = '12%'; stick.style.top = '70%'; stick.style.opacity = .5; };
  addEventListener('touchstart', e => {
    if (state !== 'playing') return;
    for (const t of e.changedTouches) {
      if (t.target === run) continue;
      if (t.clientX < innerWidth * .45 && sid === null) { sid = t.identifier; cx = t.clientX; cy = t.clientY; stick.style.left = cx + 'px'; stick.style.top = cy + 'px'; stick.style.opacity = .9; }
      else if (t.clientX >= innerWidth * .45 && lid === null) { lid = t.identifier; lx = t.clientX; ly = t.clientY; }
    }
    e.preventDefault();
  }, { passive: false });
  addEventListener('touchmove', e => {
    if (state !== 'playing') return;
    for (const t of e.changedTouches) {
      if (t.identifier === sid) {
        let dx = t.clientX - cx, dy = t.clientY - cy; const m = Math.hypot(dx, dy), R = 55;
        if (m > R) { dx *= R / m; dy *= R / m; }
        TOUCH.x = dx / R; TOUCH.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
      } else if (t.identifier === lid) { player.look((t.clientX - lx) * 1.7, (t.clientY - ly) * 1.7); lx = t.clientX; ly = t.clientY; }
    }
    e.preventDefault();
  }, { passive: false });
  const stop = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; reset(); } if (t.identifier === lid) lid = null; } };
  addEventListener('touchend', stop); addEventListener('touchcancel', stop);
  const on = v => e => { TOUCH.run = v; run.classList.toggle('on', v); e.preventDefault(); };
  run.addEventListener('touchstart', on(true), { passive: false });
  run.addEventListener('touchend', on(false)); run.addEventListener('touchcancel', on(false));
  reset();
}
if (IS_TOUCH) {
  setupTouch();
  document.querySelector('#menu .help').textContent = 'Stick à gauche : bouger · Glisse à droite : regarder · COURIR (bruyant !) · Son recommandé';
}

init(); requestAnimationFrame(loop);

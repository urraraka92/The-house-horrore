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
function isSolid(x, z) { const ch = cellAt(x, z); return ch === '#' || ch === 'E'; }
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

function buildWorld(scene) {
  const W = COLS * CELL, D = ROWS * CELL;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D),
    new THREE.MeshLambertMaterial({ map: makeTexture('#3b2414', ['#1e1108', '#55361e'], COLS * 1.5, ROWS * 1.5, true) }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, D / 2); scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ color: 0x1a1210 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2, WALL_H, D / 2); scene.add(ceil);

  const wallMat = new THREE.MeshLambertMaterial({ map: makeTexture('#4a4034', ['#2a241c', '#6a5a46', '#3a2a22'], 1, 1, false) });
  const doorMat = new THREE.MeshLambertMaterial({ color: 0x5b3414 });
  const keyMat = new THREE.MeshLambertMaterial({ color: 0xffc400, emissive: 0x886600 });
  const world = { keys: [], start: null, grannyStart: null, exit: null };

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
    camera.add(light, light.target);
    camera.add(new THREE.PointLight(0x553322, .6, 7));
  }
  collides(x, z) {
    const r = .35;
    return isSolid(x - r, z - r) || isSolid(x + r, z - r) || isSolid(x - r, z + r) || isSolid(x + r, z + r);
  }
  update(dt, input) {
    let f = (input.KeyW || input.KeyZ || input.ArrowUp ? 1 : 0) - (input.KeyS || input.ArrowDown ? 1 : 0);
    let s = (input.KeyD || input.ArrowRight ? 1 : 0) - (input.KeyA || input.KeyQ || input.ArrowLeft ? 1 : 0);
    const moving = f || s;
    this.running = !!(moving && (input.ShiftLeft || input.ShiftRight));
    const speed = this.running ? 5.5 : 3.2;
    if (moving) {
      const len = Math.hypot(f, s), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      const dx = (-sin * f + cos * s) / len * speed * dt, dz = (-cos * f - sin * s) / len * speed * dt;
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
    this.x = pos.x; this.z = pos.z; this.mode = 'patrol'; this.lost = 0; this.goal = null; this.t = 0;
    const skin = new THREE.MeshLambertMaterial({ color: 0xb9a58f }),
      dress = new THREE.MeshLambertMaterial({ color: 0x4a2e4f }),
      hair = new THREE.MeshLambertMaterial({ color: 0xdddddd }),
      wood = new THREE.MeshLambertMaterial({ color: 0x6b4423 }),
      eye = new THREE.MeshBasicMaterial({ color: 0xff1111 });
    const g = this.g = new THREE.Group();
    const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
    add(new THREE.Mesh(new THREE.CylinderGeometry(.28, .5, 1.2, 10), dress), 0, .8, 0);
    add(new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 10), skin), 0, 1.65, 0);
    add(new THREE.Mesh(new THREE.SphereGeometry(.27, 12, 10, 0, Math.PI * 2, 0, Math.PI * .55), hair), 0, 1.7, -.02);
    add(new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 6), eye), -.09, 1.67, .21);
    add(new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 6), eye), .09, 1.67, .21);
    add(new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .25), skin), 0, 1.6, .26); // nez
    this.armR = add(new THREE.Mesh(new THREE.BoxGeometry(.12, .7, .12), skin), .4, 1.15, .2);
    this.armR.rotation.x = -1;
    add(new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .9), wood), .4, 1.35, .6); // batte
    add(new THREE.Mesh(new THREE.BoxGeometry(.12, .7, .12), skin), -.4, 1.1, 0);
    g.add(new THREE.PointLight(0xff0000, .5, 5));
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
    this.armR.rotation.x = -1 + Math.sin(this.t * 8) * (this.mode === 'chase' ? .5 : .1);
    return d;
  }
}

// ===== main =====
const $ = id => document.getElementById(id);
const input = {};
let renderer, scene, camera, world, player, granny, state = 'menu', last = 0, msgTimer;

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
  renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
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
  scene.add(new THREE.AmbientLight(0x2a1111, .7));
  world = buildWorld(scene);
  player = new Player(camera, world.start);
  scene.add(camera);
  granny = new Granny(scene, world.grannyStart);
  $('keyCount').textContent = '0';
  ['menu', 'gameover', 'win'].forEach(i => $(i).classList.add('hidden'));
  $('hud').classList.remove('hidden');
  state = 'playing';
  say('Trouve les 3 clés… et ne fais pas de bruit.', 4000);
  $('game').requestPointerLock && $('game').requestPointerLock();
  last = performance.now();
}

function end(kind) {
  state = kind; document.exitPointerLock && document.exitPointerLock();
  $('hud').classList.add('hidden');
  $(kind === 'dead' ? 'gameover' : 'win').classList.remove('hidden');
}

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, .05); last = now;
  if (state === 'playing') {
    player.update(dt, input);
    const d = granny.update(dt, player);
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
    if (d < 1.1) end('dead');
    if (scene.fog) scene.fog.density = .13 + Math.sin(now / 1500) * .01;
  }
  if (scene) renderer.render(scene, camera);
}

addEventListener('keydown', e => { input[e.code] = true; });
addEventListener('keyup', e => { input[e.code] = false; });
addEventListener('mousemove', e => { if (state === 'playing' && document.pointerLockElement) player.look(e.movementX, e.movementY); });
$('game').addEventListener('click', () => { if (state === 'playing') $('game').requestPointerLock(); });
['btnPlay', 'btnRetry', 'btnAgain'].forEach(id => $(id).addEventListener('click', start));

init(); requestAnimationFrame(loop);

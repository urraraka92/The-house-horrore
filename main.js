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

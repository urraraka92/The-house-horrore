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

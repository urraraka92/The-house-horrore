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

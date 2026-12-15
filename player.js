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

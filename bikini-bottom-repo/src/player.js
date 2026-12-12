import * as THREE from 'three';

function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export class Player {
  constructor(mesh) {
    this.mesh = mesh;
    this.pos = mesh.position;
    this.yaw = 0;
    this.radius = 0.38;
    this.walkPhase = 0;
    this.moving = false;
    this.keys = { w: false, a: false, s: false, d: false, shift: false };
  }

  setSpawn(x, z, yaw) {
    this.pos.set(x, 0, z);
    this.yaw = yaw;
    this.mesh.rotation.y = yaw;
    this.walkPhase = 0;
  }

  update(dt, camYaw, area, canMove) {
    const dir = new THREE.Vector3();

    if (canMove) {
      const fx = -Math.sin(camYaw);
      const fz = -Math.cos(camYaw);
      const rx = Math.cos(camYaw);
      const rz = -Math.sin(camYaw);

      if (this.keys.w) { dir.x += fx; dir.z += fz; }
      if (this.keys.s) { dir.x -= fx; dir.z -= fz; }
      if (this.keys.d) { dir.x += rx; dir.z += rz; }
      if (this.keys.a) { dir.x -= rx; dir.z -= rz; }
    }

    this.moving = dir.lengthSq() > 0.0001;

    if (this.moving) {
      dir.normalize();
      const speed = this.keys.shift ? 6.4 : 3.5;
      this.pos.x += dir.x * speed * dt;
      this.pos.z += dir.z * speed * dt;
      this.resolve(area.colliders);
      const targetYaw = Math.atan2(dir.x, dir.z);
      this.yaw = lerpAngle(this.yaw, targetYaw, 1 - Math.exp(-15 * dt));
    }

    const gy = area.ground(this.pos.x, this.pos.z);
    if (Math.abs(gy - this.pos.y) > 1.2) {
      this.pos.y = gy;
    } else {
      this.pos.y += (gy - this.pos.y) * (1 - Math.exp(-20 * dt));
      if (Math.abs(gy - this.pos.y) < 0.005) this.pos.y = gy;
    }

    this.mesh.rotation.y = this.yaw;
    this.animate(dt);
  }

  resolve(colliders) {
    const r = this.radius;
    const py = this.pos.y;

    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (py > c.maxY - 0.04 || py + 1.55 < c.minY) continue;

      const cx = Math.max(c.minX, Math.min(this.pos.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(this.pos.z, c.maxZ));
      const dx = this.pos.x - cx;
      const dz = this.pos.z - cz;
      const d2 = dx * dx + dz * dz;

      if (d2 >= r * r) continue;

      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        this.pos.x += (dx / d) * (r - d);
        this.pos.z += (dz / d) * (r - d);
      } else {
        const left = this.pos.x - c.minX;
        const right = c.maxX - this.pos.x;
        const back = this.pos.z - c.minZ;
        const front = c.maxZ - this.pos.z;
        const m = Math.min(left, right, back, front);
        if (m === left) this.pos.x = c.minX - r;
        else if (m === right) this.pos.x = c.maxX + r;
        else if (m === back) this.pos.z = c.minZ - r;
        else this.pos.z = c.maxZ + r;
      }
    }
  }

  animate(dt) {
    const ud = this.mesh.userData || {};
    if (this.moving) {
      this.walkPhase += dt * (this.keys.shift ? 14 : 9);
    } else {
      this.walkPhase += dt * 1.6;
    }

    const swing = this.moving ? Math.sin(this.walkPhase) : Math.sin(this.walkPhase) * 0.08;

    if (ud.legL && ud.legR) {
      ud.legL.rotation.x = swing * 0.55;
      ud.legR.rotation.x = -swing * 0.55;
    }
    if (ud.armL && ud.armR) {
      ud.armL.rotation.x = -swing * 0.5;
      ud.armR.rotation.x = swing * 0.5;
    }
    if (ud.body) {
      ud.body.rotation.z = this.moving ? Math.sin(this.walkPhase * 2) * 0.03 : Math.sin(this.walkPhase) * 0.012;
    }
  }
}

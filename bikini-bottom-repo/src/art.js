import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  Materials                                                          */
/* ------------------------------------------------------------------ */

export function createMaterials() {
  // 4-band toon ramp
  const data = new Uint8Array([70, 140, 205, 255]);
  const gradientMap = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.generateMipmaps = false;
  gradientMap.needsUpdate = true;

  const cache = new Map();

  function toon(color, opts = {}) {
    const key = [
      String(color),
      opts.map ? opts.map.uuid : '-',
      opts.transparent ? 't' : 'o',
      opts.opacity ?? 1,
      opts.emissive ?? '-',
      opts.side ?? '-',
    ].join('|');
    if (!cache.has(key)) {
      const mat = new THREE.MeshToonMaterial({ color, gradientMap, ...opts });
      cache.set(key, mat);
    }
    return cache.get(key);
  }

  return { toon, gradientMap };
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function makeCanvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function box(M, w, h, d, color, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.toon(color, opts));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cyl(M, rt, rb, h, color, seg = 12, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M.toon(color, opts));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function sphere(M, r, color, seg = 16, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg - 4)), M.toon(color, opts));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function eye(M, r = 0.12, iris = 0x3aa0d8) {
  const g = new THREE.Group();
  const white = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), M.toon(0xffffff));
  white.castShadow = true;
  const irisMesh = new THREE.Mesh(new THREE.SphereGeometry(r * 0.56, 12, 8), M.toon(iris));
  irisMesh.position.z = r * 0.62;
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.28, 10, 8), M.toon(0x141414));
  pupil.position.z = r * 0.95;
  g.add(white, irisMesh, pupil);
  return g;
}

function jitter(geo, amount) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = Math.sin(x * 9.1 + y * 6.3) * Math.cos(z * 8.7 + x * 2.1);
    pos.setXYZ(i, x + n * amount, y + n * amount, z + n * amount);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------------------------------------------ */
/*  Textures                                                           */
/* ------------------------------------------------------------------ */

const spongeTex = () => makeCanvas(256, (ctx, s) => {
  ctx.fillStyle = '#f5d949';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const r = 3 + Math.random() * 9;
    ctx.beginPath();
    ctx.fillStyle = Math.random() < 0.6 ? 'rgba(226,196,60,0.85)' : 'rgba(240,214,110,0.9)';
    ctx.ellipse(x, y, r, r * 0.8, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
});

const shellTex = () => makeCanvas(256, (ctx, s) => {
  ctx.fillStyle = '#f4a6c6';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#d9779f';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  let r = 14;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.52, r, i * 1.1, i * 1.1 + 3.6);
    ctx.stroke();
    r += 13;
  }
});

const pineappleTex = () => makeCanvas(256, (ctx, s) => {
  ctx.fillStyle = '#e8a33d';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#c47a1e';
  ctx.lineWidth = 6;
  for (let i = -s; i < s * 2; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + s, s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, s);
    ctx.lineTo(i + s, 0);
    ctx.stroke();
  }
});

const sandTex = () => makeCanvas(256, (ctx, s) => {
  ctx.fillStyle = '#ead9a8';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(200,180,130,0.55)' : 'rgba(255,246,214,0.7)';
    const x = Math.random() * s;
    const y = Math.random() * s;
    ctx.fillRect(x, y, 2, 2);
  }
});

const woodTex = () => makeCanvas(256, (ctx, s) => {
  ctx.fillStyle = '#b47b45';
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#a86f3b' : '#bd8450';
    ctx.fillRect(0, y, s, 30);
    ctx.strokeStyle = 'rgba(90,52,26,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, y, s, 30);
  }
});

const stoneTex = () => makeCanvas(256, (ctx, s) => {
  ctx.fillStyle = '#9aa3a6';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(120,130,134,0.5)' : 'rgba(190,198,200,0.4)';
    ctx.beginPath();
    ctx.arc(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
});

export function makeSign(M, text, bg = '#c0392b', fg = '#fff6d8') {
  const tex = makeCanvas(512, (ctx, s) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 16;
    ctx.strokeRect(18, 18, s - 36, s - 36);
    ctx.fillStyle = fg;
    ctx.font = 'bold 150px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, s / 2, s / 2 + 8);
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    M.toon(0xffffff, { map: tex })
  );
  return mesh;
}

/* ------------------------------------------------------------------ */
/*  Characters                                                         */
/* ------------------------------------------------------------------ */

export function createSpongeBob(M) {
  const root = new THREE.Group();

  const bodyMat = M.toon(0xffffff, { map: spongeTex() });

  const bodyGeo = jitter(new THREE.BoxGeometry(0.95, 1.0, 0.44, 5, 5, 3), 0.014);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.5;
  body.castShadow = true;
  root.add(body);

  // shirt / pants / tie
  const shirt = box(M, 0.92, 0.24, 0.45, 0xfdfdf5);
  shirt.position.y = 0.92;
  root.add(shirt);

  const pants = box(M, 0.9, 0.34, 0.47, 0xa9713b);
  pants.position.y = 0.68;
  root.add(pants);

  const belt = box(M, 0.92, 0.09, 0.49, 0x2b2b2b);
  belt.position.y = 0.84;
  root.add(belt);

  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 4), M.toon(0xd93a3a));
  tie.position.set(0, 0.95, 0.25);
  tie.rotation.x = Math.PI;
  root.add(tie);

  // face
  const eL = eye(M, 0.17);
  eL.position.set(-0.19, 1.72, 0.17);
  const eR = eye(M, 0.17);
  eR.position.set(0.19, 1.72, 0.17);
  root.add(eL, eR);

  const nose = cyl(M, 0.055, 0.055, 0.2, 0xf5d949, 10);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.58, 0.28);
  root.add(nose);

  const mouth = box(M, 0.3, 0.045, 0.03, 0x1d1d1d);
  mouth.position.set(0, 1.45, 0.23);
  root.add(mouth);

  const tooth1 = box(M, 0.075, 0.1, 0.03, 0xffffff);
  tooth1.position.set(-0.05, 1.38, 0.235);
  const tooth2 = box(M, 0.075, 0.1, 0.03, 0xffffff);
  tooth2.position.set(0.05, 1.38, 0.235);
  root.add(tooth1, tooth2);

  // arms
  function makeArm(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.52, 1.42, 0);
    const arm = cyl(M, 0.05, 0.045, 0.6, 0xf5d949, 8);
    arm.position.y = -0.3;
    g.add(arm);
    const hand = sphere(M, 0.09, 0xf5d949, 10);
    hand.position.y = -0.62;
    g.add(hand);
    g.rotation.z = side * -0.18;
    root.add(g);
    return g;
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // legs
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.2, 0.56, 0);
    const sock = cyl(M, 0.07, 0.07, 0.4, 0xfdfdf5, 8);
    sock.position.y = -0.2;
    g.add(sock);
    const stripe1 = cyl(M, 0.075, 0.075, 0.05, 0x3a6fd8, 8);
    stripe1.position.y = -0.12;
    const stripe2 = cyl(M, 0.075, 0.075, 0.05, 0xe14a4a, 8);
    stripe2.position.y = -0.24;
    g.add(stripe1, stripe2);
    const shoe = box(M, 0.17, 0.12, 0.3, 0x1f1f1f);
    shoe.position.set(0, -0.44, 0.05);
    g.add(shoe);
    root.add(g);
    return g;
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  root.scale.setScalar(0.9);
  root.userData = { armL, armR, legL, legR, body, head: body, kind: 'spongebob' };
  return root;
}

export function createGary(M) {
  const root = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), M.toon(0xffffff, { map: shellTex() }));
  shell.scale.set(1.05, 0.95, 0.62);
  shell.position.set(0, 0.5, -0.06);
  shell.castShadow = true;
  root.add(shell);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 24), M.toon(0xef8fb5));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0.24, -0.04);
  rim.scale.set(1, 0.62, 1);
  root.add(rim);

  const body = box(M, 0.56, 0.24, 0.66, 0xf4a6c6);
  body.position.set(0, 0.18, 0.16);
  root.add(body);

  const footL = sphere(M, 0.07, 0xf4a6c6, 8);
  footL.position.set(-0.18, 0.06, 0.42);
  const footR = sphere(M, 0.07, 0xf4a6c6, 8);
  footR.position.set(0.18, 0.06, 0.42);
  root.add(footL, footR);

  function stalk(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.12, 0.34, 0.44);
    const s = cyl(M, 0.026, 0.026, 0.3, 0xf4a6c6, 6);
    s.position.y = 0.15;
    g.add(s);
    const e = eye(M, 0.075, 0x2b2b2b);
    e.position.y = 0.34;
    g.add(e);
    root.add(g);
    return g;
  }
  const stalkL = stalk(-1);
  const stalkR = stalk(1);

  root.userData = { stalkL, stalkR, kind: 'gary' };
  return root;
}

export function createSquidward(M) {
  const root = new THREE.Group();
  const skin = 0x86b6ad;
  const shirt = 0x8a5a3c;

  const legL = cyl(M, 0.085, 0.075, 0.75, skin, 8);
  legL.position.set(-0.18, 0.38, 0);
  const legR = legL.clone();
  legR.position.x = 0.18;
  root.add(legL, legR);

  const bodyMesh = box(M, 0.72, 0.72, 0.5, shirt);
  bodyMesh.position.y = 1.1;
  root.add(bodyMesh);

  const head = cyl(M, 0.33, 0.42, 1.05, skin, 14);
  head.scale.z = 0.85;
  head.position.y = 1.95;
  root.add(head);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.0, 12), M.toon(skin));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.92, 0.62);
  nose.castShadow = true;
  root.add(nose);

  const eL = eye(M, 0.16, 0xd8b26a);
  eL.position.set(-0.15, 2.12, 0.24);
  const eR = eye(M, 0.16, 0xd8b26a);
  eR.position.set(0.15, 2.12, 0.24);
  root.add(eL, eR);

  const browL = box(M, 0.16, 0.035, 0.04, 0x4a6b66);
  browL.position.set(-0.15, 2.3, 0.26);
  browL.rotation.z = -0.18;
  const browR = browL.clone();
  browR.position.x = 0.15;
  browR.rotation.z = 0.18;
  root.add(browL, browR);

  // clarinet
  const clarinet = new THREE.Group();
  const pipe = cyl(M, 0.035, 0.045, 0.75, 0x24242a, 8);
  pipe.position.y = -0.3;
  clarinet.add(pipe);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 10), M.toon(0x24242a));
  bell.position.y = -0.7;
  bell.rotation.x = Math.PI;
  clarinet.add(bell);
  clarinet.position.set(0.16, 1.85, 0.5);
  clarinet.rotation.x = -0.5;
  clarinet.rotation.z = 0.15;
  root.add(clarinet);

  const armL = cyl(M, 0.06, 0.055, 0.55, skin, 8);
  armL.position.set(-0.42, 1.3, 0.12);
  armL.rotation.z = 0.5;
  armL.rotation.x = -0.6;
  const armR = cyl(M, 0.06, 0.055, 0.55, skin, 8);
  armR.position.set(0.36, 1.32, 0.3);
  armR.rotation.z = -0.7;
  armR.rotation.x = -0.9;
  root.add(armL, armR);

  root.scale.setScalar(0.86);
  root.userData = { kind: 'squidward', head, clarinet };
  return root;
}

export function createPatrick(M) {
  const root = new THREE.Group();
  const pink = 0xf39bc4;

  const shape = new THREE.Shape();
  const outer = 0.72;
  const inner = 0.3;
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? outer : inner;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.center();
  const body = new THREE.Mesh(geo, M.toon(pink));
  body.castShadow = true;
  body.position.y = 0.95;
  root.add(body);

  const eL = eye(M, 0.13);
  eL.position.set(-0.16, 1.18, 0.2);
  eL.scale.set(0.9, 1.25, 1);
  const eR = eye(M, 0.13);
  eR.position.set(0.16, 1.18, 0.2);
  eR.scale.set(0.9, 1.25, 1);
  root.add(eL, eR);

  const brow = box(M, 0.34, 0.04, 0.035, 0xb35d86);
  brow.position.set(0, 1.36, 0.22);
  root.add(brow);

  const mouth = box(M, 0.22, 0.05, 0.03, 0x8f3f63);
  mouth.position.set(0, 1.0, 0.22);
  root.add(mouth);

  const legL = cyl(M, 0.07, 0.06, 0.42, pink, 8);
  legL.position.set(-0.18, 0.22, 0);
  const legR = legL.clone();
  legR.position.x = 0.18;
  root.add(legL, legR);

  root.userData = { kind: 'patrick', body };
  return root;
}

export function createMrKrabs(M) {
  const root = new THREE.Group();
  const red = 0xd8412f;

  const bodyMesh = cyl(M, 0.5, 0.56, 0.95, red, 14);
  bodyMesh.position.y = 0.95;
  root.add(bodyMesh);

  const shirtMesh = box(M, 0.86, 0.5, 0.7, 0xbfe3f2);
  shirtMesh.position.y = 0.62;
  root.add(shirtMesh);

  // eye stalks
  function stalk(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.17, 1.45, 0.12);
    const s = cyl(M, 0.045, 0.045, 0.36, red, 8);
    s.position.y = 0.18;
    g.add(s);
    const e = eye(M, 0.14);
    e.position.y = 0.42;
    g.add(e);
    root.add(g);
    return g;
  }
  stalk(-1);
  stalk(1);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 8), M.toon(red));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.28, 0.4);
  root.add(nose);

  // claws
  function claw(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.62, 0.95, 0.12);
    const main = sphere(M, 0.26, red, 12);
    main.scale.set(1.1, 0.9, 0.65);
    g.add(main);
    const pincer = sphere(M, 0.14, 0xe56a59, 10);
    pincer.scale.set(1.2, 0.7, 0.6);
    pincer.position.set(side * 0.1, 0.16, 0.22);
    g.add(pincer);
    g.rotation.z = side * 0.25;
    root.add(g);
    return g;
  }
  const clawL = claw(-1);
  const clawR = claw(1);

  const legL = cyl(M, 0.06, 0.06, 0.4, red, 8);
  legL.position.set(-0.2, 0.2, 0);
  const legR = legL.clone();
  legR.position.x = 0.2;
  root.add(legL, legR);

  root.scale.setScalar(0.92);
  root.userData = { kind: 'krabs', clawL, clawR };
  return root;
}

/* ------------------------------------------------------------------ */
/*  Buildings                                                          */
/* ------------------------------------------------------------------ */

export function createPineapple(M) {
  const g = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(3.1, 28, 20),
    M.toon(0xffffff, { map: pineappleTex() })
  );
  body.scale.set(1, 1.18, 1);
  body.position.y = 3.0;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.8, 6), M.toon(0x3f8f3a));
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.75, 7.05, Math.sin(a) * 0.75);
    leaf.rotation.z = Math.cos(a) * 0.55;
    leaf.rotation.x = -Math.sin(a) * 0.55;
    leaf.castShadow = true;
    g.add(leaf);
  }

  const leafBase = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), M.toon(0x3f8f3a));
  leafBase.position.y = 6.55;
  g.add(leafBase);

  // door
  const door = box(M, 1.5, 2.4, 0.2, 0x6b4a2b);
  door.position.set(0, 1.2, 3.02);
  g.add(door);
  const knob = sphere(M, 0.08, 0xf0c24b, 8);
  knob.position.set(0.5, 1.2, 3.14);
  g.add(knob);

  const step = box(M, 2.2, 0.12, 1.0, 0xb9a77f);
  step.position.set(0, 0.06, 3.5);
  g.add(step);

  // windows
  function windowMesh(x, y, z, ry) {
    const w = cyl(M, 0.62, 0.62, 0.14, 0x8fd7ef, 16);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, y, z);
    w.rotation.z = ry;
    g.add(w);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.09, 8, 20), M.toon(0x6b4a2b));
    frame.position.set(x, y, z + 0.02);
    g.add(frame);
  }
  windowMesh(-1.7, 2.7, 2.98, 0);
  windowMesh(1.7, 2.7, 2.98, 0);

  return g;
}

export function createMoai(M) {
  const g = new THREE.Group();
  const stone = M.toon(0xffffff, { map: stoneTex() });

  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.4, 3.4), stone);
  headMesh.position.y = 2.9;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  g.add(headMesh);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.7, 3.6), stone);
  brow.position.y = 4.4;
  g.add(brow);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 1.0), stone);
  nose.position.set(0, 3.5, 1.9);
  g.add(nose);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.3), M.toon(0x2a2f33));
  eyeL.position.set(-1.05, 3.9, 1.72);
  const eyeR = eyeL.clone();
  eyeR.position.x = 1.05;
  g.add(eyeL, eyeR);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 0.3), M.toon(0x2a2f33));
  mouth.position.set(0, 2.55, 1.72);
  g.add(mouth);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.25), M.toon(0x5a4326));
  door.position.set(0, 1.0, 1.75);
  g.add(door);

  return g;
}

export function createPatrickRock(M) {
  const g = new THREE.Group();
  const rockMat = M.toon(0x8a7d6d);

  const lid = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    rockMat
  );
  dome.castShadow = true;
  dome.receiveShadow = true;
  lid.add(dome);
  // a couple of bumps
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.3, 8, 6), rockMat);
    const a = Math.random() * Math.PI * 2;
    b.position.set(Math.cos(a) * 1.6, 2.2 + Math.random() * 0.4, Math.sin(a) * 1.6);
    lid.add(b);
  }
  g.add(lid);

  g.userData = { kind: 'rock', lid };
  return g;
}

export function createKrustyBuilding(M) {
  const g = new THREE.Group();

  const base = box(M, 14, 6, 11, 0xffffff, { map: woodTex() });
  base.position.y = 3;
  g.add(base);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(10.2, 3.2, 4), M.toon(0x8a5a3c));
  roof.position.y = 7.4;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  const door = box(M, 2.4, 3.0, 0.3, 0x5f3f24);
  door.position.set(0, 1.5, 5.6);
  g.add(door);

  const sign = makeSign(M, '蟹堡王');
  sign.position.set(0, 5.2, 5.65);
  g.add(sign);

  // anchor decoration
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.1, 8, 18), M.toon(0x9aa3a6));
  ring.position.set(-4.2, 4.2, 5.6);
  g.add(ring);
  const bar = box(M, 0.14, 1.0, 0.14, 0x9aa3a6);
  bar.position.set(-4.2, 3.9, 5.6);
  g.add(bar);

  function windowMesh(x, y) {
    const w = box(M, 1.8, 1.4, 0.15, 0x8fd7ef);
    w.position.set(x, y, 5.58);
    g.add(w);
    const f = box(M, 2.0, 1.6, 0.1, 0x5f3f24);
    f.position.set(x, y, 5.54);
    g.add(f);
  }
  windowMesh(-3.9, 3.0);
  windowMesh(3.9, 3.0);

  return g;
}

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */

export function createBed(M) {
  const g = new THREE.Group();
  const frame = box(M, 2.3, 0.4, 2.9, 0x9c6b3f);
  frame.position.y = 0.3;
  g.add(frame);

  const mattress = box(M, 2.1, 0.32, 2.7, 0xfdf6e0);
  mattress.position.y = 0.62;
  g.add(mattress);

  const pillow = box(M, 1.0, 0.24, 0.55, 0xffffff);
  pillow.position.set(0, 0.82, 1.0);
  g.add(pillow);

  const blanket = box(M, 2.14, 0.16, 1.85, 0x5aa9e6);
  blanket.position.set(0, 0.82, -0.4);
  g.add(blanket);

  const headboard = box(M, 2.3, 1.1, 0.2, 0x8a5a33);
  headboard.position.set(0, 1.0, 1.42);
  g.add(headboard);

  g.userData = { blanket, kind: 'bed' };
  return g;
}

export function createWardrobe(M) {
  const g = new THREE.Group();
  const bodyMesh = box(M, 1.8, 2.3, 0.75, 0x9c6b3f);
  bodyMesh.position.y = 1.15;
  g.add(bodyMesh);

  const doorL = box(M, 0.8, 2.0, 0.08, 0xb47b45);
  doorL.position.set(-0.43, 1.2, 0.4);
  const doorR = doorL.clone();
  doorR.position.x = 0.43;
  g.add(doorL, doorR);

  const knobL = sphere(M, 0.06, 0xf0c24b, 8);
  knobL.position.set(-0.1, 1.2, 0.46);
  const knobR = knobL.clone();
  knobR.position.x = 0.1;
  g.add(knobL, knobR);

  g.userData = { kind: 'wardrobe', doorL, doorR };
  return g;
}

export function createSink(M) {
  const g = new THREE.Group();
  const cabinet = box(M, 1.1, 0.8, 0.6, 0xe8e2cf);
  cabinet.position.y = 0.4;
  g.add(cabinet);

  const basin = cyl(M, 0.42, 0.34, 0.22, 0xffffff, 16);
  basin.position.y = 0.9;
  g.add(basin);

  const tap = cyl(M, 0.035, 0.035, 0.35, 0xb9c6cc, 8);
  tap.position.set(0, 1.12, -0.22);
  g.add(tap);
  const tapHead = cyl(M, 0.035, 0.035, 0.24, 0xb9c6cc, 8);
  tapHead.rotation.x = Math.PI / 2;
  tapHead.position.set(0, 1.28, -0.1);
  g.add(tapHead);

  const mirrorFrame = box(M, 1.0, 1.2, 0.1, 0x8a5a33);
  mirrorFrame.position.set(0, 1.95, -0.34);
  g.add(mirrorFrame);
  const mirror = box(M, 0.84, 1.04, 0.05, 0xa9e2f2);
  mirror.position.set(0, 1.95, -0.27);
  g.add(mirror);

  g.userData = { kind: 'sink' };
  return g;
}

export function createSofa(M) {
  const g = new THREE.Group();
  const seat = box(M, 2.2, 0.5, 0.95, 0x6fb3d8);
  seat.position.y = 0.45;
  g.add(seat);
  const back = box(M, 2.2, 0.9, 0.3, 0x5a9fc4);
  back.position.set(0, 0.95, -0.35);
  g.add(back);
  const armL = box(M, 0.28, 0.7, 0.9, 0x5a9fc4);
  armL.position.set(-0.96, 0.65, 0);
  const armR = armL.clone();
  armR.position.x = 0.96;
  g.add(armL, armR);
  return g;
}

export function createTV(M) {
  const g = new THREE.Group();
  const stand = box(M, 1.2, 0.6, 0.6, 0x8a5a33);
  stand.position.y = 0.3;
  g.add(stand);
  const frame = box(M, 1.35, 1.0, 0.3, 0x323a40);
  frame.position.y = 1.15;
  g.add(frame);
  const screen = box(M, 1.15, 0.8, 0.06, 0x7fd4e8);
  screen.position.set(0, 1.15, 0.19);
  g.add(screen);
  return g;
}

export function createKitchenCounter(M) {
  const g = new THREE.Group();
  const bodyMesh = box(M, 3.6, 0.9, 0.75, 0xf0e6c8);
  bodyMesh.position.y = 0.45;
  g.add(bodyMesh);
  const top = box(M, 3.7, 0.12, 0.85, 0xd9d2bd);
  top.position.y = 0.96;
  g.add(top);
  return g;
}

export function createFridge(M) {
  const g = new THREE.Group();
  const bodyMesh = box(M, 0.95, 2.0, 0.85, 0xe4f0f4);
  bodyMesh.position.y = 1.0;
  g.add(bodyMesh);
  const handle = box(M, 0.06, 0.5, 0.06, 0x9aa3a6);
  handle.position.set(0.38, 1.35, 0.45);
  g.add(handle);
  return g;
}

export function createTable(M) {
  const g = new THREE.Group();
  const top = cyl(M, 0.85, 0.85, 0.12, 0xc98f52, 18);
  top.position.y = 0.78;
  g.add(top);
  const leg = cyl(M, 0.1, 0.14, 0.78, 0x8a5a33, 10);
  leg.position.y = 0.39;
  g.add(leg);
  return g;
}

export function createGrill(M) {
  const g = new THREE.Group();
  const bodyMesh = box(M, 3.2, 0.9, 1.5, 0x6f7a80);
  bodyMesh.position.y = 0.45;
  g.add(bodyMesh);
  const plate = box(M, 3.0, 0.08, 1.3, 0x3b4145);
  plate.position.y = 0.94;
  g.add(plate);

  const pattyMat = M.toon(0x8a4b2a);
  for (let i = 0; i < 3; i++) {
    const p = cyl(M, 0.24, 0.24, 0.09, 0x8a4b2a, 12);
    p.position.set(-0.9 + i * 0.9, 1.0, 0);
    p.castShadow = true;
    g.add(p);
  }

  const hood = box(M, 3.3, 0.7, 1.2, 0x8a949a);
  hood.position.y = 1.9;
  g.add(hood);

  g.userData = { kind: 'grill' };
  return g;
}

export function createRegister(M) {
  const g = new THREE.Group();
  const counter = box(M, 4.4, 1.1, 0.85, 0xc98f52);
  counter.position.y = 0.55;
  g.add(counter);
  const top = box(M, 4.5, 0.1, 0.95, 0xd9a86a);
  top.position.y = 1.15;
  g.add(top);
  const machine = box(M, 0.8, 0.55, 0.55, 0xcfd8dc);
  machine.position.set(1.3, 1.48, 0);
  g.add(machine);
  const screen = box(M, 0.42, 0.28, 0.06, 0x3a8a5f);
  screen.position.set(1.3, 1.5, 0.3);
  g.add(screen);
  return g;
}

/* ------------------------------------------------------------------ */
/*  ambience                                                           */
/* ------------------------------------------------------------------ */

export function createBubbles(M, count = 30, spread = 14) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xbfe9f7,
    transparent: true,
    opacity: 0.4,
  });
  const bubbles = [];
  for (let i = 0; i < count; i++) {
    const r = 0.05 + Math.random() * 0.12;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
    b.position.set(
      (Math.random() - 0.5) * spread,
      Math.random() * 5,
      (Math.random() - 0.5) * spread
    );
    b.userData.speed = 0.25 + Math.random() * 0.5;
    b.userData.baseX = b.position.x;
    b.userData.phase = Math.random() * Math.PI * 2;
    bubbles.push(b);
    g.add(b);
  }
  g.userData.bubbles = bubbles;
  return g;
}

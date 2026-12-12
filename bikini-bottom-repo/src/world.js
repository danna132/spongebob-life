import * as THREE from 'three';
import * as Art from './art.js';

export function buildWorld(M) {
  const root = new THREE.Group();
  const areas = {};
  const interactables = [];

  /* ---------------------------------------------------------------- */
  /*  area helper                                                      */
  /* ---------------------------------------------------------------- */

  function makeArea(name, x) {
    const group = new THREE.Group();
    group.position.x = x;
    group.visible = name === 'home';
    root.add(group);
    areas[name] = { name, group, colliders: [], ground: () => 0 };
    return areas[name];
  }

  const home = makeArea('home', 0);
  const street = makeArea('street', 300);
  const krusty = makeArea('krusty', 600);

  function wall(area, cx, cz, w, d, h, y0, color, shadow = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.toon(color));
    mesh.position.set(cx, y0 + h / 2, cz);
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    area.group.add(mesh);
    area.colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      minY: y0,
      maxY: y0 + h,
    });
    return mesh;
  }

  function solid(area, cx, cz, w, d, y0, y1) {
    area.colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      minY: y0,
      maxY: y1,
    });
  }

  function place(parent, obj, x, y, z, ry = 0) {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    parent.add(obj);
    return obj;
  }

  function addInteractable(id, area, obj, opts = {}) {
    interactables.push({
      id,
      area: area.name,
      obj,
      radius: opts.radius ?? 2.2,
      prompt: opts.prompt ?? '',
      offset: new THREE.Vector3(0, opts.offsetY ?? 1.0, 0),
    });
  }

  /* ================================================================ */
  /*  HOME                                                             */
  /* ================================================================ */

  const homeGroup = home.group;

  // floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.4, 12.6), M.toon(0xf0e0b8));
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  homeGroup.add(floor);

  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 3.2), M.toon(0xe8a6a6));
  rug.position.set(0.6, 0.03, 2.4);
  rug.receiveShadow = true;
  homeGroup.add(rug);

  const WALL = 0xfbe9b6;
  // ground floor walls
  wall(home, -3.45, 6.15, 5.1, 0.3, 3.2, 0, WALL);   // south left
  wall(home, 3.45, 6.15, 5.1, 0.3, 3.2, 0, WALL);    // south right
  wall(home, -1.3, -2.15, 9.4, 0.3, 3.2, 0, WALL);   // north interior
  wall(home, -6.15, 0, 0.3, 12.3, 5.8, 0, WALL);     // west full height
  wall(home, 6.15, 0, 0.3, 12.3, 5.8, 0, WALL);      // east full height

  // upper floor
  const slab = new THREE.Mesh(new THREE.BoxGeometry(12.3, 0.24, 4.2), M.toon(0xe6d3a3));
  slab.position.set(0, 3.08, -4.1);
  slab.receiveShadow = true;
  slab.castShadow = true;
  homeGroup.add(slab);

  wall(home, 0, -6.15, 12.3, 0.3, 2.8, 3.2, WALL);

  // upper floor railing on south edge
  const railMat = M.toon(0x9c6b3f);
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.12, 0.12), railMat);
  railBar.position.set(-1.3, 4.25, -2.05);
  homeGroup.add(railBar);
  for (let i = 0; i < 8; i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.1), railMat);
    post.position.set(-5.9 + i * 1.32, 3.72, -2.05);
    homeGroup.add(post);
  }
  solid(home, -1.3, -2.05, 9.4, 0.18, 3.2, 4.3);

  // stairs
  const stairAngle = Math.atan2(3.2, 5);
  const stairLen = Math.sqrt(25 + 10.24);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, stairLen), M.toon(0xd9b878));
  ramp.position.set(4.7, 1.6, 0.5);
  ramp.rotation.x = stairAngle;
  ramp.receiveShadow = true;
  homeGroup.add(ramp);

  // stair steps (visual)
  for (let i = 0; i < 10; i++) {
    const t = (i + 0.5) / 10;
    const z = 3 - t * 5;
    const y = t * 3.2;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.42), M.toon(0xc9a566));
    step.position.set(4.7, y + 0.06, z);
    homeGroup.add(step);
  }

  // stair handrail
  const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, stairLen), M.toon(0x9c6b3f));
  handrail.position.set(3.45, 2.5, 0.5);
  handrail.rotation.x = stairAngle;
  homeGroup.add(handrail);
  solid(home, 3.42, 0.5, 0.16, 5.1, 0, 4.6);

  // door frame inside
  const doorFrameMat = M.toon(0x9c6b3f);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.4), doorFrameMat);
  frameL.position.set(-0.92, 1.3, 6.0);
  const frameR = frameL.clone();
  frameR.position.x = 0.92;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 0.4), doorFrameMat);
  lintel.position.set(0, 2.62, 6.0);
  homeGroup.add(frameL, frameR, lintel);

  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 2.5),
    new THREE.MeshBasicMaterial({ color: 0x9be3f5, transparent: true, opacity: 0.45 })
  );
  doorGlow.position.set(0, 1.28, 6.02);
  doorGlow.rotation.y = Math.PI;
  homeGroup.add(doorGlow);
  solid(home, 0, 6.15, 1.9, 0.3, 0, 3.2);

  // ---- furniture ----
  const bed = Art.createBed(M);
  place(homeGroup, bed, -4.0, 0, 4.0);
  solid(home, -4.0, 4.0, 2.4, 3.0, 0, 1.25);

  const gary = Art.createGary(M);
  place(homeGroup, gary, -2.7, 0, 2.95, -0.3);

  const wardrobe = Art.createWardrobe(M);
  place(homeGroup, wardrobe, -4.4, 3.2, -5.1);
  solid(home, -4.4, -5.1, 1.9, 0.85, 3.2, 5.6);

  const sink = Art.createSink(M);
  place(homeGroup, sink, 0.8, 3.2, -5.5);
  solid(home, 0.8, -5.5, 1.2, 0.7, 3.2, 5.2);

  const sofa = Art.createSofa(M);
  place(homeGroup, sofa, -3.1, 0, 0.6, -Math.PI / 2);
  solid(home, -3.1, 0.6, 1.0, 2.3, 0, 1.0);

  const tv = Art.createTV(M);
  place(homeGroup, tv, -5.55, 0, 0.6, Math.PI / 2);
  solid(home, -5.55, 0.6, 0.7, 1.4, 0, 1.8);

  const counter = Art.createKitchenCounter(M);
  place(homeGroup, counter, -3.0, 0, -1.55);
  solid(home, -3.0, -1.55, 3.7, 0.9, 0, 1.1);

  const fridge = Art.createFridge(M);
  place(homeGroup, fridge, -5.5, 0, -1.35);
  solid(home, -5.5, -1.35, 1.0, 0.9, 0, 2.1);

  const table = Art.createTable(M);
  place(homeGroup, table, 1.3, 0, 1.7);
  solid(home, 1.3, 1.7, 1.7, 1.7, 0, 0.9);

  // warm interior light
  const homeLight = new THREE.PointLight(0xffe0a8, 16, 18, 2);
  homeLight.position.set(0, 2.7, 1.5);
  homeGroup.add(homeLight);
  const homeLight2 = new THREE.PointLight(0xffe8bd, 10, 14, 2);
  homeLight2.position.set(-4.4, 5.2, -4.4);
  homeGroup.add(homeLight2);

  const homeBubbles = Art.createBubbles(M, 18, 11);
  homeBubbles.position.y = 0.4;
  homeGroup.add(homeBubbles);

  // interactables
  addInteractable('bed', home, bed, { offsetY: 0.8, prompt: '躺下休息' });
  addInteractable('gary', home, gary, { offsetY: 0.5, prompt: '跟小蜗打招呼' });
  addInteractable('wardrobe', home, wardrobe, { offsetY: 1.2, prompt: '换衣服' });
  addInteractable('sink', home, sink, { offsetY: 1.1, prompt: '刷牙洗脸' });
  addInteractable('homeDoor', home, doorGlow, { offsetY: 1.0, prompt: '出门' });
  addInteractable('tv', home, tv, { offsetY: 1.1, prompt: '看电视' });
  addInteractable('sofa', home, sofa, { offsetY: 0.8, prompt: '坐下休息' });

  home.ground = (x, z) => {
    if (z <= -2) return 3.2;
    if (x >= 3.4 && x <= 6 && z >= -2 && z <= 3) {
      return 3.2 * (3 - z) / 5;
    }
    return 0;
  };

  /* ================================================================ */
  /*  STREET                                                           */
  /* ================================================================ */

  const sg = street.group;

  const sand = new THREE.Mesh(new THREE.BoxGeometry(90, 0.4, 80), M.toon(0xead9a8));
  sand.position.set(0, -0.2, 14);
  sand.receiveShadow = true;
  sg.add(sand);

  const path = new THREE.Mesh(new THREE.BoxGeometry(9, 0.06, 54), M.toon(0xcdbb8a));
  path.position.set(0, 0.03, 15);
  path.receiveShadow = true;
  sg.add(path);

  // pineapple house
  const pineapple = Art.createPineapple(M);
  place(sg, pineapple, 0, 0, 0);

  // squidward's moai
  const moai = Art.createMoai(M);
  place(sg, moai, -10, 0, 0.5, 0.18);

  // patrick's rock
  const rock = Art.createPatrickRock(M);
  place(sg, rock, 9, 0, 1.2);

  // patrick (hidden inside)
  const patrick = Art.createPatrick(M);
  place(sg, patrick, 10.0, 0.15, 3.3, 0.16);
  patrick.visible = false;

  // squidward outside
  const squidward = Art.createSquidward(M);
  place(sg, squidward, -8.6, 0, 3.4, Math.PI / 2);

  // music note bubbles above clarinet
  const notes = new THREE.Group();
  const noteMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 5; i++) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), noteMat);
    n.position.set(0, 0, 0);
    n.userData.phase = i / 5;
    notes.add(n);
  }
  notes.position.set(-8.15, 1.55, 3.9);
  sg.add(notes);

  // krusty krab
  const krustyBuilding = Art.createKrustyBuilding(M);
  place(sg, krustyBuilding, 0, 0, 27, Math.PI);

  // decorations
  const decoMat = M.toon(0xdb7f8e);
  const decoPositions = [
    [-14, 6, 1.6], [-16, 10, 2.2], [13, 7, 1.4], [15.5, 12, 2.4],
    [-15, 17, 1.8], [14, 18, 1.9], [-13, 24, 1.5], [13, 25, 2.0],
  ];
  decoPositions.forEach(([x, z, h]) => {
    const coral = new THREE.Mesh(new THREE.ConeGeometry(0.35, h, 5), decoMat);
    coral.position.set(x, h / 2, z);
    coral.castShadow = true;
    sg.add(coral);
  });

  // a few rocks
  for (let i = 0; i < 12; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + Math.random() * 0.6), M.toon(0xa9a196));
    const side = Math.random() < 0.5 ? -1 : 1;
    r.position.set(side * (6 + Math.random() * 16), 0.2, -2 + Math.random() * 40);
    r.rotation.set(Math.random(), Math.random(), Math.random());
    r.castShadow = true;
    sg.add(r);
  }

  // distant hills
  const hillMat = M.toon(0x8fc7a8);
  for (let i = 0; i < 6; i++) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(6 + Math.random() * 5, 12, 8), hillMat);
    hill.position.set(-26 + i * 11, -2, 46 + Math.random() * 8);
    hill.scale.y = 0.5;
    sg.add(hill);
  }

  const streetBubbles = Art.createBubbles(M, 34, 46);
  streetBubbles.position.y = 0.5;
  sg.add(streetBubbles);

  // street boundaries
  solid(street, 0, -8, 70, 1, 0, 8);
  solid(street, 0, 46, 70, 1, 0, 8);
  solid(street, -33, 18, 1, 70, 0, 8);
  solid(street, 33, 18, 1, 70, 0, 8);

  // solid colliders for buildings
  solid(street, 0, 0, 5.8, 5.8, 0, 8);
  solid(street, -10, 0.5, 4.6, 3.8, 0, 7);
  solid(street, 9, 1.2, 5.0, 5.0, 0, 2.8);
  solid(street, 0, 27, 14, 11, 0, 9);

  // door anchors
  const pineappleDoorAnchor = new THREE.Object3D();
  pineappleDoorAnchor.position.set(0, 1.0, 3.4);
  sg.add(pineappleDoorAnchor);

  const krustyDoorAnchor = new THREE.Object3D();
  krustyDoorAnchor.position.set(0, 1.0, 20.7);
  sg.add(krustyDoorAnchor);

  addInteractable('squidward', street, squidward, { offsetY: 1.0, prompt: '和章鱼哥打招呼', radius: 2.4 });
  addInteractable('patrick', street, rock, { offsetY: 0.8, prompt: '敲敲派大星的石头', radius: 3.4 });
  addInteractable('krustyDoor', street, krustyDoorAnchor, { offsetY: 0, prompt: '进入蟹堡王', radius: 3.0 });
  addInteractable('pineappleDoor', street, pineappleDoorAnchor, { offsetY: 0, prompt: '回家', radius: 2.6 });

  street.ground = () => 0;

  /* ================================================================ */
  /*  KRUSTY KRAB                                                      */
  /* ================================================================ */

  const kg = krusty.group;

  const kfloor = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.4, 14.6), M.toon(0xd9aa72));
  kfloor.position.y = -0.2;
  kfloor.receiveShadow = true;
  kg.add(kfloor);

  wall(krusty, 0, -7.15, 18.6, 0.3, 4.0, 0, 0xc68f5c);
  wall(krusty, -9.15, 0, 0.3, 14.6, 4.0, 0, 0xc68f5c);
  wall(krusty, 9.15, 0, 0.3, 14.6, 4.0, 0, 0xc68f5c);
  wall(krusty, -4.9, 7.15, 8.8, 0.3, 4.0, 0, 0xc68f5c);
  wall(krusty, 4.9, 7.15, 8.8, 0.3, 4.0, 0, 0xc68f5c);
  solid(krusty, 0, 7.15, 1.6, 0.3, 0, 4.0);

  // door glow
  const kDoorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 2.6),
    new THREE.MeshBasicMaterial({ color: 0x9be3f5, transparent: true, opacity: 0.4 })
  );
  kDoorGlow.position.set(0, 1.3, 7.0);
  kg.add(kDoorGlow);

  // counter + krabs
  const register = Art.createRegister(M);
  place(kg, register, 0, 0, -1.2);
  solid(krusty, 0, -1.2, 4.5, 0.9, 0, 1.3);

  const mrkrabs = Art.createMrKrabs(M);
  place(kg, mrkrabs, 0.9, 0, -2.7, 0);

  // kitchen divider with a pass-through opening
  const dividerMat = M.toon(0xc68f5c);
  [[-6.25, 5.5], [6.25, 5.5]].forEach(([x, w]) => {
    const d = new THREE.Mesh(new THREE.BoxGeometry(w, 1.5, 0.4), dividerMat);
    d.position.set(x, 0.75, -3.6);
    d.castShadow = true;
    kg.add(d);
    solid(krusty, x, -3.6, w, 0.4, 0, 1.5);
  });

  const grill = Art.createGrill(M);
  place(kg, grill, 0, 0, -5.6);
  solid(krusty, 0, -5.6, 3.3, 1.6, 0, 1.0);

  // dining tables
  const tablePositions = [[-5, 2], [5, 2], [-5, 5], [5, 5]];
  tablePositions.forEach(([x, z]) => {
    const t = Art.createTable(M);
    place(kg, t, x, 0, z);
    solid(krusty, x, z, 1.7, 1.7, 0, 0.9);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.5, 10), M.toon(0x9c6b3f));
      stool.position.set(x + Math.cos(a) * 1.25, 0.25, z + Math.sin(a) * 1.25);
      stool.castShadow = true;
      kg.add(stool);
    }
  });

  // sacks / barrels decoration
  for (let i = 0; i < 3; i++) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 12), M.toon(0x8a5a33));
    barrel.position.set(-7.4 + i * 0.2, 0.6, -6.3 + i * 0.9);
    barrel.castShadow = true;
    kg.add(barrel);
  }

  const kLight = new THREE.PointLight(0xffdca8, 20, 22, 2);
  kLight.position.set(0, 3.4, 1);
  kg.add(kLight);

  const krustyBubbles = Art.createBubbles(M, 16, 14);
  krustyBubbles.position.y = 0.4;
  kg.add(krustyBubbles);

  addInteractable('mrkrabs', krusty, mrkrabs, { offsetY: 1.0, prompt: '和蟹老板说话', radius: 3.0 });
  addInteractable('grill', krusty, grill, { offsetY: 0.9, prompt: '开始煎蟹肉饼', radius: 2.6 });
  addInteractable('krustyExit', krusty, kDoorGlow, { offsetY: 1.0, prompt: '离开蟹堡王' });

  krusty.ground = () => 0;

  /* ================================================================ */

  return {
    root,
    areas,
    interactables,
    npcs: { gary, squidward, patrick, mrkrabs },
    props: { bed, wardrobe, rock, notes, pineapple, doorGlow, kDoorGlow },
    bubbles: [homeBubbles, streetBubbles, krustyBubbles],
    spawns: {
      home: { x: 0, z: 2.8, yaw: Math.PI },
      streetFromHome: { x: 0, z: 4.8, yaw: 0 },
      streetFromKrusty: { x: 0, z: 19.0, yaw: Math.PI },
      krusty: { x: 0, z: 2.2, yaw: Math.PI },
    },
  };
}

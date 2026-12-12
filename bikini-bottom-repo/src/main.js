import * as THREE from 'three';
import { createMaterials, createSpongeBob } from './art.js';
import { buildWorld } from './world.js';
import { Player } from './player.js';
import { UI } from './ui.js';

/* ------------------------------------------------------------------ */
/*  renderer / scene                                                   */
/* ------------------------------------------------------------------ */

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fe2f0);
scene.fog = new THREE.Fog(0xaee6f2, 50, 140);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 600);

const hemi = new THREE.HemisphereLight(0xd8f4ff, 0xa8895c, 0.62);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff2cc, 1.15);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -24;
sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24;
sun.shadow.camera.bottom = -24;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 90;
sun.shadow.bias = -0.0006;
scene.add(sun);
scene.add(sun.target);

/* ------------------------------------------------------------------ */
/*  world / player / ui                                                */
/* ------------------------------------------------------------------ */

const M = createMaterials();
const world = buildWorld(M);
scene.add(world.root);
world.root.updateMatrixWorld(true);

const playerMesh = createSpongeBob(M);
const player = new Player(playerMesh);
playerMesh.userData.kind = 'spongebob';
world.areas.home.group.add(playerMesh);
player.setSpawn(-2.4, 4.2, -Math.PI / 2);

const ui = new UI();

const QUESTS = [
  { id: 'wake', text: '从床上起来', target: 'bed', time: '07:00' },
  { id: 'gary', text: '跟小蜗说声早安', target: 'gary', time: '07:05' },
  { id: 'dress', text: '上二楼换衣服', target: 'wardrobe', time: '07:20' },
  { id: 'brush', text: '刷牙洗脸', target: 'sink', time: '07:35' },
  { id: 'squid', text: '出门和章鱼哥打招呼', target: 'squidward', time: '08:00' },
  { id: 'patrick', text: '和派大星打招呼', target: 'patrick', time: '08:10' },
  { id: 'goWork', text: '去蟹堡王上班', target: 'krustyDoor', time: '08:20' },
  { id: 'report', text: '向蟹老板报到', target: 'mrkrabs', time: '08:30' },
  { id: 'cook', text: '煎 6 个蟹肉饼', target: 'grill', time: '08:40' },
  { id: 'goHome', text: '下班回家', target: 'pineappleDoor', time: '17:00' },
  { id: 'sleep', text: '回到床上休息', target: 'bed', time: '21:00' },
];

const state = {
  started: false,
  area: 'home',
  questIndex: 0,
  time: '07:00',
  stats: { patties: 0, misses: 0, greeted: 0 },
  transitioning: false,
};

let currentInteractable = null;

/* camera state */
let camYaw = -Math.PI / 2 - Math.PI;
let camPitch = 0.26;
let camDist = 5.0;
let snapCamera = true;

/* animations */
let blanketT = 1;
let rockT = 0;
let rockOpening = false;

/* minigame */
const minigame = {
  active: false,
  marker: 0,
  dir: 1,
  speed: 0.75,
  hits: 0,
  misses: 0,
  need: 6,
  zoneHalf: 0.13,
};

/* ------------------------------------------------------------------ */
/*  helpers                                                            */
/* ------------------------------------------------------------------ */

function playerWorld(v) {
  const g = world.areas[state.area].group;
  return v.set(player.pos.x + g.position.x, player.pos.y, player.pos.z + g.position.z);
}

function findInteractable(id) {
  return world.interactables.find((i) => i.id === id) || null;
}

const QUEST_VERBS = {
  wake: '起床',
  sleep: '上床睡觉',
  gary: '跟小蜗说早安',
  dress: '换衣服',
  brush: '刷牙洗脸',
  squid: '打个招呼',
  patrick: '打个招呼',
  report: '向蟹老板报到',
  cook: '开始煎肉饼',
  goHome: '回家',
  goWork: '去上班',
};

function promptFor(it) {
  const q = QUESTS[state.questIndex];
  if (q && it.id === q.target && QUEST_VERBS[q.id]) return QUEST_VERBS[q.id];
  return it.prompt;
}

function say(lines) {
  ui.startDialogue(lines);
}

function advance(id) {
  const q = QUESTS[state.questIndex];
  if (!q || q.id !== id) return false;
  state.questIndex += 1;
  refreshQuest();
  return true;
}

function refreshQuest() {
  const q = QUESTS[state.questIndex];
  if (!q) return;
  state.time = q.time;
  ui.setClock(q.time);
  const next = QUESTS[state.questIndex + 1];
  ui.setQuest(q.text, state.questIndex, QUESTS.length, next ? next.text : '');
  applyTimeOfDay(q.time);
}

const TOD = {
  morning: { bg: 0x9fe2f0, fog: 0xaee6f2, sun: 0xfff4d6, sunI: 1.05, hemiI: 0.66 },
  day: { bg: 0x79cfe6, fog: 0x8fd8ea, sun: 0xfff2cc, sunI: 1.15, hemiI: 0.62 },
  evening: { bg: 0xf0a05e, fog: 0xf2b17a, sun: 0xffc98a, sunI: 0.9, hemiI: 0.5 },
  night: { bg: 0x25324f, fog: 0x2f3f5e, sun: 0x9fb4e0, sunI: 0.4, hemiI: 0.3 },
};
let todTarget = TOD.morning;
const todBg = new THREE.Color(0x9fe2f0);
const todFog = new THREE.Color(0xaee6f2);

function applyTimeOfDay(time) {
  const h = parseInt(time.slice(0, 2), 10);
  if (h < 9) todTarget = TOD.morning;
  else if (h < 16) todTarget = TOD.day;
  else if (h < 19) todTarget = TOD.evening;
  else todTarget = TOD.night;
}

/* ------------------------------------------------------------------ */
/*  camera                                                             */
/* ------------------------------------------------------------------ */

function hitsWall(colliders, x, y, z) {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.maxY - c.minY < 1.2) continue;
    if (y < c.minY || y > c.maxY) continue;
    if (x > c.minX - 0.12 && x < c.maxX + 0.12 && z > c.minZ - 0.12 && z < c.maxZ + 0.12) {
      return true;
    }
  }
  return false;
}

function updateCamera(dt) {
  const area = world.areas[state.area];
  const focus = playerWorld(new THREE.Vector3());
  focus.y += 1.25;

  const horiz = Math.cos(camPitch) * camDist;
  const offset = new THREE.Vector3(
    Math.sin(camYaw) * horiz,
    Math.sin(camPitch) * camDist,
    Math.cos(camYaw) * horiz
  );

  const offX = area.group.position.x;
  let best = 1;
  const steps = 26;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (hitsWall(area.colliders, focus.x + offset.x * t - offX, focus.y + offset.y * t, focus.z + offset.z * t)) {
      best = Math.max(0.28, (i - 1) / steps);
      break;
    }
  }
  offset.multiplyScalar(best);

  const desired = focus.clone().add(offset);
  desired.y = Math.max(desired.y, 0.6);

  if (snapCamera) {
    camera.position.copy(desired);
    snapCamera = false;
  } else {
    camera.position.lerp(desired, 1 - Math.exp(-10 * dt));
  }
  camera.lookAt(focus);
}

/* ------------------------------------------------------------------ */
/*  guidance / prompts                                                 */
/* ------------------------------------------------------------------ */

const marker = new THREE.Group();
{
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.6, 4),
    new THREE.MeshBasicMaterial({ color: 0xffd93d })
  );
  cone.rotation.x = Math.PI;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.05, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  marker.add(cone, ring);
  marker.visible = false;
  scene.add(marker);
}

function updateGuidance(t) {
  const q = QUESTS[state.questIndex];
  if (!q) {
    marker.visible = false;
    return;
  }
  const it = findInteractable(q.target);
  if (!it) {
    marker.visible = false;
    return;
  }

  const wp = it.obj.getWorldPosition(new THREE.Vector3()).add(it.offset);
  const sameArea = it.area === state.area;
  marker.visible = sameArea;
  if (sameArea) {
    marker.position.set(wp.x, wp.y + 2.5 + Math.sin(t * 2.6) * 0.12, wp.z);
    marker.rotation.y = t * 0.9;
  }

  if (!sameArea) {
    const label = it.area === 'street' ? '前往街道' : it.area === 'krusty' ? '前往蟹堡王' : '前往菠萝屋';
    ui.setCompass(null, 0, label);
    return;
  }

  const p = playerWorld(new THREE.Vector3());
  const dx = wp.x - p.x;
  const dz = wp.z - p.z;
  const dist = Math.hypot(dx, dz);
  const targetAngle = Math.atan2(dx, dz);
  const rel = camYaw + Math.PI - targetAngle;
  ui.setCompass(rel, dist, null);
}

const tmpVec = new THREE.Vector3();

function updateInteractable() {
  if (!state.started || state.transitioning || minigame.active || ui.dialogueActive) {
    currentInteractable = null;
    ui.setPrompt(null);
    return;
  }

  const p = playerWorld(tmpVec);
  p.y += 0.9;

  let best = null;
  let bestD = Infinity;

  for (let i = 0; i < world.interactables.length; i++) {
    const it = world.interactables[i];
    if (it.area !== state.area) continue;
    const op = it.obj.getWorldPosition(new THREE.Vector3()).add(it.offset);
    const d = p.distanceTo(op);
    if (d < it.radius && d < bestD) {
      bestD = d;
      best = it;
    }
  }

  const q = QUESTS[state.questIndex];
  if (q) {
    const t = findInteractable(q.target);
    if (t && t.area === state.area) {
      const op = t.obj.getWorldPosition(new THREE.Vector3()).add(t.offset);
      if (p.distanceTo(op) < t.radius + 0.6) best = t;
    }
  }

  currentInteractable = best;
  ui.setPrompt(best ? promptFor(best) : null);
}

/* ------------------------------------------------------------------ */
/*  area transitions                                                   */
/* ------------------------------------------------------------------ */

function enterArea(name, spawn) {
  if (state.transitioning) return;
  state.transitioning = true;

  ui.fade(() => {
    const from = world.areas[state.area];
    from.group.remove(playerMesh);

    state.area = name;
    const to = world.areas[name];
    to.group.add(playerMesh);

    Object.keys(world.areas).forEach((key) => {
      world.areas[key].group.visible = key === name;
    });

    player.setSpawn(spawn.x, spawn.z, spawn.yaw);
    player.pos.y = to.ground(spawn.x, spawn.z);
    camYaw = spawn.yaw - Math.PI;
    snapCamera = true;

    world.root.updateMatrixWorld(true);

    const q = QUESTS[state.questIndex];
    if (name === 'krusty' && q && q.id === 'goWork') advance('goWork');
    if (name === 'home' && q && q.id === 'goHome') advance('goHome');
  });

  window.setTimeout(() => {
    state.transitioning = false;
  }, 560);
}

/* ------------------------------------------------------------------ */
/*  minigame                                                           */
/* ------------------------------------------------------------------ */

function startMinigame() {
  minigame.active = true;
  minigame.marker = 0;
  minigame.dir = 1;
  minigame.speed = 0.8;
  minigame.hits = 0;
  minigame.misses = 0;
  ui.closeDialogue();
  ui.showMinigame();
  ui.setMinigame(0, minigame.zoneHalf, 0, minigame.need);
  ui.setPrompt(null);
}

function flip() {
  if (!minigame.active) return;
  const inZone = Math.abs(minigame.marker - 0.5) <= minigame.zoneHalf;

  if (inZone) {
    minigame.hits += 1;
    minigame.speed += 0.1;
    state.stats.patties += 1;
    ui.flashMinigame(true);
    if (minigame.hits >= minigame.need) {
      finishMinigame();
      return;
    }
  } else {
    minigame.misses += 1;
    state.stats.misses += 1;
    ui.flashMinigame(false);
  }
  ui.setMinigame(minigame.marker, minigame.zoneHalf, minigame.hits, minigame.need);
}

function finishMinigame() {
  minigame.active = false;
  ui.hideMinigame();
  advance('cook');
  say([
    { name: '海绵宝宝', text: '六个蟹肉饼，全部搞定！' },
    { name: '海绵宝宝', text: '下班啦——回家喽！' },
  ]);
}

/* ------------------------------------------------------------------ */
/*  interactions                                                       */
/* ------------------------------------------------------------------ */

function doInteract(it) {
  const q = QUESTS[state.questIndex];
  const qid = q ? q.id : '';

  switch (it.id) {
    case 'bed':
      if (qid === 'wake') {
        blanketT = 0;
        advance('wake');
        say([
          { name: '海绵宝宝', text: '啊——新的一天！今天也要元气满满！' },
          { name: '海绵宝宝', text: '先去跟小蜗说声早安吧。' },
        ]);
      } else if (qid === 'sleep') {
        endDay();
      } else {
        say([{ name: '海绵宝宝', text: '现在还不困，先把今天的事做完吧。' }]);
      }
      break;

    case 'gary':
      if (qid === 'gary') {
        advance('gary');
        say([
          { name: '海绵宝宝', text: '早安，小蜗！' },
          { name: '小蜗', text: '喵～' },
        ]);
      } else {
        say([{ name: '小蜗', text: '喵。' }]);
      }
      break;

    case 'wardrobe':
      if (qid === 'dress') {
        advance('dress');
        say([
          { name: '海绵宝宝', text: '换上工作服，今天也要帅气一点。' },
          { name: '海绵宝宝', text: '再去刷个牙。' },
        ]);
      } else {
        say([{ name: '海绵宝宝', text: '衣服已经很整齐啦。' }]);
      }
      break;

    case 'sink':
      if (qid === 'brush') {
        advance('brush');
        say([{ name: '海绵宝宝', text: '左刷刷，右刷刷……牙齿亮晶晶！' }]);
      } else {
        say([{ name: '海绵宝宝', text: '牙齿很干净。' }]);
      }
      break;

    case 'homeDoor':
      enterArea('street', world.spawns.streetFromHome);
      break;

    case 'pineappleDoor':
      enterArea('home', world.spawns.home);
      break;

    case 'tv':
      say([
        { name: '电视', text: '……今天比奇堡的天气：晴，海水很蓝。' },
        { name: '海绵宝宝', text: '嗯，是个上班的好天气。' },
      ]);
      break;

    case 'sofa':
      say([{ name: '海绵宝宝', text: '坐一小会儿……不行不行，要迟到了。' }]);
      break;

    case 'squidward':
      if (qid === 'squid') {
        state.stats.greeted += 1;
        advance('squid');
        say([
          { name: '章鱼哥', text: '……别吵，我在练单簧管。' },
          { name: '海绵宝宝', text: '早上好，章鱼哥！今天的曲子真好听！' },
          { name: '章鱼哥', text: '哼。' },
        ]);
      } else {
        say([{ name: '章鱼哥', text: '别烦我。' }]);
      }
      break;

    case 'patrick':
      if (qid === 'patrick') {
        state.stats.greeted += 1;
        openRock();
        advance('patrick');
        say([
          { name: '派大星', text: '海绵宝宝！你来得正好，我刚刚睡醒！' },
          { name: '海绵宝宝', text: '早上好，派大星！我去上班啦。' },
          { name: '派大星', text: '上班是什么？能吃吗？' },
        ]);
      } else {
        say([{ name: '派大星', text: '呼……呼……' }]);
      }
      break;

    case 'krustyDoor':
      enterArea('krusty', world.spawns.krusty);
      break;

    case 'krustyExit':
      enterArea('street', world.spawns.streetFromKrusty);
      break;

    case 'mrkrabs':
      if (qid === 'report') {
        advance('report');
        say([
          { name: '蟹老板', text: '总算来了！快去厨房，今天客人多得要命！' },
          { name: '海绵宝宝', text: '是，蟹老板！' },
        ]);
      } else {
        say([{ name: '蟹老板', text: '别偷懒，钱不会自己跳进收银机。' }]);
      }
      break;

    case 'grill':
      if (qid === 'cook') {
        startMinigame();
      } else {
        say([{ name: '海绵宝宝', text: '现在还不开火，先去忙别的吧。' }]);
      }
      break;

    default:
      break;
  }
}

function openRock() {
  if (rockOpening) return;
  rockOpening = true;
}

function endDay() {
  advance('sleep');
  player.keys.w = player.keys.a = player.keys.s = player.keys.d = false;
  window.setTimeout(() => {
    ui.fade(() => {
      ui.showEnd({
        steps: QUESTS.length,
        patties: state.stats.patties,
        misses: state.stats.misses,
        greeted: state.stats.greeted,
      });
    });
  }, 900);
}

/* ------------------------------------------------------------------ */
/*  input                                                              */
/* ------------------------------------------------------------------ */

window.addEventListener('keydown', (e) => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
    e.preventDefault();
  }

  if (e.code === 'KeyW') player.keys.w = true;
  if (e.code === 'KeyA') player.keys.a = true;
  if (e.code === 'KeyS') player.keys.s = true;
  if (e.code === 'KeyD') player.keys.d = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') player.keys.shift = true;

  if (e.repeat) return;

  if (e.code === 'KeyE') {
    if (!state.started || state.transitioning) return;
    if (ui.dialogueActive) {
      ui.advanceDialogue();
      return;
    }
    if (minigame.active) return;
    if (currentInteractable) doInteract(currentInteractable);
  }

  if (e.code === 'Space') {
    if (ui.dialogueActive) {
      ui.advanceDialogue();
      return;
    }
    if (minigame.active) flip();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyW') player.keys.w = false;
  if (e.code === 'KeyA') player.keys.a = false;
  if (e.code === 'KeyS') player.keys.s = false;
  if (e.code === 'KeyD') player.keys.d = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') player.keys.shift = false;
});

let dragging = false;
let lastX = 0;
let lastY = 0;

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {
    /* ignore */
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;
  camYaw -= dx * 0.005;
  camPitch = Math.max(-0.12, Math.min(1.05, camPitch + dy * 0.004));
});

const stopDrag = () => {
  dragging = false;
};
canvas.addEventListener('pointerup', stopDrag);
canvas.addEventListener('pointercancel', stopDrag);
canvas.addEventListener('pointerleave', stopDrag);

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    camDist = Math.max(3.2, Math.min(11, camDist + e.deltaY * 0.004));
  },
  { passive: false }
);

/* ------------------------------------------------------------------ */
/*  per-frame animation                                                */
/* ------------------------------------------------------------------ */

function updateMinigame(dt) {
  if (!minigame.active) return;
  minigame.marker += minigame.dir * minigame.speed * dt;
  if (minigame.marker >= 1) {
    minigame.marker = 1;
    minigame.dir = -1;
  } else if (minigame.marker <= 0) {
    minigame.marker = 0;
    minigame.dir = 1;
  }
  ui.setMinigame(minigame.marker, minigame.zoneHalf, minigame.hits, minigame.need);
}

function updateAnims(dt, t) {
  // blanket slides off
  if (blanketT < 1) {
    blanketT = Math.min(1, blanketT + dt * 0.85);
    const e = 1 - Math.pow(1 - blanketT, 3);
    const blanket = world.props.bed.userData.blanket;
    if (blanket) {
      blanket.position.x = e * 2.9;
      blanket.position.y = 0.82 - e * 0.58;
      blanket.rotation.z = -e * 1.15;
    }
  }

  // patrick's rock opens
  if (rockOpening && rockT < 1) {
    rockT = Math.min(1, rockT + dt * 0.9);
    const e = 1 - Math.pow(1 - rockT, 2.4);
    const lid = world.props.rock.userData.lid;
    if (lid) {
      lid.position.y = e * 2.6;
      lid.rotation.z = -e * 0.2;
    }
    if (rockT > 0.12 && world.npcs.patrick) world.npcs.patrick.visible = true;
  }

  // squidward
  const sq = world.npcs.squidward;
  if (sq) {
    sq.rotation.y = Math.PI / 2 + Math.sin(t * 0.9) * 0.07;
    const head = sq.userData.head;
    if (head) head.rotation.z = Math.sin(t * 1.8) * 0.035;
  }

  // music notes
  const notes = world.props.notes;
  if (notes) {
    notes.children.forEach((n, i) => {
      const tt = (t * 0.32 + n.userData.phase) % 1;
      n.position.y = tt * 1.7;
      n.position.x = Math.sin(tt * 7 + i) * 0.28;
      n.position.z = Math.cos(tt * 5 + i) * 0.2;
      const s = 1 - tt * 0.55;
      n.scale.setScalar(s);
      n.material.opacity = 0.85 * (1 - tt);
    });
  }

  // gary eye stalks
  const gary = world.npcs.gary;
  if (gary) {
    const sl = gary.userData.stalkL;
    const sr = gary.userData.stalkR;
    if (sl) sl.rotation.z = Math.sin(t * 1.5) * 0.12;
    if (sr) sr.rotation.z = Math.sin(t * 1.5 + 1.6) * 0.12;
  }

  // mr krabs claws
  const krabs = world.npcs.mrkrabs;
  if (krabs) {
    krabs.userData.clawL.rotation.z = -0.25 + Math.sin(t * 2.6) * 0.14;
    krabs.userData.clawR.rotation.z = 0.25 - Math.sin(t * 2.6 + 0.4) * 0.14;
  }

  // patrick idle
  const pat = world.npcs.patrick;
  if (pat && pat.visible) {
    pat.position.y = 0.15 + Math.abs(Math.sin(t * 1.6)) * 0.04;
  }

  // bubbles
  world.bubbles.forEach((group) => {
    group.userData.bubbles.forEach((b) => {
      b.position.y += b.userData.speed * dt;
      b.position.x = b.userData.baseX + Math.sin(t * 0.8 + b.userData.phase) * 0.18;
      if (b.position.y > 6) b.position.y = 0.2;
    });
  });
}

function updateTimeOfDay(dt) {
  const k = 1 - Math.exp(-1.6 * dt);
  todBg.setHex(todTarget.bg);
  todFog.setHex(todTarget.fog);
  if (scene.background && scene.background.isColor) scene.background.lerp(todBg, k);
  if (scene.fog) scene.fog.color.lerp(todFog, k);
  sun.intensity += (todTarget.sunI - sun.intensity) * k;
  hemi.intensity += (todTarget.hemiI - hemi.intensity) * k;
}

/* ------------------------------------------------------------------ */
/*  loop                                                               */
/* ------------------------------------------------------------------ */

let last = performance.now();
let elapsed = 0;
const sunOffset = new THREE.Vector3(12, 20, 9);

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  elapsed += dt;

  updateTimeOfDay(dt);

  if (state.started) {
    player.update(dt, camYaw, world.areas[state.area], !minigame.active && !state.transitioning);
    updateCamera(dt);
    updateGuidance(elapsed);
    updateInteractable();
    updateMinigame(dt);
  } else {
    player.update(dt, camYaw, world.areas[state.area], false);
    camera.position.set(world.areas.home.group.position.x + 9, 8.6, 9.5);
    camera.lookAt(world.areas.home.group.position.x, 1.6, 0);
  }

  updateAnims(dt, elapsed);

  const pw = playerWorld(tmpVec);
  sun.position.set(pw.x + sunOffset.x, pw.y + sunOffset.y, pw.z + sunOffset.z);
  sun.target.position.copy(pw);
  sun.target.updateMatrixWorld();

  ui.update(dt);
  renderer.render(scene, camera);
}

/* ------------------------------------------------------------------ */
/*  boot                                                               */
/* ------------------------------------------------------------------ */

document.getElementById('startBtn').addEventListener('click', () => {
  ui.hideTitle();
  state.started = true;
  snapCamera = true;
  refreshQuest();
  ui.setPrompt(null);
});

document.getElementById('restartBtn').addEventListener('click', () => {
  window.location.reload();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

ui.setClock('07:00');
window.__game = {
  state, player, world, ui, QUESTS, camera, scene,
  debug: {
    teleport(area, x, z, yaw = Math.PI) {
      const from = world.areas[state.area];
      from.group.remove(playerMesh);
      state.area = area;
      const to = world.areas[area];
      to.group.add(playerMesh);
      Object.keys(world.areas).forEach((k) => {
        world.areas[k].group.visible = k === area;
      });
      player.setSpawn(x, z, yaw);
      player.pos.y = to.ground(x, z);
      camYaw = yaw - Math.PI;
      camPitch = 0.2;
      snapCamera = true;
      world.root.updateMatrixWorld(true);
    },
    setCam(yaw, pitch = 0.2, dist = 6) {
      camYaw = yaw;
      camPitch = pitch;
      camDist = dist;
      snapCamera = true;
    },
    interact(id) {
      const it = findInteractable(id);
      if (it) doInteract(it);
    },
    advance,
  },
};
requestAnimationFrame(animate);

import { CITY_HALF, ROAD_LIMIT, CITADEL, CITADEL_SOLID_R, createWorld } from './world.js';
import { createBuildings, CITADEL_SPOT } from './buildings.js';
import { createCharacter } from './character.js';
import { createVehicles } from './vehicles.js';

const errBox = document.getElementById('errBox');
function showErr(msg) {
  if (!errBox) return;
  errBox.style.display = 'block';
  errBox.textContent = msg;
}
addEventListener('error', e => showErr('ERROR: ' + (e.message || e.filename)));
addEventListener('unhandledrejection', e => {
  const r = e.reason;
  showErr('PROMISE: ' + (r && r.message ? r.message : r));
});

if (!window.THREE) {
  showErr('Three.js failed to load');
  throw new Error('THREE missing');
}

const canvas = document.getElementById('gameCanvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7dd3fc);
scene.fog = new THREE.Fog(0x7dd3fc, 1600, 19000);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.5, 36000);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));

scene.add(new THREE.HemisphereLight(0xfef9c3, 0x334155, 1.3));
const dir = new THREE.DirectionalLight(0xffffff, 1.0);
dir.position.set(2600, 3800, 2200);
scene.add(dir);

const colliders = [];
function registerSolidBox(minX, maxX, minZ, maxZ) {
  colliders.push({ minX, maxX, minZ, maxZ });
}

const world = createWorld(scene, colliders, registerSolidBox);
const buildings = createBuildings(scene, registerSolidBox);

const player = createCharacter({
  THREE: window.THREE,
  x: 0,
  z: 28,
  groundY: 0.65,
  radius: 3.6,
  speed: 42
});
scene.add(player.mesh);

const vehicles = createVehicles(scene);

// 1) پاڵپشتی توندی لاکێشە (بینا و بەربەستەکان)
function resolveBoxCollision(pos, radius, box) {
  const cx = Math.max(box.minX, Math.min(pos.x, box.maxX));
  const cz = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
  let dx = pos.x - cx;
  let dz = pos.z - cz;
  let d2 = dx * dx + dz * dz;

  // ئەگەر بە تەواوی لە ناو لاکێشەکەدا بوو، لە نزیکترین لێوار پاڵی بدە
  if (d2 < 1e-8) {
    const penLeft = Math.abs(pos.x - box.minX);
    const penRight = Math.abs(box.maxX - pos.x);
    const penTop = Math.abs(pos.z - box.minZ);
    const penBot = Math.abs(box.maxZ - pos.z);
    const minPen = Math.min(penLeft, penRight, penTop, penBot);
    if (minPen === penLeft) pos.x = box.minX - radius;
    else if (minPen === penRight) pos.x = box.maxX + radius;
    else if (minPen === penTop) pos.z = box.minZ - radius;
    else pos.z = box.maxZ + radius;
    return;
  }

  if (d2 < radius * radius) {
    const d = Math.sqrt(d2);
    const push = (radius - d) / d;
    pos.x += dx * push;
    pos.z += dz * push;
  }
}

// 2) بەربەستی ناوەندیی قەڵای هەولێر (دیواری بازنەیی داخراو بێ دەروازە)
function enforceCitadelPerimeter(pos, radius) {
  const cx = (CITADEL_SPOT && CITADEL_SPOT.x) ?? CITADEL.x;
  const cz = (CITADEL_SPOT && CITADEL_SPOT.z) ?? CITADEL.z;
  const solidR = (CITADEL_SPOT && CITADEL_SPOT.solidR) ?? CITADEL_SOLID_R;

  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const dist = Math.hypot(dx, dz);
  const minDist = solidR + radius;

  if (dist < minDist) {
    const inv = dist > 1e-4 ? 1 / dist : 0;
    const nx = dist > 1e-4 ? dx * inv : 1;
    const nz = dist > 1e-4 ? dz * inv : 0;
    pos.x = cx + nx * minDist;
    pos.z = cz + nz * minDist;
  }
}

// 3) فەنکشنی سەرەکیی بەربەستی هەموو شتێک
export function enforceSolidWalls(pos, radius = 4) {
  const riverMargin = 460;
  const limit = CITY_HALF - (radius + riverMargin);
  pos.x = Math.max(-limit, Math.min(limit, pos.x));
  pos.z = Math.max(-limit, Math.min(limit, pos.z));

  enforceCitadelPerimeter(pos, radius);

  if (buildings && typeof buildings.enforceCitadelWall === 'function') {
    buildings.enforceCitadelWall(pos, radius);
  }

  for (let i = 0; i < colliders.length; i++) {
    resolveBoxCollision(pos, radius, colliders[i]);
  }

  // دووپاتکردنەوەی پشکنینی قەڵا دوای کۆلایدەرەکان تا هیچ شتێک لە دیوار نەڕوات
  enforceCitadelPerimeter(pos, radius);
}

// 4) پاراستنی جووڵەی خێرا بە دابەشکردن بۆ هەنگاوی بچووک (Anti-Tunneling)
function stepWithWalls(objPos, targetX, targetZ, radius, maxStep = 10) {
  const dx = targetX - objPos.x;
  const dz = targetZ - objPos.z;
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / maxStep));
  const sx = dx / steps;
  const sz = dz / steps;

  for (let i = 0; i < steps; i++) {
    objPos.x += sx;
    objPos.z += sz;
    enforceSolidWalls(objPos, radius);
  }
}

// جۆیستیک بۆ پیاسەکردن و وەرچەرخان لە ناو BMW
let joy = { x: 0, y: 0 }, joyId = null;
const joyZone = document.getElementById('joyZone');
const joyStick = document.getElementById('joyStick');
if (joyZone && joyStick) {
  joyZone.addEventListener('touchstart', e => { joyId = e.changedTouches[0].identifier; }, { passive: true });
  joyZone.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier !== joyId) continue;
      const r = joyZone.getBoundingClientRect();
      const dx = Math.max(-36, Math.min(36, t.clientX - (r.left + r.width / 2)));
      const dy = Math.max(-36, Math.min(36, t.clientY - (r.top + r.height / 2)));
      joyStick.style.transform = `translate(${dx}px,${dy}px)`;
      joy.x = dx / 36;
      joy.y = dy / 36;
    }
  }, { passive: true });
  const resetJoy = () => {
    joyId = null;
    joy.x = 0;
    joy.y = 0;
    joyStick.style.transform = 'translate(0,0)';
  };
  joyZone.addEventListener('touchend', resetJoy);
  joyZone.addEventListener('touchcancel', resetJoy);
}

// سووڕانەوەی کامێرا بە ڕاکێشانی پەنجە لەسەر شاشە
let camYaw = 0;
let lookId = null, lastLookX = 0;
canvas.addEventListener('touchstart', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyId) continue;
    lookId = t.identifier;
    lastLookX = t.clientX;
    break;
  }
}, { passive: true });
canvas.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier !== lookId) continue;
    const dx = t.clientX - lastLookX;
    lastLookX = t.clientX;
    camYaw -= dx * 0.008;
  }
}, { passive: true });
const clearLook = () => { lookId = null; };
canvas.addEventListener('touchend', clearLook);
canvas.addEventListener('touchcancel', clearLook);

// چوونە ناو BMW و دابەزین بە دڵنیابوونەوە لەوەی لە دیواردا نەبێت
vehicles.mountCarControls(() => {
  const entered = vehicles.toggleEnterCar(player.mesh);
  if (!entered) {
    enforceSolidWalls(vehicles.car.position, 9.2);
    const safeX = vehicles.car.position.x - Math.sin(vehicles.car.rotation.y) * 11;
    const safeZ = vehicles.car.position.z - Math.cos(vehicles.car.rotation.y) * 11;
    player.teleportSafe(safeX, safeZ, enforceSolidWalls);
  }
});

const hudPos = document.getElementById('hudPos');
let last = 0;

function loop(t) {
  requestAnimationFrame(loop);
  const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
  last = t;
  const elapsed = t / 1000;

  if (world && typeof world.updateWorld === 'function') {
    world.updateWorld(elapsed, dt);
  }
  if (buildings && typeof buildings.updateBuildings === 'function') {
    buildings.updateBuildings(elapsed, dt);
  }

  // پاشەکەوتکردنی شوێنی پێشووی BMW بۆ ڕێگری لە تێپەڕبوون بە خێرایی
  const prevCarX = vehicles.car.position.x;
  const prevCarZ = vehicles.car.position.z;

  vehicles.updateVehicles(dt, ROAD_LIMIT, enforceSolidWalls, joy, player.mesh, vis => {
    player.mesh.visible = vis;
  });

  // پاڵپشتی هەنگاو بۆ BMW، پاس، و شەمەندەفەر
  const targetCarX = vehicles.car.position.x;
  const targetCarZ = vehicles.car.position.z;
  vehicles.car.position.set(prevCarX, vehicles.car.position.y, prevCarZ);
  stepWithWalls(vehicles.car.position, targetCarX, targetCarZ, 9.2, 8);

  if (vehicles.bus) enforceSolidWalls(vehicles.bus.position, 14);
  if (vehicles.train) enforceSolidWalls(vehicles.train.position, 28);

  if (!vehicles.driveState.inCar) {
    const prevPX = player.mesh.position.x;
    const prevPZ = player.mesh.position.z;
    player.updateMovement(dt, joy, camYaw, enforceSolidWalls);
    const nextPX = player.mesh.position.x;
    const nextPZ = player.mesh.position.z;
    player.mesh.position.set(prevPX, player.mesh.position.y, prevPZ);
    stepWithWalls(player.mesh.position, nextPX, nextPZ, 3.8, 3);
  } else {
    player.mesh.position.copy(vehicles.car.position);
  }

  const focus = vehicles.driveState.inCar ? vehicles.car : player.mesh;
  const camDist = vehicles.driveState.inCar ? 48 : 36;
  const camHeight = vehicles.driveState.inCar ? 27 : 24;
  const cx = focus.position.x - Math.sin(camYaw) * camDist;
  const cz = focus.position.z + Math.cos(camYaw) * camDist;
  camera.position.set(cx, focus.position.y + camHeight, cz);
  camera.lookAt(focus.position.x, focus.position.y + 7, focus.position.z);

  if (hudPos) {
    hudPos.textContent = `📍 ${Math.round(focus.position.x)}, ${Math.round(focus.position.z)}`;
  }

  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

requestAnimationFrame(loop);

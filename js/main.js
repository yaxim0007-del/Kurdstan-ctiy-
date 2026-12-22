import { CITY_HALF, ROAD_LIMIT, CITADEL, CITADEL_SOLID_R, createWorld } from './world.js';
import { createBuildings } from './buildings.js';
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

function resolveBoxCollision(pos, radius, box) {
  const cx = Math.max(box.minX, Math.min(pos.x, box.maxX));
  const cz = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
  const dx = pos.x - cx, dz = pos.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 < radius * radius) {
    const d = Math.sqrt(d2) || 1e-4;
    pos.x += (dx / d) * (radius - d);
    pos.z += (dz / d) * (radius - d);
  }
}

export function enforceSolidWalls(pos, radius) {
  const limit = CITY_HALF - (radius + 460);
  pos.x = Math.max(-limit, Math.min(limit, pos.x));
  pos.z = Math.max(-limit, Math.min(limit, pos.z));

  const dx = pos.x - CITADEL.x, dz = pos.z - CITADEL.z;
  const dist = Math.hypot(dx, dz);
  const minDist = CITADEL_SOLID_R + radius;
  if (dist < minDist) {
    const d = dist || 1e-4;
    pos.x = CITADEL.x + (dx / d) * minDist;
    pos.z = CITADEL.z + (dz / d) * minDist;
  }

  for (let i = 0; i < colliders.length; i++) {
    resolveBoxCollision(pos, radius, colliders[i]);
  }

  if (buildings && typeof buildings.enforceCitadelWall === 'function') {
    buildings.enforceCitadelWall(pos, radius);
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

// سووڕانەوەی کامێرا بە ڕاکێشانی پەنجە لەسەر شاشە (لە دەرەوەی جۆیستیک)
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

// بەستنەوەی دوگمەی چوونە ناو BMW و دابەزین
vehicles.mountCarControls(() => {
  const entered = vehicles.toggleEnterCar(player.mesh);
  if (!entered) {
    player.teleportSafe(player.mesh.position.x, player.mesh.position.z, enforceSolidWalls);
    enforceSolidWalls(vehicles.car.position, 8.5);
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

  vehicles.updateVehicles(dt, ROAD_LIMIT, enforceSolidWalls, joy, player.mesh, vis => {
    player.mesh.visible = vis;
  });

  if (!vehicles.driveState.inCar) {
    player.updateMovement(dt, joy, camYaw, enforceSolidWalls);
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

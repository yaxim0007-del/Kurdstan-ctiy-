import { CITY_HALF, ROAD_LIMIT, CITADEL, CITADEL_SOLID_R, createWorld } from './world.js';
import { createBuildings } from './buildings.js';
import { createSuitCharacter } from './character.js';
import { createVehicles } from './vehicles.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.5, 22000);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas'), antialias: true });
renderer.setSize(innerWidth, innerHeight);

scene.add(new THREE.HemisphereLight(0xfef9c3, 0x334155, 1.3));
const dir = new THREE.DirectionalLight(0xffffff, 1.0);
dir.position.set(1900, 2900, 1700);
scene.add(dir);

const colliders = [];
function registerSolidBox(minX, maxX, minZ, maxZ) {
  colliders.push({ minX, maxX, minZ, maxZ });
}

createWorld(scene, colliders, registerSolidBox);
createBuildings(scene, registerSolidBox);

const player = createSuitCharacter();
player.position.set(0, 0.65, 28);
scene.add(player);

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
  const limit = CITY_HALF - (radius + 10);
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
}

let last = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
  last = t;

  vehicles.updateVehicles(dt, ROAD_LIMIT, enforceSolidWalls);
  enforceSolidWalls(player.position, 3.6);

  camera.position.set(player.position.x, player.position.y + 24, player.position.z + 34);
  camera.lookAt(player.position.x, player.position.y + 7, player.position.z);
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);

export const CITY_HALF = 5280;
export const ROAD_STEP = 440;
export const ROAD_W = 36;
export const ROAD_LIMIT = 4840;
export const CITADEL = { x: -880, z: 660, outerR: 880, roadInnerR: 775, roadOuterR: 880, wallR: 540, topR: 500, height: 38 };
export const CITADEL_SOLID_R = CITADEL.wallR + 145;
export const ISLAND = { x: -3300, z: 3100, r: 920 };

export function createWorld(scene, colliders, registerSolidBox) {
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(42000, 42000),
    new THREE.MeshLambertMaterial({ color: 0x0b4f6c })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -1.6;
  scene.add(ocean);

  const cityLand = new THREE.Mesh(
    new THREE.CylinderGeometry(CITY_HALF * 0.96, CITY_HALF * 1.02, 1.2, 64),
    new THREE.MeshLambertMaterial({ color: 0x2b3540 })
  );
  cityLand.position.y = -0.45;
  scene.add(cityLand);

  const citadelGroup = new THREE.Group();
  citadelGroup.position.set(CITADEL.x, 0, CITADEL.z);

  const mound = new THREE.Mesh(
    new THREE.CylinderGeometry(CITADEL.topR, CITADEL.wallR + 140, CITADEL.height, 56),
    new THREE.MeshLambertMaterial({ color: 0xb08252 })
  );
  mound.position.y = CITADEL.height / 2;
  citadelGroup.add(mound);

  const wallSegGeo = new THREE.BoxGeometry(72, 26, 30);
  const wallSegMat = new THREE.MeshLambertMaterial({ color: 0xc29564 });
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    const wx = Math.sin(ang) * CITADEL.topR;
    const wz = Math.cos(ang) * CITADEL.topR;
    const seg = new THREE.Mesh(wallSegGeo, wallSegMat);
    seg.position.set(wx, CITADEL.height + 12, wz);
    seg.rotation.y = ang;
    citadelGroup.add(seg);

    const bx = CITADEL.x + Math.sin(ang) * CITADEL_SOLID_R;
    const bz = CITADEL.z + Math.cos(ang) * CITADEL_SOLID_R;
    registerSolidBox(bx - 52, bx + 52, bz - 52, bz + 52);
  }
  scene.add(citadelGroup);

  return { colliders };
}

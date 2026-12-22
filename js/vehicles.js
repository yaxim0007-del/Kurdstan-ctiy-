export const CITY_HALF = 15840;      // 3x گەورەتر لە 5280
export const ROAD_STEP = 1320;
export const ROAD_W = 54;
export const ROAD_LIMIT = 14520;    // 3x گەورەتر لە 4840

export const CITADEL = {
  x: -880,
  z: 660,
  wallR: 540,
  topR: 500,
  height: 46
};
export const CITADEL_SOLID_R = CITADEL.wallR + 185;

export function createWorld(scene, colliders, registerSolidBox) {
  const T = window.THREE;
  const group = new T.Group();
  group.name = 'KurdistanWorld3X';

  // 1) زەویی سەرەکیی شار
  const groundMat = new T.MeshLambertMaterial({ color: 0x2a3440 });
  const ground = new T.Mesh(
    new T.CylinderGeometry(CITY_HALF, CITY_HALF * 1.02, 1.4, 56),
    groundMat
  );
  ground.position.y = -0.5;
  group.add(ground);

  // 2) ڕووباری دەوری شار (بێ لێککەوتن لەگەڵ ناوەڕاستی قەڵا)
  const riverMat = new T.MeshLambertMaterial({ color: 0x0284c7 });
  const riverRing = new T.Mesh(
    new T.RingGeometry(CITY_HALF - 420, CITY_HALF + 3200, 72),
    riverMat
  );
  riverRing.rotation.x = -Math.PI / 2;
  riverRing.position.y = -1.2;
  group.add(riverRing);

  // 3) کەنار دەریا (لم و شۆستەی کەنار) لە 4 لای شار
  const sandMat = new T.MeshLambertMaterial({ color: 0xe6cfa3 });
  const beachAngles = [0.35, 1.9, 3.55, 5.15];
  beachAngles.forEach(ang => {
    const beach = new T.Mesh(new T.BoxGeometry(2400, 1.8, 760), sandMat);
    const r = CITY_HALF - 260;
    beach.position.set(Math.sin(ang) * r, 0.25, Math.cos(ang) * r);
    beach.rotation.y = ang;
    group.add(beach);
  });

  // 4) شەقامە سەرەکییەکانی شار بە InstancedMesh
  const roadMat = new T.MeshLambertMaterial({ color: 0x1b222a });
  const stripeMat = new T.MeshBasicMaterial({ color: 0xfacc15 });
  const lines = [];
  for (let p = -ROAD_LIMIT; p <= ROAD_LIMIT; p += ROAD_STEP) lines.push(p);

  const dummy = new T.Object3D();
  const hRoads = new T.InstancedMesh(new T.BoxGeometry(ROAD_LIMIT * 2, 0.45, ROAD_W), roadMat, lines.length);
  const vRoads = new T.InstancedMesh(new T.BoxGeometry(ROAD_W, 0.45, ROAD_LIMIT * 2), roadMat, lines.length);
  const hLines = new T.InstancedMesh(new T.BoxGeometry(ROAD_LIMIT * 2, 0.12, 2.2), stripeMat, lines.length);
  const vLines = new T.InstancedMesh(new T.BoxGeometry(2.2, 0.12, ROAD_LIMIT * 2), stripeMat, lines.length);

  lines.forEach((p, i) => {
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(0, 0.22, p);
    dummy.updateMatrix();
    hRoads.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p, 0.22, 0);
    dummy.updateMatrix();
    vRoads.setMatrixAt(i, dummy.matrix);

    dummy.position.set(0, 0.48, p);
    dummy.updateMatrix();
    hLines.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p, 0.48, 0);
    dummy.updateMatrix();
    vLines.setMatrixAt(i, dummy.matrix);
  });
  group.add(hRoads, vRoads, hLines, vLines);

  // 5) پردی بەرز (دوو ڕێڕەوی بەرز بە ستوون)
  const bridgeDeckMat = new T.MeshLambertMaterial({ color: 0x334155 });
  const pillarMat = new T.MeshLambertMaterial({ color: 0x64748b });
  const railMat = new T.MeshLambertMaterial({ color: 0xe2e8f0 });

  function addElevatedBridge(x, z, rotY, length = 3400, height = 64) {
    const bg = new T.Group();
    bg.position.set(x, 0, z);
    bg.rotation.y = rotY;

    const deck = new T.Mesh(new T.BoxGeometry(length, 6, 48), bridgeDeckMat);
    deck.position.y = height;
    bg.add(deck);

    const railA = new T.Mesh(new T.BoxGeometry(length, 4.5, 2), railMat);
    railA.position.set(0, height + 5, 23);
    const railB = railA.clone();
    railB.position.z = -23;
    bg.add(railA, railB);

    const spanCount = 7;
    for (let i = 0; i < spanCount; i++) {
      const px = -length * 0.42 + (i / (spanCount - 1)) * (length * 0.84);
      const p1 = new T.Mesh(new T.BoxGeometry(16, height, 12), pillarMat);
      p1.position.set(px, height / 2, 16);
      const p2 = p1.clone();
      p2.position.z = -16;
      bg.add(p1, p2);
    }

    group.add(bg);
  }

  addElevatedBridge(2200, 0, 0, 4200, 66);
  addElevatedBridge(0, -2640, Math.PI / 2, 4200, 66);

  // 6) ترافیک لایتەکان لە چوارڕێیانە سەرەکییەکان
  const redOn = new T.MeshBasicMaterial({ color: 0xef4444 });
  const redOff = new T.MeshBasicMaterial({ color: 0x3b1515 });
  const greenOn = new T.MeshBasicMaterial({ color: 0x22c55e });
  const greenOff = new T.MeshBasicMaterial({ color: 0x123320 });
  const postMat = new T.MeshLambertMaterial({ color: 0x1e293b });

  const signalNodes = [
    { x: 1320, z: 1320 },
    { x: -1320, z: -1320 },
    { x: 2640, z: -1320 },
    { x: -2640, z: 1320 }
  ];
  const signals = signalNodes.map(n => {
    const sg = new T.Group();
    sg.position.set(n.x, 0, n.z);

    const pole = new T.Mesh(new T.CylinderGeometry(1.6, 2.2, 44, 10), postMat);
    pole.position.y = 22;
    const housing = new T.Mesh(new T.BoxGeometry(7, 16, 7), postMat);
    housing.position.y = 42;
    const redLamp = new T.Mesh(new T.SphereGeometry(2.3, 10, 10), redOff);
    redLamp.position.set(0, 46, 3.8);
    const greenLamp = new T.Mesh(new T.SphereGeometry(2.3, 10, 10), greenOff);
    greenLamp.position.set(0, 38, 3.8);

    sg.add(pole, housing, redLamp, greenLamp);
    group.add(sg);
    return { redLamp, greenLamp };
  });

  // 7) ترافیکی ئۆتۆمبێلی شار (وەستان لە سوور، ڕۆیشتن لە سەوز)
  const cityTraffic = [];
  const carColors = [0xef4444, 0xfacc15, 0x38bdf8, 0xa855f7, 0x22c55e, 0xf97316];
  for (let i = 0; i < 6; i++) {
    const laneZ = lines[(i * 3) % lines.length] || 0;
    const mesh = new T.Mesh(
      new T.BoxGeometry(i % 2 === 0 ? 28 : 14, i % 2 === 0 ? 8 : 5.5, 7.5),
      new T.MeshLambertMaterial({ color: carColors[i % carColors.length] })
    );
    const startX = -ROAD_LIMIT * 0.6 + i * 1600;
    mesh.position.set(startX, i % 2 === 0 ? 4.4 : 3.1, laneZ);
    group.add(mesh);
    cityTraffic.push({
      mesh,
      laneZ,
      dir: i % 2 === 0 ? 1 : -1,
      baseSpeed: i % 2 === 0 ? 95 : 145,
      curSpeed: 0
    });
  }

  // سنووری بەربەستی دەرەکی بۆ کۆلایدەرەکان
  if (typeof registerSolidBox === 'function') {
    const edge = CITY_HALF - 440;
    registerSolidBox(-edge - 80, -edge + 80, -edge, edge);
    registerSolidBox(edge - 80, edge + 80, -edge, edge);
    registerSolidBox(-edge, edge, -edge - 80, -edge + 80);
    registerSolidBox(-edge, edge, edge - 80, edge + 80);
  }

  scene.add(group);

  let signalState = 'GREEN';

  function updateWorld(elapsedSec, dt = 0.016) {
    const cycle = elapsedSec % 16;
    signalState = cycle < 10 ? 'GREEN' : 'RED';
    const isGreen = signalState === 'GREEN';

    signals.forEach(s => {
      s.greenLamp.material = isGreen ? greenOn : greenOff;
      s.redLamp.material = isGreen ? redOff : redOn;
    });

    cityTraffic.forEach(v => {
      const nearStopLine = !isGreen && Math.abs((v.mesh.position.x % 1320)) < 140;
      const target = nearStopLine ? 0 : v.baseSpeed;
      v.curSpeed += (target - v.curSpeed) * Math.min(1, dt * 4.2);

      v.mesh.position.x += v.dir * v.curSpeed * dt;
      if (v.mesh.position.x > ROAD_LIMIT - 500) v.mesh.position.x = -ROAD_LIMIT + 500;
      if (v.mesh.position.x < -ROAD_LIMIT + 500) v.mesh.position.x = ROAD_LIMIT - 500;
    });
  }

  return {
    group,
    getSignalState: () => signalState,
    updateWorld
  };
}

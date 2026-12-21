export const CITADEL_SPOT = {
  x: -880,
  z: 660,
  moundBottomR: 690,
  moundTopR: 500,
  wallR: 540,
  height: 46,
  solidR: 725,
  ringRoadInnerR: 760,
  ringRoadOuterR: 865
};

function createKurdistanFlagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // سوور، سپی، سەوز
  ctx.fillStyle = '#d92626';
  ctx.fillRect(0, 0, 512, 107);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 107, 512, 106);
  ctx.fillStyle = '#278a3c';
  ctx.fillRect(0, 213, 512, 107);

  // خۆری زێڕینی 21 تیشک
  const cx = 256;
  const cy = 160;
  ctx.fillStyle = '#facc15';
  const rays = 21;
  for (let i = 0; i < rays; i++) {
    const a1 = (i / rays) * Math.PI * 2;
    const a2 = a1 + Math.PI / rays;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a1) * 74, cy + Math.sin(a1) * 74);
    ctx.lineTo(cx + Math.cos(a2) * 34, cy + Math.sin(a2) * 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createBuildings(scene, registerSolidBox) {
  const T = window.THREE;
  const group = new T.Group();

  // 1) بینا و گەڕەکەکانی شار (شوقە، مارکێت، بزنس)
  const defs = [
    { name: 'شوقە', x: 180, z: 180, w: 66, h: 125, d: 66, color: 0x64748b },
    { name: 'مارکێت', x: -220, z: -220, w: 82, h: 28, d: 60, color: 0x0284c7 },
    { name: 'بزنس', x: 320, z: -260, w: 76, h: 102, d: 70, color: 0x334155 },
    { name: 'تەوەرەی کوردستان', x: 520, z: 220, w: 90, h: 140, d: 74, color: 0x475569 },
    { name: 'سەنتەری هەولێر', x: -460, z: -120, w: 84, h: 52, d: 72, color: 0x78716c }
  ];

  const sidewalkMat = new T.MeshLambertMaterial({ color: 0x94a3b8 });
  defs.forEach(b => {
    const curb = new T.Mesh(new T.BoxGeometry(b.w + 18, 1.4, b.d + 18), sidewalkMat);
    curb.position.set(b.x, 0.7, b.z);
    group.add(curb);

    const mesh = new T.Mesh(
      new T.BoxGeometry(b.w, b.h, b.d),
      new T.MeshLambertMaterial({ color: b.color })
    );
    mesh.position.set(b.x, b.h / 2 + 1.2, b.z);
    group.add(mesh);

    registerSolidBox(b.x - b.w / 2 - 4, b.x + b.w / 2 + 4, b.z - b.d / 2 - 4, b.z + b.d / 2 + 4);
  });

  // 2) قەڵای هەولێر لە شوێنی ئاوەکە + دیواری بازنەیی داخراو
  const citadel = new T.Group();
  citadel.position.set(CITADEL_SPOT.x, 0, CITADEL_SPOT.z);

  // داپۆشینی تەواوی ئاوەکە بە بنکەی بەردین
  const dryBase = new T.Mesh(
    new T.CylinderGeometry(CITADEL_SPOT.ringRoadOuterR + 120, CITADEL_SPOT.ringRoadOuterR + 160, 5.2, 56),
    new T.MeshLambertMaterial({ color: 0x6b5b4b })
  );
  dryBase.position.y = 1.9;
  citadel.add(dryBase);

  // شەقامی بازنەیی دەوری قەڵا + شۆستەی دەرەکی
  const outerSidewalk = new T.Mesh(
    new T.RingGeometry(CITADEL_SPOT.solidR - 8, CITADEL_SPOT.ringRoadInnerR, 64),
    new T.MeshLambertMaterial({ color: 0xa8a29e, side: T.DoubleSide })
  );
  outerSidewalk.rotation.x = -Math.PI / 2;
  outerSidewalk.position.y = 4.65;
  citadel.add(outerSidewalk);

  const ringRoad = new T.Mesh(
    new T.RingGeometry(CITADEL_SPOT.ringRoadInnerR, CITADEL_SPOT.ringRoadOuterR, 64),
    new T.MeshLambertMaterial({ color: 0x1f2937, side: T.DoubleSide })
  );
  ringRoad.rotation.x = -Math.PI / 2;
  ringRoad.position.y = 4.8;
  citadel.add(ringRoad);

  const laneLine = new T.Mesh(
    new T.RingGeometry(
      (CITADEL_SPOT.ringRoadInnerR + CITADEL_SPOT.ringRoadOuterR) / 2 - 1.4,
      (CITADEL_SPOT.ringRoadInnerR + CITADEL_SPOT.ringRoadOuterR) / 2 + 1.4,
      64
    ),
    new T.MeshBasicMaterial({ color: 0xfacc15, side: T.DoubleSide })
  );
  laneLine.rotation.x = -Math.PI / 2;
  laneLine.position.y = 4.92;
  citadel.add(laneLine);

  // گردی قەڵا و سەربان
  const mound = new T.Mesh(
    new T.CylinderGeometry(CITADEL_SPOT.moundTopR, CITADEL_SPOT.moundBottomR, CITADEL.height, 56),
    new T.MeshLambertMaterial({ color: 0xb08252 })
  );
  mound.position.y = CITADEL.height / 2 + 2;
  citadel.add(mound);

  const topDeck = new T.Mesh(
    new T.CylinderGeometry(CITADEL_SPOT.moundTopR, CITADEL_SPOT.moundTopR, 3.2, 56),
    new T.MeshLambertMaterial({ color: 0xd4a373 })
  );
  topDeck.position.y = CITADEL.height + 3.2;
  citadel.add(topDeck);

  // دیواری بازنەیی داخراوی بێ-دەروازە + تاوەرەکان + کۆلایدەر
  const wallSegs = 64;
  const wallGeo = new T.BoxGeometry(76, 30, 34);
  const wallMat = new T.MeshLambertMaterial({ color: 0xc29564 });
  const towerGeo = new T.CylinderGeometry(23, 28, 40, 12);
  const towerMat = new T.MeshLambertMaterial({ color: 0x9c6f44 });

  for (let i = 0; i < wallSegs; i++) {
    const ang = (i / wallSegs) * Math.PI * 2;
    const wx = Math.sin(ang) * CITADEL_SPOT.wallR;
    const wz = Math.cos(ang) * CITADEL_SPOT.wallR;

    const seg = new T.Mesh(wallGeo, wallMat);
    seg.position.set(wx, CITADEL.height + 15, wz);
    seg.rotation.y = ang;
    citadel.add(seg);

    if (i % 8 === 0) {
      const tower = new T.Mesh(towerGeo, towerMat);
      tower.position.set(wx, CITADEL.height + 20, wz);
      citadel.add(tower);
    }

    const bx = CITADEL_SPOT.x + Math.sin(ang) * CITADEL_SPOT.solidR;
    const bz = CITADEL_SPOT.z + Math.cos(ang) * CITADEL_SPOT.solidR;
    registerSolidBox(bx - 68, bx + 68, bz - 68, bz + 68);
  }

  // خانووە مێژووییەکانی ناو قەڵا
  const houseMat = new T.MeshLambertMaterial({ color: 0xcba172 });
  [
    [-160, -140, 120, 28, 90], [160, -120, 130, 32, 95],
    [-175, 135, 110, 24, 85], [165, 145, 125, 30, 90],
    [0, -220, 170, 36, 80]
  ].forEach(([hx, hz, hw, hh, hd]) => {
    const hMesh = new T.Mesh(new T.BoxGeometry(hw, hh, hd), houseMat);
    hMesh.position.set(hx, CITADEL.height + hh / 2 + 2, hz);
    citadel.add(hMesh);
  });

  // 3) حەودی بەرز لەسەر قەڵا + ئاڵای گەورەی کوردستان
  const baseY = CITADEL.height + 4.5;
  const plinth = new T.Mesh(
    new T.CylinderGeometry(38, 50, 20, 24),
    new T.MeshLambertMaterial({ color: 0x475569 })
  );
  plinth.position.y = baseY + 10;
  citadel.add(plinth);

  const poleHeight = 165;
  const pole = new T.Mesh(
    new T.CylinderGeometry(2.8, 4.0, poleHeight, 16),
    new T.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  pole.position.y = baseY + 20 + poleHeight / 2;
  citadel.add(pole);

  const flagW = 98;
  const flagH = 60;
  const flagGeo = new T.PlaneGeometry(flagW, flagH, 22, 10);
  const flagMat = new T.MeshBasicMaterial({ map: createKurdistanFlagTexture(), side: T.DoubleSide });
  const flagMesh = new T.Mesh(flagGeo, flagMat);
  flagMesh.position.set(flagW / 2 + 3, baseY + 20 + poleHeight - flagH / 2 - 4, 0);
  citadel.add(flagMesh);

  const basePosAttr = flagGeo.attributes.position;
  const basePositions = new Float32Array(basePosAttr.array);

  // 4) ترافیک لایت (سوور / سەوز) لە چوار خاڵی دەوری قەڵا
  const redOnMat = new T.MeshBasicMaterial({ color: 0xef4444 });
  const redOffMat = new T.MeshBasicMaterial({ color: 0x3f1d1d });
  const greenOnMat = new T.MeshBasicMaterial({ color: 0x22c55e });
  const greenOffMat = new T.MeshBasicMaterial({ color: 0x143322 });
  const poleMat = new T.MeshLambertMaterial({ color: 0x1e293b });

  const lights = [];
  const lightAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
  lightAngles.forEach((ang, idx) => {
    const r = CITADEL_SPOT.ringRoadOuterR + 12;
    const lg = new T.Group();
    lg.position.set(Math.sin(ang) * r, 5, Math.cos(ang) * r);
    lg.rotation.y = ang;

    const post = new T.Mesh(new T.CylinderGeometry(1.2, 1.6, 28, 10), poleMat);
    post.position.y = 14;
    const box = new T.Mesh(new T.BoxGeometry(5, 11, 5), poleMat);
    box.position.y = 26;
    const redLamp = new T.Mesh(new T.SphereGeometry(1.7, 10, 10), redOffMat);
    redLamp.position.set(0, 29, 2.6);
    const greenLamp = new T.Mesh(new T.SphereGeometry(1.7, 10, 10), greenOffMat);
    greenLamp.position.set(0, 23, 2.6);

    lg.add(post, box, redLamp, greenLamp);
    citadel.add(lg);
    lights.push({ idx, ang, redLamp, greenLamp });
  });

  // 5) ترافیکی ئۆتۆمبێل و پاس بە دەوری قەڵادا (وەستان لە سوور، ڕۆیشتن لە سەوز)
  const traffic = [];
  const trackR = (CITADEL_SPOT.ringRoadInnerR + CITADEL_SPOT.ringRoadOuterR) / 2;
  const specs = [
    { type: 'car', color: 0xef4444, angle: 0.2, speed: 0.22 },
    { type: 'bus', color: 0xfacc15, angle: 1.5, speed: 0.16 },
    { type: 'car', color: 0x3b82f6, angle: 2.8, speed: 0.24 },
    { type: 'bus', color: 0x10b981, angle: 4.1, speed: 0.17 },
    { type: 'car', color: 0xf97316, angle: 5.3, speed: 0.21 }
  ];

  specs.forEach(s => {
    const v = new T.Group();
    const isBus = s.type === 'bus';
    const body = new T.Mesh(
      new T.BoxGeometry(isBus ? 6.8 : 5.4, isBus ? 6.4 : 4.2, isBus ? 22 : 11),
      new T.MeshLambertMaterial({ color: s.color })
    );
    body.position.y = isBus ? 3.5 : 2.3;
    v.add(body);
    citadel.add(v);
    traffic.push({ mesh: v, angle: s.angle, baseSpeed: s.speed, curSpeed: 0, isBus });
  });

  group.add(citadel);
  scene.add(group);

  function enforceCitadelWall(pos, radius = 4) {
    const dx = pos.x - CITADEL_SPOT.x;
    const dz = pos.z - CITADEL_SPOT.z;
    const dist = Math.hypot(dx, dz);
    const minDist = CITADEL_SPOT.solidR + radius;
    if (dist < minDist) {
      const d = dist || 1e-4;
      pos.x = CITADEL_SPOT.x + (dx / d) * minDist;
      pos.z = CITADEL_SPOT.z + (dz / d) * minDist;
      return true;
    }
    return false;
  }

  let signalState = 'GREEN'; // 'GREEN' | 'RED'
  function updateBuildings(elapsedSec, dt = 0.016) {
    // شەکانەوەی ئاڵای کوردستان
    for (let i = 0; i < basePosAttr.count; i++) {
      const bx = basePositions[i * 3];
      const by = basePositions[i * 3 + 1];
      const wave = Math.sin(bx * 0.08 - elapsedSec * 4.5) * 6.5 * (bx / flagW);
      basePosAttr.setXYZ(i, bx, by, wave);
    }
    basePosAttr.needsUpdate = true;

    // گۆڕینی ترافیک لایت (هەر 8 چرکە سەوز، 6 چرکە سوور)
    const cycle = elapsedSec % 14;
    signalState = cycle < 8 ? 'GREEN' : 'RED';
    const isGreen = signalState === 'GREEN';
    lights.forEach(l => {
      l.greenLamp.material = isGreen ? greenOnMat : greenOffMat;
      l.redLamp.material = isGreen ? redOffMat : redOnMat;
    });

    // جووڵە و وەستانی ئۆتۆمبێل و پاسەکان
    traffic.forEach(v => {
      const shouldStop = !isGreen && v.angle % (Math.PI * 0.5) < 0.35;
      const targetSpeed = shouldStop ? 0 : v.baseSpeed;
      v.curSpeed += (targetSpeed - v.curSpeed) * Math.min(1, dt * 4.5);
      v.angle = (v.angle + v.curSpeed * dt) % (Math.PI * 2);

      v.mesh.position.set(Math.sin(v.angle) * trackR, 5.0, Math.cos(v.angle) * trackR);
      v.mesh.rotation.y = v.angle;
    });
  }

  return {
    group,
    citadel,
    flagMesh,
    getSignalState: () => signalState,
    enforceCitadelWall,
    updateBuildings
  };
}

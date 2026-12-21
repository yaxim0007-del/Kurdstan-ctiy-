export const CITADEL_SPOT = {
  x: -880,
  z: 660,
  moundBottomR: 680,
  moundTopR: 500,
  wallR: 540,
  height: 44,
  solidR: 720
};

function createKurdistanFlagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // سێ ڕەنگی ئاڵای کوردستان: سوور، سپی، سەوز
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
    const outerR = 72;
    const innerR = 34;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a1) * outerR, cy + Math.sin(a1) * outerR);
    ctx.lineTo(cx + Math.cos(a2) * innerR, cy + Math.sin(a2) * innerR);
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
  const group = new THREE.Group();

  // 1) بیناکانی شار (شوقە، مارکێت، بزنس)
  const defs = [
    { name: 'شوقە', x: 180, z: 180, w: 60, h: 120, d: 60, color: 0x64748b },
    { name: 'مارکێت', x: -220, z: -220, w: 75, h: 26, d: 55, color: 0x0284c7 },
    { name: 'بزنس', x: 320, z: -260, w: 70, h: 95, d: 65, color: 0x334155 }
  ];

  defs.forEach(b => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      new THREE.MeshLambertMaterial({ color: b.color })
    );
    mesh.position.set(b.x, b.h / 2, b.z);
    group.add(mesh);
    registerSolidBox(b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2);
  });

  // 2) قەڵای هەولێر لە شوێنی ئاوەکە
  const citadel = new THREE.Group();
  citadel.position.set(CITADEL_SPOT.x, 0, CITADEL_SPOT.z);

  // بنکەی وشک و بەردین بۆ داپۆشینی تەواوی ئاوەکە
  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(CITADEL_SPOT.solidR + 25, CITADEL_SPOT.solidR + 55, 4.5, 56),
    new THREE.MeshLambertMaterial({ color: 0x7c6855 })
  );
  basePlate.position.y = 1.6;
  citadel.add(basePlate);

  // گردی قەڵا
  const mound = new THREE.Mesh(
    new THREE.CylinderGeometry(CITADEL_SPOT.moundTopR, CITADEL_SPOT.moundBottomR, CITADEL.height, 56),
    new THREE.MeshLambertMaterial({ color: 0xb08252 })
  );
  mound.position.y = CITADEL.height / 2;
  citadel.add(mound);

  // سەربانی قەڵا
  const topDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(CITADEL_SPOT.moundTopR, CITADEL_SPOT.moundTopR, 3, 56),
    new THREE.MeshLambertMaterial({ color: 0xd4a373 })
  );
  topDeck.position.y = CITADEL.height + 1.2;
  citadel.add(topDeck);

  // دیواری بازنەیی داخراوی چواردەوری قەڵا + تاوەرەکان + کۆلایدەر
  const wallSegCount = 64;
  const wallGeo = new THREE.BoxGeometry(74, 28, 32);
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xc29564 });
  const towerGeo = new THREE.CylinderGeometry(22, 26, 38, 12);
  const towerMat = new THREE.MeshLambertMaterial({ color: 0x9c6f44 });

  for (let i = 0; i < wallSegCount; i++) {
    const ang = (i / wallSegCount) * Math.PI * 2;
    const wx = Math.sin(ang) * CITADEL_SPOT.wallR;
    const wz = Math.cos(ang) * CITADEL_SPOT.wallR;

    const seg = new THREE.Mesh(wallGeo, wallMat);
    seg.position.set(wx, CITADEL.height + 13, wz);
    seg.rotation.y = ang;
    citadel.add(seg);

    if (i % 8 === 0) {
      const tower = new THREE.Mesh(towerGeo, towerMat);
      tower.position.set(wx, CITADEL.height + 18, wz);
      citadel.add(tower);
    }

    // بەربەستی توند لە چواردەوری قەڵا (بێ دەروازە)
    const bx = CITADEL_SPOT.x + Math.sin(ang) * CITADEL_SPOT.solidR;
    const bz = CITADEL_SPOT.z + Math.cos(ang) * CITADEL_SPOT.solidR;
    registerSolidBox(bx - 64, bx + 64, bz - 64, bz + 64);
  }

  // خانووە مێژووییەکانی ناو قەڵا
  const houseMat = new THREE.MeshLambertMaterial({ color: 0xcba172 });
  [
    [-160, -140, 120, 28, 90], [160, -120, 130, 32, 95],
    [-175, 135, 110, 24, 85], [165, 145, 125, 30, 90],
    [0, -220, 170, 36, 80]
  ].forEach(([hx, hz, hw, hh, hd]) => {
    const hMesh = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), houseMat);
    hMesh.position.set(hx, CITADEL.height + hh / 2, hz);
    citadel.add(hMesh);
  });

  // 3) حەودی بەرز لەسەر قەڵا + ئاڵای گەورەی کوردستان
  const baseY = CITADEL.height + 2.5;
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(36, 46, 18, 24),
    new THREE.MeshLambertMaterial({ color: 0x475569 })
  );
  plinth.position.y = baseY + 9;
  citadel.add(plinth);

  const poleHeight = 155;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.8, poleHeight, 16),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  pole.position.y = baseY + 18 + poleHeight / 2;
  citadel.add(pole);

  const flagW = 92;
  const flagH = 56;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 24, 12);
  const flagTex = createKurdistanFlagTexture();
  const flagMat = new THREE.MeshBasicMaterial({
    map: flagTex,
    side: THREE.DoubleSide
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(flagW / 2 + 2, baseY + 18 + poleHeight - flagH / 2 - 4, 0);
  citadel.add(flagMesh);

  const basePosAttr = flagGeo.attributes.position;
  const basePositions = new Float32Array(basePosAttr.array);

  group.add(citadel);
  scene.add(group);

  // ڕێگریی ناوەندیی زیادە بۆ هەر قەوارەیەک کە بچێتە نزیک قەڵا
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

  function updateBuildings(elapsedSec) {
    for (let i = 0; i < basePosAttr.count; i++) {
      const bx = basePositions[i * 3];
      const by = basePositions[i * 3 + 1];
      const wave = Math.sin(bx * 0.08 - elapsedSec * 4.5) * 6.5 * (bx / flagW);
      basePosAttr.setXYZ(i, bx, by, wave);
    }
    basePosAttr.needsUpdate = true;
  }

  return { group, citadel, flagMesh, enforceCitadelWall, updateBuildings };
}

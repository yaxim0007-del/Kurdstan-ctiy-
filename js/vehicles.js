export function createVehicles(scene) {
  const train = new THREE.Mesh(
    new THREE.BoxGeometry(46, 8.8, 10),
    new THREE.MeshLambertMaterial({ color: 0x0284c7 })
  );
  train.position.set(0, 4.9, 1760);
  scene.add(train);

  // --- BMW M-style Special Car ---
  const car = new THREE.Group();
  const paintMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });

  // Lower chassis & sculpted hood/rear
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.2, 5.8), paintMat);
  lowerBody.position.set(0, 1.85, 0);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 5.4), paintMat);
  hood.position.set(4.0, 2.85, 0);
  hood.rotation.z = -0.14;

  // Coupe cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.95, 4.7), glassMat);
  cabin.position.set(-0.5, 3.85, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 4.5), paintMat);
  roof.position.set(-0.7, 4.88, 0);

  // Twin kidney grille + front bumper splitter
  const grilleL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.85, 1.25), trimMat);
  grilleL.position.set(5.82, 2.15, -0.78);
  const grilleR = grilleL.clone();
  grilleR.position.z = 0.78;
  const grilleFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.95, 1.38), chromeMat);
  grilleFrameL.position.set(5.79, 2.15, -0.78);
  const grilleFrameR = grilleFrameL.clone();
  grilleFrameR.position.z = 0.78;

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 5.95), trimMat);
  splitter.position.set(5.45, 0.92, 0);

  // Headlights (white/yellow LED) & Taillights (red)
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const headL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 1.25), headMat);
  headL.position.set(5.75, 2.25, -2.05);
  const headR = headL.clone();
  headR.position.z = 2.05;

  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.55, 1.45), tailMat);
  tailL.position.set(-5.75, 2.35, -1.95);
  const tailR = tailL.clone();
  tailR.position.z = 1.95;

  // Trunk lip spoiler
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 5.2), trimMat);
  spoiler.position.set(-5.45, 3.05, 0);
  spoiler.rotation.z = 0.35;

  // Wheels + rims
  const tireGeo = new THREE.CylinderGeometry(1.22, 1.22, 0.95, 16);
  tireGeo.rotateX(Math.PI / 2);
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const rimGeo = new THREE.CylinderGeometry(0.72, 0.72, 1.02, 10);
  rimGeo.rotateX(Math.PI / 2);

  const wheels = [
    [3.65, 1.22, -2.85], [3.65, 1.22, 2.85],
    [-3.65, 1.22, -2.85], [-3.65, 1.22, 2.85]
  ].map(([wx, wy, wz]) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    wg.add(tire, rim);
    wg.position.set(wx, wy, wz);
    car.add(wg);
    return wg;
  });

  car.add(
    lowerBody, hood, cabin, roof,
    grilleFrameL, grilleFrameR, grilleL, grilleR, splitter,
    headL, headR, tailL, tailR, spoiler
  );
  car.position.set(120, 0.65, 440);
  scene.add(car);

  const bus = new THREE.Mesh(
    new THREE.BoxGeometry(22, 6.2, 6.8),
    new THREE.MeshLambertMaterial({ color: 0xfacc15 })
  );
  bus.position.set(-220, 3.6, 440);
  scene.add(bus);

  const plane = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 26, 12),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  body.rotation.z = Math.PI / 2;
  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.5, 32),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  plane.add(body, wing);
  plane.position.set(0, 180, -800);
  scene.add(plane);

  const driveState = {
    inCar: false,
    gear: 'D', // 'D' | 'N' | 'R'
    speed: 0,
    uiRoot: null,
    enterBtn: null
  };

  function mountCarControls(onToggleEnter) {
    if (driveState.uiRoot) return;

    const enterBtn = document.createElement('button');
    enterBtn.textContent = '🚗 چوونە ناو BMW';
    enterBtn.style.cssText =
      'position:fixed;right:16px;bottom:146px;z-index:35;display:none;' +
      'padding:10px 14px;border:0;border-radius:12px;font-weight:900;' +
      'background:#15803d;color:#fff;box-shadow:0 6px 16px rgba(0,0,0,0.45);';
    enterBtn.onclick = () => onToggleEnter();
    document.body.appendChild(enterBtn);
    driveState.enterBtn = enterBtn;

    const panel = document.createElement('div');
    panel.style.cssText =
      'position:fixed;right:14px;bottom:20px;z-index:35;display:none;' +
      'flex-direction:column;gap:8px;align-items:flex-end;user-select:none;';

    const gearRow = document.createElement('div');
    gearRow.style.cssText = 'display:flex;gap:6px;';
    const gearBtns = {};
    ['D', 'N', 'R'].forEach(g => {
      const b = document.createElement('button');
      b.textContent = g;
      b.style.cssText =
        'width:38px;height:38px;border-radius:10px;border:1px solid rgba(255,255,255,0.25);' +
        'background:rgba(15,23,42,0.9);color:#fff;font-weight:900;font-size:13px;';
      b.onclick = () => {
        driveState.gear = g;
        Object.entries(gearBtns).forEach(([k, btn]) => {
          btn.style.background = k === g ? '#facc15' : 'rgba(15,23,42,0.9)';
          btn.style.color = k === g ? '#0f172a' : '#fff';
        });
      };
      gearBtns[g] = b;
      gearRow.appendChild(b);
    });
    gearBtns.D.style.background = '#facc15';
    gearBtns.D.style.color = '#0f172a';

    const pedalRow = document.createElement('div');
    pedalRow.style.cssText = 'display:flex;gap:8px;';

    const brakeBtn = document.createElement('button');
    brakeBtn.textContent = '🛑 برێک';
    brakeBtn.style.cssText =
      'padding:12px 14px;border:0;border-radius:12px;font-weight:900;' +
      'background:#dc2626;color:#fff;touch-action:none;';

    const gasBtn = document.createElement('button');
    gasBtn.textContent = '⚡ گاز';
    gasBtn.style.cssText =
      'padding:12px 16px;border:0;border-radius:12px;font-weight:900;' +
      'background:#22c55e;color:#052e16;touch-action:none;';

    const exitBtn = document.createElement('button');
    exitBtn.textContent = '🚶 دابەزین';
    exitBtn.style.cssText =
      'padding:9px 12px;border:0;border-radius:12px;font-weight:900;' +
      'background:#0f172a;color:#fde047;border:1px solid #facc15;';
    exitBtn.onclick = () => onToggleEnter();

    let gasHeld = false, brakeHeld = false;
    const bindHold = (el, setter) => {
      el.addEventListener('touchstart', e => { e.preventDefault(); setter(true); }, { passive: false });
      el.addEventListener('touchend', () => setter(false));
      el.addEventListener('touchcancel', () => setter(false));
      el.addEventListener('mousedown', () => setter(true));
      addEventListener('mouseup', () => setter(false));
    };
    bindHold(gasBtn, v => { gasHeld = v; });
    bindHold(brakeBtn, v => { brakeHeld = v; });

    pedalRow.append(brakeBtn, gasBtn);
    panel.append(exitBtn, gearRow, pedalRow);
    document.body.appendChild(panel);

    driveState.uiRoot = panel;
    driveState._readPedals = () => ({ gasHeld, brakeHeld });
  }

  function syncCarUI(playerPos) {
    if (!driveState.uiRoot || !driveState.enterBtn) return;
    const nearCar = Math.hypot(playerPos.x - car.position.x, playerPos.z - car.position.z) < 22;
    driveState.enterBtn.style.display = (!driveState.inCar && nearCar) ? 'block' : 'none';
    driveState.uiRoot.style.display = driveState.inCar ? 'flex' : 'none';
  }

  function updateVehicles(dt, roadLimit, enforceSolidWalls, joyInput, player, onPlayerVisibility) {
    train.position.x += 240 * dt;
    if (train.position.x > roadLimit + 120) train.position.x = -roadLimit - 120;
    enforceSolidWalls(train.position, 26);

    bus.position.x += 55 * dt;
    if (bus.position.x > roadLimit) bus.position.x = -roadLimit;
    enforceSolidWalls(bus.position, 12);

    plane.position.x += 190 * dt;
    if (plane.position.x > 4800) plane.position.x = -4800;

    if (driveState.inCar) {
      const { gasHeld, brakeHeld } = driveState._readPedals ? driveState._readPedals() : { gasHeld: false, brakeHeld: false };
      const dir = driveState.gear === 'D' ? 1 : (driveState.gear === 'R' ? -1 : 0);

      if (brakeHeld) {
        driveState.speed *= Math.pow(0.08, dt);
      } else if (gasHeld && dir !== 0) {
        const target = dir * (driveState.gear === 'D' ? 145 : 50);
        driveState.speed += (target - driveState.speed) * Math.min(1, dt * 3.8);
      } else {
        driveState.speed *= Math.pow(0.45, dt);
      }

      const steerMag = Math.abs(joyInput?.x || 0) > 0.1 ? (joyInput.x * (dir >= 0 ? 1 : -1)) : 0;
      if (Math.abs(driveState.speed) > 2) {
        car.rotation.y -= steerMag * 2.0 * dt;
      }

      car.position.x += Math.cos(car.rotation.y) * driveState.speed * dt;
      car.position.z -= Math.sin(car.rotation.y) * driveState.speed * dt;
      enforceSolidWalls(car.position, 8.5);

      wheels.forEach(w => { w.rotation.z -= driveState.speed * dt * 0.25; });
      player.position.copy(car.position);
      if (onPlayerVisibility) onPlayerVisibility(false);
    } else {
      driveState.speed *= Math.pow(0.2, dt);
      enforceSolidWalls(car.position, 8.5);
      if (onPlayerVisibility) onPlayerVisibility(true);
    }

    syncCarUI(player.position);
  }

  function toggleEnterCar(player) {
    if (!driveState.inCar) {
      driveState.inCar = true;
      player.visible = false;
      return true;
    }
    driveState.inCar = false;
    driveState.speed = 0;
    const exitX = car.position.x - Math.sin(car.rotation.y) * 9;
    const exitZ = car.position.z - Math.cos(car.rotation.y) * 9;
    player.position.set(exitX, 0.65, exitZ);
    player.visible = true;
    return false;
  }

  return {
    train, car, bus, plane,
    driveState, mountCarControls, toggleEnterCar, updateVehicles
  };
}

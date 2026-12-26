(function(){
  var canvas = document.getElementById('gameCanvas');
  var mmCanvas = document.getElementById('mm');
  var mmCtx = mmCanvas ? mmCanvas.getContext('2d') : null;
  var telemEl = document.getElementById('telemHud');
  var warnEl = document.getElementById('fltWarn');

  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.Fog(0x0b1220, 1200, 11000);

  var camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1.5, 16000);
  camera.position.set(0, 65, 180);

  var hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.9);
  var dirLight = new THREE.DirectionalLight(0xfffbeb, 1.2);
  dirLight.position.set(800, 1600, 900);
  scene.add(hemiLight, dirLight);

  var ctx = {
    mode: 'walk',
    isNight: false,
    _inAirport: false,
    _camState: { lastMode: 'walk', pos: camera.position.clone(), look: new THREE.Vector3(), initialized: false },
    _carState: { speed: 0, steer: 0, maxSpeed: 165, maxReverse: 55, accel: 125, brake: 190, drag: 3.4 },
    _planeState: { speed: 115, minSpeed: 55, maxSpeed: 285, pitch: 0, roll: 0, yawRate: 0 }
  };
  window.__erbilCtx = ctx;

  function resetLightCaches(){
    ctx._megaTowerLights = null;
    ctx._facilityLights = null;
    ctx._parkLights = null;
    ctx._autoMarketLights = null;
    ctx._ringHighwayLights = null;
    ctx._airportLights = null;
    ctx._inAirport = false;
  }

  function buildScene(){
    while(scene.children.length > 0){
      var ch = scene.children[0];
      scene.remove(ch);
      if(ch !== hemiLight && ch !== dirLight && window.ErbilWorld){
        window.ErbilWorld.disposeObjectTree(ch);
      }
    }
    scene.add(hemiLight, dirLight);
    resetLightCaches();

    window.ErbilWorld.buildErbilWorld(ctx, scene);
    scene.add(window.ErbilEntities.createPlayerRig(ctx));
    scene.add(window.ErbilEntities.createPlayerCar(ctx));
    scene.add(window.ErbilEntities.createPlayerPlane(ctx));

    ctx.pl.position.set(0, 1, 240);
    ctx.playerCar.position.set(40, 1, 240);
    ctx.plane.position.set(2200, 260, -1400);
  }

  buildScene();

  var keys = {};
  window.addEventListener('keydown', function(e){ keys[e.code] = true; });
  window.addEventListener('keyup', function(e){ keys[e.code] = false; });

  document.querySelectorAll('.hud-btn[data-mode]').forEach(function(btn){
    btn.addEventListener('click', function(){
      ctx.mode = btn.getAttribute('data-mode');
      document.querySelectorAll('.hud-btn[data-mode]').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      if(ctx.mode === 'car') ctx._carState.speed = Math.min(ctx._carState.speed, 90);
    });
  });

  document.getElementById('btnNight').addEventListener('click', function(){
    ctx.isNight = !ctx.isNight;
    scene.background.setHex(ctx.isNight ? 0x050811 : 0x60a5fa);
    scene.fog.color.copy(scene.background);
    hemiLight.intensity = ctx.isNight ? 0.25 : 0.95;
    dirLight.intensity = ctx.isNight ? 0.18 : 1.25;
  });

  document.getElementById('btnAudit').addEventListener('click', function(){
    if(typeof window.auditErbilMap === 'function') window.auditErbilMap();
  });

  document.getElementById('btnReset').addEventListener('click', buildScene);

  function isOnRingHighway(x, z){
    var hb = ctx.ringHighwayBounds;
    if(!hb) return false;
    return Math.abs(Math.hypot(x - hb.cx, z - hb.cz) - hb.radius) <= hb.halfWidth + 12;
  }

  function getParkGroundY(x, z, fallback){
    var pbs = ctx.parkBounds || [];
    for(var i = 0; i < pbs.length; i++){
      var p = pbs[i];
      if(Math.abs(x - p.x) <= p.halfW && Math.abs(z - p.z) <= p.halfD) return p.topY || 1.4;
    }
    return fallback || 0;
  }

  function enforceAirportGateAccess(entity, radius){
    var ab = ctx.airportBounds, gate = ctx.airportGate;
    if(!entity || !ab || !ab.requireGate || !gate) return;

    var dx = entity.position.x - ab.x, dz = entity.position.z - ab.z;
    var ang = ab.angle || 0;
    var cosA = Math.cos(-ang), sinA = Math.sin(-ang);
    var lx = dx * cosA - dz * sinA, lz = dx * sinA + dz * cosA;
    var pad = radius || 8;

    var inGateLane = Math.abs(lx - gate.localX) <= gate.halfW - pad * 0.5 &&
                     Math.abs(lz - gate.localZ) <= gate.entryDepth;
    if(inGateLane){ ctx._inAirport = (lz < gate.localZ); return; }

    var cosF = Math.cos(ang), sinF = Math.sin(ang);
    if(ctx._inAirport){
      var clX = Math.max(-ab.halfW + pad, Math.min(ab.halfW - pad, lx));
      var clZ = Math.max(-ab.halfD + pad, Math.min(ab.halfD - pad, lz));
      if(clX !== lx || clZ !== lz){
        entity.position.x = ab.x + (clX * cosF - clZ * sinF);
        entity.position.z = ab.z + (clX * sinF + clZ * cosF);
      }
      return;
    }

    var inside = Math.abs(lx) <= ab.halfW - pad && Math.abs(lz) <= ab.halfD - pad;
    if(inside){
      var outLx = lx, outLz = lz, push = pad + 12;
      var pF = Math.abs(ab.halfD - lz), pB = Math.abs(lz + ab.halfD), pL = Math.abs(lx + ab.halfW), pR = Math.abs(ab.halfW - lx);
      var minP = Math.min(pF, pB, pL, pR);
      if(minP === pF) outLz = ab.halfD + push;
      else if(minP === pB) outLz = -ab.halfD - push;
      else if(minP === pL) outLx = -ab.halfW - push;
      else outLx = ab.halfW + push;
      entity.position.x = ab.x + (outLx * cosF - outLz * sinF);
      entity.position.z = ab.z + (outLx * sinF + outLz * cosF);
    }
  }

  function syncModeCameraReset(mode){
    var cs = ctx._camState;
    if(cs.lastMode === mode && cs.initialized) return;
    cs.lastMode = mode; cs.initialized = true;
    if(ctx.headGroup) ctx.headGroup.rotation.set(0, 0, 0);
    if(ctx.tailL) ctx.tailL.rotation.set(0, 0, 0);
    if(ctx.tailR) ctx.tailR.rotation.set(0, 0, 0);
    var fov = mode === 'plane' ? 74 : (mode === 'car' ? 66 : 60);
    if(Math.abs(camera.fov - fov) > 0.1){ camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  function stepWalk(dt, nowSec){
    syncModeCameraReset('walk');
    var spd = (keys['ShiftLeft'] ? 42 : 22);
    var mx = ((keys['KeyD'] || keys['ArrowRight']) ? 1 : 0) - ((keys['KeyA'] || keys['ArrowLeft']) ? 1 : 0);
    var mz = ((keys['KeyS'] || keys['ArrowDown']) ? 1 : 0) - ((keys['KeyW'] || keys['ArrowUp']) ? 1 : 0);
    var moving = !!(mx || mz);
    if(moving){
      var ang = Math.atan2(mx, mz);
      ctx.pl.rotation.y = ang;
      ctx.pl.position.x += Math.sin(ang) * spd * dt;
      ctx.pl.position.z += Math.cos(ang) * spd * dt;
    }
    if(ctx.limbs){
      var swing = moving ? Math.sin(nowSec * 10) * 0.65 : 0;
      ctx.limbs.LL.rotation.x = swing; ctx.limbs.RL.rotation.x = -swing;
      ctx.limbs.LA.rotation.x = -swing * 0.7; ctx.limbs.RA.rotation.x = swing * 0.7;
    }
    var gy = getParkGroundY(ctx.pl.position.x, ctx.pl.position.z, 0);
    ctx.pl.position.y += (gy - ctx.pl.position.y) * Math.min(1, dt * 14);
    enforceAirportGateAccess(ctx.pl, 6);

    var cs = ctx._camState;
    cs.pos.lerp(new THREE.Vector3(ctx.pl.position.x, ctx.pl.position.y + 26, ctx.pl.position.z + 56), Math.min(1, dt * 8));
    cs.look.lerp(new THREE.Vector3(ctx.pl.position.x, ctx.pl.position.y + 4, ctx.pl.position.z), Math.min(1, dt * 10));
    camera.position.copy(cs.pos); camera.lookAt(cs.look);
    if(warnEl) warnEl.style.display = 'none';
  }

  function stepCar(dt){
    syncModeCameraReset('car');
    var s = ctx._carState, car = ctx.playerCar;
    var onHw = isOnRingHighway(car.position.x, car.position.z);
    var topSpd = onHw ? s.maxSpeed * 1.35 : s.maxSpeed;
    var thr = (keys['KeyW'] || keys['ArrowUp']) ? 1 : 0;
    var rev = (keys['KeyS'] || keys['ArrowDown']) ? 1 : 0;
    var turn = ((keys['KeyA'] || keys['ArrowLeft']) ? 1 : 0) - ((keys['KeyD'] || keys['ArrowRight']) ? 1 : 0);

    if(thr) s.speed += s.accel * (onHw ? 1.2 : 1.0) * dt;
    else if(rev) s.speed -= (s.speed > 2 ? s.brake : s.accel * 0.75) * dt;
    else s.speed -= s.speed * Math.min(1, s.drag * dt);
    if(keys['Space']) s.speed -= s.speed * Math.min(1, 9 * dt);
    s.speed = THREE.MathUtils.clamp(s.speed, -s.maxReverse, topSpd);

    var factor = THREE.MathUtils.clamp(Math.abs(s.speed) / 38, 0.15, 1) * (s.speed >= -0.5 ? 1 : -1);
    s.steer += (turn * 2.15 * factor - s.steer) * Math.min(1, dt * 11);
    car.rotation.y += s.steer * dt;
    car.position.x += Math.sin(car.rotation.y) * s.speed * dt;
    car.position.z += Math.cos(car.rotation.y) * s.speed * dt;

    (ctx.wheels || []).forEach(function(w){ if(w) w.rotation.x += s.speed * dt * 0.42; });
    var gy = getParkGroundY(car.position.x, car.position.z, 0);
    car.position.y += (gy - car.position.y) * Math.min(1, dt * 14);
    enforceAirportGateAccess(car, 16);

    var cs = ctx._camState, yaw = car.rotation.y;
    cs.pos.lerp(new THREE.Vector3(car.position.x - Math.sin(yaw) * 34, car.position.y + 13.5, car.position.z - Math.cos(yaw) * 34), Math.min(1, dt * 8.5));
    cs.look.lerp(new THREE.Vector3(car.position.x + Math.sin(yaw) * 28, car.position.y + 5.2, car.position.z + Math.cos(yaw) * 28), Math.min(1, dt * 8.5));
    camera.position.copy(cs.pos); camera.lookAt(cs.look);
    if(warnEl) warnEl.style.display = 'none';
  }

  function stepPlane(dt){
    syncModeCameraReset('plane');
    var s = ctx._planeState, p = ctx.plane;
    var up = (keys['KeyW'] || keys['ArrowUp']) ? 1 : 0, dn = (keys['KeyS'] || keys['ArrowDown']) ? 1 : 0;
    var bank = ((keys['KeyA'] || keys['ArrowLeft']) ? 1 : 0) - ((keys['KeyD'] || keys['ArrowRight']) ? 1 : 0);
    var climb = (keys['KeyE'] || keys['Space']) ? 1 : ((keys['KeyQ'] || keys['ShiftLeft']) ? -1 : 0);

    if(up) s.speed += 95 * dt; else if(dn) s.speed -= 85 * dt; else s.speed += (120 - s.speed) * Math.min(1, dt * 0.9);
    s.speed = THREE.MathUtils.clamp(s.speed, s.minSpeed, s.maxSpeed);

    s.roll += (bank * 0.62 - s.roll) * Math.min(1, dt * 6.5);
    s.pitch += (THREE.MathUtils.clamp(climb * 0.34 - (dn ? 0.08 : 0), -0.45, 0.45) - s.pitch) * Math.min(1, dt * 5.5);
    s.yawRate += (bank * 1.15 - s.yawRate) * Math.min(1, dt * 6);

    p.rotation.y += s.yawRate * dt; p.rotation.z = s.roll; p.rotation.x = s.pitch;
    var horiz = s.speed * Math.cos(s.pitch);
    p.position.x += Math.sin(p.rotation.y) * horiz * dt;
    p.position.z += Math.cos(p.rotation.y) * horiz * dt;
    p.position.y = THREE.MathUtils.clamp(p.position.y + Math.sin(s.pitch) * s.speed * dt, 18, 2600);
    (ctx.props || []).forEach(function(pr){ if(pr) pr.rotation.z += dt * (18 + s.speed * 0.14); });

    var cs = ctx._camState, yaw = p.rotation.y;
    cs.pos.lerp(new THREE.Vector3(p.position.x - Math.sin(yaw) * 58, p.position.y + 18, p.position.z - Math.cos(yaw) * 58), Math.min(1, dt * 7.5));
    cs.look.lerp(new THREE.Vector3(p.position.x + Math.sin(yaw) * 65, p.position.y + 3, p.position.z + Math.cos(yaw) * 65), Math.min(1, dt * 7.5));
    camera.position.copy(cs.pos); camera.lookAt(cs.look);

    if(warnEl){
      var msg = p.position.y < 85 ? 'LOW ALT' : (s.speed > 240 ? 'HIGH SPD' : '');
      warnEl.textContent = msg; warnEl.style.display = msg ? 'block' : 'none';
    }
  }

  function cacheGroupLights(group, key){
    if(!group || ctx[key]) return;
    var mats = [];
    group.traverse(function(n){
      if(n.isMesh && n.material && n.material.emissive && mats.indexOf(n.material) === -1) mats.push(n.material);
    });
    ctx[key] = { mats: mats, level: 0 };
  }

  function updateNightLights(dt, nowSec){
    var target = ctx.isNight ? 1 : 0;
    cacheGroupLights(ctx.megaTower, '_megaTowerLights');
    cacheGroupLights(ctx.facilitiesGroup, '_facilityLights');
    cacheGroupLights(ctx.autoMarket, '_autoMarketLights');
    cacheGroupLights(ctx.ringHighway, '_ringHighwayLights');
    cacheGroupLights(ctx.airport, '_airportLights');

    var pulse = 0.88 + 0.12 * Math.sin(nowSec * 1.4);
    ['_megaTowerLights', '_facilityLights', '_autoMarketLights', '_ringHighwayLights', '_airportLights'].forEach(function(k){
      var entry = ctx[k];
      if(!entry) return;
      entry.level += (target - entry.level) * Math.min(1, dt * 2.1);
      entry.mats.forEach(function(m){ m.emissiveIntensity = entry.level * 0.72 * pulse; });
    });

    if(ctx.airportFloodlights){
      var fl = ctx.airportFloodlights;
      fl.level += (target - fl.level) * Math.min(1, dt * 2.2);
      fl.searchPivot.rotation.y += dt * (0.55 + fl.level * 1.35);
      fl.searchMat.opacity = fl.level * 0.30;
    }
    if(ctx.airportTraffic){
      var at = ctx.airportTraffic, halfRun = (at.runwayLen || 2240) * 0.52;
      at.jets.forEach(function(j){
        var t = (nowSec * j.speed * 0.32 + j.phase) % 1;
        var x = j.mode === 'takeoff' ? (-halfRun + t * halfRun * 2.55) : (halfRun * 1.55 - t * halfRun * 2.55);
        var y = 8 + Math.pow(j.mode === 'takeoff' ? t : (1 - t), 1.55) * 420;
        j.mesh.position.set(x, y, j.laneZ);
        j.mesh.rotation.set(j.mode === 'takeoff' ? -0.2 : 0.2, j.mode === 'takeoff' ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
      });
      at.copters.forEach(function(c, ci){
        var ct = (nowSec * c.speed * 0.28 + c.phase) % 1, lift = Math.sin(ct * Math.PI), ang = ct * Math.PI * 2;
        c.mesh.position.set(c.padX + Math.cos(ang) * (190 + ci * 45) * lift, 5.5 + lift * 210, c.padZ + Math.sin(ang) * (190 + ci * 45) * lift);
        c.mesh.rotation.set(0.12 * lift, -ang, 0);
        if(c.mesh.userData.rotor) c.mesh.userData.rotor.rotation.y += dt * 32;
      });
    }
  }

  function worldToMm(x, z){
    var scale = 200 / 9200;
    return { x: 100 + x * scale, y: 100 + z * scale };
  }

  function drawBoxMm(b, stroke, label, isNight){
    if(!b) return;
    var p0 = worldToMm(b.x - b.halfW, b.z - b.halfD), p1 = worldToMm(b.x + b.halfW, b.z + b.halfD);
    var x = Math.min(p0.x, p1.x), y = Math.min(p0.y, p1.y);
    var w = Math.max(4, Math.abs(p1.x - p0.x)), h = Math.max(4, Math.abs(p1.y - p0.y));
    mmCtx.strokeStyle = stroke; mmCtx.lineWidth = isNight ? 2.0 : 1.2;
    mmCtx.strokeRect(x, y, w, h);
    if(isNight && label){
      mmCtx.fillStyle = stroke; mmCtx.font = 'bold 9px monospace'; mmCtx.textAlign = 'center';
      mmCtx.fillText(label, x + w * 0.5, Math.max(10, y - 2));
    }
  }

  function drawRadar(){
    if(!mmCtx) return;
    mmCtx.clearRect(0, 0, 200, 200);
    var rh = ctx.ringHighwayBounds;
    if(rh){
      var c0 = worldToMm(rh.cx, rh.cz), c1 = worldToMm(rh.cx + rh.radius, rh.cz);
      mmCtx.strokeStyle = ctx.isNight ? '#facc15' : '#94a3b8';
      mmCtx.lineWidth = 1.6;
      mmCtx.beginPath(); mmCtx.arc(c0.x, c0.y, Math.hypot(c1.x - c0.x, c1.y - c0.y), 0, Math.PI * 2); mmCtx.stroke();
    }
    drawBoxMm(ctx.diplomaticZoneBounds, '#60a5fa', 'DIP', ctx.isNight);
    drawBoxMm(ctx.autoMarketBounds, '#facc15', 'AUTO', ctx.isNight);
    drawBoxMm(ctx.airportBounds, '#38bdf8', 'APT', ctx.isNight);
    (ctx.parkBounds || []).forEach(function(pb){ drawBoxMm(pb, '#4ade80', '', ctx.isNight); });

    if(ctx.megaTowerBounds){
      var mp = worldToMm(ctx.megaTowerBounds.x, ctx.megaTowerBounds.z);
      mmCtx.fillStyle = '#f472b6'; mmCtx.beginPath(); mmCtx.arc(mp.x, mp.y, 3.2, 0, Math.PI * 2); mmCtx.fill();
      if(ctx.isNight){ mmCtx.fillStyle = '#f472b6'; mmCtx.font = 'bold 9px monospace'; mmCtx.fillText('MEGA', mp.x, mp.y - 5); }
    }

    var active = ctx.mode === 'plane' ? ctx.plane : (ctx.mode === 'car' ? ctx.playerCar : ctx.pl);
    if(active){
      var pt = worldToMm(active.position.x, active.position.z);
      mmCtx.fillStyle = '#ffffff'; mmCtx.beginPath(); mmCtx.arc(pt.x, pt.y, 3.8, 0, Math.PI * 2); mmCtx.fill();
    }
  }

  var lastTime = performance.now();
  function loop(now){
    var rawDt = (now - lastTime) * 0.001; lastTime = now;
    var dt = Math.min(0.05, Math.max(0.001, isFinite(rawDt) ? rawDt : 0.016));
    var nowSec = now * 0.001;

    if(ctx.mode === 'car') stepCar(dt);
    else if(ctx.mode === 'plane') stepPlane(dt);
    else stepWalk(dt, nowSec);

    updateNightLights(dt, nowSec);
    drawRadar();

    if(telemEl){
      var alt = Math.round(ctx.mode === 'plane' ? ctx.plane.position.y : 0);
      var spd = Math.round(ctx.mode === 'plane' ? ctx._planeState.speed : (ctx.mode === 'car' ? ctx._carState.speed : 0));
      telemEl.textContent = 'MODE: ' + ctx.mode.toUpperCase() + ' | SPD: ' + spd + ' | ALT: ' + alt + ' | GATE: ' + (ctx._inAirport ? 'IN' : 'OUT');
    }

    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.addEventListener('resize', function(){
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();

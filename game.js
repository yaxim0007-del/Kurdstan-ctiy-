window.startGame = function(){
  if(!window.THREE || window.__gameStarted) return;
  window.__gameStarted = true;

  var THREE = window.THREE, $ = function(id){ return document.getElementById(id); };
  var money = 50000, gold = 0, hp = 100;

  var ctx = {
    scene: new THREE.Scene(),
    trafficLights: [], places: [], fountainJets: [], waterfallSheets: [],
    crowdPeds: [], stadiumPlayers: [], flyingPlanes: [], flyingHelis: [], skyBoats: [], cars: [],
    buildingsCount: 0, pop: 0, popCap: 0
  };
  ctx.scene.fog = new THREE.Fog(0x87ceeb, 4200, 19500);

  var cam = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.8, 36000);
  var ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  ren.setSize(window.innerWidth, window.innerHeight);
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  document.body.appendChild(ren.domElement);

  ctx.scene.add(new THREE.HemisphereLight(0xf6fbff, 0x5d6e5a, 0.95));
  var sun = new THREE.DirectionalLight(0xfff9eb, 1.0);
  sun.position.set(780, 1180, 620);
  ctx.scene.add(sun);

  function setText(id, val){
    var el = $(id);
    if(el) el.textContent = val;
  }

  function syncHud(){
    setText('m', '💰 ' + money.toLocaleString());
    setText('gd', '🪙 ' + gold);
    setText('hp', '❤️ ' + Math.min(100, hp));
    setText('pop', '👤 ' + ctx.pop + ' / ' + ctx.popCap);
    setText('bl', '🏢 ' + ctx.buildingsCount);
  }

  window.buyItem = function(price, gReward){
    if(money < price) return;
    money -= price;
    gold += gReward;
    hp = Math.min(100, hp + 8);
    syncHud();
  };

  if(typeof window.buildWorld === 'function') window.buildWorld(ctx);
  if(typeof window.buildEntities === 'function') window.buildEntities(ctx);
  syncHud();

  var districtCount = ctx.places.filter(function(p){ return p.type === 'district'; }).length;
  setText('distTitle', '🏘️ ' + districtCount + ' گەڕەک · فڕۆکەخانە و پاڵاوگە');

  var activeMode = 'all', carSpeed = 0, carYaw = 0, driving = false, wph = 0;

  function renderList(filter){
    var q = (filter || '').trim().toLowerCase(), list = $('distList');
    if(!list) return;
    list.innerHTML = '';
    ctx.places
      .filter(function(p){
        return (activeMode === 'all' || p.type === activeMode) && (!q || p.name.toLowerCase().indexOf(q) !== -1);
      })
      .forEach(function(p){
        var btn = document.createElement('button');
        btn.className = 'p';
        btn.style.cssText = 'text-align:right;padding:9px 11px;border-radius:12px';
        btn.textContent = (p.type === 'street' ? '🛣️ ' : (p.type === 'landmark' ? '🏛️ ' : '📍 ')) + p.name;
        btn.onclick = function(){
          if(ctx.pl){
            var safe = typeof ctx.collideCitadelAndWalls === 'function'
              ? ctx.collideCitadelAndWalls(p.x, p.z + 45, p.x, p.z + 45, 4)
              : { x: p.x, z: p.z + 45 };
            ctx.pl.position.set(safe.x, 0, safe.z);
          }
          carSpeed = 0;
          if(driving && ctx.playerCar && ctx.pl){
            ctx.playerCar.position.set(ctx.pl.position.x, 0.12, ctx.pl.position.z);
            ctx.playerCar.rotation.set(0, carYaw, 0);
          }
          var dm = $('distModal');
          if(dm) dm.style.display = 'none';
        };
        list.appendChild(btn);
      });
  }

  document.querySelectorAll('.tab').forEach(function(t){
    t.onclick = function(){
      document.querySelectorAll('.tab').forEach(function(x){ x.classList.remove('active'); });
      t.classList.add('active');
      activeMode = t.getAttribute('data-mode');
      var ds = $('distSearch');
      renderList(ds ? ds.value : '');
    };
  });

  if($('dBtn')) $('dBtn').onclick = function(){
    var ds = $('distSearch');
    if(ds) ds.value = '';
    renderList('');
    var dm = $('distModal');
    if(dm) dm.style.display = 'flex';
  };
  if($('distClose')) $('distClose').onclick = function(){ var dm = $('distModal'); if(dm) dm.style.display = 'none'; };
  if($('shopClose')) $('shopClose').onclick = function(){ var sm = $('shopModal'); if(sm) sm.style.display = 'none'; };
  if($('distSearch')) $('distSearch').oninput = function(e){ renderList(e.target.value); };

  var jx = 0, jy = 0, keys = {}, jid = null, joy = $('joy'), kn = $('knob');
  var time = 0.3, wea = 0, zm = 3.6, targetZoom = 3.6, camYaw = 0, camPitch = 0.88, targetPitch = 0.88, tlTimer = 0, headlightsOn = false;
  var startPos = ctx.pl ? ctx.pl.position : new THREE.Vector3(0, 0, 225);
  var camPos = new THREE.Vector3(startPos.x, 45, startPos.z + 140);

  function getVehicleMode(){
    if(ctx.planeMode) return 'plane';
    if(driving) return 'car';
    return 'walk';
  }

  function getZoomBounds(){
    var mode = getVehicleMode();
    if(mode === 'plane') return { min: 1.8, max: 32.0, def: 6.2 };
    if(mode === 'car')   return { min: 1.8, max: 14.0, def: 2.6 };
    return { min: 1.1, max: 26.0, def: 3.6 };
  }

  function setZoom(val){
    var b = getZoomBounds();
    targetZoom = Math.max(b.min, Math.min(b.max, val));
  }

  function setPitch(val){
    targetPitch = Math.max(0.32, Math.min(1.55, val));
  }

  function syncFlightUi(){
    var active = !!ctx.planeMode;
    var fltCtrl = $('fltCtrl'), fltHud = $('fltHud'), fltWarn = $('fltWarn');
    if(fltCtrl) fltCtrl.style.display = active ? 'flex' : 'none';
    if(fltHud) fltHud.style.display = active ? 'block' : 'none';
    if(!active){
      ctx.climbInput = 0;
      ctx.onRunway = false;
      ctx.isStalling = false;
      ctx.planePitch = 0;
      ctx.planeSpeed = 140;
      if(fltWarn){
        fltWarn.style.display = 'none';
        fltWarn.classList.remove('warn-active');
      }
    }
  }
  syncFlightUi();

  var activeClimbId = null;
  function bindHold(id, dir){
    var el = $(id);
    if(!el) return;
    var down = function(e){ e.preventDefault(); e.stopPropagation(); activeClimbId = id; ctx.climbInput = dir; };
    var up = function(e){ if(e){ e.preventDefault(); e.stopPropagation(); } if(activeClimbId === id){ activeClimbId = null; ctx.climbInput = 0; } };
    el.addEventListener('touchstart', down, { passive: false });
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', up, { passive: false });
    el.addEventListener('mousedown', down);
  }
  window.addEventListener('mouseup', function(){ activeClimbId = null; ctx.climbInput = 0; });
  bindHold('climbUp', 1);
  bindHold('climbDn', -1);

  function jm(e){
    if(!joy || !kn) return;
    var list = e.touches, t = list[0];
    for(var k = 0; k < list.length; k++){ if(list[k].identifier === jid){ t = list[k]; break; } }
    if(!t) return;
    var r = joy.getBoundingClientRect(), dx = t.clientX - (r.left + 60), dy = t.clientY - (r.top + 60), d = Math.hypot(dx, dy);
    if(d > 45){ dx *= 45 / d; dy *= 45 / d; }
    kn.style.left = (35 + dx) + 'px';
    kn.style.top = (35 + dy) + 'px';
    jx = dx / 45;
    jy = dy / 45;
  }

  if(joy){
    joy.addEventListener('touchstart', function(e){ e.preventDefault(); e.stopPropagation(); jid = e.changedTouches[0].identifier; jm(e); }, { passive: false });
    joy.addEventListener('touchmove', function(e){ e.preventDefault(); e.stopPropagation(); jm(e); }, { passive: false });
    joy.addEventListener('touchend', function(e){ e.stopPropagation(); jid = null; jx = jy = 0; if(kn) kn.style.left = kn.style.top = '35px'; });
  }

  var pinchDist = null, pinchMidY = null, lastCamX = null, camTouchId = null;
  function getTouchDist(touches){ return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY); }
  function getTouchMidY(touches){ return (touches[0].clientY + touches[1].clientY) * 0.5; }

  ren.domElement.addEventListener('touchstart', function(e){
    if(e.touches.length === 2){ pinchDist = getTouchDist(e.touches); pinchMidY = getTouchMidY(e.touches); lastCamX = null; camTouchId = null; }
    else if(e.touches.length === 1){ var t = e.touches[0]; if(t.identifier !== jid){ camTouchId = t.identifier; lastCamX = t.clientX; } pinchDist = null; pinchMidY = null; }
  }, { passive: true });

  ren.domElement.addEventListener('touchmove', function(e){
    if(e.touches.length === 2){
      e.preventDefault();
      var d = getTouchDist(e.touches), midY = getTouchMidY(e.touches);
      if(pinchDist && pinchDist > 12 && Math.abs(d - pinchDist) > 1.5){ setZoom(targetZoom * (pinchDist / d)); pinchDist = d; }
      if(pinchMidY !== null){ var dy = midY - pinchMidY; if(Math.abs(dy) > 1.5){ setPitch(targetPitch + dy * 0.004); pinchMidY = midY; } }
    } else if(e.touches.length === 1 && camTouchId !== null && lastCamX !== null){
      var t = e.touches[0]; if(t.identifier === camTouchId){ camYaw -= (t.clientX - lastCamX) * 0.006; lastCamX = t.clientX; }
    }
  }, { passive: false });

  ren.domElement.addEventListener('touchend', function(e){
    if(e.touches.length < 2){ pinchDist = null; pinchMidY = null; }
    if(e.touches.length === 0){ lastCamX = null; camTouchId = null; }
  });

  ren.domElement.addEventListener('wheel', function(e){ e.preventDefault(); setZoom(targetZoom * (e.deltaY > 0 ? 1.16 : 0.86)); }, { passive: false });

  window.addEventListener('keydown', function(e){ var k = e.key.toLowerCase(); keys[k] = 1; if(k === 'q') ctx.climbInput = 1; if(k === 'e') ctx.climbInput = -1; });
  window.addEventListener('keyup', function(e){ var k = e.key.toLowerCase(); keys[k] = 0; if((k === 'q' && ctx.climbInput > 0) || (k === 'e' && ctx.climbInput < 0)) ctx.climbInput = 0; });

  if($('wt')) $('wt').onclick = function(){ wea = (wea + 1) % 3; };
  if($('dn')) $('dn').onclick = function(){ time = (time + 0.5) % 1; };
  if($('zi')) $('zi').onclick = function(){ setZoom(targetZoom * 0.78); };
  if($('zo')) $('zo').onclick = function(){ setZoom(targetZoom * 1.28); };

  if($('rstCam')) $('rstCam').onclick = function(){
    var b = getZoomBounds();
    targetZoom = b.def;
    targetPitch = getVehicleMode() === 'plane' ? 0.72 : (driving ? 0.82 : 0.88);
    camYaw = 0;
    if(ctx.pl){
      camPos.copy(ctx.pl.position).add(new THREE.Vector3(0, getVehicleMode() === 'plane' ? 95 : 45, getVehicleMode() === 'plane' ? 240 : 140));
    }
  };

  if($('hlp')) $('hlp').onclick = function(){ var dBtn = $('dBtn'); if(dBtn) dBtn.click(); };

  if($('flyBtn')) $('flyBtn').onclick = function(){
    if(!ctx.playerPlane || !ctx.pl) return;
    ctx.planeMode = !ctx.planeMode;
    setText('flyBtn', ctx.planeMode ? '🛬 دابەزین' : '✈️ فڕۆکە');
    if(ctx.planeMode){
      driving = false;
      setText('drv', '🚗 سیارە');
      if(ctx.playerCar) ctx.playerCar.visible = false;
      ctx.pl.visible = false;
      ctx.playerPlane.visible = true;
      ctx.planeYaw = -ctx.pl.rotation.y + Math.PI / 2;
      ctx.planePitch = 0.08;
      ctx.planeSpeed = 240;
      ctx.playerPlane.position.set(ctx.pl.position.x, Math.max(45, ctx.pl.position.y + 18), ctx.pl.position.z);
      ctx.pl.position.copy(ctx.playerPlane.position);
      targetZoom = 6.2;
      targetPitch = 0.72;
      camPos.copy(ctx.playerPlane.position).add(new THREE.Vector3(Math.sin(camYaw) * 210, 95, Math.cos(camYaw) * 210));
    } else {
      ctx.playerPlane.visible = false;
      ctx.pl.visible = true;
      var b = typeof ctx.collideCitadelAndWalls === 'function'
        ? ctx.collideCitadelAndWalls(ctx.playerPlane.position.x, ctx.playerPlane.position.z, ctx.playerPlane.position.x, ctx.playerPlane.position.z, 8)
        : { x: ctx.playerPlane.position.x, z: ctx.playerPlane.position.z };
      ctx.pl.position.set(b.x, 0, b.z);
      if(ctx.playerCar) ctx.playerCar.position.set(b.x, 0.12, b.z);
      targetZoom = 3.6;
      targetPitch = 0.88;
      camPos.copy(ctx.pl.position).add(new THREE.Vector3(Math.sin(camYaw) * 110, 36, Math.cos(camYaw) * 110));
    }
    syncFlightUi();
  };

  if($('drv')) $('drv').onclick = function(){
    if(!ctx.pl) return;
    if(ctx.planeMode){
      ctx.planeMode = false;
      setText('flyBtn', '✈️ فڕۆکە');
      if(ctx.playerPlane) ctx.playerPlane.visible = false;
      ctx.pl.position.y = 0;
      syncFlightUi();
    }
    driving = !driving;
    setText('drv', driving ? '🚶 دابەزین' : '🚗 سیارە');
    ctx.pl.visible = !driving;
    if(ctx.playerCar) ctx.playerCar.visible = driving;
    carSpeed = 0;
    if(driving && ctx.playerCar){
      carYaw = -ctx.pl.rotation.y + Math.PI / 2;
      ctx.playerCar.position.set(ctx.pl.position.x, 0.12, ctx.pl.position.z);
      ctx.playerCar.rotation.set(0, carYaw, 0);
      targetZoom = 2.6;
      targetPitch = 0.82;
      camPos.copy(ctx.playerCar.position).add(new THREE.Vector3(Math.sin(camYaw) * 95, 42, Math.cos(camYaw) * 95));
    } else {
      if(ctx.playerCar) ctx.pl.position.set(ctx.playerCar.position.x, 0, ctx.playerCar.position.z);
      else ctx.pl.position.y = 0;
      targetZoom = 3.6;
      targetPitch = 0.88;
      camPos.copy(ctx.pl.position).add(new THREE.Vector3(Math.sin(camYaw) * 110, 36, Math.cos(camYaw) * 110));
    }
  };

  var mm = $('minimap'), mmCtx = mm ? mm.getContext('2d') : null;
  var day = new THREE.Color(0x87ceeb), night = new THREE.Color(0x0b1030), grey = new THREE.Color(0x777c88), gG = new THREE.Color(0x8fd65c), gW = new THREE.Color(0xf4f8ff), sky = new THREE.Color(), clk = new THREE.Clock();

  function loop(){
    requestAnimationFrame(loop);
    var dt = Math.min(clk.getDelta(), 0.05);
    var ix = jx + (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
    var iz = jy + (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0);
    var pl = ctx.pl, playerCar = ctx.playerCar;
    if(!pl) return;

    if(ctx.planeMode && typeof ctx.stepPlanePhysics === 'function'){
      ctx.stepPlanePhysics(dt, ix, iz, camYaw);
    } else if(!driving){
      var m = Math.hypot(ix, iz);
      if(m > 0.05){
        var dx = ix * Math.cos(camYaw) + iz * Math.sin(camYaw);
        var dz = -ix * Math.sin(camYaw) + iz * Math.cos(camYaw);
        var k = Math.min(1, m) / m * 115 * dt;
        var nx = pl.position.x + dx * k, nz = pl.position.z + dz * k;
        if(Math.hypot(nx, nz) < ctx.MAX_RADIUS){
          var b = typeof ctx.collideCitadelAndWalls === 'function'
            ? ctx.collideCitadelAndWalls(pl.position.x, pl.position.z, nx, nz, 4)
            : { x: nx, z: nz };
          pl.position.set(b.x, 0, b.z);
          pl.rotation.y = Math.atan2(dx, dz);
        }
      }
      wph += dt * (m > 0.05 ? 11 : 0);
      var sw = m > 0.05 ? Math.sin(wph) * 0.7 : 0;
      if(ctx.limbs){
        ctx.limbs.LL.rotation.x = sw;
        ctx.limbs.RL.rotation.x = -sw;
        ctx.limbs.LA.rotation.x = -sw;
        ctx.limbs.RA.rotation.x = sw;
      }
    } else if(playerCar){
      var throttle = -iz, steer = -ix;
      if(Math.abs(throttle) > 0.04) carSpeed += throttle * (throttle > 0 ? 460 : 340) * dt;
      else { carSpeed *= Math.pow(0.18, dt); if(Math.abs(carSpeed) < 2) carSpeed = 0; }
      carSpeed = Math.max(-180, Math.min(520, carSpeed));
      if(Math.abs(carSpeed) > 3 && Math.abs(steer) > 0.04) carYaw += steer * Math.min(1, Math.abs(carSpeed) / 95) * 2.15 * (carSpeed >= 0 ? 1 : -1) * dt;
      var nxC = playerCar.position.x + Math.cos(carYaw) * carSpeed * dt;
      var nzC = playerCar.position.z - Math.sin(carYaw) * carSpeed * dt;
      var bC = typeof ctx.collideCitadelAndWalls === 'function'
        ? ctx.collideCitadelAndWalls(playerCar.position.x, playerCar.position.z, nxC, nzC, 10)
        : { x: nxC, z: nzC, hit: false };
      if(bC.hit) carSpeed *= -0.15;
      playerCar.position.set(bC.x, 0.12, bC.z);
      playerCar.rotation.set(0, carYaw, 0);
      pl.position.set(bC.x, 0.12, bC.z);
      pl.rotation.y = -carYaw + Math.PI / 2;
      if(playerCar.userData && playerCar.userData.wheels){
        playerCar.userData.wheels.forEach(function(wh){ wh.rotation.x += carSpeed * dt * 0.25; });
      }
    }

    if(ctx.planeMode && ctx.playerPlane){
      ctx.playerPlane.visible = true;
      if(playerCar) playerCar.visible = false;
      pl.visible = false;
    } else if(driving && playerCar){
      playerCar.visible = true;
      pl.visible = false;
      if(ctx.playerPlane) ctx.playerPlane.visible = false;
      if(playerCar.position.y < 0.12) playerCar.position.y = 0.12;
    } else {
      driving = false;
      pl.visible = true;
      if(playerCar) playerCar.visible = false;
      if(ctx.playerPlane) ctx.playerPlane.visible = false;
      pl.position.y = 0;
      if(Math.hypot(pl.position.x, pl.position.z) > ctx.MAX_RADIUS){
        pl.position.set(0, 0, 225);
      }
      if(typeof ctx.collideCitadelAndWalls === 'function'){
        var safeWalk = ctx.collideCitadelAndWalls(pl.position.x, pl.position.z, pl.position.x, pl.position.z, 2);
        pl.position.x = safeWalk.x;
        pl.position.z = safeWalk.z;
      }
    }

    if(ctx.planeMode){
      var spd = ctx.planeSpeed || 0;
      var spdKmh = Math.round(spd * 1.15);
      var altM = Math.max(0, Math.round(pl.position.y || 0));
      setText('fltHud', '✈️ ' + spdKmh + ' km/h · ' + altM + 'm');

      var onRunway = altM < 15 && (ctx.onRunway || (Math.abs(pl.position.x - 4560) < 960 && Math.abs(pl.position.z + 340) < 90));
      var takeoffSkip = onRunway || (altM < 15 && spd > 50);
      var lowAlt = !takeoffSkip && altM < 90;
      var stall = !takeoffSkip && !!ctx.isStalling;
      var warnEl = $('fltWarn');

      if(warnEl){
        if(lowAlt && stall){ warnEl.textContent = '⚠️ STALL + LOW ALTITUDE — خێرایی زیاد بکە و ڕابگرە'; warnEl.style.display = 'block'; warnEl.classList.add('warn-active'); }
        else if(stall){ warnEl.textContent = '⚠️ STALL WARNING — لووت دابەزی و خێرایی کەمە'; warnEl.style.display = 'block'; warnEl.classList.add('warn-active'); }
        else if(lowAlt){ warnEl.textContent = '⚠️ LOW ALTITUDE — بەرزایی زۆر کەمە'; warnEl.style.display = 'block'; warnEl.classList.add('warn-active'); }
        else { warnEl.style.display = 'none'; warnEl.classList.remove('warn-active'); }
      }
    }

    var mode = getVehicleMode(), bounds = getZoomBounds();
    targetZoom = Math.max(bounds.min, Math.min(bounds.max, targetZoom));
    zm += (targetZoom - zm) * Math.min(1, dt * 10);
    camPitch += (targetPitch - camPitch) * Math.min(1, dt * 10);
    var dist = 48 * zm, horiz = dist * Math.cos(camPitch * 0.65);
    var minCamY = mode === 'plane' ? Math.max(45, pl.position.y * 0.45) : (mode === 'car' ? 30 : 14);
    var lookY = mode === 'plane' ? 12 : (mode === 'car' ? 8.5 : 4.5);

    camPos.lerp(
      new THREE.Vector3(
        pl.position.x + Math.sin(camYaw) * horiz,
        Math.max(minCamY, pl.position.y + dist * Math.sin(camPitch * 0.85)),
        pl.position.z + Math.cos(camYaw) * horiz
      ),
      Math.min(1, dt * (mode === 'car' ? 10 : 12))
    );
    cam.position.copy(camPos);
    cam.lookAt(pl.position.x, pl.position.y + lookY, pl.position.z);

    time = (time + dt / 90) % 1;
    var dl = Math.max(0, Math.sin(time * Math.PI * 2) * 0.5 + 0.5);
    sky.copy(day).lerp(night, 1 - dl);
    if(wea) sky.lerp(grey, 0.5);
    ctx.scene.background = sky;
    ctx.scene.fog.color.copy(sky);
    if(ctx.ground && ctx.ground.material) ctx.ground.material.color.copy(gG).lerp(gW, wea === 2 ? 0.9 : 0);
    setText('wt', ['☀️', '🌧️', '❄️'][wea]);
    setText('dn', dl > 0.5 ? '🌞' : '🌙');

    var shouldLight = dl < 0.45;
    if(shouldLight !== headlightsOn){
      headlightsOn = shouldLight;
      if(playerCar && playerCar.userData && playerCar.userData.headSpot){
        playerCar.userData.headSpot.intensity = headlightsOn ? 4.5 : 0;
        playerCar.userData.hlMat.color.setHex(headlightsOn ? 0xfff7cc : 0xd9d2a3);
        playerCar.userData.tlMat.color.setHex(headlightsOn ? 0xff1e1e : 0x4a0808);
      }
    }

    var nowSec = performance.now() * 0.004;
    ctx.fountainJets.forEach(function(fj){ fj.m.scale.y = 0.8 + Math.sin(nowSec + fj.phase) * 0.25; });
    ctx.waterfallSheets.forEach(function(ws){ ws.m.scale.x = 0.88 + Math.sin(nowSec * 1.4 + ws.phase) * 0.14; });
    ctx.crowdPeds.forEach(function(cp){ cp.ang += cp.spd * dt; cp.m.position.set(cp.cx + Math.cos(cp.ang) * cp.rx * 0.72, 0, cp.cz + Math.sin(cp.ang * 1.3) * cp.rz * 0.72); });

    ctx.flyingPlanes.forEach(function(fp){
      fp.cycle = (fp.cycle + fp.spd * dt) % 1;
      var t = fp.cycle, px, py, pz, yaw;
      if(t < 0.22){ var u = t / 0.22; px = fp.runwayX - 820 + u * 820; pz = fp.runwayZ; py = fp.baseY * (1 - u) * (1 - u); yaw = 0; }
      else if(t < 0.34){ var u2 = (t - 0.22) / 0.12; px = fp.runwayX + u2 * 820; pz = fp.runwayZ; py = 0; yaw = 0; }
      else if(t < 0.56){ var u3 = (t - 0.34) / 0.22; px = fp.runwayX + 820 + u3 * 720; pz = fp.runwayZ - u3 * 360; py = fp.baseY * u3; yaw = 0.45; }
      else { var u4 = (t - 0.56) / 0.44, ang = u4 * Math.PI * 2; px = fp.cx + Math.cos(ang) * fp.rx; pz = fp.cz + Math.sin(ang) * fp.rz; py = fp.baseY + Math.sin(ang * 2) * 70; yaw = Math.atan2(-Math.cos(ang) * fp.rz, -Math.sin(ang) * fp.rx); }
      fp.m.position.set(px, py, pz);
      fp.m.rotation.y = yaw;
    });

    ctx.flyingHelis.forEach(function(fh){
      fh.ang += fh.spd * dt;
      var hx = fh.cx + Math.cos(fh.ang) * fh.rx, hz = fh.cz + Math.sin(fh.ang) * fh.rz;
      fh.m.position.set(hx, fh.y + Math.sin(fh.ang * 2) * 24, hz);
      fh.m.rotation.y = Math.atan2(-Math.cos(fh.ang) * fh.rz, -Math.sin(fh.ang) * fh.rx);
      if(fh.m.userData && fh.m.userData.rotor) fh.m.userData.rotor.rotation.y += dt * 28;
    });

    ctx.skyBoats.forEach(function(sb){
      sb.ang += sb.spd * dt;
      var bx = Math.cos(sb.ang) * sb.rx, bz = Math.sin(sb.ang) * sb.rz;
      sb.m.position.set(bx, sb.y + Math.sin(sb.ang * 1.5) * 35, bz);
      sb.m.rotation.y = Math.atan2(-Math.cos(sb.ang) * sb.rz, -Math.sin(sb.ang) * sb.rx);
    });

    tlTimer += dt;
    var basePhase = Math.floor(tlTimer / 6) % 3;
    ctx.trafficLights.forEach(function(tl){
      var s = (basePhase + tl.phase) % 3;
      tl.state = s;
      tl.mats[0].color.setHex(s === 0 ? 0xff2222 : 0x330808);
      tl.mats[1].color.setHex(s === 1 ? 0xffcc22 : 0x332806);
      tl.mats[2].color.setHex(s === 2 ? 0x22dd44 : 0x082b10);
    });

    ctx.cars.forEach(function(c){
      var cx = Math.cos(c.angle) * c.rad, cz = Math.sin(c.angle) * c.rad;
      var nearRed = ctx.trafficLights.some(function(tl){ return tl.state < 2 && Math.hypot(tl.x - cx, tl.z - cz) < 72; });
      c.v += ((nearRed ? 0 : c.sp) - c.v) * Math.min(1, dt * 4);
      c.angle += c.dir * c.v * dt;
      c.m.position.set(Math.cos(c.angle) * c.rad, c.y, Math.sin(c.angle) * c.rad);
      c.m.rotation.y = -c.angle + (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    });

    var nearPlace = null;
    for(var di = 0; di < ctx.places.length; di++){
      if(Math.hypot(pl.position.x - ctx.places[di].x, pl.position.z - ctx.places[di].z) < 165){
        nearPlace = ctx.places[di];
        break;
      }
    }
    var act = $('act');
    if(act){
      if(nearPlace){
        if(nearPlace.isQaysari){
          act.textContent = '🛍️ کڕین لە قەیسەری';
          act.onclick = function(){ var sm = $('shopModal'); if(sm) sm.style.display = 'flex'; };
        } else {
          act.textContent = (nearPlace.type === 'street' ? '🛣️ ' : (nearPlace.type === 'landmark' ? '🏛️ ' : '📍 ')) + nearPlace.name;
          act.onclick = function(){ var dBtn = $('dBtn'); if(dBtn) dBtn.click(); };
        }
        act.style.display = 'block';
      } else {
        act.style.display = 'none';
      }
    }

    if(mm && mmCtx){
      var cx = mm.width / 2, cy = mm.height / 2, sc = (mm.width / 2 - 6) / (ctx.MAX_RADIUS || 7200);
      mmCtx.clearRect(0, 0, mm.width, mm.height);
      mmCtx.fillStyle = 'rgba(36,76,48,0.88)';
      mmCtx.beginPath();
      mmCtx.arc(cx, cy, mm.width / 2 - 2, 0, Math.PI * 2);
      mmCtx.fill();
      if(ctx.RING_SPECS){
        ctx.RING_SPECS.forEach(function(sp, ri){
          mmCtx.strokeStyle = ri >= 3 ? '#ffd35a' : 'rgba(220,230,240,0.75)';
          mmCtx.lineWidth = ri >= 5 ? 2.4 : (ri >= 3 ? 1.8 : 1.2);
          mmCtx.beginPath();
          mmCtx.arc(cx, cy, sp.r * sc, 0, Math.PI * 2);
          mmCtx.stroke();
        });
      }
      mmCtx.fillStyle = '#ff3b30';
      mmCtx.beginPath();
      mmCtx.arc(cx + pl.position.x * sc, cy + pl.position.z * sc, 4.5, 0, Math.PI * 2);
      mmCtx.fill();
    }

    ren.render(ctx.scene, cam);
  }

  window.addEventListener('resize', function(){
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.updateProjectionMatrix();
    ren.setSize(window.innerWidth, window.innerHeight);
  });
  loop();
};

if(window.THREE) window.startGame();

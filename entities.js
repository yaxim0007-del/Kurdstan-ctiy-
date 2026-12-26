window.buildEntities = function(ctx){
  var THREE = window.THREE, scene = ctx.scene, box = ctx.box, ball = ctx.ball, M = ctx.M, R = Math.random;

  function addCleanCar(col, scale, withLights){
    var s = scale || 1, g = new THREE.Group();
    box(10.5*s,1.8*s,4.8*s,col,0,2.0*s,0,g); box(5.6*s,1.5*s,4.2*s,0x1e2c3a,-0.35*s,3.5*s,0,g);
    var hlMat = new THREE.MeshBasicMaterial({color:0xfff5b8}), tlMat = new THREE.MeshBasicMaterial({color:0x4a0808});
    box(0.45*s,0.65*s,1.05*s,hlMat,5.3*s,2.1*s,-1.45*s,g); box(0.45*s,0.65*s,1.05*s,hlMat,5.3*s,2.1*s,1.45*s,g);
    box(0.4*s,0.55*s,0.95*s,tlMat,-5.3*s,2.1*s,-1.45*s,g); box(0.4*s,0.55*s,0.95*s,tlMat,-5.3*s,2.1*s,1.45*s,g);
    var wm = M(0x181a1f), wg = new THREE.CylinderGeometry(1.1*s,1.1*s,0.9*s,12), wheels = [];
    [[-3.2,-2.4],[3.2,-2.4],[-3.2,2.4],[3.2,2.4]].forEach(function(p){ var wh=new THREE.Mesh(wg,wm); wh.rotation.x=Math.PI/2; wh.position.set(p[0]*s,1.1*s,p[1]*s); g.add(wh); wheels.push(wh); });
    g.userData.wheels = wheels;
    if(withLights){
      var spot = new THREE.SpotLight(0xfff3b0,0,280,Math.PI/5.2,0.55,1.2); spot.position.set(5.4*s,2.3*s,0);
      var target = new THREE.Object3D(); target.position.set(160*s,0.4,0); g.add(target); spot.target=target; g.add(spot);
      g.userData.headSpot = spot; g.userData.hlMat = hlMat; g.userData.tlMat = tlMat;
    }
    return g;
  }
  function addAirplaneModel(scale, liveryCol){
    var s = scale || 1, ag = new THREE.Group();
    box(66*s,8.5*s,9.5*s,0xf4f7fb,0,6.5*s,0,ag); box(18*s,1.8*s,88*s,0xdce4ee,2*s,6.2*s,0,ag);
    box(12*s,1.4*s,30*s,0xdce4ee,-28*s,7.2*s,0,ag); box(9*s,18*s,12*s,liveryCol||0x1d4ed8,-28*s,15*s,0,ag);
    var nose = new THREE.Mesh(new THREE.ConeGeometry(4.8*s,14*s,14),M(0xe6ecf2)); nose.rotation.z=-Math.PI/2; nose.position.set(40*s,6.5*s,0); ag.add(nose);
    return ag;
  }
  function addHelicopterModel(scale, col){
    var s = scale || 1, hg = new THREE.Group();
    box(18*s,6.5*s,7.5*s,col||0x2563eb,0,5.2*s,0,hg); box(24*s,2.4*s,2.4*s,col||0x2563eb,-18*s,6.2*s,0,hg);
    var rotor = new THREE.Group(); rotor.position.set(0,9.6*s,0);
    box(1.2*s,0.7*s,38*s,0x111827,0,0,0,rotor); box(38*s,0.7*s,1.2*s,0x111827,0,0,0,rotor); hg.add(rotor); hg.userData.rotor = rotor;
    return hg;
  }
  function addSkyBoatModel(scale, hullCol){
    var s = scale || 1, bg = new THREE.Group();
    box(38*s,7.5*s,12*s,hullCol||0x0f766e,0,0,0,bg); box(16*s,5.5*s,8*s,0xf8fafc,-2*s,6.2*s,0,bg);
    var balloon = new THREE.Mesh(new THREE.SphereGeometry(14*s,14,12),M(0xf59e0b)); balloon.scale.set(1.5,0.85,0.9); balloon.position.set(0,18*s,0); bg.add(balloon);
    return bg;
  }

  var pl = new THREE.Group(), SK = 0xf0c8a0, SU = 0x1c2a4a;
  function limb(x,y,w,h,c,tc){ var g=new THREE.Group(); g.position.set(x,y,0); box(w,h,w,c,0,-h/2,0,g); ball(w*0.62,tc,0,-h,0,g); pl.add(g); return g; }
  ctx.limbs = {
    LL: limb(-0.45,2.2,0.7,2.0,0x2a2f3d,0x181818), RL: limb(0.45,2.2,0.7,2.0,0x2a2f3d,0x181818),
    LA: limb(-1.3,4.2,0.52,1.8,SU,SK), RA: limb(1.3,4.2,0.52,1.8,SU,SK)
  };
  box(1.9,2.3,1.0,SU,0,3.2,0,pl); ball(0.75,SK,0,5.2,0,pl); pl.position.set(0,0,260); scene.add(pl);
  ctx.pl = pl;

  var playerCar = addCleanCar(0x1f3c88, 1.35, true); playerCar.visible = false; scene.add(playerCar);
  ctx.playerCar = playerCar;

  var playerPlane = addAirplaneModel(1.25, 0x0f766e); playerPlane.visible = false; scene.add(playerPlane);
  ctx.playerPlane = playerPlane;
  ctx.planeMode = false;
  ctx.planeSpeed = 140;
  ctx.planeYaw = 0;
  ctx.planePitch = 0;
  ctx.climbInput = 0;
  ctx.onRunway = false;
  ctx.isStalling = false;

  ctx.stepPlanePhysics = function(dt, ix, iz, camYaw){
    var throttle = -iz;
    var steer = -ix;
    var targetSpd = 240 + throttle * 260;
    ctx.planeSpeed += (Math.max(90, Math.min(680, targetSpd)) - ctx.planeSpeed) * Math.min(1, dt * 2.2);

    var bankInput = steer + Math.sin(camYaw) * 0.15;
    ctx.planeYaw += bankInput * 1.15 * dt;

    var alt = playerPlane.position.y;
    var fb = ctx.airportFenceBounds;
    var runwayX = fb ? fb.x : 4560;
    var runwayZ = fb ? (fb.z - 340) : -340;
    var overRunway = Math.abs(playerPlane.position.x - runwayX) < 960 && Math.abs(playerPlane.position.z - runwayZ) < 90;
    var onRunway = alt < 15 && (overRunway || ctx.planeSpeed < 120);
    ctx.onRunway = onRunway;

    var isStalling = !onRunway && ctx.planeSpeed < 145 && (ctx.climbInput < 0 || ctx.planePitch < -0.14 || alt < 60);
    var effectiveClimb = ctx.climbInput || 0;

    if(isStalling){
      effectiveClimb = Math.min(effectiveClimb, -0.35);
      ctx.planePitch += (-0.28 - ctx.planePitch) * Math.min(1, dt * 1.8);
      ctx.planeSpeed += (185 - ctx.planeSpeed) * Math.min(1, dt * 0.9);
    }

    var desiredPitch = Math.max(-0.35, Math.min(0.35, throttle * 0.24 + effectiveClimb * 0.22));
    var pitchRate = isStalling ? 1.8 : 3.0;
    ctx.planePitch += (desiredPitch - ctx.planePitch) * Math.min(1, dt * pitchRate);

    var fwdX = Math.cos(ctx.planeYaw);
    var fwdZ = -Math.sin(ctx.planeYaw);
    var nx = playerPlane.position.x + fwdX * ctx.planeSpeed * dt;
    var nz = playerPlane.position.z + fwdZ * ctx.planeSpeed * dt;
    var ny = playerPlane.position.y + Math.sin(ctx.planePitch) * ctx.planeSpeed * dt + effectiveClimb * 140 * dt;

    var maxR = (ctx.MAX_RADIUS || 7800) * 1.45;
    if(Math.hypot(nx, nz) > maxR){
      var angBack = Math.atan2(-nz, -nx);
      ctx.planeYaw = -angBack;
      nx = Math.cos(ctx.planeYaw) * maxR;
      nz = -Math.sin(ctx.planeYaw) * maxR;
    }

    if(ny < 2){
      ny = 2;
      ctx.planePitch = Math.max(0, ctx.planePitch);
      ctx.planeSpeed *= Math.pow(0.85, dt);
    }
    if(ny > 2400) ny = 2400;

    playerPlane.position.set(nx, ny, nz);
    playerPlane.rotation.set(bankInput * -0.42, ctx.planeYaw, ctx.planePitch);

    ctx.pl.position.set(nx, ny, nz);
    ctx.pl.rotation.y = -ctx.planeYaw + Math.PI / 2;
    ctx.isStalling = isStalling;
  };

  var pedCols = [0x1d3557,0xe63946,0x2a9d8f,0xe9c46a,0x6d597a,0x457b9d];
  for(var pi=0;pi<46;pi++){
    var pg = new THREE.Group(); box(1.3,3.6,0.9,pedCols[pi%pedCols.length],0,2.2,0,pg); ball(0.65,0xf0c8a0,0,4.6,0,pg);
    var zone = pi<22 ? {cx:-165,cz:175,rx:72,rz:48} : {cx:165,cz:175,rx:78,rz:20};
    pg.position.set(zone.cx+(R()-0.5)*zone.rx*2, 0, zone.cz+(R()-0.5)*zone.rz*2); scene.add(pg);
    ctx.crowdPeds.push({m:pg,cx:zone.cx,cz:zone.cz,rx:zone.rx,rz:zone.rz,ang:R()*Math.PI*2,spd:0.35+R()*0.35});
  }

  var carCols = [0xc8ccd0,0x1f3c88,0xf5c518,0xc0262c,0x2e7d32,0xeeeeee,0x455a64,0xd84315,0x6a1b9a,0x00838f,0x0277bd,0xad1457];
  ctx.RING_SPECS.forEach(function(sp, ri){
    var laneOffsets = sp.lanes===2 ? [-sp.laneW*0.5,sp.laneW*0.5] : [-sp.medW/2-sp.laneW*2.5,-sp.medW/2-sp.laneW*1.5,-sp.medW/2-sp.laneW*0.5,sp.medW/2+sp.laneW*0.5,sp.medW/2+sp.laneW*1.5,sp.medW/2+sp.laneW*2.5];
    laneOffsets.forEach(function(off, li){
      var count = ri>=4 ? 14 : 8;
      for(var ci=0;ci<count;ci++){
        var car = addCleanCar(carCols[(ci+li*3)%carCols.length], ri>=4?1.15:1, false); scene.add(car);
        ctx.cars.push({m:car,rad:sp.r+off,y:0.12,angle:(ci/count)*Math.PI*2+li*0.22,dir:off<0?1:-1,sp:0.065+ri*0.007,v:0});
      }
    });
  });

  var parkedCols = [0x1d4ed8,0x0f766e,0xb91c1c,0xd97706,0x4f46e5,0x0284c7], heliCols = [0x2563eb,0x16a34a,0xeab308,0xdc2626,0x0891b2];
  for(var fp=0;fp<4;fp++){ var fPlane=addAirplaneModel(1.65,parkedCols[fp]); scene.add(fPlane); ctx.flyingPlanes.push({m:fPlane,runwayX:4560,runwayZ:-340,cx:4210,cz:-340,rx:2500+fp*420,rz:1750+fp*310,baseY:320+fp*155,cycle:fp*0.25,spd:0.055+fp*0.008}); }
  for(var fh=0;fh<4;fh++){ var fHeli=addHelicopterModel(1.5,heliCols[fh]); scene.add(fHeli); ctx.flyingHelis.push({m:fHeli,cx:400+fh*220,cz:-200+fh*150,rx:1950+fh*520,rz:1850+fh*480,y:230+fh*95,ang:fh*1.57,spd:0.16+fh*0.03}); }
  var boatCols = [0x0f766e,0x1d4ed8,0xb45309,0x7c3aed];
  for(var sb=0;sb<4;sb++){ var boat=addSkyBoatModel(1.9,boatCols[sb]); scene.add(boat); ctx.skyBoats.push({m:boat,rx:2400+sb*580,rz:2300+sb*520,y:1180+sb*130,ang:sb*1.57,spd:0.075+sb*0.015}); }

  function collideBoxWithGate(oldX,oldZ,nx,nz,b,allowGateSides){
    var left=b.x-b.halfW-4, right=b.x+b.halfW+4, top=b.z-b.halfD-4, bot=b.z+b.halfD+4;
    if(!(nx>left && nx<right && nz>top && nz<bot)) return null;
    var wasInX=oldX>left&&oldX<right, wasInZ=oldZ>top&&oldZ<bot, nearGateX=Math.abs(nx-b.x)<b.gateHalf, nearGateZ=Math.abs(nz-b.z)<b.gateHalf;
    if(allowGateSides==='all4' && ((!wasInZ&&nearGateX)||(!wasInX&&nearGateZ))) return null;
    if(allowGateSides==='southOnly' && (!wasInZ&&nearGateX&&nz>b.z)) return null;
    var minD=Math.min(Math.abs(nx-left),Math.abs(right-nx),Math.abs(nz-top),Math.abs(bot-nz));
    if(minD===Math.abs(nx-left)) return {x:left-1.5,z:nz,hit:true};
    if(minD===Math.abs(right-nx)) return {x:right+1.5,z:nz,hit:true};
    if(minD===Math.abs(nz-top)) return {x:nx,z:top-1.5,hit:true};
    return {x:nx,z:bot+1.5,hit:true};
  }
  ctx.collideCitadelAndWalls = function(oldX,oldZ,nx,nz,pad){
    var cb=ctx.citadelBounds, dx=nx-cb.x, dz=nz-cb.z, dist=Math.hypot(dx,dz), ang=Math.atan2(dz,dx);
    if(Math.abs(ang)>=cb.gateHalfAng && dist<cb.outerR+pad && dist>cb.innerR-pad){
      var pushR=Math.hypot(oldX-cb.x,oldZ-cb.z)>=cb.outerR+pad?cb.outerR+pad+1:cb.innerR-pad-1;
      return {x:cb.x+Math.cos(ang)*pushR,z:cb.z+Math.sin(ang)*pushR,hit:true};
    }
    if(dist<cb.innerR-4) return {x:cb.x+Math.cos(ang)*(cb.innerR-2),z:cb.z+Math.sin(ang)*(cb.innerR-2),hit:true};
    var hitA=ctx.airportFenceBounds&&collideBoxWithGate(oldX,oldZ,nx,nz,ctx.airportFenceBounds,'all4'); if(hitA) return hitA;
    var hitR=ctx.refineryFenceBounds&&collideBoxWithGate(oldX,oldZ,nx,nz,ctx.refineryFenceBounds,'southOnly'); if(hitR) return hitR;
    var hitS=ctx.stadiumBounds&&collideBoxWithGate(oldX,oldZ,nx,nz,ctx.stadiumBounds,'southOnly'); if(hitS) return hitS;
    return {x:nx,z:nz,hit:false};
  };
};

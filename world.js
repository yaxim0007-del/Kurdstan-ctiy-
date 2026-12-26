(function(){
  var ROAD_CLEARANCE = { ringMargin: 145, gridStep: 190, maxSearchRings: 8 };

  var RING_HIGHWAY = {
    name: 'شەقامی خێرای ٦ سایدی هەولێر',
    type: 'highway',
    cx: 0, cz: 0, radius: 2150, width: 78, segments: 128, noTrafficLights: true
  };

  var MEGA_TOWER = {
    name: 'تاوەری مێگای هەولێر',
    type: 'megatower',
    x: 0, z: -640, radius: 130, baseW: 220, topY: 980
  };

  var AUTO_MARKET = {
    name: 'مەعرەزی ٥٠٠ سەیارەی هەولێر',
    type: 'automarket',
    x: -1120, z: 760, yardW: 520, yardD: 380, capacity: 500
  };

  var ERBIL_PARKS = [
    { name: 'پارکی سامی عەبدولڕەحمان', type: 'park', x: -1350, z: -720, w: 460, d: 380 },
    { name: 'پارکی شانەدەر', type: 'park', x: 780, z: 860, w: 380, d: 320 },
    { name: 'پارکی منارە', type: 'park', x: 1180, z: -480, w: 340, d: 300 }
  ];

  var MODERN_FACILITIES = [
    { name: 'نەخۆشخانەی هەولێر', type: 'facility', x: -620, z: -960, w: 150, d: 110, h: 78, color: 0x38bdf8 },
    { name: 'قوتابخانەی سەردەم', type: 'facility', x: 560, z: -920, w: 130, d: 95, h: 48, color: 0xfbbf24 },
    { name: 'مەلەوانگەی ئۆڵۆمپی', type: 'facility', x: 1480, z: 320, w: 140, d: 90, h: 24, color: 0x06b6d4 },
    { name: 'جیمی وەرزشی', type: 'facility', x: -1580, z: 180, w: 110, d: 95, h: 32, color: 0xf97316 },
    { name: 'مارکێتی گەورە', type: 'facility', x: 420, z: 360, w: 145, d: 105, h: 30, color: 0x22c55e }
  ];

  var ERBIL_CONSULATES = [
    { name: 'کونسوڵخانەی ئەمریکا', x: -510, z: -320 },
    { name: 'کونسوڵخانەی بەریتانیا', x: -340, z: -320 },
    { name: 'کونسوڵخانەی فەرەنسا', x: -425, z: -170 }
  ];

  var ERBIL_AIRPORT = {
    name: 'فڕۆکەخانەی نێودەوڵەتیی هەولێر',
    type: 'airport',
    x: 3420, z: -1940, angle: -0.35,
    runwayLen: 2240, runwayW: 132, yardW: 2480, yardD: 1320,
    minHighwayClearance: 320
  };

  function disposeObjectTree(root){
    if(!root) return;
    root.traverse(function(obj){
      if(obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
      if(obj.material){
        var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach(function(m){
          if(!m) return;
          ['map', 'emissiveMap', 'bumpMap', 'roughnessMap'].forEach(function(k){
            if(m[k] && typeof m[k].dispose === 'function') m[k].dispose();
          });
          if(typeof m.dispose === 'function') m.dispose();
        });
      }
    });
  }

  function getHighwayRadialOffset(x, z, ring){
    if(!ring) return null;
    var dx = x - ring.cx, dz = z - ring.cz;
    var dist = Math.hypot(dx, dz) || 1;
    var minSafeR = ring.halfWidth + ROAD_CLEARANCE.ringMargin;
    var delta = dist - ring.radius;
    if(Math.abs(delta) < minSafeR){
      var targetDist = delta >= 0 ? (ring.radius + minSafeR) : (ring.radius - minSafeR);
      var s = targetDist / dist;
      return { x: ring.cx + dx * s, z: ring.cz + dz * s };
    }
    return null;
  }

  function isPointOnAnyRoad(ctx, x, z, radiusPad){
    var pad = radiusPad || 65;
    var ring = ctx.ringHighwayBounds;
    if(ring){
      var d = Math.hypot(x - ring.cx, z - ring.cz);
      if(Math.abs(d - ring.radius) < ring.halfWidth + pad) return true;
    }
    var roads = ctx.roadSegments || ctx.roads;
    if(Array.isArray(roads)){
      for(var i = 0; i < roads.length; i++){
        var r = roads[i];
        if(!r || typeof r.x1 !== 'number') continue;
        var vx = r.x2 - r.x1, vz = r.z2 - r.z1;
        var lenSq = vx * vx + vz * vz || 1;
        var t = Math.max(0, Math.min(1, ((x - r.x1) * vx + (z - r.z1) * vz) / lenSq));
        var px = r.x1 + t * vx, pz = r.z1 + t * vz;
        if(Math.hypot(x - px, z - pz) < (r.halfWidth || 28) + pad) return true;
      }
    }
    return false;
  }

  function snapClearOfRoads(ctx, cfg, footprintRadius){
    var pad = (footprintRadius || 120) + 45;
    var ring = ctx.ringHighwayBounds;
    var x = cfg.x, z = cfg.z;

    if(ring){
      var fix = getHighwayRadialOffset(x, z, ring);
      if(fix){ x = fix.x; z = fix.z; }
    }
    if(!isPointOnAnyRoad(ctx, x, z, pad)){ cfg.x = x; cfg.z = z; return cfg; }

    var dirs = [
      [1,0],[-1,0],[0,1],[0,-1],
      [0.707,0.707],[-0.707,0.707],[0.707,-0.707],[-0.707,-0.707]
    ];
    for(var step = 1; step <= ROAD_CLEARANCE.maxSearchRings; step++){
      var rStep = step * ROAD_CLEARANCE.gridStep;
      for(var di = 0; di < dirs.length; di++){
        var nx = x + dirs[di][0] * rStep;
        var nz = z + dirs[di][1] * rStep;
        if(ring){
          var rFix = getHighwayRadialOffset(nx, nz, ring);
          if(rFix){ nx = rFix.x; nz = rFix.z; }
        }
        if(!isPointOnAnyRoad(ctx, nx, nz, pad)){ cfg.x = nx; cfg.z = nz; return cfg; }
      }
    }
    cfg.x = x; cfg.z = z;
    return cfg;
  }

  function purgeExtraEntities(ctx, scene){
    ctx.decoyBoat = null;
    ctx.decoyBoats = [];
    if(Array.isArray(ctx.places)){
      ctx.places = ctx.places.filter(function(p){
        return p && p.type !== 'decoyBoat' && !/decoy.?boat|فریو/i.test(String(p.name || ''));
      });
    }
    var removeList = [];
    scene.traverse(function(obj){
      var k = (obj.userData && obj.userData.kind) || '';
      if(k === 'decoyBoat') removeList.push(obj);
    });
    removeList.forEach(function(item){
      if(item.parent) item.parent.remove(item);
      disposeObjectTree(item);
    });
  }

  function createCitadelAndDiplomacy(ctx, scene){
    ctx.citadelBounds = { x: 0, z: 0, outerR: 410 };
    ctx.diplomaticZoneBounds = { x: -420, z: -260, halfW: 220, halfD: 220 };

    var citadel = new THREE.Mesh(
      new THREE.CylinderGeometry(240, 390, 62, 24),
      new THREE.MeshStandardMaterial({ color: 0x9a7b56, roughness: 0.92 })
    );
    citadel.position.y = 31;
    citadel.userData = { kind: 'citadel', owned: true };
    scene.add(citadel);
    ctx.places.push({ name: 'قەڵای هەولێر', type: 'citadel', x: 0, z: 0 });

    var dipGroup = new THREE.Group();
    dipGroup.position.set(ctx.diplomaticZoneBounds.x, 0, ctx.diplomaticZoneBounds.z);
    dipGroup.userData = { kind: 'diplomaticZone', owned: true };
    ERBIL_CONSULATES.forEach(function(c){
      var m = new THREE.Mesh(
        new THREE.BoxGeometry(74, 34, 58),
        new THREE.MeshStandardMaterial({ color: 0xdbeafe, emissive: 0x1d4ed8, emissiveIntensity: 0.08 })
      );
      m.position.set(c.x - ctx.diplomaticZoneBounds.x, 17, c.z - ctx.diplomaticZoneBounds.z);
      m.userData = { kind: 'consulate', owned: true };
      dipGroup.add(m);
      ctx.places.push({ name: c.name, type: 'consulate', x: c.x, z: c.z });
    });
    scene.add(dipGroup);
    ctx.diplomaticZone = dipGroup;
  }

  function createRingHighway(ctx, scene, cfg){
    var g = new THREE.Group();
    g.userData = { kind: cfg.type, name: cfg.name, owned: true, noTrafficLights: true };

    var roadGeo = new THREE.RingGeometry(cfg.radius - cfg.width * 0.5, cfg.radius + cfg.width * 0.5, cfg.segments, 1);
    roadGeo.rotateX(-Math.PI / 2);
    var road = new THREE.Mesh(roadGeo, new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.86, side: THREE.DoubleSide }));
    road.position.y = 0.35;
    road.userData = { kind: 'highwayRoad', owned: true };
    g.add(road);

    var medGeo = new THREE.RingGeometry(cfg.radius - 2.6, cfg.radius + 2.6, cfg.segments, 1);
    medGeo.rotateX(-Math.PI / 2);
    var median = new THREE.Mesh(medGeo, new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.14, side: THREE.DoubleSide }));
    median.position.y = 0.56;
    median.userData = { kind: 'highwayMedian', owned: true };
    g.add(median);

    var dashCount = cfg.segments;
    var laneOffsets = [-22, -10.5, 10.5, 22];
    var dummy = new THREE.Object3D();
    var dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.18, 12), new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }), dashCount * laneOffsets.length);
    var di = 0;
    for(var i = 0; i < dashCount; i++){
      var ang = (i / dashCount) * Math.PI * 2;
      for(var lo = 0; lo < laneOffsets.length; lo++){
        var r = cfg.radius + laneOffsets[lo];
        dummy.position.set(Math.cos(ang) * r, 0.48, Math.sin(ang) * r);
        dummy.rotation.set(0, -ang + Math.PI * 0.5, 0);
        dummy.updateMatrix();
        dashes.setMatrixAt(di++, dummy.matrix);
      }
    }
    dashes.userData = { kind: 'highwayDashes', owned: true };
    g.add(dashes);

    var lampCount = 64;
    var poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.65, 16, 8), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 }), lampCount);
    var bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.85, 1.4), new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde68a, emissiveIntensity: 0.18 }), lampCount);
    for(var li = 0; li < lampCount; li++){
      var a = (li / lampCount) * Math.PI * 2;
      var px = Math.cos(a) * cfg.radius, pz = Math.sin(a) * cfg.radius;
      dummy.position.set(px, 8.2, pz); dummy.rotation.set(0, -a, 0); dummy.updateMatrix();
      poles.setMatrixAt(li, dummy.matrix);
      dummy.position.set(px, 16.3, pz); dummy.rotation.set(0, -a + Math.PI * 0.5, 0); dummy.updateMatrix();
      bulbs.setMatrixAt(li, dummy.matrix);
    }
    poles.userData = { kind: 'highwayPole', owned: true };
    bulbs.userData = { kind: 'highwayBulb', owned: true };
    g.add(poles, bulbs);

    scene.add(g);
    ctx.ringHighway = g;
    ctx.ringHighwayBounds = { cx: cfg.cx, cz: cfg.cz, radius: cfg.radius, halfWidth: cfg.width * 0.5, noTrafficLights: true };
    ctx.places.push({ name: cfg.name, type: cfg.type, x: cfg.radius, z: 0 });
  }

  function createMegaTower(ctx, scene, cfg){
    snapClearOfRoads(ctx, cfg, cfg.baseW * 0.9);
    var g = new THREE.Group();
    g.position.set(cfg.x, 0, cfg.z);
    g.userData = { kind: cfg.type, name: cfg.name, owned: true };

    var tower = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.baseW * 0.22, cfg.baseW * 0.45, cfg.topY, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x38bdf8, emissiveIntensity: 0.1, metalness: 0.65, roughness: 0.35 })
    );
    tower.position.y = cfg.topY * 0.5;
    tower.userData = { kind: 'megaTowerBody', owned: true };
    g.add(tower);

    scene.add(g);
    ctx.megaTower = g;
    ctx.megaTowerBounds = { x: cfg.x, z: cfg.z, radius: cfg.radius, topY: cfg.topY };
    ctx.places.push({ name: cfg.name, type: cfg.type, x: cfg.x, z: cfg.z });
  }

  function createFacilities(ctx, scene, list){
    var g = new THREE.Group();
    g.userData = { kind: 'facilitiesGroup', owned: true };
    list.forEach(function(f){
      snapClearOfRoads(ctx, f, Math.max(f.w, f.d) * 0.6);
      var b = new THREE.Mesh(
        new THREE.BoxGeometry(f.w, f.h, f.d),
        new THREE.MeshStandardMaterial({ color: f.color, emissive: f.color, emissiveIntensity: 0.08, roughness: 0.5 })
      );
      b.position.set(f.x, f.h * 0.5, f.z);
      b.userData = { kind: 'facility', name: f.name, owned: true };
      g.add(b);
      ctx.places.push({ name: f.name, type: f.type, x: f.x, z: f.z });
    });
    scene.add(g);
    ctx.facilitiesGroup = g;
  }

  function createAutoMarket(ctx, scene, cfg){
    snapClearOfRoads(ctx, cfg, Math.max(cfg.yardW, cfg.yardD) * 0.55);
    var g = new THREE.Group();
    g.position.set(cfg.x, 0, cfg.z);
    g.userData = { kind: cfg.type, name: cfg.name, owned: true };

    var yard = new THREE.Mesh(new THREE.BoxGeometry(cfg.yardW, 1.4, cfg.yardD), new THREE.MeshStandardMaterial({ color: 0x272c35, roughness: 0.85 }));
    yard.position.y = 0.7;
    g.add(yard);

    var showroomGlass = new THREE.Mesh(
      new THREE.BoxGeometry(190, 22, 92),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x38bdf8, emissiveIntensity: 0.1, transparent: true, opacity: 0.75 })
    );
    showroomGlass.position.set(0, 12, -cfg.yardD * 0.25);
    showroomGlass.userData = { kind: 'marketGlass', owned: true };
    g.add(showroomGlass);

    var laneMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.08 });
    for(var lz = -10; lz <= 155; lz += 34){
      var strip = new THREE.Mesh(new THREE.BoxGeometry(cfg.yardW * 0.76, 0.3, 1.4), laneMat);
      strip.position.set(0, 1.56, lz);
      strip.userData = { kind: 'marketLaneLight', owned: true };
      g.add(strip);
    }

    var garageDeckYs = [15.8, 29.8, 43.8];
    for(var gy = 0; gy < garageDeckYs.length; gy++){
      for(var gx = 48; gx <= 212; gx += 54){
        var lamp = new THREE.Mesh(new THREE.BoxGeometry(12, 1.1, 4.5), laneMat);
        lamp.position.set(gx, garageDeckYs[gy], -100);
        lamp.userData = { kind: 'garageLamp', owned: true };
        g.add(lamp);
      }
    }

    // ٥٠٠ سەیارەی نمایش بە InstancedMesh
    var carCount = cfg.capacity || 500;
    var carsInst = new THREE.InstancedMesh(new THREE.BoxGeometry(4.6, 1.8, 9.8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.55, roughness: 0.35 }), carCount);
    var cDummy = new THREE.Object3D();
    var cols = 25, rows = Math.ceil(carCount / cols);
    var idx = 0;
    for(var r = 0; r < rows && idx < carCount; r++){
      for(var c = 0; c < cols && idx < carCount; c++){
        cDummy.position.set(-220 + c * 18.2, 2.3, -12 + r * 14.5);
        cDummy.rotation.set(0, 0, 0);
        cDummy.updateMatrix();
        carsInst.setMatrixAt(idx++, cDummy.matrix);
      }
    }
    carsInst.userData = { kind: 'marketCars', owned: true };
    g.add(carsInst);

    scene.add(g);
    ctx.autoMarket = g;
    ctx.autoMarketBounds = { x: cfg.x, z: cfg.z, halfW: cfg.yardW * 0.5, halfD: cfg.yardD * 0.5, capacity: carCount };
    ctx.places.push({ name: cfg.name, type: cfg.type, x: cfg.x, z: cfg.z });
  }

  function createParks(ctx, scene, parks){
    ctx.parkBounds = [];
    parks.forEach(function(p){
      snapClearOfRoads(ctx, p, Math.max(p.w, p.d) * 0.52);
      var mesh = new THREE.Mesh(
        new THREE.BoxGeometry(p.w, 1.4, p.d),
        new THREE.MeshStandardMaterial({ color: 0x166534, emissive: 0x052e16, emissiveIntensity: 0.05, roughness: 0.9 })
      );
      mesh.position.set(p.x, 0.7, p.z);
      mesh.userData = { kind: 'park', name: p.name, owned: true };
      scene.add(mesh);
      ctx.parkBounds.push({ name: p.name, x: p.x, z: p.z, halfW: p.w * 0.5, halfD: p.d * 0.5, topY: 1.4 });
      ctx.places.push({ name: p.name, type: p.type, x: p.x, z: p.z });
    });
  }

  function placeAirportClearOfRoads(ctx, cfg){
    var ring = ctx.ringHighwayBounds;
    var radiusPad = Math.max(cfg.yardW, cfg.yardD) * 0.56;
    if(ring){
      var dx = cfg.x - ring.cx, dz = cfg.z - ring.cz;
      var dist = Math.hypot(dx, dz) || 1;
      var safeOuterR = ring.radius + ring.halfWidth + cfg.minHighwayClearance + radiusPad * 0.5;
      if(dist < safeOuterR){
        cfg.x = ring.cx + (dx / dist) * safeOuterR;
        cfg.z = ring.cz + (dz / dist) * safeOuterR;
      }
    }
    snapClearOfRoads(ctx, cfg, radiusPad);
  }

  function createAirport(ctx, scene, cfg){
    placeAirportClearOfRoads(ctx, cfg);
    var g = new THREE.Group();
    g.position.set(cfg.x, 0, cfg.z);
    g.rotation.y = cfg.angle;
    g.userData = { kind: cfg.type, name: cfg.name, owned: true };

    var apron = new THREE.Mesh(new THREE.BoxGeometry(cfg.yardW, 1.2, cfg.yardD), new THREE.MeshStandardMaterial({ color: 0x272c35, roughness: 0.9 }));
    apron.position.y = 0.6;
    g.add(apron);

    var runwayMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.85 });
    [-0.26, -0.40].forEach(function(mul){
      var r = new THREE.Mesh(new THREE.BoxGeometry(cfg.runwayLen, 0.45, cfg.runwayW), runwayMat);
      r.position.set(0, 1.35, cfg.yardD * mul);
      r.userData = { kind: 'airportRunway', owned: true };
      g.add(r);
    });

    // دەروازەی فەرمی + دیواری دەوری مەتار
    var gateHalfW = 84, gateZ = cfg.yardD * 0.5, wallH = 20, wallT = 14;
    var gateArch = new THREE.Mesh(
      new THREE.BoxGeometry(gateHalfW * 2 + 44, 10, 22),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35 })
    );
    gateArch.position.set(0, 36, gateZ);
    gateArch.userData = { kind: 'airportGate', owned: true };
    g.add(gateArch);

    var wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
    var segW = (cfg.yardW - gateHalfW * 2) * 0.5;
    var w1 = new THREE.Mesh(new THREE.BoxGeometry(segW, wallH, wallT), wallMat); w1.position.set(-gateHalfW - segW * 0.5, wallH * 0.5, gateZ);
    var w2 = new THREE.Mesh(new THREE.BoxGeometry(segW, wallH, wallT), wallMat); w2.position.set(gateHalfW + segW * 0.5, wallH * 0.5, gateZ);
    var w3 = new THREE.Mesh(new THREE.BoxGeometry(cfg.yardW, wallH, wallT), wallMat); w3.position.set(0, wallH * 0.5, -gateZ);
    var w4 = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, cfg.yardD), wallMat); w4.position.set(-cfg.yardW * 0.5, wallH * 0.5, 0);
    var w5 = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, cfg.yardD), wallMat); w5.position.set(cfg.yardW * 0.5, wallH * 0.5, 0);
    [w1, w2, w3, w4, w5].forEach(function(w){ w.userData = { kind: 'airportFence', owned: true }; g.add(w); });

    // پڕۆژەکتۆری سووڕاوەی تاوەر + ڕووناکیی ڕێڕەو
    var beaconMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.35 });
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(5, 10, 8), beaconMat);
    beacon.position.set(170, 141, cfg.yardD * 0.18);
    beacon.userData = { kind: 'airportLight', owned: true };
    g.add(beacon);

    var beamGeo = new THREE.ConeGeometry(42, 260, 14, 1, true);
    beamGeo.translate(0, -130, 0);
    beamGeo.rotateX(Math.PI * 0.5);
    var searchMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    var searchPivot = new THREE.Group();
    searchPivot.position.set(170, 144, cfg.yardD * 0.18);
    var searchCone = new THREE.Mesh(beamGeo, searchMat);
    searchCone.rotation.set(0.26, 0, 0);
    searchPivot.add(searchCone);
    searchPivot.userData = { kind: 'airportSearchlight', owned: true };
    g.add(searchPivot);

    // تەیارە و کۆپتەری وەستاو بە InstancedMesh
    var staticPlanes = new THREE.InstancedMesh(new THREE.BoxGeometry(82, 10, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }), 24);
    var sDummy = new THREE.Object3D();
    for(var si = 0; si < 24; si++){
      sDummy.position.set(-1020 + si * 92, 6.2, cfg.yardD * 0.08 + (si % 2 === 0 ? 35 : -25));
      sDummy.rotation.set(0, (si % 2 === 0 ? 0.18 : -0.18), 0);
      sDummy.updateMatrix();
      staticPlanes.setMatrixAt(si, sDummy.matrix);
    }
    staticPlanes.userData = { kind: 'airportStaticPlane', owned: true };
    g.add(staticPlanes);

    // تەیارە و کۆپتەری چالاک
    function makeJet(hex){
      var m = new THREE.Group();
      var b = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 82, 10), new THREE.MeshStandardMaterial({ color: hex }));
      b.rotation.x = Math.PI * 0.5;
      var w = new THREE.Mesh(new THREE.BoxGeometry(92, 2.2, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      m.add(b, w);
      return m;
    }
    function makeCopter(hex){
      var m = new THREE.Group();
      var c = new THREE.Mesh(new THREE.BoxGeometry(9.5, 6.2, 22), new THREE.MeshStandardMaterial({ color: hex }));
      var r = new THREE.Mesh(new THREE.BoxGeometry(32, 0.7, 2.4), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
      r.position.y = 4.6;
      m.add(c, r);
      m.userData = { rotor: r };
      return m;
    }

    var jets = [
      { mesh: makeJet(0x0284c7), phase: 0.0, speed: 0.22, laneZ: -cfg.yardD * 0.26, mode: 'takeoff' },
      { mesh: makeJet(0xdc2626), phase: 0.5, speed: 0.20, laneZ: -cfg.yardD * 0.40, mode: 'landing' }
    ];
    var copters = [
      { mesh: makeCopter(0xf59e0b), phase: 0.15, speed: 0.25, padX: 520, padZ: cfg.yardD * 0.34 },
      { mesh: makeCopter(0x16a34a), phase: 0.65, speed: 0.23, padX: 840, padZ: cfg.yardD * 0.34 }
    ];
    jets.forEach(function(j){ j.mesh.userData = { kind: 'airportActiveJet', owned: true }; g.add(j.mesh); });
    copters.forEach(function(c){ c.mesh.userData = { kind: 'airportActiveCopter', owned: true }; g.add(c.mesh); });

    scene.add(g);
    ctx.airport = g;
    ctx.airportBounds = { x: cfg.x, z: cfg.z, halfW: cfg.yardW * 0.5, halfD: cfg.yardD * 0.5, angle: cfg.angle, requireGate: true, runwayLen: cfg.runwayLen };
    ctx.airportGate = { localX: 0, localZ: gateZ, halfW: gateHalfW, entryDepth: 95 };
    ctx.airportTraffic = { jets: jets, copters: copters, runwayLen: cfg.runwayLen };
    ctx.airportFloodlights = { searchPivot: searchPivot, searchMat: searchMat, level: 0 };
    ctx.places.push({ name: cfg.name, type: cfg.type, x: cfg.x, z: cfg.z });
  }

  function buildErbilWorld(ctx, scene){
    ctx.places = [];

    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(16000, 16000),
      new THREE.MeshStandardMaterial({ color: 0x1b232d, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.userData = { kind: 'ground', owned: true };
    scene.add(ground);

    createRingHighway(ctx, scene, RING_HIGHWAY);
    createCitadelAndDiplomacy(ctx, scene);
    createMegaTower(ctx, scene, Object.assign({}, MEGA_TOWER));
    createFacilities(ctx, scene, MODERN_FACILITIES.map(function(f){ return Object.assign({}, f); }));
    createAutoMarket(ctx, scene, Object.assign({}, AUTO_MARKET));
    createParks(ctx, scene, ERBIL_PARKS.map(function(p){ return Object.assign({}, p); }));
    createAirport(ctx, scene, Object.assign({}, ERBIL_AIRPORT));
    purgeExtraEntities(ctx, scene);
  }

  window.ErbilWorld = {
    buildErbilWorld: buildErbilWorld,
    disposeObjectTree: disposeObjectTree,
    isPointOnAnyRoad: isPointOnAnyRoad
  };
})();

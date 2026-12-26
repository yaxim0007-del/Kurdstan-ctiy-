(function(G){
  var RING_SPECS = [
    { r: 440,  name: 'شەقامی ٣٠ مەتری',           lanes: 2, laneW: 9.5,  medW: 2.0,  service: false, overpass: false },
    { r: 840,  name: 'شەقامی ٦٠ مەتری',           lanes: 4, laneW: 9.0,  medW: 8.5,  service: false, overpass: false },
    { r: 1320, name: 'شەقامی ١٠٠ مەتری',          lanes: 4, laneW: 10.5, medW: 13.0, service: false, overpass: true  },
    { r: 1920, name: 'شەقامی ١٢٠ مەتری',          lanes: 6, laneW: 10.0, medW: 14.0, service: true,  srvW: 13.5, bufW: 12.0, overpass: true },
    { r: 2620, name: 'شەقامی ١٥٠ مەتری',          lanes: 6, laneW: 11.2, medW: 17.0, service: true,  srvW: 16.0, bufW: 14.5, overpass: true },
    { r: 3560, name: 'شەقامی دەوری شار (٦ سایدی)', lanes: 6, laneW: 11.8, medW: 18.0, service: true,  srvW: 15.0, bufW: 13.5, overpass: false },
    { r: 4850, name: 'شەقامی هەولێری گەورە',      lanes: 6, laneW: 12.0, medW: 18.0, service: true,  srvW: 15.0, bufW: 14.0, overpass: false }
  ];
  var RADIAL_NAMES = [
    'شەقامی کۆیە','شەقامی پیرمام','شەقامی بەحرکە','شەقامی سەڵاحەدین',
    'شەقامی مووسڵ','شەقامی گوێڕ','شەقامی مەخموور','شەقامی خەبات',
    'شەقامی کەرکووک','شەقامی دارەتوو','شەقامی شاوێس','شەقامی شەقڵاوە',
    'شەقامی قوشتەپە','شەقامی شەمامک','ڕێگای عەنکاوە','ڕێگای دەشتی هەولێر'
  ];
  var RADIAL_ANGLES = RADIAL_NAMES.map(function(_, i){ return i * Math.PI * 2 / RADIAL_NAMES.length; });

  G.buildRoads = function(ctx){
    var scene = ctx.scene, box = ctx.box, ball = ctx.ball, addPoleSign = ctx.addPoleSign, places = ctx.places;
    var trafficLights = [];

    function addRingBand(rIn, rOut, col, y, po){
      var m = new THREE.Mesh(new THREE.RingGeometry(Math.max(1, rIn), rOut, 240), new THREE.MeshLambertMaterial({
        color: col, depthWrite: y <= 0.12, polygonOffset: !!po, polygonOffsetFactor: po || 0, polygonOffsetUnits: po || 0
      }));
      m.rotation.x = -Math.PI/2; m.position.y = y; scene.add(m);
    }
    function addTrafficLight(x, z, phase){
      var g = new THREE.Group(); g.position.set(x, 0, z);
      box(0.9,17,0.9,0x2f333a,0,8.5,0,g); box(2.5,6,2.5,0x15181e,0,15.5,0,g);
      var r = new THREE.MeshBasicMaterial({color:0x330808}), y = new THREE.MeshBasicMaterial({color:0x332806}), gr = new THREE.MeshBasicMaterial({color:0x082b10});
      ball(0.75,r,0,17.2,1.45,g); ball(0.75,y,0,15.5,1.45,g); ball(0.75,gr,0,13.8,1.45,g);
      scene.add(g);
      trafficLights.push({x:x, z:z, phase:phase, mats:[r,y,gr], state:2});
    }
    function addOverpass(angle, sp){
      var len = (sp.outerEdge - sp.rIn) + 130, g = new THREE.Group();
      g.position.set(Math.cos(angle)*sp.r, 0, Math.sin(angle)*sp.r); g.rotation.y = -angle + Math.PI/2;
      box(22,1.5,len,0x626b78,0,12.5,0,g);
      box(1,1.9,len,0xe8edf2,-10.5,13.7,0,g); box(1,1.9,len,0xe8edf2,10.5,13.7,0,g);
      [-1,1].forEach(function(s){
        var rm = box(21,1.3,52,0x565f6b,0,6.3,s*(len/2+20),g); rm.rotation.x = s*-0.23;
      });
      scene.add(g);
    }

    RING_SPECS.forEach(function(sp, ri){
      var half = (sp.lanes * sp.laneW)/2 + sp.medW/2;
      sp.rIn = sp.r - half; sp.rOut = sp.r + half;
      addRingBand(sp.rIn, sp.rOut, 0x454b57, 0.04, -(ri+1));
      if(sp.lanes === 2) addRingBand(sp.r-0.75, sp.r+0.75, 0xf2e394, 0.08, -(ri+10));
      else addRingBand(sp.r-sp.medW/2, sp.r+sp.medW/2, 0x579e54, 0.10, -(ri+12));
      var out = sp.rOut;
      if(sp.service){
        addRingBand(sp.rIn-sp.bufW, sp.rIn, 0x67ad5b, 0.06, -(ri+6));
        addRingBand(sp.rIn-sp.bufW-sp.srvW, sp.rIn-sp.bufW, 0x383e48, 0.05, -(ri+4));
        addRingBand(sp.rOut, sp.rOut+sp.bufW, 0x67ad5b, 0.06, -(ri+6));
        addRingBand(sp.rOut+sp.bufW, sp.rOut+sp.bufW+sp.srvW, 0x383e48, 0.05, -(ri+4));
        out = sp.rOut + sp.bufW + sp.srvW;
      }
      sp.outerEdge = out;
      sp.innerEdge = sp.service ? (sp.rIn - sp.bufW - sp.srvW) : sp.rIn;
      var sa = ri * 0.55;
      addPoleSign(sp.name,'#1c2a4a','#ffd35a',Math.cos(sa)*(out+28),26,Math.sin(sa)*(out+28),84);
      places.push({name:sp.name, type:'street', x:Math.cos(sa)*sp.r, z:Math.sin(sa)*sp.r});
    });

    RADIAL_ANGLES.forEach(function(a, ai){
      var road = box(30,0.08,4650,0x454b57,Math.cos(a)*2545,0.03,Math.sin(a)*2545);
      road.rotation.y = -a + Math.PI/2;
      addPoleSign(RADIAL_NAMES[ai],'#223344','#fff',Math.cos(a)*3780,26,Math.sin(a)*3780,66);
      places.push({name:RADIAL_NAMES[ai], type:'street', x:Math.cos(a)*1560, z:Math.sin(a)*1560});
      RING_SPECS.forEach(function(sp, ri){
        if(sp.overpass) addOverpass(a, sp);
        addTrafficLight(Math.cos(a)*(sp.outerEdge+20), Math.sin(a)*(sp.outerEdge+20), (ai+ri)%3);
      });
    });

    return { RING_SPECS: RING_SPECS, RADIAL_ANGLES: RADIAL_ANGLES, trafficLights: trafficLights };
  };
})(window.CityParts = window.CityParts || {});

(function(G){
  var DISTRICTS = [
    'بازاڕ و قەیسەری','تەیراوە','سێتاقان','ئیسکان','بەختیاری','عەنکاوە','کوردستان','شۆڕش','دارەتوو','بنەسڵاوە','کەسنەزان','بەحرکە','شاوێس','حەسارۆک','ماستەرپلان','ڕزگاری','نەورۆز','باداوا','سەیداوە','ڕۆشنبیری'
  ];
  G.buildStructures = function(ctx){
    var scene = ctx.scene, box = ctx.box, ball = ctx.ball, addPoleSign = ctx.addPoleSign, places = ctx.places;
    var RING_SPECS = ctx.RING_SPECS, RADIAL_ANGLES = ctx.RADIAL_ANGLES;
    var bounds = { citadel: {x:0,z:-95,outerR:128,innerR:72,gateHalfAng:0.14}, airport:null, refinery:null, stadium:null };
    var buildingsCount = 0, pop = 0, popCap = 0;

    // قەڵا
    var mound = new THREE.Mesh(new THREE.CylinderGeometry(88,128,24,48), new THREE.MeshLambertMaterial({color:0xc49a6c}));
    mound.position.set(0,12,-95); scene.add(mound);
    addPoleSign('قەڵای هەولێر','#7a4b24','#ffd35a',0,42,-95,62);
    places.push({name:'قەڵای هەولێر',type:'landmark',x:0,z:-20});

    // قەیسەری
    var qg = new THREE.Group(); qg.position.set(130,0,145);
    box(230,0.45,165,0xcab99b,0,0.22,0,qg);
    addPoleSign('بازاڕی گەورەی قەیسەری','#6b3e1e','#ffd35a',0,26,0,76,qg);
    scene.add(qg);
    places.push({name:'بازاڕی گەورەی قەیسەری',type:'landmark',x:130,z:223,isQaysari:true});

    // فڕۆکەخانەی گەورەی هەولێر (٤ دەرگە)
    var aW=1920, aD=1320, aGate=135, ax=4560, az=0;
    bounds.airport = {x:ax, z:az, halfW:aW/2, halfD:aD/2, gateHalf:aGate/2};
    var ag = new THREE.Group(); ag.position.set(ax,0,az);
    box(aW,0.35,aD,0x565c66,0,0.18,0,ag);
    box(aW-160,0.5,128,0x2a303a,0,0.28,-340,ag);
    box(660,62,145,0xdce5f0,0,31,370,ag);
    addPoleSign('فڕۆکەخانەی نێودەوڵەتیی هەولێر','#102a43','#ffd35a',0,122,370,165,ag);
    scene.add(ag);
    places.push({name:'فڕۆکەخانەی نێودەوڵەتیی هەولێر',type:'landmark',x:ax,z:az+aD/2+45});

    // پاڵاوگەی نەوتی هەولێر (دیواری چواردەور + تەنیا ١ دەرگە)
    var rW=720, rD=540, rGate=95, rx=5980, rz=-1160;
    bounds.refinery = {x:rx, z:rz, halfW:rW/2, halfD:rD/2, gateHalf:rGate/2};
    var rg = new THREE.Group(); rg.position.set(rx,0,rz);
    box(rW,0.35,rD,0x475569,0,0.18,0,rg);
    box(rW,26,10,0x64748b,0,13,-rD/2,rg); box(10,26,rD,0x64748b,-rW/2,13,0,rg); box(10,26,rD,0x64748b,rW/2,13,0,rg);
    var segR = (rW-rGate)/2;
    box(segR,26,10,0x64748b,-(rGate/2+segR/2),13,rD/2,rg); box(segR,26,10,0x64748b,(rGate/2+segR/2),13,rD/2,rg);
    addPoleSign('پاڵاوگەی نەوتی هەولێر','#1e293b','#ffd35a',0,195,0,120,rg);
    scene.add(rg);
    places.push({name:'پاڵاوگەی نەوتی هەولێر',type:'landmark',x:rx,z:rz+rD/2+45});

    // یاریگای فرانسۆ هەریری (بێ کورسی هاندەر + دەروازە)
    var sW=560, sD=410, sGate=80, sx=3120, sz=1220;
    bounds.stadium = {x:sx, z:sz, halfW:sW/2, halfD:sD/2, gateHalf:sGate/2};
    var sg = new THREE.Group(); sg.position.set(sx,0,sz);
    box(sW,0.4,sD,0x4b5563,0,0.2,0,sg); box(sW-76,0.55,sD-76,0x22a34b,0,0.32,0,sg);
    var segS = (sW-sGate)/2;
    box(sW,16,8,0xdce3ec,0,8,-sD/2,sg); box(8,16,sD,0xdce3ec,-sW/2,8,0,sg); box(8,16,sD,0xdce3ec,sW/2,8,0,sg);
    box(segS,16,8,0xdce3ec,-(sGate/2+segS/2),8,sD/2,sg); box(segS,16,8,0xdce3ec,(sGate/2+segS/2),8,sD/2,sg);
    addPoleSign('یاریگای فرانسۆ هەریری','#163a63','#ffd35a',0,78,0,126,sg);
    scene.add(sg);
    places.push({name:'یاریگای فرانسۆ هەریری',type:'landmark',x:sx,z:sz+sD/2+40});

    // گەڕەک و پڕۆژەکان
    [640, 1080, 1620, 2270, 3080, 4120, 5450].forEach(function(r, bi){
      for(var k=0; k<14; k++){
        var ang = (k/14)*Math.PI*2 + bi*0.18;
        var dx = Math.cos(ang)*r, dz = Math.sin(ang)*r;
        if(Math.hypot(dx-ax, dz-az) < 1200 || Math.hypot(dx-rx, dz-rz) < 650 || Math.hypot(dx-sx, dz-sz) < 520) continue;
        var name = DISTRICTS[(bi*14+k)%DISTRICTS.length] + ' #' + (bi*14+k+1);
        places.push({name:name, type:'district', x:dx, z:dz});
        var grp = new THREE.Group(); grp.position.set(dx,0,dz); grp.rotation.y = -ang+Math.PI/2;
        for(var b=0; b<6; b++){
          var h = bi >= 2 ? 26+(b%3)*12 : 12+(b%2)*6;
          box(18,h,16,0xd8cfc0,(b-2.5)*24,h/2,0,grp);
          buildingsCount++;
        }
        popCap += 40; pop += 28;
        scene.add(grp);
      }
    });

    return { bounds: bounds, buildingsCount: buildingsCount, pop: pop, popCap: popCap, stadiumGroup: sg };
  };
})(window.CityParts = window.CityParts || {});

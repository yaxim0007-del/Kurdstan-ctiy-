window.buildWorld = function(ctx){
  var THREE = window.THREE, scene = ctx.scene, R = Math.random;
  var M = function(c){ return new THREE.MeshLambertMaterial({ color: c }); };
  var MC = {}, BG = {}, SG = {}, SC = {};

  function box(w,h,d,c,x,y,z,p){
    var k = w+','+h+','+d;
    var g = BG[k] || (BG[k] = new THREE.BoxGeometry(w,h,d));
    var mt = (c && c.isMaterial) ? c : (MC[c] || (MC[c] = M(c)));
    var m = new THREE.Mesh(g, mt);
    m.position.set(x,y,z);
    (p || scene).add(m);
    return m;
  }
  function ball(r,c,x,y,z,p){
    var g = SG[r] || (SG[r] = new THREE.SphereGeometry(r,10,8));
    var mt = (c && c.isMaterial) ? c : (MC['b'+c] || (MC['b'+c] = M(c)));
    var m = new THREE.Mesh(g, mt);
    m.position.set(x,y,z);
    (p || scene).add(m);
    return m;
  }

  function tex(t,bg,fg){
    var c = document.createElement('canvas'); c.width = 640; c.height = 148;
    var x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0,0,640,148);
    x.direction = 'rtl';
    x.fillStyle = fg;
    x.font = 'bold 38px "Noto Naskh Arabic", Tahoma, Arial, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(String(t || '').trim(), 320, 76);
    var tObj = new THREE.CanvasTexture(c);
    tObj.minFilter = THREE.LinearFilter;
    return tObj;
  }
  function sign(t,bg,fg,x,y,z,w,p){
    var key = t+bg+fg;
    var mat = SC[key] || (SC[key] = new THREE.MeshBasicMaterial({ map: tex(t,bg,fg), side: THREE.DoubleSide }));
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, w*0.23), mat);
    m.position.set(x,y,z);
    (p || scene).add(m);
    return m;
  }
  function addPoleSign(t,bg,fg,x,y,z,w,p){
    var g = new THREE.Group();
    g.position.set(x,0,z);
    box(1.5, y, 1.5, 0x3a404a, 0, y/2, 0, g);
    sign(t,bg,fg,0,y+w*0.12,0,w,g);
    (p || scene).add(g);
    return g;
  }
  function addRingBand(rInner, rOuter, color, y, polyOffset){
    var mat = new THREE.MeshLambertMaterial({
      color: color,
      depthWrite: y <= 0.12,
      polygonOffset: !!polyOffset,
      polygonOffsetFactor: polyOffset || 0,
      polygonOffsetUnits: polyOffset || 0
    });
    var m = new THREE.Mesh(new THREE.RingGeometry(Math.max(1, rInner), rOuter, 360), mat);
    m.rotation.x = -Math.PI/2;
    m.position.y = y;
    scene.add(m);
    return m;
  }
  function addTree(grp, x, z, scale){
    var s = scale || 1, t = new THREE.Group();
    t.position.set(x, 0, z);
    box(1.2*s, 6.5*s, 1.2*s, 0x6b4a2b, 0, 3.25*s, 0, t);
    ball(4.8*s, 0x2fa84f, 0, 8.8*s, 0, t);
    ball(3.4*s, 0x3bc25d, 1.8*s, 10.6*s, 1.2*s, t);
    grp.add(t);
  }
  function addCleanHouse(grp, x, z, w, h, d, wallCol, roofCol, isApt){
    var hg = new THREE.Group();
    hg.position.set(x, 0, z);
    box(w+2.0, 1.0, d+2.0, 0x727882, 0, 0.5, 0, hg);
    box(w, h, d, wallCol, 0, 1.0 + h/2, 0, hg);
    var floors = isApt ? Math.max(4, Math.min(12, Math.floor(h/5.4))) : 1;
    for(var f=0; f<floors; f++){
      var wy = 3.2 + f*5.2;
      [-w*0.28, 0, w*0.28].forEach(function(wx){
        box(w*0.16, 2.0, 0.45, 0x2c4763, wx, wy, d/2+0.15, hg);
        box(w*0.16, 2.0, 0.45, 0x2c4763, wx, wy, -d/2-0.15, hg);
      });
      if(isApt) box(w*0.76, 0.75, 1.8, 0xe2e8f0, 0, wy-1.2, d/2+0.85, hg);
    }
    box(3.2, 3.6, 0.5, 0x4b2e1e, 0, 2.8, d/2+0.2, hg);
    if(isApt){
      box(w+1.6, 1.4, d+1.6, 0x475569, 0, 1.0 + h + 0.7, 0, hg);
    } else {
      var rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.73, 4.6, 4), M(roofCol));
      rf.rotation.y = Math.PI/4;
      rf.position.set(0, 1.0 + h + 2.3, 0);
      hg.add(rf);
    }
    grp.add(hg);
  }
  function addMiniMarket(grp, x, z){
    var mg = new THREE.Group(); mg.position.set(x, 0, z);
    box(24, 9.5, 16, 0xf2efe9, 0, 4.75, 0, mg);
    box(25.2, 2.0, 17.2, 0x2a7de1, 0, 10.2, 0, mg);
    box(16, 4.2, 0.6, 0x76c7f0, 0, 3.2, 8.1, mg);
    sign('مارکێت','#2a7de1','#ffd35a',0,11.6,8.8,14,mg);
    grp.add(mg);
  }
  function addMiniGasStation(grp, x, z){
    var gg = new THREE.Group(); gg.position.set(x, 0, z);
    box(30, 0.35, 24, 0x4b515c, 0, 0.18, 0, gg);
    box(24, 1.5, 13, 0xf4c430, 0, 8.5, 0, gg);
    [-7, 0, 7].forEach(function(px){
      box(1.4, 7.8, 1.4, 0xe8edf2, px, 3.9, 0, gg);
      box(2.4, 2.5, 2.4, 0xd62828, px, 1.25, 0, gg);
    });
    sign('بەنزینخانە','#1e293b','#ffd35a',0,10.5,7.2,15,gg);
    grp.add(gg);
  }
  function addKurdistanFlag(x, yBase, z, height, width){
    var fg = new THREE.Group();
    fg.position.set(x, yBase, z);
    box(2.2, height, 2.2, 0xe2e8f0, 0, height/2, 0, fg);
    var topY = height - width*0.26;
    var stripeH = (width*0.62) / 3;
    box(width, stripeH, 1.2, 0xdc2626, -width/2, topY + stripeH, 0, fg);
    box(width, stripeH, 1.2, 0xffffff, -width/2, topY, 0, fg);
    box(width, stripeH, 1.2, 0x16a34a, -width/2, topY - stripeH, 0, fg);
    var sunDisk = new THREE.Mesh(new THREE.CylinderGeometry(stripeH*0.44, stripeH*0.44, 1.8, 24), M(0xfacc15));
    sunDisk.rotation.x = Math.PI/2;
    sunDisk.position.set(-width/2, topY, 0);
    fg.add(sunDisk);
    for(var r=0; r<21; r++){
      var ra = (r/21)*Math.PI*2;
      var ray = box(stripeH*0.14, stripeH*0.95, 1.6, 0xfacc15, -width/2 + Math.cos(ra)*stripeH*0.55, topY + Math.sin(ra)*stripeH*0.55, 0, fg);
      ray.rotation.z = ra - Math.PI/2;
    }
    scene.add(fg);
  }
  function addTower(name, x, z, h, w, col, twin){
    var tg = new THREE.Group(); tg.position.set(x, 0, z);
    var offsets = twin ? [-w*1.35, w*1.35] : [0];
    offsets.forEach(function(ox){
      box(w, h, w, col, ox, h/2, 0, tg);
      box(w*1.16, 4.5, w*1.16, 0x1e293b, ox, h*0.5, 0, tg);
      box(w*1.18, 5.0, w*1.18, 0x334155, ox, h, 0, tg);
      box(1.6, 26, 1.6, 0xe2e8f0, ox, h + 15, 0, tg);
      ball(2.2, 0xef4444, ox, h + 29, 0, tg);
    });
    addPoleSign(name, '#0f172a', '#ffd35a', 0, h + 44, 0, 86, tg);
    scene.add(tg);
    ctx.places.push({ name: name, type: 'landmark', x: x, z: z + w*2 + 25 });
  }

  ctx.box = box; ctx.ball = ball; ctx.sign = sign; ctx.addPoleSign = addPoleSign; ctx.M = M;

  var RING_SPECS = [
    { r: 460,  name: 'شەقامی ٣٠ مەتری',           lanes: 2, laneW: 9.5,  medW: 2.0,  service: false },
    { r: 880,  name: 'شەقامی ٦٠ مەتری',           lanes: 4, laneW: 9.0,  medW: 8.5,  service: false },
    { r: 1380, name: 'شەقامی ١٠٠ مەتری',          lanes: 4, laneW: 10.5, medW: 13.0, service: false },
    { r: 2020, name: 'شەقامی ١٢٠ مەتری',          lanes: 6, laneW: 10.0, medW: 14.0, service: true,  srvW: 13.5, bufW: 12.0 },
    { r: 2760, name: 'شەقامی ١٥٠ مەتری',          lanes: 6, laneW: 11.2, medW: 17.0, service: true,  srvW: 16.0, bufW: 14.5 },
    { r: 3760, name: 'شەقامی دەوری شار (٦ سایدی)', lanes: 6, laneW: 11.8, medW: 18.0, service: true,  srvW: 15.0, bufW: 13.5 },
    { r: 5150, name: 'شەقامی هەولێری گەورە',      lanes: 6, laneW: 12.0, medW: 18.0, service: true,  srvW: 15.0, bufW: 14.0 }
  ];
  var RADIAL_NAMES = [
    'شەقامی کۆیە','شەقامی پیرمام','شەقامی بەحرکە','شەقامی سەڵاحەدین',
    'شەقامی مووسڵ','شەقامی گوێڕ','شەقامی مەخموور','شەقامی خەبات',
    'شەقامی کەرکووک','شەقامی دارەتوو','شەقامی شاوێس','شەقامی شەقڵاوە',
    'شەقامی قوشتەپە','شەقامی شەمامک','ڕێگای عەنکاوە','ڕێگای دەشتی هەولێر'
  ];
  var RADIAL_ANGLES = RADIAL_NAMES.map(function(_, i){ return i * Math.PI * 2 / RADIAL_NAMES.length; });

  var ERBIL_DISTRICTS = [
    'قەڵا','بازاڕ و قەیسەری','تەیراوە','سێتاقان','خانەقا','تەعجیل','عەرەبان','شێخەڵا','مەیدان','تۆپزاوە','بەزازان','سەعدوڵا','عەجەم','شۆڕشی کۆن','مەلاوەندی',
    'ئیسکان','بەختیاری','ڕووناکی','وەزیران','منارە','ئیسلام','کوران','ڕزگاری','نەورۆز','باداوا','کارێزان','شادی','برایەتی','جیهان','ئەندازیاران','سەروەری','کاسبکاران','زانیاری','پێشەوا','ئاشتی','بەهار','شەهیدانی ئیسکان','زەیتوون',
    'عەنکاوە','کوردستان','شۆڕش','نازناز','دارەتوو','ژیان','فەرمانبەران','هەڤاڵان','گڵکەند','زانکۆ','ئازادی','قەتەوی','سەربەستی','ژین','مامۆستایان','ڕاپەڕین','سەلام','کۆماری','ڕۆشنبیری','سەیداوە','گەلاوێژ','کرێکاران','پاک','ئۆپەراسیۆن','سەفین','بێستوون','تەلار',
    'بنەسڵاوە','کەسنەزان','بەحرکە','شاوێس','دەشتی بەهەشت','گۆپتەپە','کانی قرژاڵە','شەهیدان','نەسر','هەولێری نوێ','بێرکۆت','پیرزین','گردجووتیار','مەلا ئۆمەر','کانی گۆمە','سێبەردان','کۆری','شەمامک','قوشتەپە','ئیمپریال سیتی','ئەڤرۆ سیتی','پارک ڤیو','زێڕین','کوردستان سیتی','باڵەکایەتی','کۆسار',
    'حەسارۆک','ماستەرپلان','دۆڵەڕووت','ئارام','هەوارەبەرزە','کانی سپیکە','گەرمیان','بەرزاییەکانی هەولێر','مەنتک','دێگەڵە','شاری ڕۆشنبیری','شاری پزیشکی','گەڕەکی ڕۆژ','شاری گەنجان','شاری ئاسوودە','گۆمەسپان'
  ];

  var ERBIL_CITIES = [
    ['شاری سۆران', 4400, -3200],['شاری شەقڵاوە', 3600, -4200],['شاری کۆیە', 3900, 3100],
    ['شاری ڕواندز', 4800, -2400],['شاری چۆمان', 5400, -1800],['شاری خەلیفان', 4100, -2700],
    ['شاری مەخموور', -3600, 3800],['شاری گوێڕ', -4500, 1400],['شاری خەبات', -3900, -1100],
    ['شاری قوشتەپە', 1200, 4800],['شاری بەحرکە', 800, -4900],['شاری دارەتوو', -2900, 3300],
    ['شاری کەسنەزان', 4600, 1200],['شاری بنەسڵاوە', 3200, 2200],['شاری دیانا', 5100, -2900],
    ['شاری حاجی ئۆمەران', 5900, -1200]
  ];

  ctx.RING_SPECS = RING_SPECS;
  ctx.RADIAL_NAMES = RADIAL_NAMES;
  ctx.RADIAL_ANGLES = RADIAL_ANGLES;
  ctx.MAX_RADIUS = 7800;
  ctx.citadelBounds = { x: 0, z: -95, outerR: 185, innerR: 105, gateHalfAng: 0.16 };
  ctx.ground = box(72000, 0.2, 72000, 0x8fd65c, 0, -0.4, 0);

  function addTrafficLight(x,z,phase){
    var g = new THREE.Group(); g.position.set(x,0,z);
    box(0.9,17,0.9,0x2f333a,0,8.5,0,g); box(2.5,6.0,2.5,0x15181e,0,15.5,0,g);
    var red = new THREE.MeshBasicMaterial({color:0x330808}), yel = new THREE.MeshBasicMaterial({color:0x332806}), grn = new THREE.MeshBasicMaterial({color:0x082b10});
    ball(0.75,red,0,17.2,1.45,g); ball(0.75,yel,0,15.5,1.45,g); ball(0.75,grn,0,13.8,1.45,g);
    scene.add(g); ctx.trafficLights.push({x:x,z:z,phase:phase,mats:[red,yel,grn],state:2});
  }
  function addServiceRamps(angle, sp){
    [-0.05, 0.05].forEach(function(dAngle){
      var a = angle + dAngle, rMidOut = sp.rOut + sp.bufW*0.5, rMidIn = sp.rIn - sp.bufW*0.5;
      var ro = box(sp.bufW + sp.srvW*0.75, 0.12, 36, 0x3e4550, Math.cos(a)*rMidOut, 0.14, Math.sin(a)*rMidOut); ro.rotation.y = -a + Math.PI/2;
      var ri = box(sp.bufW + sp.srvW*0.75, 0.12, 36, 0x3e4550, Math.cos(a)*rMidIn, 0.14, Math.sin(a)*rMidIn); ri.rotation.y = -a + Math.PI/2;
    });
  }

  var basePlaza = new THREE.Mesh(new THREE.CylinderGeometry(215,230,0.4,64), M(0xd8ccb4)); basePlaza.position.set(0,0.04,-95); scene.add(basePlaza);
  var mound = new THREE.Mesh(new THREE.CylinderGeometry(130,185,32,56), M(0xc49a6c)); mound.position.set(0,16,-95); scene.add(mound);
  var topPlateau = new THREE.Mesh(new THREE.CylinderGeometry(118,126,1.0,56), M(0xd8be94)); topPlateau.position.set(0,32.5,-95); scene.add(topPlateau);
  for(var i=0; i<56; i++){ var a=i/56*Math.PI*2; if(Math.abs(Math.sin(a))<0.09 && Math.cos(a)>0) continue; var h=box(14,13,10,0xb88b5a,Math.cos(a)*108,39,-95+Math.sin(a)*108); h.rotation.y=-a; }
  addKurdistanFlag(0, 33, -95, 68, 42);
  addPoleSign('قەڵای هەولێر','#7a4b24','#ffd35a',0,62,-95,76);
  ctx.places.push({ name: 'قەڵای هەولێر', type: 'landmark', x: 0, z: 35 });

  var pg = new THREE.Group(); pg.position.set(-165,0,175);
  box(250,0.35,180,0x4ca64c,0,0.18,0,pg);
  var rim = new THREE.Mesh(new THREE.CylinderGeometry(56,60,2.5,48),M(0xc9c2b5)); rim.position.y=1.25; pg.add(rim);
  var water = new THREE.Mesh(new THREE.CylinderGeometry(52,52,1.5,48),new THREE.MeshLambertMaterial({color:0x2295d6,transparent:true,opacity:0.88})); water.position.y=1.65; pg.add(water);
  var sheetMat = new THREE.MeshLambertMaterial({color:0x7bd3f7,transparent:true,opacity:0.85});
  for(var w=-3;w<=3;w++){ var wf=new THREE.Mesh(new THREE.BoxGeometry(10,20,1.2),sheetMat); wf.position.set(w*12.5,10.5,-62); pg.add(wf); ctx.waterfallSheets.push({m:wf,phase:w*0.9}); }
  var jetMat = new THREE.MeshBasicMaterial({color:0xdff6ff,transparent:true,opacity:0.82});
  for(var j=0;j<24;j++){ var ja=(j/24)*Math.PI*2, jet=new THREE.Mesh(new THREE.CylinderGeometry(0.55,1.0,12,8),jetMat); jet.position.set(Math.cos(ja)*20,7.2,Math.sin(ja)*20); pg.add(jet); ctx.fountainJets.push({m:jet,phase:j*0.35}); }
  for(var t=0;t<28;t++){ var ta=(t/28)*Math.PI*2; addTree(pg,Math.cos(ta)*84,Math.sin(ta)*62,1.0+(t%3)*0.22); }
  addPoleSign('پارکی نافۆرەی هەولێر','#0f4c81','#ffd35a',0,30,0,72,pg); scene.add(pg);
  ctx.places.push({ name: 'پارکی نافۆرەی هەولێر', type: 'landmark', x: -165, z: 265 });

  var qg = new THREE.Group(); qg.position.set(165,0,175);
  box(250,0.45,180,0xcab99b,0,0.22,0,qg);
  for(var r=-1;r<=1;r+=2){ for(var s=-4;s<=4;s++){ if(s===0) continue; var sx=s*22; box(18,11.5,16,0xb88b5a,sx,5.75,r*28,qg); box(8,5.2,0.8,0xffd35a,sx,3.0,r*28-r*8.2,qg); } box(205,2.5,24,0x7c5534,0,14.5,r*28,qg); }
  addPoleSign('بازاڕی گەورەی قەیسەری','#6b3e1e','#ffd35a',0,28,0,82,qg); scene.add(qg);
  ctx.places.push({ name: 'بازاڕی گەورەی قەیسەری', type: 'landmark', x: 165, z: 265, isQaysari: true });

  var W=1920, D=1320, gateGap=135, ax=4560, az=0;
  ctx.airportFenceBounds = { x: ax, z: az, halfW: W/2, halfD: D/2, gateHalf: gateGap/2 };
  var ag = new THREE.Group(); ag.position.set(ax,0,az);
  box(W,0.35,D,0x565c66,0,0.18,0,ag); box(W-160,0.5,128,0x2a303a,0,0.28,-340,ag);
  for(var s=-760;s<=760;s+=68) box(38,0.18,7,0xffffff,s,0.58,-340,ag);
  box(660,62,145,0xdce5f0,0,31,370,ag); box(28,165,28,0xcbd5e1,410,82.5,290,ag);
  addPoleSign('فڕۆکەخانەی نێودەوڵەتیی هەولێر','#102a43','#ffd35a',0,130,370,175,ag); scene.add(ag);
  ctx.places.push({ name: 'فڕۆکەخانەی نێودەوڵەتیی هەولێر', type: 'landmark', x: ax, z: az+D/2+55 });

  var rW=720, rD=540, rGate=95, rx=5980, rz=-1160;
  ctx.refineryFenceBounds = { x: rx, z: rz, halfW: rW/2, halfD: rD/2, gateHalf: rGate/2 };
  var rg = new THREE.Group(); rg.position.set(rx,0,rz);
  box(rW,0.35,rD,0x475569,0,0.18,0,rg);
  [[-210,-120],[-70,-120],[70,-120],[-210,80],[-70,80]].forEach(function(tp){ var tk=new THREE.Mesh(new THREE.CylinderGeometry(48,48,66,24),M(0xdbeafe)); tk.position.set(tp[0],33,tp[1]); rg.add(tk); });
  addPoleSign('پاڵاوگەی نەوتی هەولێر','#1e293b','#ffd35a',0,195,0,130,rg); scene.add(rg);
  ctx.places.push({ name: 'پاڵاوگەی نەوتی هەولێر', type: 'landmark', x: rx, z: rz+rD/2+55 });

  var sW=560, sD=410, sGate=80, sx=3120, sz=1220;
  ctx.stadiumBounds = { x: sx, z: sz, halfW: sW/2, halfD: sD/2, gateHalf: sGate/2 };
  var stg = new THREE.Group(); stg.position.set(sx,0,sz);
  box(sW,0.4,sD,0x4b5563,0,0.2,0,stg); box(sW-76,0.55,sD-76,0x22a34b,0,0.32,0,stg);
  addPoleSign('یاریگای فرانسۆ هەریری','#163a63','#ffd35a',0,82,0,130,stg); scene.add(stg);
  ctx.places.push({ name: 'یاریگای فرانسۆ هەریری', type: 'landmark', x: sx, z: sz+sD/2+45 });

  addTower('ئیسکان تاوەر', -1180, -960, 290, 34, 0x3b82f6, true);
  addTower('سکای تاوەر', 1420, -1120, 330, 42, 0x0f766e, false);
  addTower('تاوەری پەیوەندی و ڕادیۆ', -2350, -1650, 240, 24, 0x475569, false);

  RING_SPECS.forEach(function(sp, ri){
    var halfCar = (sp.lanes * sp.laneW) / 2 + sp.medW / 2;
    sp.rIn = sp.r - halfCar; sp.rOut = sp.r + halfCar;
    addRingBand(sp.rIn, sp.rOut, 0x454b57, 0.04, -(ri+1));
    if(sp.lanes === 2) addRingBand(sp.r-0.75, sp.r+0.75, 0xf2e394, 0.08, -(ri+10));
    else addRingBand(sp.r-sp.medW/2, sp.r+sp.medW/2, 0x579e54, 0.10, -(ri+12));
    var outerEdge = sp.rOut;
    if(sp.service){
      addRingBand(sp.rIn-sp.bufW, sp.rIn, 0x67ad5b, 0.06, -(ri+6));
      addRingBand(sp.rIn-sp.bufW-sp.srvW, sp.rIn-sp.bufW, 0x383e48, 0.05, -(ri+4));
      addRingBand(sp.rOut, sp.rOut+sp.bufW, 0x67ad5b, 0.06, -(ri+6));
      addRingBand(sp.rOut+sp.bufW, sp.rOut+sp.bufW+sp.srvW, 0x383e48, 0.05, -(ri+4));
      outerEdge = sp.rOut+sp.bufW+sp.srvW;
      sp.innerEdge = sp.rIn-sp.bufW-sp.srvW;
    } else sp.innerEdge = sp.rIn;
    sp.outerEdge = outerEdge;
    var sa = ri*0.55;
    addPoleSign(sp.name,'#1c2a4a','#ffd35a',Math.cos(sa)*(outerEdge+28),26,Math.sin(sa)*(outerEdge+28),88);
    ctx.places.push({ name: sp.name, type: 'street', x: Math.cos(sa)*sp.r, z: Math.sin(sa)*sp.r });
  });

  RADIAL_ANGLES.forEach(function(a, ai){
    var road = box(30,0.08,5100,0x454b57,Math.cos(a)*2650,0.03,Math.sin(a)*2650);
    road.rotation.y = -a + Math.PI/2;
    addPoleSign(RADIAL_NAMES[ai],'#223344','#fff',Math.cos(a)*3900,26,Math.sin(a)*3900,72);
    ctx.places.push({ name: RADIAL_NAMES[ai], type: 'street', x: Math.cos(a)*1650, z: Math.sin(a)*1650 });
    RING_SPECS.forEach(function(sp, ri){
      if(sp.service) addServiceRamps(a, sp);
      addTrafficLight(Math.cos(a)*(sp.outerEdge+20), Math.sin(a)*(sp.outerEdge+20), (ai+ri)%3);
    });
  });

  function isClearOfRoads(x, z, pad){
    var r = Math.hypot(x, z); if(r < 360) return false;
    var fb = ctx.airportFenceBounds; if(fb && Math.abs(x-fb.x)<fb.halfW+150 && Math.abs(z-fb.z)<fb.halfD+150) return false;
    var rb = ctx.refineryFenceBounds; if(rb && Math.abs(x-rb.x)<rb.halfW+120 && Math.abs(z-rb.z)<rb.halfD+120) return false;
    var sb = ctx.stadiumBounds; if(sb && Math.abs(x-sb.x)<sb.halfW+120 && Math.abs(z-sb.z)<sb.halfD+120) return false;
    for(var i=0;i<RING_SPECS.length;i++){ var sp=RING_SPECS[i]; if(r>=sp.innerEdge-pad && r<=sp.outerEdge+pad) return false; }
    var ang = Math.atan2(z,x);
    for(var j=0;j<RADIAL_ANGLES.length;j++){ var diff=Math.abs(Math.atan2(Math.sin(ang-RADIAL_ANGLES[j]),Math.cos(ang-RADIAL_ANGLES[j]))); if(diff*r<30+pad) return false; }
    return true;
  }
  ctx.isClearOfRoads = isClearOfRoads;

  var landmarks = [
    ['مزگەوتی جەلیل خەیات',640,-160,0x3a6ea5],['مزگەوتی گەورەی سەیداوە',-1080,260,0x2d6a4f],
    ['فامیلی مۆڵ',1620,280,0x9cb3c9],['ماجدی مۆڵ',-1620,320,0xc7b299],['ئیمپریال مۆڵ',2270,-420,0x8ea4b8],
    ['ڕۆیاڵ مۆڵ',-1980,-620,0x64748b],['لابا مۆڵ',1150,1520,0x475569],['تابڵۆ مۆڵ',-2150,1480,0x334155],
    ['پارکی سامی عەبدولڕەحمان',-1750,-1120,0x22a34b],['پارکی شانەدەر',980,720,0x2fa84f]
  ];
  landmarks.forEach(function(lm){
    box(135,34,90,lm[3],lm[1],17,lm[2]);
    addPoleSign(lm[0],'#1d2c48','#ffd35a',lm[1],46,lm[2],76);
    ctx.places.push({name:lm[0],type:'landmark',x:lm[1],z:lm[2]+95});
  });

  ERBIL_CITIES.forEach(function(city){
    var cname = city[0], cx = city[1], cz = city[2];
    var cg = new THREE.Group(); cg.position.set(cx, 0, cz);
    box(280, 0.4, 220, 0xcbd5e1, 0, 0.2, 0, cg);
    for(var b=0; b<8; b++){
      var bx = ((b%4)-1.5)*58, bz = (b<4?-52:52);
      addCleanHouse(cg, bx, bz, 26, 14 + (b%3)*8, 22, 0xe2e8f0, 0x7c4c32, b%2===0);
      ctx.buildingsCount++;
    }
    addMiniGasStation(cg, 0, 0);
    addPoleSign(cname, '#14532d', '#ffd35a', 0, 48, 0, 96, cg);
    scene.add(cg);
    ctx.buildingsCount++;
    ctx.popCap += 120;
    ctx.pop += 85;
    ctx.places.push({ name: cname, type: 'landmark', x: cx, z: cz + 125 });
  });

  var wallCols = [0xe8dcc8,0xd9c8b4,0xc5d1de,0xd8b8a8,0xc7d9c4,0xe6d7a8], roofCols = [0xa84b32,0x5c6670,0x7d4c32,0x3c5266];
  var bands = [
    {r:660,count:20,offset:Math.PI/20,apt:false},{r:1120,count:24,offset:Math.PI/24,apt:false},
    {r:1700,count:28,offset:Math.PI/28,apt:true},{r:2380,count:32,offset:Math.PI/32,apt:true},
    {r:3240,count:32,offset:Math.PI/32,apt:false},{r:4350,count:30,offset:Math.PI/30,apt:false},
    {r:5800,count:30,offset:Math.PI/30,apt:true},{r:6750,count:28,offset:Math.PI/28,apt:true}
  ];
  var idx = 0;
  bands.forEach(function(band, bi){
    for(var k=0;k<band.count && idx<ERBIL_DISTRICTS.length;k++,idx++){
      var angle = band.offset + (k/band.count)*Math.PI*2;
      var dx = Math.cos(angle)*band.r, dz = Math.sin(angle)*band.r;
      if(!isClearOfRoads(dx,dz,24)) continue;
      if(ctx.places.some(function(p){return p.type==='landmark'&&Math.hypot(p.x-dx,p.z-dz)<290;})) continue;
      var name = ERBIL_DISTRICTS[idx];
      ctx.places.push({name:name,type:'district',x:dx,z:dz,ring:bi+1});
      var grp = new THREE.Group(); grp.position.set(dx,0,dz); grp.rotation.y=-angle+Math.PI/2;
      box(168,0.3,130,0xd9d2c5,0,0.15,0,grp);
      addPoleSign(name,'#233142','#ffd35a',0,band.apt?58:30,-48,62,grp);
      for(var b=0;b<14;b++){
        var ox=((b%7)-3)*23, oz=(b<7?-34:34), h=band.apt?(28+((idx+b)%4)*14):(10+((idx+b)%3)*5);
        addCleanHouse(grp,ox,oz,16,h,14,wallCols[(idx+b)%wallCols.length],roofCols[(idx+b)%roofCols.length],band.apt||(b%4===0));
        ctx.buildingsCount++;
      }
      addMiniMarket(grp,-62,0); addMiniGasStation(grp,62,0);
      ctx.buildingsCount+=2; ctx.popCap+=60; ctx.pop+=42; scene.add(grp);
    }
  });

  var tg=new THREE.CylinderGeometry(0.5,0.85,7), cg=new THREE.SphereGeometry(5.4,8,6), tm=M(0x6b4a2b), gm=M(0x2fa84f);
  for(var ti=0;ti<800;ti++){
    var ta=R()*Math.PI*2, tr=540+R()*6100, tx=Math.cos(ta)*tr, tz=Math.sin(ta)*tr;
    if(!isClearOfRoads(tx,tz,24)||ctx.places.some(function(p){return Math.hypot(p.x-tx,p.z-tz)<150;})) continue;
    var tt=new THREE.Mesh(tg,tm); tt.position.set(tx,3.5,tz);
    var tc=new THREE.Mesh(cg,gm); tc.position.set(tx,10.5,tz); tc.scale.setScalar(0.85+R()*0.95);
    scene.add(tt,tc);
  }
};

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
    var c = document.createElement('canvas'); c.width = 520; c.height = 128;
    var x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0,0,520,128);
    x.fillStyle = fg; x.font = 'bold 36px Tahoma,sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(t, 260, 66);
    var tObj = new THREE.CanvasTexture(c);
    tObj.minFilter = THREE.LinearFilter;
    return tObj;
  }
  function sign(t,bg,fg,x,y,z,w,p){
    var key = t+bg+fg;
    var mat = SC[key] || (SC[key] = new THREE.MeshBasicMaterial({ map: tex(t,bg,fg), side: THREE.DoubleSide }));
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, w*0.24), mat);
    m.position.set(x,y,z);
    (p || scene).add(m);
    return m;
  }
  function addPoleSign(t,bg,fg,x,y,z,w,p){
    var g = new THREE.Group();
    g.position.set(x,0,z);
    box(1.3, y, 1.3, 0x3a404a, 0, y/2, 0, g);
    sign(t,bg,fg,0,y+w*0.13,0,w,g);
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
    var floors = isApt ? Math.max(3, Math.min(8, Math.floor(h/5.8))) : 1;
    for(var f=0; f<floors; f++){
      var wy = 3.2 + f*5.5;
      [-w*0.28, 0, w*0.28].forEach(function(wx){
        box(w*0.16, 2.0, 0.45, 0x2c4763, wx, wy, d/2+0.15, hg);
        box(w*0.16, 2.0, 0.45, 0x2c4763, wx, wy, -d/2-0.15, hg);
      });
      if(isApt) box(w*0.72, 0.7, 1.6, 0xd8dfe8, 0, wy-1.2, d/2+0.8, hg);
    }
    box(3.0, 3.6, 0.5, 0x4b2e1e, 0, 2.8, d/2+0.2, hg);
    if(isApt){
      box(w+1.4, 1.2, d+1.4, 0x525a66, 0, 1.0 + h + 0.6, 0, hg);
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
    box(28, 0.35, 22, 0x4b515c, 0, 0.18, 0, gg);
    box(22, 1.4, 12, 0xf4c430, 0, 8.2, 0, gg);
    [-6, 6].forEach(function(px){
      box(1.4, 7.5, 1.4, 0xe8edf2, px, 3.75, 0, gg);
      box(2.4, 2.5, 2.4, 0xd62828, px, 1.25, 0, gg);
    });
    grp.add(gg);
  }

  ctx.box = box; ctx.ball = ball; ctx.sign = sign; ctx.addPoleSign = addPoleSign; ctx.M = M;

  var RING_SPECS = [
    { r: 440,  name: 'شەقامی ٣٠ مەتری',           lanes: 2, laneW: 9.5,  medW: 2.0,  service: false },
    { r: 840,  name: 'شەقامی ٦٠ مەتری',           lanes: 4, laneW: 9.0,  medW: 8.5,  service: false },
    { r: 1320, name: 'شەقامی ١٠٠ مەتری',          lanes: 4, laneW: 10.5, medW: 13.0, service: false },
    { r: 1920, name: 'شەقامی ١٢٠ مەتری',          lanes: 6, laneW: 10.0, medW: 14.0, service: true,  srvW: 13.5, bufW: 12.0 },
    { r: 2620, name: 'شەقامی ١٥٠ مەتری',          lanes: 6, laneW: 11.2, medW: 17.0, service: true,  srvW: 16.0, bufW: 14.5 },
    { r: 3560, name: 'شەقامی دەوری شار (٦ سایدی)', lanes: 6, laneW: 11.8, medW: 18.0, service: true,  srvW: 15.0, bufW: 13.5 },
    { r: 4850, name: 'شەقامی هەولێری گەورە',      lanes: 6, laneW: 12.0, medW: 18.0, service: true,  srvW: 15.0, bufW: 14.0 }
  ];
  var RADIAL_NAMES = [
    'شەقامی کۆیە','شەقامی پیرمام','شەقامی بەحرکە','شەقامی سەڵاحەدین',
    'شەقامی مووسڵ','شەقامی گوێڕ','شەقامی مەخموور','شەقامی خەبات',
    'شەقامی کەرکووک','شەقامی دارەتوو','شەقامی شاوێس','شەقامی شەقڵاوە',
    'شەقامی قوشتەپە','شەقامی شەمامک','ڕێگای عەنکاوە','ڕێگای دەشتی هەولێر'
  ];
  var RADIAL_ANGLES = RADIAL_NAMES.map(function(_, i){ return i * Math.PI * 2 / RADIAL_NAMES.length; });
  var BASE_DISTRICTS = [
    'بازاڕ و قەیسەری','تەیراوە','سێتاقان','خانەقا','تەعجیل','عەرەبان','شێخەڵا','مەیدان','تۆپزاوە','قەڵای نوێ','بەزازان','سەعدوڵا','عەجەم','شۆڕشی کۆن','مەلاوەندی','حاجی ئۆمەران کۆن',
    'ئیسکان','بەختیاری','ڕووناکی','وەزیران','منارە','ئیسلام','کوران','ڕزگاری','نەورۆز','باداوا','کارێزان','شادی','برایەتی','جیهان','ئەندازیاران','سەروەری','کاسبکاران','زانیاری','پێشەوا','ئاشتی','بەهار','بەهاری کۆن','شەهیدانی ئیسکان','زەیتوون',
    'عەنکاوە','کوردستان','شۆڕش','نازناز','دارەتوو','ژیان','فەرمانبەران','هەڤاڵان','گڵکەند','زانکۆ','ئازادی','بەهاری نوێ','قەتەوی','سەربەستی','ژین','مامۆستایان','ڕاپەڕین','سەلام','کۆماری','ڕۆشنبیری','سەیداوە','گەلاوێژ','کرێکاران','پاک','ئۆپەراسیۆن','سەفین','بێستوون','تەلار',
    'بنەسڵاوە','کەسنەزان','بەحرکە','شاوێس','دەشتی بەهەشت','گۆپتەپە','کانی قرژاڵە','شەهیدان','نەسر','هەولێری نوێ','بێرکۆت','پیرزین','گردجووتیار','مەلا ئۆمەر','کانی گۆمە','سێبەردان','کۆری','شەمامک','بەحرکەی نوێ','قوشتەپە','شەقڵاوە ڕێگا','ئیمپریال سیتی','ئەڤرۆ سیتی','پارک ڤیو','زێڕین','کوردستان سیتی','باڵەکایەتی','کۆسار',
    'باغرەمنارە','شاری خەونەکان','گردی عەلوە','کەرتی ٨ی حەسارۆک','حەسارۆک','ماستەرپلان','دۆڵەڕووت','ئارام','هەوارەبەرزە','کەرتی ٥ی ڕۆژئاوا','شاری زێڕین','باڵەخانەکانی مەلا','کەرتی ١٢ی باکوور','کانی سپیکە','گەرمیان','بەرزاییەکانی هەولێر','ڕۆژئاوای هەولێر','ڕۆژهەڵاتی هەولێر','مەنتک','دێگەڵە','شاری ڕۆشنبیری','شاری پزیشکی','گەڕەکی ڕۆژ','شاری گەنجان','شاری ئاسوودە','کەرتی ٩٩','شاری هەولێر','پێشەنگی نوێ',
    'ڕۆژئاوای عەنکاوە','تۆبزاوەی نوێ','بەحرکەی کۆن','کانی گۆمەی نوێ','دۆڵی باڵەییان','گۆمەسپان','سۆرانە گەڕەک','کەرتی ١٠١','کەرتی ١٠٢','کەرتی ١٠٣','کەرتی ١٠٤','کەرتی ١٠٥','کەرتی ١٠٦','کەرتی ١٠٧','کەرتی ١٠٨','کەرتی ١٠٩','شاری سپی','شاری زەیتوون','شاری گوڵان','شاری کوردستان','شاری ئاشتی','شاری بەهار'
  ];

  ctx.RING_SPECS = RING_SPECS;
  ctx.RADIAL_NAMES = RADIAL_NAMES;
  ctx.RADIAL_ANGLES = RADIAL_ANGLES;
  ctx.MAX_RADIUS = 7200;
  ctx.citadelBounds = { x: 0, z: -95, outerR: 128, innerR: 72, gateHalfAng: 0.14 };
  ctx.ground = box(62000, 0.2, 62000, 0x8fd65c, 0, -0.4, 0);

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

  var basePlaza = new THREE.Mesh(new THREE.CylinderGeometry(150,162,0.4,64), M(0xd8ccb4)); basePlaza.position.set(0,0.04,-95); scene.add(basePlaza);
  var mound = new THREE.Mesh(new THREE.CylinderGeometry(88,128,24,56), M(0xc49a6c)); mound.position.set(0,12,-95); scene.add(mound);
  var topPlateau = new THREE.Mesh(new THREE.CylinderGeometry(80,86,0.8,56), M(0xd8be94)); topPlateau.position.set(0,24.4,-95); scene.add(topPlateau);
  for(var i=0; i<44; i++){ var a=i/44*Math.PI*2; if(Math.abs(Math.sin(a))<0.09 && Math.cos(a)>0) continue; var h=box(12,11,9,0xb88b5a,Math.cos(a)*74,30,-95+Math.sin(a)*74); h.rotation.y=-a; }
  addPoleSign('قەڵای هەولێر','#7a4b24','#ffd35a',0,42,-95,62);
  ctx.places.push({ name: 'قەڵای هەولێر', type: 'landmark', x: 0, z: -20 });

  var pg = new THREE.Group(); pg.position.set(-130,0,145);
  box(230,0.35,165,0x4ca64c,0,0.18,0,pg);
  box(212,0.45,16,0xd8d0c2,0,0.25,-62,pg); box(212,0.45,16,0xd8d0c2,0,0.25,62,pg);
  box(16,0.45,148,0xd8d0c2,-92,0.25,0,pg); box(16,0.45,148,0xd8d0c2,92,0.25,0,pg);
  var rim = new THREE.Mesh(new THREE.CylinderGeometry(52,55,2.5,48),M(0xc9c2b5)); rim.position.y=1.25; pg.add(rim);
  var water = new THREE.Mesh(new THREE.CylinderGeometry(48.5,48.5,1.5,48),new THREE.MeshLambertMaterial({color:0x2295d6,transparent:true,opacity:0.88})); water.position.y=1.65; pg.add(water);
  box(96,22,14,0x7c756b,0,11,-68,pg);
  var sheetMat = new THREE.MeshLambertMaterial({color:0x7bd3f7,transparent:true,opacity:0.85});
  for(var w=-3;w<=3;w++){ var wf=new THREE.Mesh(new THREE.BoxGeometry(10,20,1.2),sheetMat); wf.position.set(w*12.5,10.5,-60.5); pg.add(wf); ctx.waterfallSheets.push({m:wf,phase:w*0.9}); }
  var jetMat = new THREE.MeshBasicMaterial({color:0xdff6ff,transparent:true,opacity:0.82});
  for(var j=0;j<24;j++){ var ja=(j/24)*Math.PI*2, jet=new THREE.Mesh(new THREE.CylinderGeometry(0.55,1.0,12,8),jetMat); jet.position.set(Math.cos(ja)*20,7.2,Math.sin(ja)*20); jet.rotation.z=-Math.cos(ja)*0.45; jet.rotation.x=Math.sin(ja)*0.45; pg.add(jet); ctx.fountainJets.push({m:jet,phase:j*0.35}); }
  for(var t=0;t<28;t++){ var ta=(t/28)*Math.PI*2; addTree(pg,Math.cos(ta)*78,Math.sin(ta)*56,0.95+(t%3)*0.22); }
  addPoleSign('پارکی نافۆرەی هەولێر','#0f4c81','#ffd35a',0,28,0,66,pg); scene.add(pg);
  ctx.places.push({ name: 'پارکی نافۆرەی هەولێر', type: 'landmark', x: -130, z: 221 });

  var qg = new THREE.Group(); qg.position.set(130,0,145);
  box(230,0.45,165,0xcab99b,0,0.22,0,qg); box(210,0.58,26,0x8f795d,0,0.32,0,qg); box(26,0.58,148,0x8f795d,0,0.32,0,qg);
  for(var r=-1;r<=1;r+=2){ for(var s=-4;s<=4;s++){ if(s===0) continue; var sx=s*22; box(18,11.5,16,0xb88b5a,sx,5.75,r*28,qg); box(8,5.2,0.8,0xffd35a,sx,3.0,r*28-r*8.2,qg); } box(205,2.5,24,0x7c5534,0,14.5,r*28,qg); }
  addPoleSign('بازاڕی گەورەی قەیسەری','#6b3e1e','#ffd35a',0,26,0,76,qg); scene.add(qg);
  ctx.places.push({ name: 'بازاڕی گەورەی قەیسەری', type: 'landmark', x: 130, z: 223, isQaysari: true });

  var W=1920, D=1320, gateGap=135, ax=4560, az=0;
  ctx.airportFenceBounds = { x: ax, z: az, halfW: W/2, halfD: D/2, gateHalf: gateGap/2 };
  var ag = new THREE.Group(); ag.position.set(ax,0,az);
  box(W,0.35,D,0x565c66,0,0.18,0,ag); box(W-160,0.5,128,0x2a303a,0,0.28,-340,ag);
  for(var s=-760;s<=760;s+=68) box(38,0.18,7,0xffffff,s,0.58,-340,ag);
  box(W-220,0.44,72,0x3b424d,0,0.24,-60,ag); box(660,62,145,0xdce5f0,0,31,370,ag); box(680,7,158,0x1e3a5f,0,66,370,ag);
  [-580,580].forEach(function(hx){ box(220,44,150,0x64748b,hx,22,180,ag); });
  box(28,165,28,0xcbd5e1,410,82.5,290,ag); box(58,24,58,0x1e3a5f,410,176,290,ag);
  var fenceMat = new THREE.MeshLambertMaterial({color:0x94a3b8,transparent:true,opacity:0.72,side:THREE.DoubleSide});
  var hW=W/2, hD=D/2, fh=20, segX=(W-gateGap)/2, segZ=(D-gateGap)/2;
  [-1,1].forEach(function(dir){ var zE=dir*hD; var f1=new THREE.Mesh(new THREE.BoxGeometry(segX,fh,1.5),fenceMat); f1.position.set(-(gateGap/2+segX/2),fh/2,zE); ag.add(f1); var f2=new THREE.Mesh(new THREE.BoxGeometry(segX,fh,1.5),fenceMat); f2.position.set((gateGap/2+segX/2),fh/2,zE); ag.add(f2); box(8,fh+7,8,0xf59e0b,-gateGap/2,(fh+7)/2,zE,ag); box(8,fh+7,8,0xf59e0b,gateGap/2,(fh+7)/2,zE,ag); });
  [-1,1].forEach(function(dir){ var xE=dir*hW; var f1=new THREE.Mesh(new THREE.BoxGeometry(1.5,fh,segZ),fenceMat); f1.position.set(xE,fh/2,-(gateGap/2+segZ/2)); ag.add(f1); var f2=new THREE.Mesh(new THREE.BoxGeometry(1.5,fh,segZ),fenceMat); f2.position.set(xE,fh/2,(gateGap/2+segZ/2)); ag.add(f2); box(8,fh+7,8,0xf59e0b,xE,(fh+7)/2,-gateGap/2,ag); box(8,fh+7,8,0xf59e0b,xE,(fh+7)/2,gateGap/2,ag); });
  sign('دەرگای سەرەوەی فڕۆکەخانە','#0f2942','#ffd35a',0,28,-hD,98,ag); sign('دەرگای خوارەوەی فڕۆکەخانە','#0f2942','#ffd35a',0,28,hD,98,ag);
  sign('دەرگای چەپی فڕۆکەخانە','#0f2942','#ffd35a',-hW,28,0,98,ag); sign('دەرگای ڕاستی فڕۆکەخانە','#0f2942','#ffd35a',hW,28,0,98,ag);
  addPoleSign('فڕۆکەخانەی نێودەوڵەتیی هەولێر','#102a43','#ffd35a',0,122,370,165,ag); scene.add(ag);
  ctx.places.push({ name: 'فڕۆکەخانەی نێودەوڵەتیی هەولێر', type: 'landmark', x: ax, z: az+hD+45 });

  var rW=720, rD=540, rGate=95, rx=5980, rz=-1160;
  ctx.refineryFenceBounds = { x: rx, z: rz, halfW: rW/2, halfD: rD/2, gateHalf: rGate/2 };
  var rg = new THREE.Group(); rg.position.set(rx,0,rz);
  box(rW,0.35,rD,0x475569,0,0.18,0,rg);
  [[-210,-120],[-70,-120],[70,-120],[-210,80],[-70,80]].forEach(function(tp){ var tk=new THREE.Mesh(new THREE.CylinderGeometry(48,48,66,24),M(0xdbeafe)); tk.position.set(tp[0],33,tp[1]); rg.add(tk); });
  var segB=(rW-rGate)/2;
  box(rW,26,10,0x64748b,0,13,-rD/2,rg); box(10,26,rD,0x64748b,-rW/2,13,0,rg); box(10,26,rD,0x64748b,rW/2,13,0,rg);
  box(segB,26,10,0x64748b,-(rGate/2+segB/2),13,rD/2,rg); box(segB,26,10,0x64748b,(rGate/2+segB/2),13,rD/2,rg);
  addPoleSign('پاڵاوگەی نەوتی هەولێر','#1e293b','#ffd35a',0,195,0,120,rg); scene.add(rg);
  ctx.places.push({ name: 'پاڵاوگەی نەوتی هەولێر', type: 'landmark', x: rx, z: rz+rD/2+45 });

  RING_SPECS.forEach(function(sp, ri){
    var halfCar = (sp.lanes * sp.laneW) / 2 + sp.medW / 2;
    sp.rIn = sp.r - halfCar; sp.rOut = sp.r + halfCar;
    addRingBand(sp.rIn, sp.rOut, 0x454b57, 0.04, -(ri+1));
    if(sp.lanes === 2) addRingBand(sp.r-0.75, sp.r+0.75, 0xf2e394, 0.08, -(ri+10));
    else { addRingBand(sp.r-sp.medW/2, sp.r+sp.medW/2, 0x579e54, 0.10, -(ri+12)); }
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
    addPoleSign(sp.name,'#1c2a4a','#ffd35a',Math.cos(sa)*(outerEdge+28),26,Math.sin(sa)*(outerEdge+28),84);
    ctx.places.push({ name: sp.name, type: 'street', x: Math.cos(sa)*sp.r, z: Math.sin(sa)*sp.r });
  });

  RADIAL_ANGLES.forEach(function(a, ai){
    var road = box(30,0.08,4650,0x454b57,Math.cos(a)*2545,0.03,Math.sin(a)*2545);
    road.rotation.y = -a + Math.PI/2;
    addPoleSign(RADIAL_NAMES[ai],'#223344','#fff',Math.cos(a)*3780,26,Math.sin(a)*3780,66);
    ctx.places.push({ name: RADIAL_NAMES[ai], type: 'street', x: Math.cos(a)*1560, z: Math.sin(a)*1560 });
    RING_SPECS.forEach(function(sp, ri){
      if(sp.service) addServiceRamps(a, sp);
      addTrafficLight(Math.cos(a)*(sp.outerEdge+20), Math.sin(a)*(sp.outerEdge+20), (ai+ri)%3);
    });
  });

  function isClearOfRoads(x, z, pad){
    var r = Math.hypot(x, z); if(r < 340) return false;
    var fb = ctx.airportFenceBounds; if(fb && Math.abs(x-fb.x)<fb.halfW+150 && Math.abs(z-fb.z)<fb.halfD+150) return false;
    var rb = ctx.refineryFenceBounds; if(rb && Math.abs(x-rb.x)<rb.halfW+120 && Math.abs(z-rb.z)<rb.halfD+120) return false;
    var sb = ctx.stadiumBounds; if(sb && Math.abs(x-sb.x)<sb.halfW+120 && Math.abs(z-sb.z)<sb.halfD+120) return false;
    for(var i=0;i<RING_SPECS.length;i++){ var sp=RING_SPECS[i]; if(r>=sp.innerEdge-pad && r<=sp.outerEdge+pad) return false; }
    var ang = Math.atan2(z,x);
    for(var j=0;j<RADIAL_ANGLES.length;j++){ var diff=Math.abs(Math.atan2(Math.sin(ang-RADIAL_ANGLES[j]),Math.cos(ang-RADIAL_ANGLES[j]))); if(diff*r<30+pad) return false; }
    return true;
  }
  ctx.isClearOfRoads = isClearOfRoads;

  var sW=560, sD=410, sGate=80, sx=3120, sz=1220;
  ctx.stadiumBounds = { x: sx, z: sz, halfW: sW/2, halfD: sD/2, gateHalf: sGate/2 };
  var stg = new THREE.Group(); stg.position.set(sx,0,sz);
  box(sW,0.4,sD,0x4b5563,0,0.2,0,stg); box(sW-76,0.55,sD-76,0x22a34b,0,0.32,0,stg);
  addPoleSign('یاریگای گەورەی فرانسۆ هەریری','#163a63','#ffd35a',0,78,0,126,stg); scene.add(stg);
  ctx.places.push({ name: 'یاریگای گەورەی فرانسۆ هەریری', type: 'landmark', x: sx, z: sz+sD/2+40 });

  var landmarks = [
    ['مزگەوتی جەلیل خەیات',640,-160,0x3a6ea5],['مزگەوتی گەورەی سەیداوە',-1080,260,0x2d6a4f],
    ['فامیلی مۆڵ',1620,280,0x9cb3c9],['ماجدی مۆڵ',-1620,320,0xc7b299],['ئیمپریال مۆڵ',2270,-420,0x8ea4b8]
  ];
  landmarks.forEach(function(lm){ box(122,32,82,lm[3],lm[1],16,lm[2]); addPoleSign(lm[0],'#1d2c48','#ffd35a',lm[1],42,lm[2],68); ctx.places.push({name:lm[0],type:'landmark',x:lm[1],z:lm[2]+92}); });

  var wallCols = [0xe8dcc8,0xd9c8b4,0xc5d1de,0xd8b8a8,0xc7d9c4,0xe6d7a8], roofCols = [0xa84b32,0x5c6670,0x7d4c32,0x3c5266];
  var bands = [
    {r:640,count:20,offset:Math.PI/20,apt:false},{r:1080,count:24,offset:Math.PI/24,apt:false},
    {r:1620,count:28,offset:Math.PI/28,apt:true},{r:2270,count:32,offset:Math.PI/32,apt:true},
    {r:3080,count:32,offset:Math.PI/32,apt:false},{r:4120,count:30,offset:Math.PI/30,apt:false},
    {r:5450,count:30,offset:Math.PI/30,apt:true},{r:6350,count:28,offset:Math.PI/28,apt:true}
  ];
  var idx = 0;
  bands.forEach(function(band, bi){
    for(var k=0;k<band.count && idx<210;k++,idx++){
      var angle = band.offset + (k/band.count)*Math.PI*2;
      var dx = Math.cos(angle)*band.r, dz = Math.sin(angle)*band.r;
      if(!isClearOfRoads(dx,dz,24)) continue;
      if(ctx.places.some(function(p){return p.type==='landmark'&&Math.hypot(p.x-dx,p.z-dz)<290;})) continue;
      var name = BASE_DISTRICTS[idx%BASE_DISTRICTS.length] + (idx>=BASE_DISTRICTS.length?' (کەرتی '+(idx+1)+')':'');
      ctx.places.push({name:name,type:'district',x:dx,z:dz,ring:bi+1});
      var grp = new THREE.Group(); grp.position.set(dx,0,dz); grp.rotation.y=-angle+Math.PI/2;
      box(164,0.3,126,0xd9d2c5,0,0.15,0,grp);
      addPoleSign(name,'#233142','#ffd35a',0,band.apt?52:28,-48,56,grp);
      for(var b=0;b<14;b++){
        var ox=((b%7)-3)*23, oz=(b<7?-34:34), h=band.apt?(24+((idx+b)%4)*12):(9+((idx+b)%3)*4.5);
        addCleanHouse(grp,ox,oz,16,h,14,wallCols[(idx+b)%wallCols.length],roofCols[(idx+b)%roofCols.length],band.apt||(b%4===0));
        ctx.buildingsCount++;
      }
      addMiniMarket(grp,-58,0); addMiniGasStation(grp,58,0);
      ctx.buildingsCount+=2; ctx.popCap+=50; ctx.pop+=36; scene.add(grp);
    }
  });

  var tg=new THREE.CylinderGeometry(0.5,0.85,7), cg=new THREE.SphereGeometry(5.4,8,6), tm=M(0x6b4a2b), gm=M(0x2fa84f);
  for(var ti=0;ti<720;ti++){
    var ta=R()*Math.PI*2, tr=520+R()*5600, tx=Math.cos(ta)*tr, tz=Math.sin(ta)*tr;
    if(!isClearOfRoads(tx,tz,24)||ctx.places.some(function(p){return Math.hypot(p.x-tx,p.z-tz)<150;})) continue;
    var tt=new THREE.Mesh(tg,tm); tt.position.set(tx,3.5,tz);
    var tc=new THREE.Mesh(cg,gm); tc.position.set(tx,10.5,tz); tc.scale.setScalar(0.85+R()*0.95);
    scene.add(tt,tc);
  }
};

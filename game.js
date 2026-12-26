window.startGame = function(){
  if(!window.THREE || window.__gameStarted) return;
  window.__gameStarted = true;

  var THREE = window.THREE, $ = function(id){ return document.getElementById(id); };
  var money=50000, gold=0, hp=100;

  var ctx = {
    scene: new THREE.Scene(),
    trafficLights: [], places: [], fountainJets: [], waterfallSheets: [],
    crowdPeds: [], stadiumPlayers: [], flyingPlanes: [], flyingHelis: [], skyBoats: [], cars: [],
    buildingsCount: 0, pop: 0, popCap: 0
  };
  ctx.scene.fog = new THREE.Fog(0x87ceeb, 4200, 19500);

  var cam = new THREE.PerspectiveCamera(55, window.innerWidth/window.innerHeight, 0.8, 36000);
  var ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  ren.setSize(window.innerWidth, window.innerHeight);
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  document.body.appendChild(ren.domElement);

  ctx.scene.add(new THREE.HemisphereLight(0xf6fbff, 0x5d6e5a, 0.95));
  var sun = new THREE.DirectionalLight(0xfff9eb, 1.0); sun.position.set(780,1180,620); ctx.scene.add(sun);

  function syncHud(){
    $('m').textContent = '💰 ' + money.toLocaleString();
    $('gd').textContent = '🪙 ' + gold;
    $('hp').textContent = '❤️ ' + Math.min(100, hp);
    $('pop').textContent = '👤 ' + ctx.pop + ' / ' + ctx.popCap;
    $('bl').textContent = '🏢 ' + ctx.buildingsCount;
  }
  window.buyItem = function(price, gReward){ if(money<price) return; money-=price; gold+=gReward; hp=Math.min(100,hp+8); syncHud(); };

  window.buildWorld(ctx);
  window.buildEntities(ctx);
  syncHud();

  var districtCount = ctx.places.filter(function(p){ return p.type==='district'; }).length;
  $('distTitle').textContent = '🏘️ ' + districtCount + ' گەڕەک · فڕۆکەخانە و پاڵاوگە';

  var activeMode = 'all', carSpeed = 0, carYaw = 0, driving = false, wph = 0;
  function renderList(filter){
    var q = (filter||'').trim().toLowerCase(), list = $('distList'); list.innerHTML = '';
    ctx.places.filter(function(p){ return (activeMode==='all'||p.type===activeMode) && (!q||p.name.toLowerCase().indexOf(q)!==-1); }).forEach(function(p){
      var btn = document.createElement('button'); btn.className = 'p'; btn.style.cssText = 'text-align:right;padding:9px 11px;border-radius:12px';
      btn.textContent = (p.type==='street'?'🛣️ ':(p.type==='landmark'?'🏛️ ':'📍 ')) + p.name;
      btn.onclick = function(){ ctx.pl.position.set(p.x,0,p.z+45); carSpeed=0; if(driving){ctx.playerCar.position.copy(ctx.pl.position);ctx.playerCar.rotation.y=carYaw;} $('distModal').style.display='none'; };
      list.appendChild(btn);
    });
  }
  document.querySelectorAll('.tab').forEach(function(t){ t.onclick = function(){ document.querySelectorAll('.tab').forEach(function(x){x.classList.remove('active');}); t.classList.add('active'); activeMode=t.getAttribute('data-mode'); renderList($('distSearch').value); }; });
  $('dBtn').onclick = function(){ $('distSearch').value=''; renderList(''); $('distModal').style.display='flex'; };
  $('distClose').onclick = function(){ $('distModal').style.display='none'; };
  $('shopClose').onclick = function(){ $('shopModal').style.display='none'; };
  $('distSearch').oninput = function(e){ renderList(e.target.value); };

  var jx=0, jy=0, keys={}, jid=null, joy=$('joy'), kn=$('knob');
  var time=0.3, wea=0, zm=3.6, targetZoom=3.6, camYaw=0, camPitch=0.88, targetPitch=0.88, tlTimer=0, headlightsOn=false;
  var camPos = new THREE.Vector3(0,120,480);

  function setZoom(val){ var minZ=driving?1.0:1.1, maxZ=driving?8.5:26.0; targetZoom=Math.max(minZ,Math.min(maxZ,val)); }
  function jm(e){ var list=e.touches,t=list[0]; for(var k=0;k<list.length;k++){if(list[k].identifier===jid){t=list[k];break;}} if(!t)return; var r=joy.getBoundingClientRect(),dx=t.clientX-(r.left+60),dy=t.clientY-(r.top+60),d=Math.hypot(dx,dy); if(d>45){dx*=45/d;dy*=45/d;} kn.style.left=(35+dx)+'px'; kn.style.top=(35+dy)+'px'; jx=dx/45; jy=dy/45; }
  joy.addEventListener('touchstart',function(e){e.preventDefault();e.stopPropagation();jid=e.changedTouches[0].identifier;jm(e);},{passive:false});
  joy.addEventListener('touchmove',function(e){e.preventDefault();e.stopPropagation();jm(e);},{passive:false});
  joy.addEventListener('touchend',function(e){e.stopPropagation();jid=null;jx=jy=0;kn.style.left=kn.style.top='35px';});

  var lastCamX = null;
  ren.domElement.addEventListener('touchstart',function(e){ if(e.touches.length===1) lastCamX=e.touches[0].clientX; },{passive:true});
  ren.domElement.addEventListener('touchmove',function(e){ if(e.touches.length===1&&lastCamX!==null&&jid===null){camYaw-=(e.touches[0].clientX-lastCamX)*0.006;lastCamX=e.touches[0].clientX;} },{passive:false});
  ren.domElement.addEventListener('wheel',function(e){ e.preventDefault(); setZoom(targetZoom*(e.deltaY>0?1.16:0.86)); },{passive:false});
  window.addEventListener('keydown',function(e){ keys[e.key.toLowerCase()]=1; });
  window.addEventListener('keyup',function(e){ keys[e.key.toLowerCase()]=0; });

  $('wt').onclick=function(){wea=(wea+1)%3;}; $('dn').onclick=function(){time=(time+0.5)%1;};
  $('zi').onclick=function(){setZoom(targetZoom*0.78);}; $('zo').onclick=function(){setZoom(targetZoom*1.28);};
  $('rstCam').onclick=function(){targetZoom=driving?1.65:3.6;targetPitch=driving?0.78:0.88;camYaw=0;};
  $('hlp').onclick=function(){$('dBtn').click();};
  $('drv').onclick=function(){
    driving=!driving; $('drv').textContent=driving?'🚶 دابەزین':'🚗 سیارە';
    ctx.pl.visible=!driving; ctx.playerCar.visible=driving; carSpeed=0;
    if(driving){carYaw=-ctx.pl.rotation.y+Math.PI/2;ctx.playerCar.position.copy(ctx.pl.position);ctx.playerCar.rotation.set(0,carYaw,0);targetZoom=1.65;targetPitch=0.78;}
    else{ctx.pl.position.copy(ctx.playerCar.position);targetZoom=3.6;targetPitch=0.88;}
  };

  var mm=$('minimap'), mmCtx=mm.getContext('2d');
  var day=new THREE.Color(0x87ceeb), night=new THREE.Color(0x0b1030), grey=new THREE.Color(0x777c88), gG=new THREE.Color(0x8fd65c), gW=new THREE.Color(0xf4f8ff), sky=new THREE.Color(), clk=new THREE.Clock();

  function loop(){
    requestAnimationFrame(loop);
    var dt=Math.min(clk.getDelta(),0.05);
    var ix=jx+(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0);
    var iz=jy+(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);
    var pl=ctx.pl, playerCar=ctx.playerCar;

    if(!driving){
      var m=Math.hypot(ix,iz);
      if(m>0.05){
        var dx=ix*Math.cos(camYaw)+iz*Math.sin(camYaw), dz=-ix*Math.sin(camYaw)+iz*Math.cos(camYaw), k=Math.min(1,m)/m*115*dt;
        var nx=pl.position.x+dx*k, nz=pl.position.z+dz*k;
        if(Math.hypot(nx,nz)<ctx.MAX_RADIUS){var b=ctx.collideCitadelAndWalls(pl.position.x,pl.position.z,nx,nz,4);pl.position.set(b.x,0,b.z);pl.rotation.y=Math.atan2(dx,dz);}
      }
      wph+=dt*(m>0.05?11:0); var sw=m>0.05?Math.sin(wph)*0.7:0;
      ctx.limbs.LL.rotation.x=sw; ctx.limbs.RL.rotation.x=-sw; ctx.limbs.LA.rotation.x=-sw; ctx.limbs.RA.rotation.x=sw;
    } else {
      var throttle=-iz, steer=-ix;
      if(Math.abs(throttle)>0.04) carSpeed+=throttle*(throttle>0?460:340)*dt; else {carSpeed*=Math.pow(0.18,dt);if(Math.abs(carSpeed)<2)carSpeed=0;}
      carSpeed=Math.max(-180,Math.min(520,carSpeed));
      if(Math.abs(carSpeed)>3&&Math.abs(steer)>0.04) carYaw+=steer*Math.min(1,Math.abs(carSpeed)/95)*2.15*(carSpeed>=0?1:-1)*dt;
      var nx=playerCar.position.x+Math.cos(carYaw)*carSpeed*dt, nz=playerCar.position.z-Math.sin(carYaw)*carSpeed*dt;
      var bC=ctx.collideCitadelAndWalls(playerCar.position.x,playerCar.position.z,nx,nz,10);
      if(bC.hit) carSpeed*=-0.15;
      playerCar.position.set(bC.x,0,bC.z); playerCar.rotation.set(0,carYaw,0);
      pl.position.set(bC.x,0,bC.z); pl.rotation.y=-carYaw+Math.PI/2;
      if(playerCar.userData.wheels) playerCar.userData.wheels.forEach(function(wh){wh.rotation.x+=carSpeed*dt*0.25;});
    }

    zm+=(targetZoom-zm)*Math.min(1,dt*10); camPitch+=(targetPitch-camPitch)*Math.min(1,dt*10);
    var dist=48*zm, horiz=dist*Math.cos(camPitch*0.65);
    camPos.lerp(new THREE.Vector3(pl.position.x+Math.sin(camYaw)*horiz,Math.max(driving?22:14,dist*Math.sin(camPitch*0.85)),pl.position.z+Math.cos(camYaw)*horiz),Math.min(1,dt*(driving?10:12)));
    cam.position.copy(camPos); cam.lookAt(pl.position.x,pl.position.y+(driving?6.5:4.5),pl.position.z);

    time=(time+dt/90)%1; var dl=Math.max(0,Math.sin(time*Math.PI*2)*0.5+0.5);
    sky.copy(day).lerp(night,1-dl); if(wea) sky.lerp(grey,0.5);
    ctx.scene.background=sky; ctx.scene.fog.color.copy(sky); ctx.ground.material.color.copy(gG).lerp(gW,wea===2?0.9:0);
    $('wt').textContent=['☀️','🌧️','❄️'][wea]; $('dn').textContent=dl>0.5?'🌞':'🌙';
    var shouldLight=dl<0.45;
    if(shouldLight!==headlightsOn){headlightsOn=shouldLight;if(playerCar.userData.headSpot){playerCar.userData.headSpot.intensity=headlightsOn?4.5:0;playerCar.userData.hlMat.color.setHex(headlightsOn?0xfff7cc:0xd9d2a3);playerCar.userData.tlMat.color.setHex(headlightsOn?0xff1e1e:0x4a0808);}}

    var nowSec=performance.now()*0.004;
    ctx.fountainJets.forEach(function(fj){fj.m.scale.y=0.8+Math.sin(nowSec+fj.phase)*0.25;});
    ctx.waterfallSheets.forEach(function(ws){ws.m.scale.x=0.88+Math.sin(nowSec*1.4+ws.phase)*0.14;});
    ctx.crowdPeds.forEach(function(cp){cp.ang+=cp.spd*dt;cp.m.position.set(cp.cx+Math.cos(cp.ang)*cp.rx*0.72,0,cp.cz+Math.sin(cp.ang*1.3)*cp.rz*0.72);});

    ctx.flyingPlanes.forEach(function(fp){
      fp.cycle=(fp.cycle+fp.spd*dt)%1; var t=fp.cycle,px,py,pz,yaw;
      if(t<0.22){var u=t/0.22;px=fp.runwayX-820+u*820;pz=fp.runwayZ;py=fp.baseY*(1-u)*(1-u);yaw=0;}
      else if(t<0.34){var u2=(t-0.22)/0.12;px=fp.runwayX+u2*820;pz=fp.runwayZ;py=0;yaw=0;}
      else if(t<0.56){var u3=(t-0.34)/0.22;px=fp.runwayX+820+u3*720;pz=fp.runwayZ-u3*360;py=fp.baseY*u3;yaw=0.45;}
      else{var u4=(t-0.56)/0.44,ang=u4*Math.PI*2;px=fp.cx+Math.cos(ang)*fp.rx;pz=fp.cz+Math.sin(ang)*fp.rz;py=fp.baseY+Math.sin(ang*2)*70;yaw=Math.atan2(-Math.cos(ang)*fp.rz,-Math.sin(ang)*fp.rx);}
      fp.m.position.set(px,py,pz); fp.m.rotation.y=yaw;
    });
    ctx.flyingHelis.forEach(function(fh){fh.ang+=fh.spd*dt;var hx=fh.cx+Math.cos(fh.ang)*fh.rx,hz=fh.cz+Math.sin(fh.ang)*fh.rz;fh.m.position.set(hx,fh.y+Math.sin(fh.ang*2)*24,hz);fh.m.rotation.y=Math.atan2(-Math.cos(fh.ang)*fh.rz,-Math.sin(fh.ang)*fh.rx);if(fh.m.userData.rotor)fh.m.userData.rotor.rotation.y+=dt*28;});
    ctx.skyBoats.forEach(function(sb){sb.ang+=sb.spd*dt;var bx=Math.cos(sb.ang)*sb.rx,bz=Math.sin(sb.ang)*sb.rz;sb.m.position.set(bx,sb.y+Math.sin(sb.ang*1.5)*35,bz);sb.m.rotation.y=Math.atan2(-Math.cos(sb.ang)*sb.rz,-Math.sin(sb.ang)*sb.rx);});

    tlTimer+=dt; var basePhase=Math.floor(tlTimer/6)%3;
    ctx.trafficLights.forEach(function(tl){var s=(basePhase+tl.phase)%3;tl.state=s;tl.mats[0].color.setHex(s===0?0xff2222:0x330808);tl.mats[1].color.setHex(s===1?0xffcc22:0x332806);tl.mats[2].color.setHex(s===2?0x22dd44:0x082b10);});
    ctx.cars.forEach(function(c){
      var cx=Math.cos(c.angle)*c.rad,cz=Math.sin(c.angle)*c.rad;
      var nearRed=ctx.trafficLights.some(function(tl){return tl.state<2&&Math.hypot(tl.x-cx,tl.z-cz)<72;});
      c.v+=((nearRed?0:c.sp)-c.v)*Math.min(1,dt*4); c.angle+=c.dir*c.v*dt;
      c.m.position.set(Math.cos(c.angle)*c.rad,c.y,Math.sin(c.angle)*c.rad); c.m.rotation.y=-c.angle+(c.dir>0?Math.PI/2:-Math.PI/2);
    });

    var nearPlace=null;
    for(var di=0;di<ctx.places.length;di++){if(Math.hypot(pl.position.x-ctx.places[di].x,pl.position.z-ctx.places[di].z)<165){nearPlace=ctx.places[di];break;}}
    var act=$('act');
    if(nearPlace){
      if(nearPlace.isQaysari){act.textContent='🛍️ کڕین لە قەیسەری';act.onclick=function(){$('shopModal').style.display='flex';};}
      else{act.textContent=(nearPlace.type==='street'?'🛣️ ':(nearPlace.type==='landmark'?'🏛️ ':'📍 '))+nearPlace.name;act.onclick=function(){$('dBtn').click();};}
      act.style.display='block';
    } else act.style.display='none';

    var cx=mm.width/2,cy=mm.height/2,sc=(mm.width/2-6)/ctx.MAX_RADIUS;
    mmCtx.clearRect(0,0,mm.width,mm.height); mmCtx.fillStyle='rgba(36,76,48,0.88)'; mmCtx.beginPath(); mmCtx.arc(cx,cy,mm.width/2-2,0,Math.PI*2); mmCtx.fill();
    ctx.RING_SPECS.forEach(function(sp,ri){mmCtx.strokeStyle=ri>=3?'#ffd35a':'rgba(220,230,240,0.75)';mmCtx.lineWidth=ri>=5?2.4:(ri>=3?1.8:1.2);mmCtx.beginPath();mmCtx.arc(cx,cy,sp.r*sc,0,Math.PI*2);mmCtx.stroke();});
    mmCtx.fillStyle='#ff3b30'; mmCtx.beginPath(); mmCtx.arc(cx+pl.position.x*sc,cy+pl.position.z*sc,4.5,0,Math.PI*2); mmCtx.fill();

    ren.render(ctx.scene, cam);
  }

  window.addEventListener('resize',function(){cam.aspect=window.innerWidth/window.innerHeight;cam.updateProjectionMatrix();ren.setSize(window.innerWidth,window.innerHeight);});
  loop();
};
if(window.THREE) window.startGame();

(function(G){
  G.createGraphicsSystem = function(ctx){
    var scene = ctx.scene, cam = ctx.cam, ren = ctx.ren, ground = ctx.ground, bounds = ctx.bounds;
    var camPos = new THREE.Vector3(0,120,480), camYaw = 0, camPitch = 0.88, targetPitch = 0.88, zm = 3.6, targetZoom = 3.6;
    var day = new THREE.Color(0x87ceeb), night = new THREE.Color(0x0b1030), grey = new THREE.Color(0x777c88), gG = new THREE.Color(0x8fd65c), gW = new THREE.Color(0xf4f8ff), sky = new THREE.Color();

    function collideBox(ox, oz, nx, nz, b, allowAll4){
      if(!b) return null;
      var l=b.x-b.halfW-4, r=b.x+b.halfW+4, t=b.z-b.halfD-4, bo=b.z+b.halfD+4;
      if(nx<=l || nx>=r || nz<=t || nz>=bo) return null;
      var gateX = Math.abs(nx-b.x) < b.gateHalf, gateZ = Math.abs(nz-b.z) < b.gateHalf;
      if(allowAll4 && (((ox<=t||ox>=bo)&&gateX) || ((oz<=l||oz>=r)&&gateZ))) return null;
      if(!allowAll4 && (oz<=bo && gateX && nz>b.z)) return null;
      return {x:ox, z:oz, hit:true};
    }

    function collide(ox, oz, nx, nz, pad){
      var cb = bounds.citadel, d = Math.hypot(nx-cb.x, nz-cb.z), ang = Math.atan2(nz-cb.z, nx-cb.x);
      if(Math.abs(ang)>=cb.gateHalfAng && d<cb.outerR+pad && d>cb.innerR-pad) return {x:ox, z:oz, hit:true};
      return collideBox(ox,oz,nx,nz,bounds.airport,true) || collideBox(ox,oz,nx,nz,bounds.refinery,false) || collideBox(ox,oz,nx,nz,bounds.stadium,false) || {x:nx, z:nz, hit:false};
    }

    return {
      collide: collide,
      setYaw: function(dy){ camYaw -= dy; },
      setZoom: function(f, driving){ targetZoom = Math.max(driving?1:1.1, Math.min(driving?8.5:26, targetZoom*f)); },
      resetCam: function(driving){ camYaw=0; targetPitch=driving?0.78:0.88; targetZoom=driving?1.65:3.6; },
      update: function(dt, target, time, wea, driving){
        var dl = Math.max(0, Math.sin(time*Math.PI*2)*0.5+0.5);
        sky.copy(day).lerp(night, 1-dl); if(wea) sky.lerp(grey, 0.5);
        scene.background = sky; scene.fog.color.copy(sky);
        ground.material.color.copy(gG).lerp(gW, wea===2?0.9:0);
        zm += (targetZoom-zm)*Math.min(1,dt*10);
        camPitch += (targetPitch-camPitch)*Math.min(1,dt*10);
        var dist = 48*zm, h = dist*Math.cos(camPitch*0.65);
        camPos.lerp(new THREE.Vector3(target.x+Math.sin(camYaw)*h, Math.max(driving?22:14, dist*Math.sin(camPitch*0.85)), target.z+Math.cos(camYaw)*h), Math.min(1,dt*10));
        cam.position.copy(camPos);
        cam.lookAt(target.x, target.y+(driving?6.5:4.5), target.z);
        ren.render(scene, cam);
      }
    };
  };
})(window.CityParts = window.CityParts || {});

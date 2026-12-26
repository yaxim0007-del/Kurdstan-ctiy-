(function(G){
  G.buildVehicles = function(ctx){
    var scene = ctx.scene, box = ctx.box, RING_SPECS = ctx.RING_SPECS;

    function makeCar(col, s){
      var g = new THREE.Group();
      box(10.5*s,1.8*s,4.8*s,col,0,2.0*s,0,g);
      box(5.6*s,1.5*s,4.2*s,0x1e2c3a,-0.35*s,3.5*s,0,g);
      return g;
    }
    var playerCar = makeCar(0x1f3c88, 1.35); playerCar.visible = false; scene.add(playerCar);

    var cars = [], cols = [0xc8ccd0,0x1f3c88,0xf5c518,0xc0262c,0x2e7d32,0x455a64];
    RING_SPECS.forEach(function(sp, ri){
      for(var ci=0; ci<8; ci++){
        var c = makeCar(cols[(ci+ri)%cols.length], 1.1); scene.add(c);
        cars.push({m:c, rad:sp.r+sp.laneW*0.5, y:0.12, angle:(ci/8)*Math.PI*2, dir:ri%2?1:-1, sp:0.06+ri*0.006});
      }
    });

    var planes = [], helis = [], boats = [];
    for(var i=0; i<3; i++){
      var p = new THREE.Group(); box(66,8.5,9.5,0xf4f7fb,0,6.5,0,p); box(18,1.8,88,0x1d4ed8,2,6.2,0,p); scene.add(p);
      planes.push({m:p, rx:2600+i*400, rz:1900+i*300, y:360+i*140, ang:i*2, spd:0.09});

      var h = new THREE.Group(); box(18,6.5,7.5,0x2563eb,0,5.2,0,h); scene.add(h);
      helis.push({m:h, rx:1800+i*450, rz:1700+i*420, y:240+i*90, ang:i*1.8, spd:0.16});

      var b = new THREE.Group(); box(38,7.5,12,0x0f766e,0,0,0,b); box(22,12,12,0xf59e0b,0,16,0,b); scene.add(b);
      boats.push({m:b, rx:2400+i*500, rz:2300+i*480, y:1220+i*130, ang:i*2.1, spd:0.075});
    }

    var state = { driving:false, speed:0, yaw:0 };
    return {
      playerCar: playerCar, state: state,
      update: function(dt, ix, iz, pl, collide){
        if(state.driving){
          var thr = -iz, str = -ix;
          if(Math.abs(thr)>0.04) state.speed += thr*(thr>0?460:340)*dt;
          else { state.speed *= Math.pow(0.18,dt); if(Math.abs(state.speed)<2) state.speed=0; }
          state.speed = Math.max(-180, Math.min(520, state.speed));
          if(Math.abs(state.speed)>3 && Math.abs(str)>0.04){
            state.yaw += str*Math.min(1,Math.abs(state.speed)/95)*2.15*(state.speed>=0?1:-1)*dt;
          }
          var nx = playerCar.position.x + Math.cos(state.yaw)*state.speed*dt;
          var nz = playerCar.position.z - Math.sin(state.yaw)*state.speed*dt;
          var hit = collide(playerCar.position.x, playerCar.position.z, nx, nz, 10);
          if(hit.hit) state.speed *= -0.15;
          playerCar.position.set(hit.x,0,hit.z); playerCar.rotation.set(0,state.yaw,0);
          pl.position.set(hit.x,0,hit.z);
        }
        cars.forEach(function(c){
          c.angle += c.dir*c.sp*dt;
          c.m.position.set(Math.cos(c.angle)*c.rad, c.y, Math.sin(c.angle)*c.rad);
          c.m.rotation.y = -c.angle + (c.dir>0?Math.PI/2:-Math.PI/2);
        });
        planes.forEach(function(p){ p.ang+=p.spd*dt; p.m.position.set(4560+Math.cos(p.ang)*p.rx, p.y, Math.sin(p.ang)*p.rz); p.m.rotation.y=-p.ang; });
        helis.forEach(function(h){ h.ang+=h.spd*dt; h.m.position.set(Math.cos(h.ang)*h.rx, h.y, Math.sin(h.ang)*h.rz); h.m.rotation.y=-h.ang; });
        boats.forEach(function(b){ b.ang+=b.spd*dt; b.m.position.set(Math.cos(b.ang)*b.rx, b.y, Math.sin(b.ang)*b.rz); b.m.rotation.y=-b.ang; });
      }
    };
  };
})(window.CityParts = window.CityParts || {});

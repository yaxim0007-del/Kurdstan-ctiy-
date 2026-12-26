(function(G){
  G.buildPeople = function(ctx){
    var scene = ctx.scene, box = ctx.box, ball = ctx.ball, R = Math.random;
    var crowdPeds = [], stadiumPlayers = [];
    var cols = [0x1d3557, 0xe63946, 0x2a9d8f, 0xe9c46a, 0x6d597a, 0x457b9d];

    for(var i=0; i<36; i++){
      var pg = new THREE.Group();
      box(1.3,3.6,0.9,cols[i%cols.length],0,2.2,0,pg); ball(0.65,0xf0c8a0,0,4.6,0,pg);
      var z = i < 18 ? {cx:-130,cz:145,rx:72,rz:48} : {cx:130,cz:145,rx:78,rz:20};
      pg.position.set(z.cx+(R()-0.5)*z.rx*2, 0, z.cz+(R()-0.5)*z.rz*2);
      scene.add(pg);
      crowdPeds.push({m:pg, cx:z.cx, cz:z.cz, rx:z.rx, rz:z.rz, ang:R()*Math.PI*2, spd:0.35+R()*0.35});
    }

    var pl = new THREE.Group(), SK = 0xf0c8a0, SU = 0x1c2a4a, wph = 0;
    function limb(x,y,w,h,c,tc){
      var g = new THREE.Group(); g.position.set(x,y,0);
      box(w,h,w,c,0,-h/2,0,g); ball(w*0.62,tc,0,-h,0,g); pl.add(g); return g;
    }
    var LL = limb(-0.45,2.2,0.7,2.0,0x2a2f3d,0x181818), RL = limb(0.45,2.2,0.7,2.0,0x2a2f3d,0x181818);
    var LA = limb(-1.3,4.2,0.52,1.8,SU,SK), RA = limb(1.3,4.2,0.52,1.8,SU,SK);
    box(1.9,2.3,1.0,SU,0,3.2,0,pl); ball(0.75,SK,0,5.2,0,pl);
    pl.position.set(0, 0, 225); scene.add(pl);

    return {
      player: pl, crowdPeds: crowdPeds, stadiumPlayers: stadiumPlayers,
      update: function(dt, moving){
        wph += dt * (moving ? 11 : 0);
        var sw = moving ? Math.sin(wph)*0.7 : 0;
        LL.rotation.x = sw; RL.rotation.x = -sw; LA.rotation.x = -sw; RA.rotation.x = sw;
        crowdPeds.forEach(function(cp){
          cp.ang += cp.spd*dt;
          cp.m.position.set(cp.cx+Math.cos(cp.ang)*cp.rx*0.72, 0, cp.cz+Math.sin(cp.ang*1.3)*cp.rz*0.72);
        });
        stadiumPlayers.forEach(function(sp){
          sp.ang += sp.spd*dt;
          sp.m.position.set(sp.bx+Math.cos(sp.ang)*22, 0, sp.bz+Math.sin(sp.ang*1.2)*16);
          sp.m.rotation.y = -sp.ang;
        });
      }
    };
  };
})(window.CityParts = window.CityParts || {});

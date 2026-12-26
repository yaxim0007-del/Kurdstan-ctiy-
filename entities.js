(function(){
  function makeProceduralTexture(bgHex, stripeHex){
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    g.fillStyle = bgHex;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = stripeHex;
    g.lineWidth = 6;
    for(var y = 16; y < 128; y += 32){
      g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createPlayerRig(ctx){
    var group = new THREE.Group();
    group.userData = { kind: 'player', owned: true };

    var skinMat   = new THREE.MeshStandardMaterial({ color: 0xd9a07a, roughness: 0.7 });
    var clothMat  = new THREE.MeshStandardMaterial({ map: makeProceduralTexture('#1e293b', '#334155'), roughness: 0.8 });
    var jamanaMat = new THREE.MeshStandardMaterial({ map: makeProceduralTexture('#f8fafc', '#dc2626'), roughness: 0.75 });

    var torso = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.8), clothMat);
    torso.position.y = 2.6;
    group.add(torso);

    var headGroup = new THREE.Group();
    headGroup.position.set(0, 4.3, 0);
    var head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), skinMat);
    var jamana = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.92, 1.22), jamanaMat);
    jamana.position.y = 0.16;
    var tailL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.2, 0.12), jamanaMat);
    tailL.position.set(-0.62, -0.35, -0.35);
    var tailR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.2, 0.12), jamanaMat);
    tailR.position.set(0.62, -0.35, -0.35);
    headGroup.add(head, jamana, tailL, tailR);
    group.add(headGroup);

    var limbGeo = new THREE.BoxGeometry(0.45, 1.8, 0.45);
    function makeLimb(x, y){
      var m = new THREE.Mesh(limbGeo, clothMat);
      m.position.set(x, y, 0);
      group.add(m);
      return m;
    }

    ctx.pl = group;
    ctx.headGroup = headGroup;
    ctx.tailL = tailL;
    ctx.tailR = tailR;
    ctx.limbs = {
      LL: makeLimb(-0.42, 0.9),
      RL: makeLimb(0.42, 0.9),
      LA: makeLimb(-1.02, 2.65),
      RA: makeLimb(1.02, 2.65)
    };
    return group;
  }

  function createPlayerCar(ctx){
    var car = new THREE.Group();
    car.userData = { kind: 'playerCar', owned: true };

    var bodyMat  = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.68 });
    var glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.85 });
    var tireMat  = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    var lightMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.6 });

    var chassis = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.0, 11.4), bodyMat);
    chassis.position.y = 2.1;
    var cabin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.6, 5.4), glassMat);
    cabin.position.set(0, 3.7, -0.5);
    car.add(chassis, cabin);

    [-1.75, 1.75].forEach(function(hx){
      var hl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.25), lightMat);
      hl.position.set(hx, 2.1, 5.75);
      car.add(hl);
    });

    ctx.wheels = [];
    var wheelGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.85, 14);
    wheelGeo.rotateZ(Math.PI * 0.5);
    [[-2.75, 1.15, 3.5], [2.75, 1.15, 3.5], [-2.75, 1.15, -3.5], [2.75, 1.15, -3.5]].forEach(function(p){
      var w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(p[0], p[1], p[2]);
      car.add(w);
      ctx.wheels.push(w);
    });

    ctx.playerCar = car;
    return car;
  }

  function createPlayerPlane(ctx){
    var plane = new THREE.Group();
    plane.userData = { kind: 'playerPlane', owned: true };

    var hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.5 });
    var trimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });

    var fuselage = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 26, 12), hullMat);
    fuselage.rotation.x = Math.PI * 0.5;
    var wing = new THREE.Mesh(new THREE.BoxGeometry(30, 0.65, 7.2), hullMat);
    var tail = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 2.6), trimMat);
    tail.position.set(0, 2.2, -11.5);
    plane.add(fuselage, wing, tail);

    ctx.props = [];
    var prop = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.35, 0.6), trimMat);
    prop.position.set(0, 0, 13.5);
    plane.add(prop);
    ctx.props.push(prop);

    ctx.plane = plane;
    return plane;
  }

  window.ErbilEntities = {
    createPlayerRig: createPlayerRig,
    createPlayerCar: createPlayerCar,
    createPlayerPlane: createPlayerPlane
  };
})();

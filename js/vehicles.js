export function createVehicles(scene) {
  const train = new THREE.Mesh(
    new THREE.BoxGeometry(46, 8.8, 10),
    new THREE.MeshLambertMaterial({ color: 0x0284c7 })
  );
  train.position.set(0, 4.9, 1760);
  scene.add(train);

  const car = new THREE.Mesh(
    new THREE.BoxGeometry(11, 4.2, 5.5),
    new THREE.MeshLambertMaterial({ color: 0xef4444 })
  );
  car.position.set(120, 2.5, 440);
  scene.add(car);

  const bus = new THREE.Mesh(
    new THREE.BoxGeometry(22, 6.2, 6.8),
    new THREE.MeshLambertMaterial({ color: 0xfacc15 })
  );
  bus.position.set(-220, 3.6, 440);
  scene.add(bus);

  const plane = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 26, 12),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  body.rotation.z = Math.PI / 2;
  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.5, 32),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  plane.add(body, wing);
  plane.position.set(0, 180, -800);
  scene.add(plane);

  function updateVehicles(dt, roadLimit, enforceSolidWalls) {
    train.position.x += 240 * dt;
    if (train.position.x > roadLimit + 120) train.position.x = -roadLimit - 120;
    enforceSolidWalls(train.position, 26);

    car.position.x += 85 * dt;
    if (car.position.x > roadLimit) car.position.x = -roadLimit;
    enforceSolidWalls(car.position, 7);

    bus.position.x += 55 * dt;
    if (bus.position.x > roadLimit) bus.position.x = -roadLimit;
    enforceSolidWalls(bus.position, 12);

    plane.position.x += 190 * dt;
    if (plane.position.x > 4800) plane.position.x = -4800;
  }

  return { train, car, bus, plane, updateVehicles };
}

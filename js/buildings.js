export function createBuildings(scene, registerSolidBox) {
  const group = new THREE.Group();
  const defs = [
    { name: 'شوقە', x: 180, z: 180, w: 60, h: 120, d: 60, color: 0x64748b },
    { name: 'مارکێت', x: -220, z: -220, w: 75, h: 26, d: 55, color: 0x0284c7 },
    { name: 'بزنس', x: 320, z: -260, w: 70, h: 95, d: 65, color: 0x334155 }
  ];

  defs.forEach(b => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      new THREE.MeshLambertMaterial({ color: b.color })
    );
    mesh.position.set(b.x, b.h / 2, b.z);
    group.add(mesh);
    registerSolidBox(b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2);
  });

  scene.add(group);
  return group;
}

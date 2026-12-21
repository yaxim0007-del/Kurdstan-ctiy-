export function createSuitCharacter() {
  const root = new THREE.Group();
  const suitMat = new THREE.MeshLambertMaterial({ color: 0x1f3a5f });
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xe2b494 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.56, 1.35, 16), suitMat);
  torso.position.y = 2.83;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 14), skinMat);
  head.position.y = 4.44;

  const leftLeg = new THREE.Group(); leftLeg.position.set(-0.34, 1.9, 0);
  const rightLeg = new THREE.Group(); rightLeg.position.set(0.34, 1.9, 0);
  const leftArm = new THREE.Group(); leftArm.position.set(-0.82, 3.3, 0);
  const rightArm = new THREE.Group(); rightArm.position.set(0.82, 3.3, 0);

  const legGeo = new THREE.CylinderGeometry(0.24, 0.18, 1.85, 12);
  const lMesh = new THREE.Mesh(legGeo, suitMat); lMesh.position.y = -0.92; leftLeg.add(lMesh);
  const rMesh = new THREE.Mesh(legGeo, suitMat); rMesh.position.y = -0.92; rightLeg.add(rMesh);

  root.add(torso, head, leftLeg, rightLeg, leftArm, rightArm);
  root.scale.setScalar(2.15);
  root.userData = { leftLeg, rightLeg, leftArm, rightArm, walkPhase: 0 };
  return root;
}

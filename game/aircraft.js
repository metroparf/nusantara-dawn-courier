// The courier plane: a high-wing bush plane built from primitives, nose toward -Z.
function buildAircraft() {
  const plane = new THREE.Group();
  const cream = new THREE.MeshPhongMaterial({ color: 0xf3e5c8, shininess: 60 });
  const teal = new THREE.MeshPhongMaterial({ color: 0x14616e, shininess: 70 });
  const orange = new THREE.MeshPhongMaterial({ color: 0xe86a2a, shininess: 60 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x18262c, shininess: 90 });
  const glass = new THREE.MeshPhongMaterial({ color: 0x9fd4de, shininess: 160, specular: 0xffffff, transparent: true, opacity: .82 });

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 1.15, 17, 14), cream);
  fuselage.rotation.x = Math.PI / 2; plane.add(fuselage);
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(2.52, 1.2, 10, 14, 1, false, 0, Math.PI), teal);
  belly.rotation.x = Math.PI / 2; belly.rotation.y = Math.PI; belly.position.z = -1; plane.add(belly);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2.45, 14, 12), orange);
  nose.scale.set(1, 1, 1.25); nose.position.z = -8.4; plane.add(nose);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.25, 16, 12), glass);
  canopy.scale.set(.92, .78, 1.9); canopy.position.set(0, 1.75, -3.4); plane.add(canopy);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.56, 2.2, 1.5, 14), orange);
  stripe.rotation.x = Math.PI / 2; stripe.position.z = 1.8; plane.add(stripe);

  function wing(span, chord, thick, mat) {
    const shape = new THREE.Shape();
    shape.moveTo(-span / 2, -chord * .32); shape.lineTo(-span / 2 + 3, chord / 2);
    shape.lineTo(span / 2 - 3, chord / 2); shape.lineTo(span / 2, -chord * .32);
    shape.lineTo(span / 2 - 5, -chord / 2); shape.lineTo(-span / 2 + 5, -chord / 2); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
    geo.rotateX(Math.PI / 2);
    return new THREE.Mesh(geo, mat);
  }
  const mainWing = wing(34, 5.6, .55, teal); mainWing.position.set(0, 2.9, -3.2); plane.add(mainWing);
  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(4.6, .62, 4.4), orange);
    tip.position.set(side * 15.4, 2.95, -3.2); plane.add(tip);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 9.5, 6), dark);
    strut.position.set(side * 6.4, .4, -3.2); strut.rotation.z = side * .95; plane.add(strut);
    const light = new THREE.Mesh(new THREE.SphereGeometry(.5, 8, 8),
      new THREE.MeshBasicMaterial({ color: side < 0 ? 0xff4444 : 0x44ff88 }));
    light.position.set(side * 17, 2.95, -3.2); plane.add(light);
    // Floats for strait landings.
    const float = new THREE.Mesh(new THREE.CylinderGeometry(1.05, .75, 11, 10), orange);
    float.rotation.x = Math.PI / 2; float.position.set(side * 4.6, -4.4, -2.4); plane.add(float);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 4.6, 6), dark);
    leg.position.set(side * 3.6, -2.2, -4.6); leg.rotation.z = side * .5; plane.add(leg);
    const leg2 = leg.clone(); leg2.position.z = .4; plane.add(leg2);
  }
  const tailWing = wing(13, 3.6, .4, teal); tailWing.position.set(0, 1.1, 8.2); plane.add(tailWing);
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0); finShape.lineTo(4.6, .4); finShape.lineTo(3.4, 5.6); finShape.lineTo(.6, 5.2); finShape.closePath();
  const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(finShape, { depth: .42, bevelEnabled: false }), orange);
  fin.rotation.y = Math.PI / 2; fin.position.set(.21, .8, 5.4); plane.add(fin);

  const prop = new THREE.Group(); prop.position.z = -11.6;
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(.85, 2.4, 12), dark);
  spinner.rotation.x = -Math.PI / 2; prop.add(spinner);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.85, 7.6, .16), dark);
    blade.position.y = 0; blade.rotation.z = i * Math.PI * 2 / 3;
    const holder = new THREE.Group(); holder.rotation.z = blade.rotation.z;
    blade.position.y = 3.4; blade.rotation.z = 0; holder.add(blade); prop.add(holder);
    const tipMark = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.1, .2), orange);
    tipMark.position.y = 6.9; holder.add(tipMark);
  }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(7.4, 36),
    new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: .13, side: THREE.DoubleSide }));
  blur.position.z = .25; prop.add(blur);
  plane.add(prop);
  plane.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  plane.userData.prop = prop;
  return plane;
}

// Archipelago world: sea, islands, volcano, runway town, mail rings.
const RING_ROUTE = [
  [0, 150, 420], [-170, 185, 60], [-420, 230, -330], [-360, 300, -760],
  [40, 340, -1080], [470, 300, -900], [620, 225, -430], [330, 165, -60]
];
const RUNWAY = { x: 0, y: 14, z: -260, length: 560, width: 46 };
const ISLANDS = [
  { x: 0, z: -260, r: 520, h: 26 }, { x: -620, z: -980, r: 620, h: 300 },
  { x: 760, z: -760, r: 480, h: 150 }, { x: -900, z: 260, r: 520, h: 120 },
  { x: 900, z: 420, r: 560, h: 95 }, { x: -260, z: 980, r: 460, h: 70 },
  { x: 420, z: -1620, r: 700, h: 190 }, { x: -1250, z: -620, r: 430, h: 105 }
];

function islandHeight(x, z) {
  let h = -14;
  for (const isle of ISLANDS) {
    const d = Math.hypot(x - isle.x, z - isle.z) / isle.r;
    if (d < 1.6) h = Math.max(h, isle.h * Math.exp(-d * d * 2.6) - 10 + Math.sin(x * .018) * Math.cos(z * .015) * 4);
  }
  const rd = Math.hypot(x - RUNWAY.x, z - RUNWAY.z);
  if (rd < 430) h = h * Math.min(1, Math.max(0, (rd - 240) / 190)) + 11 * Math.min(1, Math.max(0, (430 - rd) / 190));
  return h;
}

// Procedural grain so flat-shaded surfaces read as textured ground/water.
function noiseTexture(base, flecks, size) {
  const c = document.createElement('canvas'); c.width = c.height = size || 256;
  const ctx = c.getContext('2d'); ctx.fillStyle = base; ctx.fillRect(0, 0, c.width, c.height);
  let seed = 1234567; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = flecks[i % flecks.length];
    ctx.globalAlpha = .12 + rnd() * .3;
    ctx.fillRect(rnd() * c.width, rnd() * c.height, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildSky(scene) {
  scene.fog = new THREE.Fog(0xd9a06b, 900, 5200);
  const skyGeo = new THREE.SphereGeometry(6000, 24, 14);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float t=clamp(normalize(vP).y*1.6+.18,0.0,1.0);' +
      'vec3 horizon=vec3(.98,.62,.34); vec3 mid=vec3(.55,.68,.74); vec3 top=vec3(.13,.32,.48);' +
      'vec3 c=mix(horizon,mid,smoothstep(0.0,.38,t)); c=mix(c,top,smoothstep(.38,1.0,t)); gl_FragColor=vec4(c,1.0); }'
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
  const sun = new THREE.Mesh(new THREE.CircleGeometry(260, 40),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false, transparent: true, opacity: .95 }));
  sun.position.set(-2600, 620, -4200); sun.lookAt(0, 200, 0); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xbfd9e2, 0x3d4a30, .55));
  const light = new THREE.DirectionalLight(0xffc98a, 2.6);
  light.position.set(-1600, 1100, -2400); light.castShadow = true;
  light.shadow.mapSize.set(4096, 4096);
  light.shadow.camera.left = -1100; light.shadow.camera.right = 1100;
  light.shadow.camera.top = 1100; light.shadow.camera.bottom = -1100;
  light.shadow.camera.near = 400; light.shadow.camera.far = 5200;
  light.shadow.bias = -0.0004; light.shadow.normalBias = 2.5; light.shadow.radius = 2;
  scene.add(light);
  // Dawn clouds generated per-cloud: sizes from wisps to banks, no two alike.
  let seed = 987654321; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 64; i++) {
    const cloud = new THREE.Group();
    const big = rnd();
    const scale = .35 + big * big * 2.6;               // mostly small, a few huge banks
    const puffs = 2 + Math.floor(rnd() * 7);
    const mat = new THREE.MeshLambertMaterial({
      color: new THREE.Color().setHSL(.07 + rnd() * .03, .45, .82 + rnd() * .14),
      transparent: true, opacity: .45 + rnd() * .45
    });
    let x = 0;
    for (let j = 0; j < puffs; j++) {
      const r = (26 + rnd() * 78) * (1 - Math.abs(j - puffs / 2) / (puffs + 1));
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
      x += r * (0.9 + rnd() * .9);
      puff.position.set(x, (rnd() - .5) * r * .55, (rnd() - .5) * r * 1.3);
      puff.scale.set(1 + rnd() * .9, .26 + rnd() * .22, .7 + rnd() * .6);
      puff.rotation.y = rnd() * Math.PI;
      cloud.add(puff);
    }
    cloud.scale.setScalar(scale);
    cloud.rotation.y = rnd() * Math.PI * 2;
    const ang = rnd() * Math.PI * 2, dist = 500 + rnd() * 2800;
    cloud.position.set(Math.cos(ang) * dist, 430 + rnd() * 480, Math.sin(ang) * dist - 500);
    scene.add(cloud);
  }
}

function buildTerrain(scene) {
  const seaTex = noiseTexture('#14616e', ['#0d4a56', '#1d7a86', '#2a8a94', '#ffb36b']);
  seaTex.repeat.set(90, 90);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 1, 1),
    new THREE.MeshPhongMaterial({ map: seaTex, shininess: 160, specular: 0xffb36b }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0; sea.receiveShadow = true; scene.add(sea);

  const size = 4200, seg = 150;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, colors = [];
  const sand = new THREE.Color(0xd9bd82), grass = new THREE.Color(0x4d7c3e),
    jungle = new THREE.Color(0x2c5a34), rock = new THREE.Color(0x6d5a4c), ash = new THREE.Color(0x8a7a6d);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) - 300, h = islandHeight(x, z);
    pos.setY(i, h); pos.setZ(i, z);
    let c = h < 7 ? sand : h < 55 ? grass : h < 150 ? jungle : h < 235 ? rock : ash;
    const grain = Math.sin(x * .55) * Math.cos(z * .48) + Math.sin((x + z) * .13);
    const shade = .82 + grain * .09 + ((Math.sin(x * .11) + Math.cos(z * .09)) * .04);
    colors.push(c.r * shade, c.g * shade, c.b * shade);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const landTex = noiseTexture('#ffffff', ['#d8d8d8', '#b9b9b9', '#8f8f8f', '#e8e2d2']);
  landTex.repeat.set(160, 160);
  const land = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: landTex }));
  land.receiveShadow = true; land.castShadow = true; scene.add(land);
  return sea;
}

function box(scene, w, h, d, color, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z); if (ry) m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
}

function buildRunwayTown(scene) {
  const g = new THREE.Group(); scene.add(g);
  const strip = box(g, RUNWAY.width, 2, RUNWAY.length, 0x2e3438, RUNWAY.x, RUNWAY.y, RUNWAY.z);
  strip.castShadow = false;
  for (let i = 0; i < 12; i++) box(g, 3, .5, 26, 0xf5efdd, RUNWAY.x, RUNWAY.y + 1.3, RUNWAY.z - 240 + i * 44);
  for (const side of [-1, 1]) for (let i = 0; i < 14; i++) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd27a : 0x9fe8ff }));
    lamp.position.set(RUNWAY.x + side * (RUNWAY.width / 2 + 5), RUNWAY.y + 3, RUNWAY.z - 260 + i * 40);
    g.add(lamp);
  }
  // Threshold chevrons + big 36 numerals read from the approach.
  for (let i = -2; i <= 2; i++) box(g, 4, .5, 34, 0xf5efdd, RUNWAY.x + i * 8, RUNWAY.y + 1.3, RUNWAY.z + 252);
  // Tower, hangars, terminal, windsock.
  box(g, 18, 58, 18, 0xe8dcc2, 105, RUNWAY.y + 29, -120);
  box(g, 26, 13, 26, 0x1d3d47, 105, RUNWAY.y + 64, -120);
  box(g, 30, 5, 30, 0xb5502f, 105, RUNWAY.y + 73, -120);
  for (let i = 0; i < 3; i++) {
    box(g, 74, 24, 52, i % 2 ? 0xc96f3b : 0x3f7d86, -105, RUNWAY.y + 12, -60 - i * 105);
    const roof = box(g, 80, 5, 58, 0x24333a, -105, RUNWAY.y + 27, -60 - i * 105); roof.rotation.z = .06;
  }
  box(g, 120, 20, 42, 0xf0e3c8, 125, RUNWAY.y + 10, -330);
  box(g, 126, 5, 48, 0xb5502f, 125, RUNWAY.y + 23, -330);
  const sockPole = box(g, 1.2, 30, 1.2, 0xdddddd, 62, RUNWAY.y + 15, 30);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(4, 22, 10), new THREE.MeshLambertMaterial({ color: 0xf2762e }));
  sock.rotation.z = Math.PI / 2.25; sock.position.set(73, RUNWAY.y + 28, 30); g.add(sock);
  // Village roofs + palms scattered off the strip.
  const roofColors = [0xb5502f, 0x9c4a34, 0xc96f3b, 0x7d5a36];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1, x = side * (150 + (i * 67) % 260), z = 160 - (i * 113) % 780;
    const y = Math.max(islandHeight(x, z), 10);
    box(g, 24, 13, 20, 0xe9dcc0, x, y + 6, z, (i * .7) % 1.2 - .6);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(20, 11, 4), new THREE.MeshLambertMaterial({ color: roofColors[i % 4] }));
    roof.position.set(x, y + 18, z); roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  }
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x7a5a38 });
  const frondMat = new THREE.MeshLambertMaterial({ color: 0x2e7d46 });
  for (let i = 0; i < 90; i++) {
    const a = i * 2.399, r = 190 + (i * 89) % 420;
    const x = Math.cos(a) * r, z = RUNWAY.z + Math.sin(a) * r;
    if (Math.abs(x) < 70) continue;
    const y = Math.max(islandHeight(x, z), 8);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 24, 6), trunkMat);
    trunk.position.set(x, y + 12, z); trunk.rotation.z = Math.sin(i) * .12; trunk.castShadow = true; g.add(trunk);
    for (let j = 0; j < 5; j++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(3.2, 24, 5), frondMat);
      frond.position.set(x + Math.cos(j * 1.257) * 8, y + 27, z + Math.sin(j * 1.257) * 8);
      frond.rotation.set(Math.sin(j * 1.257) * 1.15, 0, -Math.cos(j * 1.257) * 1.15);
      g.add(frond);
    }
  }
  // Moored boats in the strait.
  for (let i = 0; i < 8; i++) {
    const x = -520 + i * 150, z = 620 + (i % 3) * 90;
    box(g, 12, 5, 42, i % 2 ? 0xd8e2e0 : 0xc96f3b, x, 3, z, i * .5);
    box(g, 2, 26, 2, 0x8a6a44, x, 17, z);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(13, 30, 3), new THREE.MeshLambertMaterial({ color: 0xf5efdd }));
    sail.position.set(x + 6, 18, z); sail.scale.z = .18; g.add(sail);
  }
  return g;
}

function buildRings(scene) {
  const rings = [];
  RING_ROUTE.forEach((p, i) => {
    const next = RING_ROUTE[i + 1] || [RUNWAY.x, 60, RUNWAY.z + 200];
    const ring = new THREE.Mesh(new THREE.TorusGeometry(34, 2.6, 12, 44),
      new THREE.MeshBasicMaterial({ color: 0x8a97a0 }));
    ring.position.set(p[0], p[1], p[2]);
    ring.lookAt(next[0], next[1], next[2]);
    scene.add(ring);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 5, p[1], 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffc46e, transparent: true, opacity: .16, depthWrite: false }));
    beacon.position.set(p[0], p[1] / 2, p[2]); scene.add(beacon);
    rings.push({ mesh: ring, beacon, pos: new THREE.Vector3(p[0], p[1], p[2]), done: false });
  });
  return rings;
}

function paintRing(ring, state) {
  ring.mesh.material.color.set(state === 'active' ? 0xffa63d : state === 'done' ? 0x3fd68f : 0x7d8b94);
  ring.mesh.scale.setScalar(state === 'active' ? 1.06 : 1);
  ring.beacon.material.opacity = state === 'active' ? .30 : .07;
}

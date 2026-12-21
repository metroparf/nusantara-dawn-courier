// Nusantara Dawn Courier — flight model, mission logic, HUD, cameras.
const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, .5, 9000);
buildSky(scene);
const sea = buildTerrain(scene);
buildRunwayTown(scene);
const rings = buildRings(scene);
const plane = buildAircraft(); scene.add(plane);

const state = {
  started: false, paused: false, over: false, cameraMode: 0,
  pos: new THREE.Vector3(0, 150, 860), yaw: 0, pitch: -.02, roll: 0,
  speed: 62, throttle: .62, fuel: 100, hull: 100, score: 0,
  ringIndex: 0, time: 0, vy: 0, bannerUntil: 0
};
const keys = {};
let mouseSteer = null, engineAudio = null;

function resetFlight() {
  Object.assign(state, { over: false, paused: false, yaw: 0, pitch: -.02, roll: 0, speed: 62,
    throttle: .62, fuel: 100, hull: 100, score: 0, ringIndex: 0, time: 0, vy: 0 });
  state.pos.set(0, 150, 860);
  rings.forEach((r, i) => { r.done = false; paintRing(r, i === 0 ? 'active' : 'next'); });
  showBanner('Mail run started — ring 1 ahead');
}
function showBanner(text, seconds = 2.6) {
  $('banner').textContent = text; $('banner').style.opacity = 1;
  state.bannerUntil = performance.now() + seconds * 1000;
}
function forwardVector() {
  return new THREE.Vector3(
    -Math.sin(state.yaw) * Math.cos(state.pitch),
    Math.sin(state.pitch),
    -Math.cos(state.yaw) * Math.cos(state.pitch)).normalize();
}
function headingDeg() { return ((THREE.MathUtils.radToDeg(state.yaw) % 360) + 360) % 360; }

function stepFlight(dt) {
  if (!state.started || state.paused || state.over) return;
  state.time += dt;
  const pitchIn = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0) + (mouseSteer ? -mouseSteer.y : 0);
  const rollIn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + (mouseSteer ? mouseSteer.x : 0);
  if (keys.KeyW) state.throttle = Math.min(1, state.throttle + dt * .45);
  if (keys.KeyS) state.throttle = Math.max(0, state.throttle - dt * .45);
  state.pitch = THREE.MathUtils.clamp(state.pitch + pitchIn * dt * .55, -.62, .62);
  if (!pitchIn) state.pitch *= Math.pow(.35, dt);
  const targetRoll = THREE.MathUtils.clamp(rollIn, -1, 1) * .95;
  state.roll += (targetRoll - state.roll) * Math.min(1, dt * 4.5);
  state.yaw += Math.sin(state.roll) * dt * (28 / Math.max(state.speed, 24)) * 1.55;
  if (keys.KeyQ) state.yaw -= dt * .35;
  if (keys.KeyE) state.yaw += dt * .35;

  const thrust = state.fuel > 0 ? state.throttle * 96 : 0;
  const drag = state.speed * state.speed * .0062 + (keys.Space ? 26 : 0);
  state.speed = THREE.MathUtils.clamp(state.speed + (thrust - drag - Math.sin(state.pitch) * 34) * dt, 0, 128);
  state.fuel = Math.max(0, state.fuel - dt * (0.22 + state.throttle * .75));
  const fwd = forwardVector();
  const stallSink = state.speed < 34 ? (34 - state.speed) * .55 : 0;
  state.vy = fwd.y * state.speed - stallSink;
  state.pos.addScaledVector(fwd, state.speed * dt);
  state.pos.y -= stallSink * dt;
  state.pos.x = THREE.MathUtils.clamp(state.pos.x, -2600, 2600);
  state.pos.z = THREE.MathUtils.clamp(state.pos.z, -2800, 2200);
  state.pos.y = Math.min(state.pos.y, 900);

  checkRing(); checkGround(dt);
  plane.userData.prop.rotation.z += dt * (6 + state.throttle * 55);
  const active = rings[state.ringIndex];
  if (active) active.mesh.rotation.z += dt * .25;
  sea.position.y = Math.sin(state.time * .7) * .35;
}

function checkRing() {
  const ring = rings[state.ringIndex];
  if (!ring) return;
  if (state.pos.distanceTo(ring.pos) < 36) {
    ring.done = true; paintRing(ring, 'done');
    state.score += 250 + Math.round(state.speed);
    state.ringIndex++;
    const next = rings[state.ringIndex];
    if (next) { paintRing(next, 'active'); showBanner('Ring ' + state.ringIndex + ' cleared  +250'); }
    else showBanner('All mail rings cleared — land on Runway 36', 4);
  }
}

function checkGround(dt) {
  const ground = Math.max(islandHeight(state.pos.x, state.pos.z), 0);
  const onRunway = Math.abs(state.pos.x - RUNWAY.x) < RUNWAY.width / 2 + 6 &&
    Math.abs(state.pos.z - RUNWAY.z) < RUNWAY.length / 2;
  const floor = onRunway ? RUNWAY.y + 6 : ground + 5;
  if (state.pos.y > floor) return;
  state.pos.y = floor;
  const gentle = state.vy > -9 && Math.abs(state.roll) < .38;
  if (onRunway && gentle && state.speed < 58) {
    state.speed = Math.max(0, state.speed - dt * 22);
    state.pitch *= .9; state.roll *= .9;
    if (state.ringIndex >= rings.length && state.speed < 6 && !state.over) {
      state.over = true;
      const bonus = Math.round(state.fuel * 4 + state.hull * 3);
      state.score += 1000 + bonus;
      showBanner('Touchdown! Mail delivered · score ' + state.score, 8);
    } else if (state.ringIndex < rings.length) showBanner('Runway reached — finish the rings first', 2);
  } else if (gentle && state.speed < 42 && ground <= 1) {
    state.speed = Math.max(0, state.speed - dt * 16); // float landing on the strait
    showBanner('Splashdown on the floats — throttle up to climb out', 2);
  } else {
    state.hull = Math.max(0, state.hull - (Math.abs(state.vy) * 2.2 + state.speed * .35));
    state.speed *= .45; state.pitch = Math.abs(state.pitch) * .4;
    showBanner(state.hull <= 0 ? 'Airframe wrecked — press R to retry' : 'Hard impact! Hull ' + Math.round(state.hull) + '%', 3);
    if (state.hull <= 0) state.over = true;
  }
}

function updatePlaneAndCamera(dt) {
  plane.position.copy(state.pos);
  plane.rotation.order = 'YXZ';
  plane.rotation.set(-state.pitch, state.yaw, -state.roll);
  const fwd = forwardVector();
  if (state.cameraMode === 1) {
    plane.visible = false; $('cockpit').hidden = false;
    camera.position.copy(state.pos).add(new THREE.Vector3(0, 2.6, 0));
    camera.lookAt(state.pos.clone().addScaledVector(fwd, 120).add(new THREE.Vector3(0, Math.sin(state.roll) * -8, 0)));
    camera.rotation.z -= state.roll * .85;
  } else {
    plane.visible = true; $('cockpit').hidden = true;
    const back = new THREE.Vector3(Math.sin(state.yaw), 0, Math.cos(state.yaw));
    const desired = state.pos.clone().addScaledVector(back, 46)
      .add(new THREE.Vector3(0, 15 - state.pitch * 18, 0));
    camera.position.lerp(desired, Math.min(1, dt * 5 + .25));
    camera.lookAt(state.pos.clone().addScaledVector(fwd, 90).add(new THREE.Vector3(0, 4, 0)));
  }
}

function compassTape(heading) {
  let html = '';
  for (let d = -90; d <= 90; d += 15) {
    const deg = ((Math.round(heading / 15) * 15 + d) % 360 + 360) % 360;
    const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(deg).padStart(3, '0');
    html += '<span style="display:inline-block;width:52px;text-align:center">' +
      (deg % 90 === 0 ? '<b>' + label + '</b>' : label) + '</span>';
  }
  return html;
}

function drawHorizon() {
  const c = $('horizon').getContext('2d'), w = 150, h = 92;
  c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(-state.roll);
  const off = state.pitch * 90;
  c.fillStyle = '#7fb2c4'; c.fillRect(-w, -h + off, w * 2, h);
  c.fillStyle = '#7a5a36'; c.fillRect(-w, off, w * 2, h);
  c.strokeStyle = '#fff3d6'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-w, off); c.lineTo(w, off); c.stroke(); c.restore();
  c.strokeStyle = '#ffc46e'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(38, h / 2); c.lineTo(64, h / 2); c.lineTo(75, h / 2 + 7);
  c.lineTo(86, h / 2); c.lineTo(112, h / 2); c.stroke();
}

function drawMinimap() {
  const c = $('minimap').getContext('2d'), s = 168, mid = s / 2, scale = s / 3600;
  c.clearRect(0, 0, s, s);
  c.fillStyle = '#0d3d4a'; c.beginPath(); c.arc(mid, mid, mid - 2, 0, 7); c.fill();
  c.fillStyle = '#3f7d4a';
  for (const isle of ISLANDS) {
    c.beginPath(); c.arc(mid + isle.x * scale, mid + (isle.z + 300) * scale, isle.r * scale * .72, 0, 7); c.fill();
  }
  c.strokeStyle = '#f5efdd'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(mid, mid + (RUNWAY.z - 260 + 300) * scale);
  c.lineTo(mid, mid + (RUNWAY.z + 260 + 300) * scale); c.stroke();
  rings.forEach((r, i) => {
    c.strokeStyle = r.done ? '#3fd68f' : i === state.ringIndex ? '#ffa63d' : '#9fc6bf'; c.lineWidth = 2;
    c.beginPath(); c.arc(mid + r.pos.x * scale, mid + (r.pos.z + 300) * scale, 5, 0, 7); c.stroke();
  });
  c.save(); c.translate(mid + state.pos.x * scale, mid + (state.pos.z + 300) * scale);
  c.rotate(state.yaw); c.fillStyle = '#ffd27a';
  c.beginPath(); c.moveTo(0, -8); c.lineTo(5, 6); c.lineTo(0, 3); c.lineTo(-5, 6); c.closePath(); c.fill(); c.restore();
}

function updateHud() {
  const altFt = Math.max(0, Math.round((state.pos.y - 12) * 3.28));
  const knots = Math.round(state.speed * 1.94);
  const heading = headingDeg();
  $('altitude').textContent = altFt.toLocaleString();
  $('airspeed').textContent = knots;
  $('vspeed').textContent = Math.round(state.vy * 197);
  $('throttle-bar').style.width = state.throttle * 100 + '%';
  $('throttle-pct').textContent = Math.round(state.throttle * 100) + '%';
  $('fuel-bar').style.width = state.fuel + '%'; $('fuel-pct').textContent = Math.round(state.fuel) + '%';
  $('hull-bar').style.width = state.hull + '%'; $('hull-pct').textContent = Math.round(state.hull) + '%';
  $('score').textContent = 'SCORE ' + state.score;
  $('rings').textContent = 'RINGS ' + state.ringIndex + '/8';
  const mm = String(Math.floor(state.time / 60)).padStart(2, '0'), ss = String(Math.floor(state.time % 60)).padStart(2, '0');
  $('timer').textContent = mm + ':' + ss;
  $('heading-readout').textContent = String(Math.round(heading)).padStart(3, '0') + '°';
  $('compass-tape').innerHTML = compassTape(heading);
  $('compass-tape').style.transform = 'translateX(calc(-50% - ' + ((heading % 15) / 15 * 52) + 'px))';
  $('dash-alt').textContent = altFt; $('dash-spd').textContent = knots;
  $('dash-hdg').textContent = String(Math.round(heading)).padStart(3, '0');
  const ring = rings[state.ringIndex];
  if (ring) {
    $('objective').textContent = 'Fly through ring ' + (state.ringIndex + 1) + ' of 8';
    $('target-tag').textContent = '◎ RING ' + (state.ringIndex + 1) + ' · ' +
      (state.pos.distanceTo(ring.pos) / 1000).toFixed(1) + ' km';
  } else {
    $('objective').textContent = 'Land on Runway 36 — gentle, under 112 kt';
    $('target-tag').textContent = '✈ RUNWAY 36 · ' +
      (state.pos.distanceTo(new THREE.Vector3(RUNWAY.x, RUNWAY.y, RUNWAY.z)) / 1000).toFixed(1) + ' km';
  }
  if (performance.now() > state.bannerUntil) $('banner').style.opacity = 0;
  drawHorizon(); drawMinimap();
}

function startEngineSound() {
  if (engineAudio) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 82; gain.gain.value = .018;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    osc.connect(filter).connect(gain).connect(ctx.destination); osc.start();
    engineAudio = { ctx, osc, gain };
  } catch (e) { /* sound is optional */ }
}
function startGame() {
  if (state.started) return;
  state.started = true; $('start-card').style.display = 'none';
  resetFlight(); startEngineSound();
}

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Enter') startGame();
  if (e.code === 'KeyC' && state.started) state.cameraMode = 1 - state.cameraMode;
  if (e.code === 'KeyR' && state.started) resetFlight();
  if (e.code === 'KeyP' && state.started) { state.paused = !state.paused; showBanner(state.paused ? 'Paused' : 'Resumed', 1.2); }
  if (e.code === 'KeyM' && engineAudio) { engineAudio.gain.gain.value = engineAudio.gain.gain.value > 0 ? 0 : .04; showBanner(engineAudio.gain.gain.value > 0 ? 'Sound on' : 'Muted', 1.2); }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; dragging = false; mouseSteer = null; });
$('start-button').addEventListener('click', startGame);
let dragging = false;
addEventListener('pointerdown', e => { if (state.started) dragging = true; });
addEventListener('pointerup', () => { dragging = false; mouseSteer = null; });
addEventListener('pointermove', e => {
  if (!dragging) return;
  mouseSteer = { x: THREE.MathUtils.clamp((e.clientX / innerWidth - .5) * 2.4, -1, 1),
                 y: THREE.MathUtils.clamp((e.clientY / innerHeight - .5) * 2.2, -1, 1) };
});
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// Deterministic screenshot poses (?shot=1..4) so captures show the game at its best.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  state.started = true; $('start-card').style.display = 'none';
  rings.forEach((r, i) => paintRing(r, i === 0 ? 'active' : 'next'));
  if (shot === '1') { state.pos.set(26, 158, 760); state.yaw = .06; state.pitch = -.03; state.roll = -.18; }
  if (shot === '2') { state.pos.set(-120, 205, 190); state.yaw = .42; state.pitch = -.05; state.roll = .22; state.cameraMode = 1; state.ringIndex = 1; paintRing(rings[0], 'done'); paintRing(rings[1], 'active'); }
  if (shot === '3') { state.pos.set(-300, 285, -560); state.yaw = -.5; state.pitch = .04; state.roll = -.42; state.ringIndex = 3; rings.slice(0, 3).forEach(r => paintRing(r, 'done')); paintRing(rings[3], 'active'); }
  if (shot === '4') { state.pos.set(14, 92, 330); state.yaw = .02; state.pitch = -.09; state.roll = .05; state.speed = 44; state.throttle = .34; state.ringIndex = 8; rings.forEach(r => paintRing(r, 'done')); }
  state.score = shot === '4' ? 2400 : 750; state.time = 96;
  camera.position.copy(state.pos).add(new THREE.Vector3(0, 16, 48));
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  stepFlight(shot ? dt * .25 : dt);
  updatePlaneAndCamera(dt);
  if (engineAudio) engineAudio.osc.frequency.value = 62 + state.throttle * 58;
  updateHud();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

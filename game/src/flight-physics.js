'use strict';
/* flight-physics.js — throttle discipline, lift, stall, wind gusts, fuel
   burn and glide, terrain/water damage, and graded landings. Speeds are
   knots on the HUD, metres in the world; the conversion lives here only. */
window.EMBER = window.EMBER || {};

EMBER.KNOTS_PER_MPS = 1.944;

EMBER.createAircraftState = function createAircraftState(spawn) {
  return {
    x: spawn.x, y: spawn.y, z: spawn.z,
    heading: spawn.heading || 0,
    pitch: 0, roll: 0,
    speedMps: spawn.speedMps || 46,
    verticalMps: 0,
    throttle: spawn.throttle != null ? spawn.throttle : 0.62,
    fuel: spawn.fuel != null ? spawn.fuel : 100,
    damage: 0,
    stalled: false,
    onGround: false,
    propAngle: 0,
    gustPhase: Math.random() * 10,
  };
};

EMBER.stepFlightPhysics = function stepFlightPhysics(plane, controls, dt, weather) {
  const wind = weather || { gust: 0.25, crosswind: 0 };
  plane.throttle = Math.max(0, Math.min(1, plane.throttle + controls.throttleDelta * dt * 0.55));
  const enginePower = plane.fuel > 0 ? plane.throttle : 0;
  if (plane.fuel > 0) plane.fuel = Math.max(0, plane.fuel - dt * (0.22 + plane.throttle * 0.85));

  const targetRoll = controls.rollInput * 0.95;
  plane.roll += (targetRoll - plane.roll) * Math.min(1, dt * 3.4);
  const pitchRate = controls.pitchInput * 0.62;
  plane.pitch = Math.max(-0.62, Math.min(0.58, plane.pitch + pitchRate * dt));
  if (!controls.pitchInput) plane.pitch += (0.02 - plane.pitch) * Math.min(1, dt * 0.55);

  const speedKt = plane.speedMps * EMBER.KNOTS_PER_MPS;
  plane.stalled = speedKt < 52 && plane.pitch > 0.10;
  const liftFactor = Math.max(0, Math.min(1.25, (speedKt - 38) / 55));
  const turnRate = Math.sin(plane.roll) * 0.52 * Math.max(0.35, liftFactor);
  plane.heading = (plane.heading + turnRate * dt + Math.PI * 2) % (Math.PI * 2);

  const thrustAccel = enginePower * 15.5;
  const dragAccel = 0.0038 * plane.speedMps * plane.speedMps + Math.abs(plane.roll) * 2.1;
  const gravityAlongPath = -Math.sin(plane.pitch) * 9.81;
  plane.speedMps = Math.max(9, Math.min(86, plane.speedMps + (thrustAccel - dragAccel + gravityAlongPath) * dt));

  plane.gustPhase += dt;
  const gustLift = Math.sin(plane.gustPhase * 1.7) * wind.gust * 3.2
    + Math.sin(plane.gustPhase * 4.3) * wind.gust * 1.4;
  const climb = Math.sin(plane.pitch) * plane.speedMps * liftFactor;
  const sink = plane.stalled ? -13 : -(1 - liftFactor) * 7.5;
  plane.verticalMps = climb + sink + gustLift;
  plane.y += plane.verticalMps * dt;

  const drift = wind.crosswind || 0;
  plane.x += (Math.sin(plane.heading) * plane.speedMps + drift) * dt;
  plane.z += Math.cos(plane.heading) * plane.speedMps * dt;
  plane.propAngle += dt * (6 + enginePower * 85);
  plane.onGround = false;
  return plane;
};

EMBER.checkGroundContact = function checkGroundContact(plane) {
  const groundY = EMBER.groundHeightAt(plane.x, plane.z);
  const waterY = 2;
  const surfaceY = Math.max(groundY, waterY);
  if (plane.y > surfaceY + 4) return null;
  const runway = EMBER.WORLD.runway;
  const overRunway = Math.abs(plane.x - runway.x) < runway.width + 8
    && plane.z > runway.zNear - 30 && plane.z < runway.zFar + 30;
  const sink = -plane.verticalMps;
  const speedKt = plane.speedMps * EMBER.KNOTS_PER_MPS;
  const wingsLevel = Math.abs(plane.roll) < 0.28;
  if (overRunway && wingsLevel && sink < 7 && speedKt < 118) {
    const centreOffset = Math.abs(plane.x - runway.x);
    let grade = 'BUTTER';
    if (sink > 2.2 || centreOffset > 22) grade = 'FIRM';
    if (sink > 4.4 || centreOffset > 34) grade = 'HARD';
    return { kind: 'landing', grade, sink, speedKt, centreOffset };
  }
  if (groundY <= waterY + 1 && sink < 5 && wingsLevel && speedKt < 92) {
    return { kind: 'ditching', grade: 'DITCHED SAFELY', sink, speedKt, centreOffset: 0 };
  }
  return {
    kind: 'crash',
    grade: groundY > waterY + 1 ? 'TERRAIN STRIKE' : 'WATER IMPACT',
    sink, speedKt, centreOffset: 0,
  };
};

EMBER.applyDamage = function applyDamage(plane, amount, cause) {
  plane.damage = Math.min(100, plane.damage + amount);
  return { damage: plane.damage, cause, destroyed: plane.damage >= 100 };
};

EMBER.headingDegrees = function headingDegrees(plane) {
  return Math.round(((plane.heading * 180) / Math.PI) % 360);
};

EMBER.compassPointName = function compassPointName(degrees) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(degrees / 45) % 8];
};

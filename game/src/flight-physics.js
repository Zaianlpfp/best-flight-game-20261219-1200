'use strict';
/* flight-physics.js — throttle discipline, lift, stall, fuel burn and
   glide, terrain/water damage, and graded landings. The wind itself
   lives in wind-weather.js; each step samples that field and lets it
   drift and shake the airframe. Speeds are knots on the HUD, metres in
   the world; the conversion lives here only. */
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

EMBER.stepFlightPhysics = function stepFlightPhysics(plane, controls, dt, windSample) {
  const wind = windSample && windSample.crosswindMps != null ? windSample
    : EMBER.sampleWindAt(EMBER.createWindField(windSample), plane, plane.gustPhase);
  plane.throttle = Math.max(0, Math.min(1, plane.throttle + controls.throttleDelta * dt * 0.55));
  const enginePower = plane.fuel > 0 ? plane.throttle : 0;
  const stats = plane.stats || { topSpeedMps: 86, thrust: 1, turn: 1, fuelBurn: 1, stallKt: 52 };
  if (plane.fuel > 0) plane.fuel = Math.max(0, plane.fuel - dt * (0.22 + plane.throttle * 0.85) * stats.fuelBurn);

  const targetRoll = controls.rollInput * 0.95;
  plane.roll += (targetRoll - plane.roll) * Math.min(1, dt * 3.4);
  const pitchRate = controls.pitchInput * 0.62;
  plane.pitch = Math.max(-0.62, Math.min(0.58, plane.pitch + pitchRate * dt));
  if (!controls.pitchInput) plane.pitch += (0.02 - plane.pitch) * Math.min(1, dt * 0.55);

  const speedKt = plane.speedMps * EMBER.KNOTS_PER_MPS;
  plane.stalled = speedKt < stats.stallKt && plane.pitch > 0.10;
  const liftFactor = Math.max(0, Math.min(1.25, (speedKt - 38) / 55));
  const turnRate = Math.sin(plane.roll) * 0.52 * stats.turn * Math.max(0.35, liftFactor);
  plane.heading = (plane.heading + turnRate * dt + Math.PI * 2) % (Math.PI * 2);

  const thrustAccel = enginePower * 15.5 * stats.thrust;
  const dragAccel = 0.0038 * plane.speedMps * plane.speedMps + Math.abs(plane.roll) * 2.1;
  const gravityAlongPath = -Math.sin(plane.pitch) * 9.81;
  plane.speedMps = Math.max(9, Math.min(stats.topSpeedMps, plane.speedMps + (thrustAccel - dragAccel + gravityAlongPath) * dt));

  plane.gustPhase += dt;
  const climb = Math.sin(plane.pitch) * plane.speedMps * liftFactor;
  const sink = plane.stalled ? -13 : -(1 - liftFactor) * 7.5;
  plane.verticalMps = climb + sink + wind.verticalGustMps;
  plane.y += plane.verticalMps * dt;

  /* the wind field shoves her sideways and rolls her wings; the pilot
     reads it on the HUD wind box and crabs into it to hold a line */
  EMBER.applyWindDriftToAircraft(plane, wind, dt);
  plane.x += Math.sin(plane.heading) * plane.speedMps * dt;
  plane.z += Math.cos(plane.heading) * plane.speedMps * dt;
  plane.propAngle += dt * (6 + enginePower * 85);
  plane.onGround = false;
  return plane;
};

/* Grade a runway touchdown the way the tower would: sink rate first,
   centreline second. BUTTER is the landing pilots brag about. */
EMBER.gradeLandingTouchdown = function gradeLandingTouchdown(sinkMps, centreOffsetMetres) {
  if (sinkMps > 4.4 || centreOffsetMetres > 34) return 'HARD';
  if (sinkMps > 2.2 || centreOffsetMetres > 22) return 'FIRM';
  return 'BUTTER';
};

/* Ideal height on the Ember Cay glidepath: the game compresses a real
   3-degree slope so the approach reads on screen, and the PAPI lights
   plus HUD glide indicator both judge against this same line. */
EMBER.glidepathHeightAt = function glidepathHeightAt(distanceToThresholdMetres) {
  return 30 + Math.max(0, distanceToThresholdMetres) * 0.30;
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
    const grade = EMBER.gradeLandingTouchdown(sink, centreOffset);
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

'use strict';
/* wind-weather.js — the living air over the archipelago. Every mission
   carries a base crosswind and a gust strength; this module turns them
   into a wind field that actually pushes the Emberwing sideways, shakes
   her in turbulence, drifts falling mail parcels, and is read back on
   the HUD wind indicator so the pilot can crab into it on final. */
window.EMBER = window.EMBER || {};

/* Build the wind field for one mission (or free flight). crosswind is the
   steady push toward +x in m/s (negative pushes toward -x); gust scales
   how hard the air breathes around that steady push. */
EMBER.createWindField = function createWindField(missionWeather) {
  const weather = missionWeather || { gust: 0.25, crosswind: 0 };
  return {
    baseCrosswindMps: weather.crosswind || 0,
    gustStrength: weather.gust != null ? weather.gust : 0.25,
    phaseSeed: Math.abs(weather.crosswind || 0) * 1.7 + (weather.gust || 0) * 3.1,
  };
};

/* Sample the wind where the aircraft is, right now. The crosswind swells
   and eases with time and position, gusts arrive as vertical bumps, and
   turbulence is the roll-shaking remainder. Deterministic in (field,
   position, time) so screenshot poses read the same every render. */
EMBER.sampleWindAt = function sampleWindAt(windField, plane, timeSec) {
  const field = windField || EMBER.createWindField(null);
  const t = timeSec || 0;
  const swell = Math.sin(t * 0.45 + field.phaseSeed + plane.z * 0.0009)
    + 0.55 * Math.sin(t * 1.15 + plane.x * 0.0016);
  const crosswindMps = field.baseCrosswindMps
    + swell * field.gustStrength * 2.1;
  const gustMps = field.gustStrength
    * (2.6 + 1.8 * Math.sin(t * 0.8 + field.phaseSeed * 2.0));
  const verticalGustMps = Math.sin(t * 1.7 + field.phaseSeed) * field.gustStrength * 3.0
    + Math.sin(t * 4.1 + plane.x * 0.01) * field.gustStrength * 1.3;
  const turbulence = field.gustStrength
    * (Math.sin(t * 2.6 + field.phaseSeed) + 0.6 * Math.sin(t * 5.3)) * 0.5;
  return { crosswindMps, gustMps, verticalGustMps, turbulence, gustStrength: field.gustStrength };
};

/* Push the aircraft with a wind sample for one physics step: sideways
   drift the pilot must crab against, plus turbulence rolling the wings.
   Returns the ground-track drift applied, for callers that log it. */
EMBER.applyWindDriftToAircraft = function applyWindDriftToAircraft(plane, windSample, dt) {
  plane.x += windSample.crosswindMps * dt;
  plane.roll += windSample.turbulence * dt * 0.55;
  return windSample.crosswindMps * dt;
};

/* The wind as the pilot reads it: speed in knots, the compass point it
   blows FROM, and how much of it is crosswind versus headwind on the
   current heading. A positive crosswindKt pushes her to starboard. */
EMBER.windReadoutForPilot = function windReadoutForPilot(windSample, plane) {
  const windKt = Math.abs(windSample.crosswindMps) * EMBER.KNOTS_PER_MPS;
  const gustKt = Math.max(windKt, Math.abs(windSample.gustMps) * EMBER.KNOTS_PER_MPS
    + Math.abs(windSample.crosswindMps) * EMBER.KNOTS_PER_MPS * 0.4);
  const fromDegrees = windSample.crosswindMps >= 0 ? 270 : 90;
  const relativeRad = (fromDegrees * Math.PI) / 180 - plane.heading;
  const crosswindKt = -Math.sin(relativeRad) * windKt;
  const headwindKt = Math.cos(relativeRad) * windKt;
  return {
    windKt: Math.round(windKt),
    gustKt: Math.round(gustKt),
    fromDegrees,
    fromPoint: EMBER.compassPointName(fromDegrees),
    crosswindKt: Math.round(crosswindKt),
    headwindKt: Math.round(headwindKt),
    arrowAngle: relativeRad + Math.PI,
  };
};

/* HUD wind box under the ALT/SPD/HDG readouts: a rotating arrow showing
   where the wind pushes relative to the nose, knots, gust, and the
   crosswind component the pilot must crab against on approach. */
EMBER.drawWindIndicator = function drawWindIndicator(ctx, plane, windSample) {
  const readout = EMBER.windReadoutForPilot(windSample, plane);
  const x = 22, y = 194, w = 196, h = 50;
  ctx.beginPath();
  ctx.moveTo(x + 10, y);
  ctx.arcTo(x + w, y, x + w, y + h, 10);
  ctx.arcTo(x + w, y + h, x, y + h, 10);
  ctx.arcTo(x, y + h, x, y, 10);
  ctx.arcTo(x, y, x + w, y, 10);
  ctx.closePath();
  ctx.fillStyle = 'rgba(18,10,30,.68)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('WIND', x + 14, y + 32);
  /* arrow: up = wind pushing from ahead, rotated to the push direction */
  const ax = x + 88, ay = y + 25;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(readout.arrowAngle);
  ctx.strokeStyle = '#7dd8ff'; ctx.fillStyle = '#7dd8ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(0, -11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(6, -7); ctx.lineTo(-6, -7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(`${readout.fromPoint} ${readout.windKt} KT`, x + 108, y + 24);
  ctx.fillStyle = 'rgba(255,227,174,.9)'; ctx.font = 'bold 11.5px Georgia, serif';
  const crossText = readout.crosswindKt === 0 ? 'XW0'
    : `XW${Math.abs(readout.crosswindKt)}${readout.crosswindKt > 0 ? '<' : '>'}`;
  ctx.fillText(`gust${readout.gustKt} ${crossText}`, x + 106, y + 42);
};

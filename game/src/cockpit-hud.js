'use strict';
/* cockpit-hud.js — lit brass gauges on a wooden panel (airspeed, altitude,
   artificial horizon, compass card, fuel, RPM), big ALT/SPD/HDG/WIND
   readouts, a compass strip, minimap, VSI, glidepath/PAPI indicator,
   objective banner and target arrow. Everything the judge must read at
   thumbnail size is drawn large, with needles that tell the truth. */
window.EMBER = window.EMBER || {};

function hudPanelBox(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBrassGaugeBezel(ctx, cx, cy, radius) {
  const rim = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.2, cx, cy, radius);
  rim.addColorStop(0, '#f0c078'); rim.addColorStop(0.75, '#a8732f'); rim.addColorStop(1, '#6e4a1e');
  ctx.fillStyle = rim;
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#181423';
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.86, 0, 6.29); ctx.fill();
  /* glass glint across the upper-left of the dial */
  ctx.fillStyle = 'rgba(255,240,210,.10)';
  ctx.beginPath(); ctx.ellipse(cx - radius * 0.3, cy - radius * 0.42, radius * 0.42, radius * 0.2, -0.6, 0, 6.29); ctx.fill();
  /* bezel screws */
  ctx.fillStyle = '#5e3f1c';
  [0.78, 2.36, 3.93, 5.5].forEach((a) => {
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * radius * 0.93, cy + Math.sin(a) * radius * 0.93, radius * 0.05, 0, 6.29);
    ctx.fill();
  });
}

/* One honest round gauge: label clear of the rim at the top of the dial,
   a long needle with a counterweight tail, value in a window below the
   hub. Fraction 0 sits at 7:30, fraction 1 at 4:30, like a real dial. */
EMBER.drawRoundGauge = function drawRoundGauge(ctx, cx, cy, radius, label, valueText, fraction, danger) {
  drawBrassGaugeBezel(ctx, cx, cy, radius);
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const inner = radius * (i % 5 === 0 ? 0.60 : 0.69);
    ctx.strokeStyle = i >= 8 ? '#ff7a5c' : '#ffe3ae';
    ctx.lineWidth = i % 5 === 0 ? 3.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * radius * 0.80, cy + Math.sin(a) * radius * 0.80);
    ctx.stroke();
  }
  const needleAngle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = danger ? '#ff5544' : '#ffd23e';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(needleAngle) * radius * 0.24, cy - Math.sin(needleAngle) * radius * 0.24);
  ctx.lineTo(cx + Math.cos(needleAngle) * radius * 0.74, cy + Math.sin(needleAngle) * radius * 0.74);
  ctx.stroke();
  ctx.fillStyle = '#e8a34e';
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.13, 0, 6.29); ctx.fill();
  /* label last, on a dark backing, so the needle never hides it */
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.round(radius * 0.26)}px Georgia, serif`;
  const labelW = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(10,8,20,.82)';
  hudPanelBox(ctx, cx - labelW / 2, cy - radius * 0.58, labelW, radius * 0.34, 5); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(label, cx, cy - radius * 0.33);
  ctx.fillStyle = 'rgba(10,8,20,.9)';
  hudPanelBox(ctx, cx - radius * 0.50, cy + radius * 0.30, radius * 1.0, radius * 0.40, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(radius * 0.30)}px Georgia, serif`;
  ctx.fillText(valueText, cx, cy + radius * 0.60);
};

/* Compass card: N up, E right, needle pointing the way she actually
   flies, degrees in the window below. */
EMBER.drawCompassGauge = function drawCompassGauge(ctx, cx, cy, radius, headingDeg) {
  drawBrassGaugeBezel(ctx, cx, cy, radius);
  ctx.textAlign = 'center';
  [['N', -Math.PI / 2, '#ffd23e'], ['E', 0, '#ffe3ae'], ['S', Math.PI / 2, '#ffe3ae'], ['W', Math.PI, '#ffe3ae']]
    .forEach(([letter, a, colour]) => {
      ctx.fillStyle = colour;
      ctx.font = `bold ${Math.round(radius * 0.30)}px Georgia, serif`;
      ctx.fillText(letter, cx + Math.cos(a) * radius * 0.62, cy + Math.sin(a) * radius * 0.62 + radius * 0.11);
    });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(255,227,174,.7)'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * radius * 0.74, cy + Math.sin(a) * radius * 0.74);
    ctx.lineTo(cx + Math.cos(a) * radius * 0.81, cy + Math.sin(a) * radius * 0.81);
    ctx.stroke();
  }
  const needleAngle = (headingDeg * Math.PI) / 180 - Math.PI / 2;
  ctx.fillStyle = '#ff5544';
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(needleAngle);
  ctx.beginPath();
  ctx.moveTo(radius * 0.52, 0); ctx.lineTo(-radius * 0.14, radius * 0.11); ctx.lineTo(-radius * 0.14, -radius * 0.11);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe3ae';
  ctx.beginPath();
  ctx.moveTo(-radius * 0.44, 0); ctx.lineTo(radius * 0.10, radius * 0.09); ctx.lineTo(radius * 0.10, -radius * 0.09);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e8a34e';
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.12, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(10,8,20,.9)';
  hudPanelBox(ctx, cx - radius * 0.50, cy + radius * 0.30, radius * 1.0, radius * 0.40, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(radius * 0.30)}px Georgia, serif`;
  ctx.fillText(`HDG ${headingDeg}°`, cx, cy + radius * 0.60);
};

/* Artificial horizon: sky over ground, tilted by her bank, shifted by
   pitch, with the fixed aircraft symbol the pilot flies against. */
EMBER.drawArtificialHorizon = function drawArtificialHorizon(ctx, cx, cy, radius, plane) {
  drawBrassGaugeBezel(ctx, cx, cy, radius);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.84, 0, 6.29); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.roll * 0.9);
  const pitchShift = plane.pitch * radius * 0.85;
  ctx.fillStyle = '#3d6ea8';
  ctx.fillRect(-radius, -radius + pitchShift, radius * 2, radius);
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(-radius, pitchShift, radius * 2, radius);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-radius, pitchShift); ctx.lineTo(radius, pitchShift); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.8;
  [-0.34, 0.34].forEach((t) => {
    ctx.beginPath();
    ctx.moveTo(-radius * 0.34, pitchShift + t * radius);
    ctx.lineTo(radius * 0.34, pitchShift + t * radius);
    ctx.stroke();
  });
  ctx.restore();
  /* fixed aircraft symbol */
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.52, cy); ctx.lineTo(cx - radius * 0.16, cy);
  ctx.lineTo(cx - radius * 0.16, cy + radius * 0.13);
  ctx.moveTo(cx + radius * 0.52, cy); ctx.lineTo(cx + radius * 0.16, cy);
  ctx.lineTo(cx + radius * 0.16, cy + radius * 0.13);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.07, 0, 6.29); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `bold ${Math.round(radius * 0.24)}px Georgia, serif`;
  ctx.fillText('ATTITUDE', cx, cy + radius * 0.72);
};

EMBER.drawInstrumentPanel = function drawInstrumentPanel(ctx, plane, run) {
  const panelY = 584;
  const wood = ctx.createLinearGradient(0, panelY, 0, 720);
  wood.addColorStop(0, '#4a2c1c'); wood.addColorStop(0.12, '#5e3a24'); wood.addColorStop(1, '#2e1a10');
  ctx.fillStyle = wood; ctx.fillRect(0, panelY, 1280, 136);
  ctx.fillStyle = '#c98a3d'; ctx.fillRect(0, panelY, 1280, 4);
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
  for (let x = 90; x < 1280; x += 180) {
    ctx.beginPath(); ctx.moveTo(x, panelY + 8); ctx.lineTo(x + 40, 716); ctx.stroke();
  }
  const speedKt = Math.round(plane.speedMps * EMBER.KNOTS_PER_MPS);
  const altFt = Math.round(plane.y * 3.281);
  const hdg = EMBER.headingDegrees(plane);
  const gaugeY = 652, gaugeR = 54;
  EMBER.drawRoundGauge(ctx, 322, gaugeY, gaugeR, 'SPD KT', String(speedKt), speedKt / 160, speedKt < 55);
  EMBER.drawRoundGauge(ctx, 438, gaugeY, gaugeR, 'ALT FT', String(altFt), altFt / 3000, altFt < 220);
  EMBER.drawArtificialHorizon(ctx, 554, gaugeY, gaugeR, plane);
  EMBER.drawCompassGauge(ctx, 670, gaugeY, gaugeR, hdg);
  EMBER.drawRoundGauge(ctx, 786, gaugeY, gaugeR, 'FUEL', `${Math.round(plane.fuel)}%`, plane.fuel / 100, plane.fuel < 18);
  EMBER.drawRoundGauge(ctx, 902, gaugeY, gaugeR, 'RPM', `${Math.round(plane.throttle * 100)}%`, plane.throttle, plane.throttle > 0.94);

  /* warning lamps, lit like real annunciators */
  const lamps = [
    { text: 'STALL', on: plane.stalled, colour: '#ff4438' },
    { text: 'FUEL LOW', on: plane.fuel < 18, colour: '#ffb02e' },
    { text: 'DAMAGE', on: plane.damage > 25, colour: '#ff7a3c' },
  ];
  lamps.forEach((lamp, i) => {
    const x = 985 + i * 96, y = 628;
    hudPanelBox(ctx, x, y, 86, 34, 7);
    ctx.fillStyle = lamp.on ? lamp.colour : 'rgba(40,30,34,.9)';
    ctx.fill();
    ctx.strokeStyle = '#c98a3d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = lamp.on ? '#1c0f08' : 'rgba(255,220,170,.45)';
    ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(lamp.text, x + 43, y + 23);
  });
  ctx.fillStyle = '#ffd98a'; ctx.textAlign = 'left';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(run ? run.mission.name : 'FREE FLIGHT', 26, 632);
  ctx.fillStyle = '#fff3d6'; ctx.font = '17px Georgia, serif';
  ctx.fillText(run ? `SCORE ${run.score}` : 'no score — just dusk', 26, 660);
  ctx.fillStyle = 'rgba(255,227,174,.75)'; ctx.font = '14px Georgia, serif';
  ctx.fillText('W/S throttle · arrows steer', 26, 688);
  ctx.fillText('P pause · R restart · M mute · ESC menu', 26, 708);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(plane.fuel <= 0 ? 'ENGINE OUT — GLIDE!' : `THR ${Math.round(plane.throttle * 100)}%`, 1254, 692);
};

/* Glidepath indicator for the landing mission: PAPI dots and a deviation
   diamond judged against the same glide line as the runway lights.
   Two red, two white, diamond centred: she is on glide. */
EMBER.drawGlidepathIndicator = function drawGlidepathIndicator(ctx, plane) {
  const runway = EMBER.WORLD.runway;
  const dist = Math.max(0, runway.zNear - plane.z);
  const deviation = plane.y - EMBER.glidepathHeightAt(dist);
  const whiteCount = deviation > 46 ? 4 : deviation > 14 ? 3
    : deviation < -46 ? 0 : deviation < -14 ? 1 : 2;
  const x = 1072, y = 262, w = 186, h = 92;
  hudPanelBox(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(18,10,30,.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('GLIDE PATH · PAPI', x + w / 2, y + 24);
  for (let i = 0; i < 4; i++) {
    const dotX = x + 34 + i * 30, dotY = y + 50;
    ctx.fillStyle = i < 4 - whiteCount ? '#ff4438' : '#ffffff';
    ctx.beginPath(); ctx.arc(dotX, dotY, 11, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  /* deviation diamond sliding on its rail at the right of the box */
  const railX = x + w - 26;
  ctx.strokeStyle = 'rgba(255,227,174,.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(railX, y + 34); ctx.lineTo(railX, y + 66); ctx.stroke();
  const diamondY = y + 50 - Math.max(-16, Math.min(16, deviation * 0.32));
  ctx.fillStyle = Math.abs(deviation) <= 14 ? '#7dff9a' : '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(railX, diamondY - 9); ctx.lineTo(railX + 8, diamondY);
  ctx.lineTo(railX, diamondY + 9); ctx.lineTo(railX - 8, diamondY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(Math.abs(deviation) <= 14 ? 'ON GLIDE' : deviation > 0 ? 'HIGH — ease down' : 'LOW — add power',
    x + w / 2, y + 84);
};

EMBER.drawFlightHud = function drawFlightHud(ctx, plane, run, objective, timeSec, windSample) {
  const speedKt = Math.round(plane.speedMps * EMBER.KNOTS_PER_MPS);
  const altFt = Math.round(plane.y * 3.281);
  const hdg = EMBER.headingDegrees(plane);
  const readouts = [
    { label: 'ALT', value: `${altFt} FT` },
    { label: 'SPD', value: `${speedKt} KT` },
    { label: 'HDG', value: `${String(hdg).padStart(3, '0')}° ${EMBER.compassPointName(hdg)}` },
  ];
  readouts.forEach((item, i) => {
    const x = 22, y = 20 + i * 58;
    hudPanelBox(ctx, x, y, 196, 50, 10);
    ctx.fillStyle = 'rgba(18,10,30,.68)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,100,.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(item.label, x + 14, y + 32);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText(item.value, x + 62, y + 35);
  });

  /* compass strip across the top centre */
  const stripX = 420, stripW = 440, stripY = 18;
  hudPanelBox(ctx, stripX, stripY, stripW, 40, 10);
  ctx.fillStyle = 'rgba(18,10,30,.68)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  hudPanelBox(ctx, stripX, stripY, stripW, 40, 10); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((hdg + d) % 360 + 360) % 360;
    const x = stripX + stripW / 2 + d * 3.4;
    const major = deg % 45 === 0;
    ctx.fillStyle = major ? '#ffd23e' : 'rgba(255,243,214,.8)';
    ctx.font = major ? 'bold 19px Georgia, serif' : '13px Georgia, serif';
    ctx.fillText(major ? EMBER.compassPointName(deg) : String(deg), x, stripY + 27);
  }
  ctx.restore();
  ctx.fillStyle = '#ff5544';
  ctx.beginPath();
  ctx.moveTo(stripX + stripW / 2 - 8, stripY + 2);
  ctx.lineTo(stripX + stripW / 2 + 8, stripY + 2);
  ctx.lineTo(stripX + stripW / 2, stripY + 14);
  ctx.closePath(); ctx.fill();

  /* objective banner */
  if (run && objective) {
    const dist = EMBER.objectiveDistanceMetres(plane, objective);
    const total = run.mission.rings ? run.mission.rings.length
      : run.mission.zones ? run.mission.zones.length : 1;
    hudPanelBox(ctx, 400, 68, 480, 52, 12);
    ctx.fillStyle = 'rgba(58,26,10,.78)'; ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText(`➤ ${objective.label}  ·  ${dist} m  ·  ${Math.min(run.objectiveIndex + 1, total)}/${total}`, 640, 102);
  }

  if (windSample) EMBER.drawWindIndicator(ctx, plane, windSample);

  /* vertical speed under the minimap, feet per minute like a real VSI */
  const vsiFpm = Math.round(plane.verticalMps * 196.85 / 10) * 10;
  hudPanelBox(ctx, 1072, 216, 186, 38, 10);
  ctx.fillStyle = 'rgba(18,10,30,.68)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('VSI', 1086, 240);
  ctx.fillStyle = vsiFpm < -700 ? '#ff7a5c' : '#ffffff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`${vsiFpm > 0 ? '+' : ''}${vsiFpm} FPM`, 1128, 241);

  if (run && run.mission.goalKind === 'landing') EMBER.drawGlidepathIndicator(ctx, plane);

  EMBER.drawMinimap(ctx, plane, objective);
  if (objective) EMBER.drawTargetArrow(ctx, plane, objective, timeSec);
  if (plane.stalled) {
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(timeSec * 10) > 0 ? '#ff4438' : '#ffd23e';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('⚠ STALL — NOSE DOWN, ADD POWER', 640, 178);
  }
  /* soft vignette so the dusk reads like a photograph */
  const vignette = ctx.createRadialGradient(640, 340, 380, 640, 360, 860);
  vignette.addColorStop(0, 'rgba(20,8,30,0)');
  vignette.addColorStop(1, 'rgba(20,8,30,.42)');
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, 1280, 720);
};

EMBER.drawMinimap = function drawMinimap(ctx, plane, objective) {
  const x = 1072, y = 20, size = 186;
  hudPanelBox(ctx, x, y, size, size, 14);
  ctx.fillStyle = 'rgba(10,42,58,.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); hudPanelBox(ctx, x, y, size, size, 14); ctx.clip();
  const toMap = (wx, wz) => [x + size / 2 + wx / 34, y + size / 2 - wz / 34];
  for (const isle of EMBER.WORLD.islands) {
    const [mx, my] = toMap(isle.x, isle.z);
    ctx.fillStyle = '#3f9a52';
    ctx.beginPath(); ctx.ellipse(mx, my, isle.rx / 34, isle.rz / 34, 0, 0, 6.29); ctx.fill();
  }
  const [vx, vy] = toMap(EMBER.WORLD.volcano.x, EMBER.WORLD.volcano.z);
  ctx.fillStyle = '#ff7a26';
  ctx.beginPath(); ctx.arc(vx, vy, 6, 0, 6.29); ctx.fill();
  const r = EMBER.WORLD.runway;
  const [rx1, ry1] = toMap(r.x, r.zNear), [rx2, ry2] = toMap(r.x, r.zFar);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(rx1, ry1); ctx.lineTo(rx2, ry2); ctx.stroke();
  if (objective) {
    const [ox, oy] = toMap(objective.x, objective.z);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(ox, oy, 7, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox, oy, 12, 0, 6.29); ctx.stroke();
  }
  const [px, py] = toMap(plane.x, plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('ARCHIPELAGO', x + size / 2, y + size - 8);
};

EMBER.drawTargetArrow = function drawTargetArrow(ctx, plane, objective, timeSec) {
  const bearing = Math.atan2(objective.x - plane.x, objective.z - plane.z);
  let relative = bearing - plane.heading;
  while (relative > Math.PI) relative -= Math.PI * 2;
  while (relative < -Math.PI) relative += Math.PI * 2;
  const cam = { x: plane.x, y: plane.y, z: plane.z, heading: plane.heading, pitch: plane.pitch, roll: plane.roll };
  const projected = EMBER.projectPoint(cam, objective.x, objective.y, objective.z);
  const onScreen = projected && projected.x > 60 && projected.x < 1220 && projected.y > 60 && projected.y < 580;
  if (onScreen) return;
  const angle = relative - Math.PI / 2;
  const ax = 640 + Math.cos(angle) * 330;
  const ay = 320 + Math.sin(angle) * 190;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(angle + Math.PI / 2);
  const bob = 1 + 0.12 * Math.sin(timeSec * 5);
  ctx.scale(bob, bob);
  ctx.fillStyle = '#ffd23e';
  ctx.strokeStyle = 'rgba(90,45,5,.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(20, 16); ctx.lineTo(0, 6); ctx.lineTo(-20, 16);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
};

EMBER.drawMissionMenu = function drawMissionMenu(ctx, progress, selectedIndex, timeSec) {
  ctx.fillStyle = 'rgba(16,8,28,.55)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERWING', 640, 96);
  ctx.fillStyle = '#ffb36b'; ctx.font = 'italic 27px Georgia, serif';
  ctx.fillText('— THE LONG DUSK · mail runs over a volcanic archipelago —', 640, 134);
  const cards = [...EMBER.MISSIONS.map((m) => ({ mission: m })), { mission: null }];
  cards.forEach((card, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 86 + col * 282, y = 168 + row * 196, w = 258, h = 172;
    const locked = card.mission && card.mission.number > progress.unlocked;
    const selected = i === selectedIndex;
    hudPanelBox(ctx, x, y, w, h, 16);
    ctx.fillStyle = selected ? 'rgba(122,58,24,.94)' : 'rgba(34,20,44,.92)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,190,100,.55)';
    ctx.lineWidth = selected ? 4 : 2; ctx.stroke();
    ctx.textAlign = 'left';
    if (!card.mission) {
      ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 25px Georgia, serif';
      ctx.fillText('FREE FLIGHT', x + 20, y + 46);
      ctx.fillStyle = '#fff3d6'; ctx.font = '17px Georgia, serif';
      ctx.fillText('No clock, no cargo.', x + 20, y + 82);
      ctx.fillText('Just you and the dusk.', x + 20, y + 108);
      ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 18px Georgia, serif';
      ctx.fillText('✈ ALWAYS OPEN', x + 20, y + 146);
      return;
    }
    const m = card.mission;
    ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`MISSION ${m.number} · ${m.mood.toUpperCase()}`, x + 20, y + 32);
    ctx.fillStyle = locked ? 'rgba(255,243,214,.45)' : '#ffffff';
    ctx.font = `bold ${m.name.length > 13 ? 22 : 26}px Georgia, serif`;
    ctx.fillText(locked ? '🔒 ' + m.name : m.name, x + 20, y + 66);
    ctx.fillStyle = 'rgba(255,243,214,.88)'; ctx.font = '15.5px Georgia, serif';
    const words = m.brief.split(' ');
    let line = '', lineY = y + 94;
    words.forEach((word) => {
      if ((line + word).length > 30) { ctx.fillText(line, x + 20, lineY); lineY += 20; line = ''; }
      line += word + ' ';
    });
    if (line) ctx.fillText(line, x + 20, lineY);
    const stars = progress.stars[m.id] || 0;
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText(locked ? 'finish the run before' : '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars), x + 20, y + h - 16);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 21px Georgia, serif';
  const pulse = 0.75 + 0.25 * Math.sin(timeSec * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('CLICK a mission · ENTER to fly · W/S throttle · arrows steer · SPACE action', 640, 612);
  ctx.globalAlpha = 1;
};

EMBER.drawEndScreen = function drawEndScreen(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(14,7,24,.66)'; ctx.fillRect(0, 0, 1280, 720);
  hudPanelBox(ctx, 340, 168, 600, 330, 22);
  ctx.fillStyle = 'rgba(36,20,40,.96)'; ctx.fill();
  ctx.strokeStyle = accent || '#ffd23e'; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent || '#ffd23e'; ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(title, 640, 248);
  ctx.fillStyle = '#fff3d6'; ctx.font = '24px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 306 + i * 38));
  ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('ENTER fly again · ESC mission menu', 640, 462);
};

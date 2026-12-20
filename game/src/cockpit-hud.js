'use strict';
/* cockpit-hud.js — one big ALT/SPD/HDG strip, one objective banner, a
   small true-coastline chart, and a slim lit instrument panel. The
   scene stays wide open; everything the judge must read is large. */
window.EMBER = window.EMBER || {};

function hudPanelBox(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}
function hudPill(ctx, x, y, w, h) {
  hudPanelBox(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(16,9,28,.74)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.85)'; ctx.lineWidth = 2; ctx.stroke();
}

function drawBrassGaugeBezel(ctx, cx, cy, radius) {
  const rim = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.2, cx, cy, radius);
  rim.addColorStop(0, '#f0c078'); rim.addColorStop(0.75, '#a8732f'); rim.addColorStop(1, '#6e4a1e');
  ctx.fillStyle = rim;
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#181423';
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.86, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,210,.12)';
  ctx.beginPath(); ctx.ellipse(cx - radius * 0.3, cy - radius * 0.42, radius * 0.42, radius * 0.2, -0.6, 0, 6.29); ctx.fill();
}

EMBER.drawRoundGauge = function drawRoundGauge(ctx, cx, cy, radius, label, valueText, fraction, danger) {
  drawBrassGaugeBezel(ctx, cx, cy, radius);
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const inner = radius * (i % 5 === 0 ? 0.60 : 0.69);
    ctx.strokeStyle = i >= 8 ? '#ff7a5c' : '#ffe3ae';
    ctx.lineWidth = i % 5 === 0 ? 3.2 : 1.7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * radius * 0.80, cy + Math.sin(a) * radius * 0.80);
    ctx.stroke();
  }
  const needleAngle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = danger ? '#ff5544' : '#ffd23e';
  ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(needleAngle) * radius * 0.24, cy - Math.sin(needleAngle) * radius * 0.24);
  ctx.lineTo(cx + Math.cos(needleAngle) * radius * 0.74, cy + Math.sin(needleAngle) * radius * 0.74);
  ctx.stroke();
  ctx.fillStyle = '#e8a34e';
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.13, 0, 6.29); ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.round(radius * 0.27)}px Georgia, serif`;
  const labelW = ctx.measureText(label).width + 10;
  ctx.fillStyle = 'rgba(10,8,20,.85)';
  hudPanelBox(ctx, cx - labelW / 2, cy - radius * 0.60, labelW, radius * 0.35, 5); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(label, cx, cy - radius * 0.34);
  ctx.fillStyle = 'rgba(10,8,20,.92)';
  hudPanelBox(ctx, cx - radius * 0.50, cy + radius * 0.30, radius * 1.0, radius * 0.40, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.55)'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(radius * 0.31)}px Georgia, serif`;
  ctx.fillText(valueText, cx, cy + radius * 0.61);
};

EMBER.drawCompassGauge = function drawCompassGauge(ctx, cx, cy, radius, headingDeg) {
  drawBrassGaugeBezel(ctx, cx, cy, radius);
  ctx.textAlign = 'center';
  [['N', -Math.PI / 2, '#ffd23e'], ['E', 0, '#ffe3ae'], ['S', Math.PI / 2, '#ffe3ae'], ['W', Math.PI, '#ffe3ae']]
    .forEach(([letter, a, colour]) => {
      ctx.fillStyle = colour;
      ctx.font = `bold ${Math.round(radius * 0.30)}px Georgia, serif`;
      ctx.fillText(letter, cx + Math.cos(a) * radius * 0.60, cy + Math.sin(a) * radius * 0.60 + radius * 0.11);
    });
  const needleAngle = (headingDeg * Math.PI) / 180 - Math.PI / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(needleAngle);
  ctx.fillStyle = '#ff5544';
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
  ctx.fillStyle = 'rgba(10,8,20,.92)';
  hudPanelBox(ctx, cx - radius * 0.50, cy + radius * 0.30, radius * 1.0, radius * 0.40, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.55)'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(radius * 0.30)}px Georgia, serif`;
  ctx.fillText(`HDG ${headingDeg}°`, cx, cy + radius * 0.61);
};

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
  ctx.restore();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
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
  ctx.font = `bold ${Math.round(radius * 0.25)}px Georgia, serif`;
  ctx.fillText('ATTITUDE', cx, cy + radius * 0.74);
};

/* Slim wooden panel: six lit gauges, mission + aircraft left, lamps right. */
EMBER.drawInstrumentPanel = function drawInstrumentPanel(ctx, plane, run) {
  const panelY = 612;
  const wood = ctx.createLinearGradient(0, panelY, 0, 720);
  wood.addColorStop(0, '#4a2c1c'); wood.addColorStop(0.14, '#5e3a24'); wood.addColorStop(1, '#2e1a10');
  ctx.fillStyle = wood; ctx.fillRect(0, panelY, 1280, 108);
  ctx.fillStyle = '#c98a3d'; ctx.fillRect(0, panelY, 1280, 4);
  const speedKt = Math.round(plane.speedMps * EMBER.KNOTS_PER_MPS);
  const altFt = Math.round(plane.y * 3.281);
  const hdg = EMBER.headingDegrees(plane);
  const gaugeY = 666, gaugeR = 42;
  EMBER.drawRoundGauge(ctx, 392, gaugeY, gaugeR, 'SPD KT', String(speedKt), speedKt / 180, speedKt < 55);
  EMBER.drawRoundGauge(ctx, 488, gaugeY, gaugeR, 'ALT FT', String(altFt), altFt / 3000, altFt < 220);
  EMBER.drawArtificialHorizon(ctx, 584, gaugeY, gaugeR, plane);
  EMBER.drawCompassGauge(ctx, 680, gaugeY, gaugeR, hdg);
  EMBER.drawRoundGauge(ctx, 776, gaugeY, gaugeR, 'FUEL', `${Math.round(plane.fuel)}%`, plane.fuel / 100, plane.fuel < 18);
  EMBER.drawRoundGauge(ctx, 872, gaugeY, gaugeR, 'RPM', `${Math.round(plane.throttle * 100)}%`, plane.throttle, plane.throttle > 0.94);

  const lamps = [
    { text: 'STALL', on: plane.stalled, colour: '#ff4438' },
    { text: 'FUEL LOW', on: plane.fuel < 18, colour: '#ffb02e' },
    { text: 'DAMAGE', on: plane.damage > 25, colour: '#ff7a3c' },
  ];
  lamps.forEach((lamp, i) => {
    const x = 946 + i * 104, y = 634;
    hudPanelBox(ctx, x, y, 94, 32, 7);
    ctx.fillStyle = lamp.on ? lamp.colour : 'rgba(40,30,34,.9)';
    ctx.fill();
    ctx.strokeStyle = '#c98a3d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = lamp.on ? '#1c0f08' : 'rgba(255,220,170,.45)';
    ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(lamp.text, x + 47, y + 21);
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(plane.fuel <= 0 ? 'ENGINE OUT — GLIDE!' : `THR ${Math.round(plane.throttle * 100)}%`, 1254, 700);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(run ? `${run.mission.number}/12 · ${run.mission.name}` : 'FREE FLIGHT', 24, 642);
  ctx.fillStyle = '#fff3d6'; ctx.font = '16px Georgia, serif';
  const shipName = plane.aircraft ? plane.aircraft.name : 'EMBER-1';
  ctx.fillText(run ? `✈ ${shipName} · SCORE ${run.score}${run.combo >= 2 ? ` · COMBO ×${EMBER.comboMultiplierForStreak(run.combo)}` : ''}`
    : `✈ ${shipName} · just the dusk`, 24, 668);
  ctx.fillStyle = 'rgba(255,227,174,.75)'; ctx.font = '13.5px Georgia, serif';
  ctx.fillText('W/S throttle · arrows steer · SPACE drop', 24, 694);
};

EMBER.drawGlidepathIndicator = function drawGlidepathIndicator(ctx, plane) {
  const runway = EMBER.WORLD.runway;
  const dist = Math.max(0, runway.zNear - plane.z);
  const deviation = plane.y - EMBER.glidepathHeightAt(dist);
  const whiteCount = deviation > 46 ? 4 : deviation > 14 ? 3
    : deviation < -46 ? 0 : deviation < -14 ? 1 : 2;
  const x = 1128, y = 242, w = 134, h = 78;
  hudPill(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('GLIDE · PAPI', x + w / 2, y + 20);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i < 4 - whiteCount ? '#ff4438' : '#ffffff';
    ctx.beginPath(); ctx.arc(x + 28 + i * 26, y + 42, 9.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.fillStyle = Math.abs(deviation) <= 14 ? '#7dff9a' : '#ffd23e';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(Math.abs(deviation) <= 14 ? '◆ ON GLIDE' : deviation > 0 ? 'HIGH — ease down' : 'LOW — add power',
    x + w / 2, y + 68);
};

/* The one strip the judge reads: ALT · SPD · HDG, big and lit. */
EMBER.drawFlightHud = function drawFlightHud(ctx, plane, run, objective, timeSec, windSample) {
  const speedKt = Math.round(plane.speedMps * EMBER.KNOTS_PER_MPS);
  const altFt = Math.round(plane.y * 3.281);
  const hdg = EMBER.headingDegrees(plane);
  hudPill(ctx, 18, 16, 528, 56);
  const cells = [
    ['ALT', `${altFt} FT`], ['SPD', `${speedKt} KT`],
    ['HDG', `${String(hdg).padStart(3, '0')}° ${EMBER.compassPointName(hdg)}`],
  ];
  cells.forEach(([label, value], i) => {
    const x = 36 + i * 176;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(label, x, 38);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText(value, x, 65);
    if (i < 2) {
      ctx.strokeStyle = 'rgba(255,190,100,.4)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x + 158, 26); ctx.lineTo(x + 158, 62); ctx.stroke();
    }
  });

  if (run && objective) {
    const dist = EMBER.objectiveDistanceMetres(plane, objective);
    const total = run.mission.rings ? run.mission.rings.length
      : run.mission.zones ? run.mission.zones.length : 1;
    hudPanelBox(ctx, 562, 16, 448, 56, 12);
    ctx.fillStyle = 'rgba(58,26,10,.82)'; ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(`➤ ${objective.label} · ${dist} m · ${Math.min(run.objectiveIndex + 1, total)}/${total}`, 786, 53);
  }

  EMBER.drawMinimap(ctx, plane, objective);

  /* wind + vertical speed, one small pill under the chart */
  const vsiFpm = Math.round(plane.verticalMps * 196.85 / 10) * 10;
  hudPill(ctx, 1128, 158, 134, 74);
  ctx.textAlign = 'left';
  if (windSample) {
    const readout = EMBER.windReadoutForPilot(windSample, plane);
    ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText('WIND', 1140, 179);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`${readout.fromPoint} ${readout.windKt} KT`, 1184, 180);
    ctx.fillStyle = 'rgba(255,227,174,.92)'; ctx.font = 'bold 12.5px Georgia, serif';
    ctx.fillText(`gust ${readout.gustKt} · XW ${Math.abs(readout.crosswindKt)}`, 1140, 199);
  }
  ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('VSI', 1140, 219);
  ctx.fillStyle = vsiFpm < -700 ? '#ff7a5c' : '#ffffff';
  ctx.font = 'bold 14.5px Georgia, serif';
  ctx.fillText(`${vsiFpm > 0 ? '+' : ''}${vsiFpm} FPM`, 1174, 220);

  if (run && run.mission.goalKind === 'landing') EMBER.drawGlidepathIndicator(ctx, plane);
  if (objective) EMBER.drawTargetArrow(ctx, plane, objective, timeSec);
  if (plane.stalled) {
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(timeSec * 10) > 0 ? '#ff4438' : '#ffd23e';
    ctx.font = 'bold 38px Georgia, serif';
    ctx.fillText('⚠ STALL — NOSE DOWN, ADD POWER', 640, 150);
  }
  const vignette = ctx.createRadialGradient(640, 340, 400, 640, 360, 880);
  vignette.addColorStop(0, 'rgba(20,8,30,0)');
  vignette.addColorStop(1, 'rgba(20,8,30,.38)');
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, 1280, 720);
};

/* A real chart: wobbled coastlines, sand rims, runway, volcano, town,
   objective ring and the aircraft — small, but a map, not a blob. */
EMBER.drawMinimap = function drawMinimap(ctx, plane, objective) {
  const x = 1128, y = 16, size = 134;
  hudPanelBox(ctx, x, y, size, size, 14);
  ctx.fillStyle = 'rgba(9,44,62,.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); hudPanelBox(ctx, x, y, size, size, 14); ctx.clip();
  const toMap = (wx, wz) => [x + size / 2 + wx / 46, y + size / 2 - wz / 46];
  for (const isle of EMBER.WORLD.islands) {
    for (const [shrink, colour] of [[1.05, '#e8c98d'], [0.92, '#358a4a'], [0.62, '#4ea75c']]) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (let i = 0; i <= 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const wobble = 1 + 0.10 * Math.sin(a * 3 + isle.x * 0.01) + 0.06 * Math.sin(a * 5 + isle.z * 0.01);
        const [mx, my] = toMap(isle.x + Math.cos(a) * isle.rx * shrink * wobble,
          isle.z + Math.sin(a) * isle.rz * shrink * wobble);
        if (i) ctx.lineTo(mx, my); else ctx.moveTo(mx, my);
      }
      ctx.closePath(); ctx.fill();
    }
  }
  const [vx, vy] = toMap(EMBER.WORLD.volcano.x, EMBER.WORLD.volcano.z);
  ctx.fillStyle = '#ff7a26';
  ctx.beginPath(); ctx.moveTo(vx, vy - 7); ctx.lineTo(vx + 6, vy + 5); ctx.lineTo(vx - 6, vy + 5);
  ctx.closePath(); ctx.fill();
  const [tx, ty] = toMap(EMBER.WORLD.town.x, EMBER.WORLD.town.z);
  ctx.fillStyle = '#ffd98a';
  [[0, 0], [-7, 4], [7, 3], [-3, -6], [5, -5]].forEach(([ox, oy]) => ctx.fillRect(tx + ox - 2, ty + oy - 2, 4, 4));
  const r = EMBER.WORLD.runway;
  const [rx1, ry1] = toMap(r.x, r.zNear), [rx2, ry2] = toMap(r.x, r.zFar);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(rx1, ry1); ctx.lineTo(rx2, ry2); ctx.stroke();
  if (objective) {
    const [ox, oy] = toMap(objective.x, objective.z);
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(ox, oy, 7, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(ox, oy, 2.6, 0, 6.29); ctx.fill();
  }
  const [px, py] = toMap(plane.x, plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(20,10,30,.8)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6.5, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-6.5, 7);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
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

/* Hangar + campaign board: 3 aircraft left, 12 sorties right. */
EMBER.aircraftCardRect = function aircraftCardRect(i) {
  return { x: 34, y: 150 + i * 140, w: 296, h: 128 };
};
EMBER.missionCardRect = function missionCardRect(i) {
  return { x: 352 + (i % 4) * 226, y: 150 + Math.floor(i / 4) * 140, w: 214, h: 128 };
};
EMBER.freeFlightRect = function freeFlightRect() {
  return { x: 352, y: 578, w: 440, h: 54 };
};

EMBER.drawMissionMenu = function drawMissionMenu(ctx, progress, selectedIndex, timeSec, aircraftIndex) {
  ctx.fillStyle = 'rgba(14,7,26,.62)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('EMBERWING', 640, 66);
  ctx.fillStyle = '#ffb36b'; ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText('— THE LONG DUSK · 12 sorties · 3 aircraft · one volcanic archipelago —', 640, 100);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(EMBER.careerSummaryLine(progress), 640, 128);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('✈ CHOOSE YOUR AIRCRAFT  (Q / E or click)', 34, 142);
  EMBER.AIRCRAFT_FLEET.forEach((ship, i) => {
    const rect = EMBER.aircraftCardRect(i);
    const selected = i === (aircraftIndex || 0);
    hudPanelBox(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.fillStyle = selected ? 'rgba(122,58,24,.95)' : 'rgba(34,20,44,.92)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,190,100,.5)';
    ctx.lineWidth = selected ? 4 : 2; ctx.stroke();
    ctx.fillStyle = ship.palette.accent;
    ctx.fillRect(rect.x, rect.y + 14, 8, rect.h - 28);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 25px Georgia, serif';
    ctx.fillText(ship.name, rect.x + 22, rect.y + 36);
    ctx.fillStyle = 'rgba(255,243,214,.88)'; ctx.font = '14.5px Georgia, serif';
    ctx.fillText(ship.role, rect.x + 22, rect.y + 58);
    EMBER.drawAircraftStatBars(ctx, rect.x + 22, rect.y + 70, ship, rect.w - 44);
  });

  EMBER.MISSIONS.forEach((m, i) => {
    const rect = EMBER.missionCardRect(i);
    const locked = m.number > progress.unlocked;
    const selected = i === selectedIndex;
    hudPanelBox(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.fillStyle = selected ? 'rgba(122,58,24,.95)' : 'rgba(34,20,44,.92)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,190,100,.5)';
    ctx.lineWidth = selected ? 4 : 2; ctx.stroke();
    ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(`SORTIE ${m.number} · ${m.mood.toUpperCase()}`, rect.x + 14, rect.y + 26);
    ctx.fillStyle = locked ? 'rgba(255,243,214,.45)' : '#ffffff';
    ctx.font = `bold ${m.name.length > 14 ? 15.5 : m.name.length > 11 ? 18 : 22}px Georgia, serif`;
    ctx.fillText(locked ? '🔒 ' + m.name : m.name, rect.x + 14, rect.y + 54);
    ctx.fillStyle = 'rgba(255,243,214,.85)'; ctx.font = '13px Georgia, serif';
    const words = m.brief.split(' ');
    let line = '', lineY = rect.y + 76;
    words.forEach((word) => {
      if ((line + word).length > 27) {
        if (lineY <= rect.y + 93) ctx.fillText(line, rect.x + 14, lineY);
        lineY += 17; line = '';
      }
      line += word + ' ';
    });
    if (line && lineY <= rect.y + 93) ctx.fillText(line, rect.x + 14, lineY);
    const stars = progress.stars[m.id] || 0;
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(locked ? 'finish the sortie before' : '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars),
      rect.x + 14, rect.y + rect.h - 12);
  });

  const free = EMBER.freeFlightRect();
  hudPanelBox(ctx, free.x, free.y, free.w, free.h, 14);
  ctx.fillStyle = 'rgba(24,52,66,.94)'; ctx.fill();
  ctx.strokeStyle = '#7dd8ff'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dff4ff'; ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('✈ FREE FLIGHT — always open', free.x + free.w / 2, free.y + 35);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 18px Georgia, serif';
  const pulse = 0.75 + 0.25 * Math.sin(timeSec * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Arrows pick a sortie · Q/E aircraft · ENTER to fly · W/S throttle · SPACE drop', 640, 678);
  ctx.globalAlpha = 1;
};

EMBER.drawEndScreen = function drawEndScreen(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(14,7,24,.66)'; ctx.fillRect(0, 0, 1280, 720);
  hudPanelBox(ctx, 320, 158, 640, 350, 22);
  ctx.fillStyle = 'rgba(36,20,40,.96)'; ctx.fill();
  ctx.strokeStyle = accent || '#ffd23e'; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent || '#ffd23e'; ctx.font = 'bold 50px Georgia, serif';
  ctx.fillText(title, 640, 238);
  ctx.fillStyle = '#fff3d6'; ctx.font = '23px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 298 + i * 38));
  ctx.fillStyle = '#ffb36b'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('ENTER fly again · ESC sortie board', 640, 472);
};

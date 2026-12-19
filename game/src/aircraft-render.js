'use strict';
/* aircraft-render.js — the Emberwing herself: a copper-and-cream mail
   biplane drawn large in chase view, built from riveted fuselage, twin
   strutted wings, a blurred prop disc, fluttering scarf and lit nav lamps.
   Banking and pitch move the whole airframe; the camera never fights her. */
window.EMBER = window.EMBER || {};

function roundedWingShape(ctx, halfSpan, chord, sweep) {
  ctx.beginPath();
  ctx.moveTo(-halfSpan, -chord / 2 + sweep);
  ctx.quadraticCurveTo(-halfSpan - 14, 0, -halfSpan, chord / 2 + sweep);
  ctx.lineTo(halfSpan, chord / 2 - sweep);
  ctx.quadraticCurveTo(halfSpan + 14, 0, halfSpan, -chord / 2 - sweep);
  ctx.closePath();
}

function paintWingWithRibs(ctx, halfSpan, chord, sweep, baseColour, ribColour) {
  roundedWingShape(ctx, halfSpan, chord, sweep);
  ctx.fillStyle = baseColour; ctx.fill();
  ctx.save(); roundedWingShape(ctx, halfSpan, chord, sweep); ctx.clip();
  ctx.strokeStyle = ribColour; ctx.lineWidth = 3;
  for (let x = -halfSpan + 22; x < halfSpan; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, -chord / 2 - 8); ctx.lineTo(x + sweep * 0.4, chord / 2 + 8); ctx.stroke();
  }
  const sheen = ctx.createLinearGradient(0, -chord / 2, 0, chord / 2);
  sheen.addColorStop(0, 'rgba(255,240,200,.55)');
  sheen.addColorStop(0.45, 'rgba(255,240,200,0)');
  sheen.addColorStop(1, 'rgba(70,25,40,.38)');
  ctx.fillStyle = sheen; ctx.fillRect(-halfSpan - 16, -chord / 2 - 10, halfSpan * 2 + 32, chord + 20);
  ctx.restore();
  roundedWingShape(ctx, halfSpan, chord, sweep);
  ctx.strokeStyle = 'rgba(62,30,34,.85)'; ctx.lineWidth = 3; ctx.stroke();
}

function drawNavLamp(ctx, x, y, colour, timeSec, phase) {
  const pulse = 0.72 + 0.28 * Math.sin(timeSec * 5 + phase);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 30);
  glow.addColorStop(0, colour.replace('A', String(0.95 * pulse)));
  glow.addColorStop(1, colour.replace('A', '0'));
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.29); ctx.fill();
}

/* Chase framing: she sits low in the frame at three-fifths size, so the
   ring, runway or raft ahead of her is never hidden behind her wings.
   Screenshot poses may offset her to one side for the same reason. */
EMBER.drawEmberwingBiplane = function drawEmberwingBiplane(ctx, plane, timeSec, view) {
  const cx = view && view.x != null ? view.x : 640;
  const cy = (view && view.y != null ? view.y : 478) - plane.pitch * 64
    + Math.sin(timeSec * 2.1) * 3;
  const s = view && view.scale ? view.scale : 0.6;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.78);
  ctx.scale(s, s);

  /* exhaust puffs trailing from the cowling */
  for (let i = 0; i < 6; i++) {
    const t = ((timeSec * 1.6 + i / 6) % 1);
    ctx.fillStyle = `rgba(240,230,235,${0.20 * (1 - t)})`;
    ctx.beginPath();
    ctx.ellipse(38 + t * 130, -96 + t * 120, 10 + t * 30, 7 + t * 18, 0.5, 0, 6.29);
    ctx.fill();
  }

  /* prop blur disc at the nose, ahead of everything */
  ctx.save(); ctx.translate(16, -138);
  const disc = ctx.createRadialGradient(0, 0, 6, 0, 0, 96);
  disc.addColorStop(0, 'rgba(255,226,170,.10)');
  disc.addColorStop(0.78, 'rgba(90,55,45,.20)');
  disc.addColorStop(0.96, 'rgba(255,214,150,.55)');
  disc.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(0, 0, 98, 27, -0.06, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,180,.65)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 94, 25, -0.06, 0, 6.29); ctx.stroke();
  for (let i = 0; i < 2; i++) {
    const a = plane.propAngle + i * Math.PI;
    ctx.strokeStyle = 'rgba(70,40,30,.8)'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 88, Math.sin(a) * 23); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,243,214,.9)'; ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 74, Math.sin(a) * 19.5);
    ctx.lineTo(Math.cos(a) * 88, Math.sin(a) * 23); ctx.stroke();
  }
  ctx.fillStyle = '#8a4a26';
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 12, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8a34e';
  ctx.beginPath(); ctx.arc(0, -2, 6, 0, 6.29); ctx.fill();
  ctx.restore();

  /* upper wing, copper with cream ribs, aileron hinge lines and roundels */
  ctx.save(); ctx.translate(0, -64);
  paintWingWithRibs(ctx, 292, 62, 10, '#b45a2e', 'rgba(255,222,170,.5)');
  ctx.strokeStyle = 'rgba(62,30,34,.75)'; ctx.lineWidth = 3;
  [[-272, -150], [150, 272]].forEach(([x1, x2]) => {
    ctx.beginPath(); ctx.moveTo(x1, 16); ctx.lineTo(x2, 16 + (x1 < 0 ? 4 : -4)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1 + (x1 < 0 ? 0 : 122), -24); ctx.lineTo(x1 + (x1 < 0 ? 0 : 122), 18); ctx.stroke();
  });
  [-250, 250].forEach((x) => {
    ctx.fillStyle = '#f6e3bc';
    ctx.beginPath(); ctx.arc(x, -2, 19, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#b45a2e';
    ctx.beginPath(); ctx.arc(x, -2, 12.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(x, -2, 6, 0, 6.29); ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,243,214,.95)';
  ctx.font = 'bold 25px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('E M B E R - 1', -134, 10);
  ctx.fillText('✉ MAIL', 126, 10);
  ctx.restore();

  /* fuselage: riveted copper spine tapering to the tail */
  const body = ctx.createLinearGradient(-46, 0, 52, 0);
  body.addColorStop(0, '#7c3a22'); body.addColorStop(0.34, '#c9743a');
  body.addColorStop(0.55, '#f0b06a'); body.addColorStop(0.78, '#b45a2e');
  body.addColorStop(1, '#6e3320');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(2, -140);
  ctx.quadraticCurveTo(40, -118, 44, -58);
  ctx.quadraticCurveTo(48, 6, 34, 78);
  ctx.quadraticCurveTo(26, 128, 12, 158);
  ctx.lineTo(-14, 158);
  ctx.quadraticCurveTo(-30, 118, -38, 60);
  ctx.quadraticCurveTo(-46, -6, -38, -62);
  ctx.quadraticCurveTo(-30, -120, 2, -140);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,28,26,.8)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,236,190,.9)';
  for (let y = -104; y < 140; y += 22) {
    ctx.beginPath(); ctx.arc(-24 + Math.sin(y * 0.05) * 3, y, 2.4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(28 - Math.sin(y * 0.05) * 3, y + 8, 2.4, 0, 6.29); ctx.fill();
  }
  /* panel seams across the spine, so she reads as built, not blobbed */
  ctx.strokeStyle = 'rgba(80,38,24,.65)'; ctx.lineWidth = 2.4;
  [-96, -58, 52, 92, 128].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(-34 + Math.abs(y) * 0.05, y);
    ctx.quadraticCurveTo(2, y + 9, 38 - Math.abs(y) * 0.05, y);
    ctx.stroke();
  });
  /* exhaust stacks either side of the cowling */
  ctx.strokeStyle = '#4a2c1e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  [[-40, -104, -56, -78], [44, -104, 60, -78]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  });
  /* mail hatch with its envelope mark */
  ctx.fillStyle = '#f6e3bc';
  ctx.beginPath(); ctx.ellipse(2, 96, 30, 17, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a4a26'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(2, 96, 30, 17, 0, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#8a4a26'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('✉', 2, 103);

  /* lower wing behind the fuselage shoulders */
  ctx.save(); ctx.translate(0, 34);
  paintWingWithRibs(ctx, 258, 54, 8, '#a34f28', 'rgba(255,222,170,.42)');
  ctx.restore();
  /* redraw fuselage centre so the lower wing passes behind her */
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-40, 2); ctx.quadraticCurveTo(0, -12, 44, 2);
  ctx.quadraticCurveTo(40, 74, 30, 116); ctx.lineTo(-28, 116);
  ctx.quadraticCurveTo(-40, 66, -40, 2); ctx.closePath(); ctx.fill();

  /* interplane struts + rigging wires */
  ctx.strokeStyle = '#5e3423'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  [-218, -128, 128, 218].forEach((x) => {
    ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x * 0.92, 24); ctx.stroke();
  });
  ctx.strokeStyle = 'rgba(255,240,210,.55)'; ctx.lineWidth = 1.6;
  [-218, -128, 128, 218].forEach((x) => {
    ctx.beginPath(); ctx.moveTo(x, -42); ctx.lineTo(x * 0.92 + 34, 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, -42); ctx.lineTo(x * 0.92 - 34, 26); ctx.stroke();
  });
  /* cabane struts to the upper wing */
  ctx.strokeStyle = '#5e3423'; ctx.lineWidth = 6;
  [[-30, -52, -58, -82], [34, -52, 62, -82], [-26, -18, -52, -70], [30, -18, 56, -70]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  });

  /* scarf first, so it streams behind the pilot: a tapered ribbon
     rippling in the slipstream, cream-tipped, never a straight line */
  const flutter = Math.sin(timeSec * 9) * 7;
  const scarfWave = (t) => Math.sin(timeSec * 11 - t * 5.2) * 10 * t;
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(12, -30);
  ctx.quadraticCurveTo(48, -26 + flutter * 0.4 + scarfWave(0.35), 84, -10 + scarfWave(0.7));
  ctx.quadraticCurveTo(112, 2 + scarfWave(1), 138, 10 + scarfWave(1.15));
  ctx.lineTo(132, 24 + scarfWave(1.15));
  ctx.quadraticCurveTo(104, 16 + scarfWave(0.95), 78, 4 + scarfWave(0.65));
  ctx.quadraticCurveTo(44, -12 + flutter * 0.3, 10, -16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,30,22,.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#f6e3bc'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 12 + scarfWave(1.1)); ctx.lineTo(140, 20 + scarfWave(1.2));
  ctx.moveTo(124, 18 + scarfWave(1.05)); ctx.lineTo(134, 28 + scarfWave(1.15));
  ctx.stroke();

  /* open cockpit: leather rim, headrest, pilot in a flying jacket */
  ctx.fillStyle = '#3a2118';
  ctx.beginPath(); ctx.ellipse(2, -22, 34, 30, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(2, -22, 34, 30, 0, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#7c4a2a';
  ctx.beginPath(); ctx.ellipse(2, 2, 15, 11, 0, 0, 6.29); ctx.fill();
  /* shoulders and jacket collar */
  ctx.fillStyle = '#5e4030';
  ctx.beginPath(); ctx.ellipse(2, -12, 25, 18, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a6a44';
  ctx.beginPath(); ctx.ellipse(2, -20, 17, 9, 0, 0, 6.29); ctx.fill();
  /* head with leather helmet, ear flaps and goggles pushed up */
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(2, -36, 16, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5e3423';
  ctx.beginPath(); ctx.arc(2, -40, 16.5, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
  ctx.fillRect(-15, -46, 34, 9);
  ctx.beginPath(); ctx.ellipse(-14, -32, 5, 9, 0.2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(18, -32, 5, 9, -0.2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#2c1c14'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-13, -44); ctx.lineTo(17, -44); ctx.stroke();
  ctx.fillStyle = 'rgba(190,230,255,.95)';
  ctx.beginPath(); ctx.arc(-7, -43, 6.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(11, -43, 6.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(-7, -43, 6.5, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.arc(11, -43, 6.5, 0, 6.29); ctx.stroke();

  /* tailplane + fin, closest to the chase camera */
  ctx.save(); ctx.translate(0, 146);
  paintWingWithRibs(ctx, 138, 40, 5, '#b45a2e', 'rgba(255,222,170,.5)');
  ctx.restore();
  ctx.fillStyle = '#c9743a';
  ctx.beginPath();
  ctx.moveTo(-4, 104); ctx.quadraticCurveTo(6, 66, 26, 58);
  ctx.quadraticCurveTo(34, 104, 24, 150); ctx.lineTo(-8, 152);
  ctx.quadraticCurveTo(-12, 126, -4, 104); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-4, 104); ctx.quadraticCurveTo(6, 66, 26, 58);
  ctx.quadraticCurveTo(34, 104, 24, 150); ctx.lineTo(-8, 152);
  ctx.quadraticCurveTo(-12, 126, -4, 104); ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#f6e3bc'; ctx.fillRect(-14, 126, 52, 11);
  ctx.fillStyle = '#d94f3d'; ctx.fillRect(-14, 140, 52, 11);
  ctx.restore();
  ctx.strokeStyle = 'rgba(60,28,26,.8)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, 104); ctx.quadraticCurveTo(6, 66, 26, 58);
  ctx.quadraticCurveTo(34, 104, 24, 150); ctx.lineTo(-8, 152);
  ctx.quadraticCurveTo(-12, 126, -4, 104); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#f6e3bc'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('✦', 8, 112);

  /* landing gear hint + nav lamps */
  ctx.strokeStyle = '#4a2c1e'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-30, 66); ctx.lineTo(-58, 104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(34, 66); ctx.lineTo(62, 104); ctx.stroke();
  ctx.fillStyle = '#2c1c14';
  ctx.beginPath(); ctx.ellipse(-62, 110, 17, 11, 0.3, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(66, 110, 17, 11, -0.3, 0, 6.29); ctx.fill();

  drawNavLamp(ctx, -296, -56, 'rgba(255,60,50,A)', timeSec, 0);
  drawNavLamp(ctx, 296, -72, 'rgba(60,255,140,A)', timeSec, 2.4);
  drawNavLamp(ctx, 0, 160, 'rgba(255,250,220,A)', timeSec, 4.2);
  ctx.restore();
};

EMBER.drawFallingParcel = function drawFallingParcel(ctx, cam, parcel) {
  const q = EMBER.projectPoint(cam, parcel.x, parcel.y, parcel.z);
  if (!q) return;
  const s = Math.max(6, 22 * q.scale);
  /* little parachute canopy so the drop reads from far away */
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath(); ctx.arc(q.x, q.y - s * 1.25, s * 0.95, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6e3bc';
  ctx.beginPath(); ctx.arc(q.x, q.y - s * 1.25, s * 0.5, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,.9)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(q.x - s * 0.95, q.y - s * 1.25); ctx.lineTo(q.x - s * 0.3, q.y - s * 0.4);
  ctx.moveTo(q.x + s * 0.95, q.y - s * 1.25); ctx.lineTo(q.x + s * 0.3, q.y - s * 0.4);
  ctx.stroke();
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.sin(parcel.spin) * 0.35);
  ctx.fillStyle = '#c98d4e'; ctx.fillRect(-s / 2, -s / 2, s, s * 0.78);
  ctx.strokeStyle = '#7c4a22'; ctx.lineWidth = 2; ctx.strokeRect(-s / 2, -s / 2, s, s * 0.78);
  ctx.beginPath(); ctx.moveTo(-s / 2, 0); ctx.lineTo(s / 2, 0); ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.font = `bold ${Math.max(9, s * 0.42)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.fillText('✉', 0, s * 0.18);
  ctx.restore();
};

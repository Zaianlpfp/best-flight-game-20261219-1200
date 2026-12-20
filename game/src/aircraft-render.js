'use strict';
/* aircraft-render.js — chase view from behind and above: nose small
   toward the horizon, tailplane big and close to the camera, wings in
   perspective with dihedral, prop blur, scarf, nav lamps, contrails.
   Three airframes (biplane / monoplane / seaplane) share the rig. */
window.EMBER = window.EMBER || {};

function drawNavLamp(ctx, x, y, colour, timeSec, phase) {
  const pulse = 0.72 + 0.28 * Math.sin(timeSec * 5 + phase);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 34);
  glow.addColorStop(0, colour.replace('A', String(0.95 * pulse)));
  glow.addColorStop(1, colour.replace('A', '0'));
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 34, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.29); ctx.fill();
}

/* One wing in rear perspective: leading edge high, trailing edge low,
   tips swept and tapered, rib lines converging, lit top, dark belly. */
function paintPerspectiveWing(ctx, halfSpan, rootY, chord, tipRise, palette, label, roundels = true) {
  const tipY = rootY - tipRise;
  ctx.beginPath();
  ctx.moveTo(-halfSpan, tipY);
  ctx.quadraticCurveTo(-halfSpan * 0.45, rootY - chord * 0.62, 0, rootY - chord * 0.55);
  ctx.quadraticCurveTo(halfSpan * 0.45, rootY - chord * 0.62, halfSpan, tipY);
  ctx.quadraticCurveTo(halfSpan + 10, tipY + chord * 0.42, halfSpan - 16, tipY + chord * 0.78);
  ctx.quadraticCurveTo(0, rootY + chord * 0.52, -halfSpan + 16, tipY + chord * 0.78);
  ctx.quadraticCurveTo(-halfSpan - 10, tipY + chord * 0.42, -halfSpan, tipY);
  ctx.closePath();
  const grad = ctx.createLinearGradient(-halfSpan, 0, halfSpan, 0);
  grad.addColorStop(0, palette.wingDark);
  grad.addColorStop(0.42, palette.wing);
  grad.addColorStop(0.62, palette.bodyLight);
  grad.addColorStop(1, palette.wing);
  ctx.fillStyle = grad; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(255,240,210,.38)'; ctx.lineWidth = 3;
  for (let x = -halfSpan + 26; x < halfSpan; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, rootY - chord * 0.85 + Math.abs(x) * 0.045);
    ctx.lineTo(x * 0.96, rootY + chord * 0.62);
    ctx.stroke();
  }
  /* v5 panel detail: aileron hinge line sweeping the trailing edge,
     rivet rows along two spar lines, walkway stripes at the root */
  if (halfSpan > 200) {
  ctx.strokeStyle = 'rgba(52,26,22,.55)'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-halfSpan * 0.94, tipY + chord * 0.52);
  ctx.quadraticCurveTo(0, rootY + chord * 0.34, halfSpan * 0.94, tipY + chord * 0.52);
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,32,24,.6)';
  for (let x = -halfSpan + 30; x < halfSpan - 18; x += 24) {
    const lift = Math.abs(x) * 0.045;
    ctx.beginPath(); ctx.arc(x, rootY - chord * 0.30 + lift, 2.1, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x, rootY + chord * 0.16 + lift, 2.1, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(40,22,20,.5)';
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(side * (52 + i * 17) - 5, rootY - chord * 0.34, 9, chord * 0.62);
    }
  });
  }
  const sheen = ctx.createLinearGradient(0, rootY - chord, 0, rootY + chord);
  sheen.addColorStop(0, 'rgba(255,244,205,.5)');
  sheen.addColorStop(0.5, 'rgba(255,244,205,0)');
  sheen.addColorStop(1, 'rgba(40,14,30,.42)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-halfSpan - 14, rootY - chord, halfSpan * 2 + 28, chord * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(46,22,26,.85)'; ctx.lineWidth = 3.2; ctx.stroke();
  /* roundels near the tips */
  if (roundels) [-0.8, 0.8].forEach((t) => {
    const x = halfSpan * t, y = rootY - tipRise * 0.72;
    ctx.fillStyle = palette.cream;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = palette.accent;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.29); ctx.fill();
  });
  if (label) {
    ctx.fillStyle = 'rgba(255,246,220,.97)'; ctx.shadowColor = 'rgba(40,16,10,.85)'; ctx.shadowBlur = 4;
    ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(label[0], -halfSpan * 0.42, rootY + 4);
    ctx.fillText(label[1], halfSpan * 0.42, rootY + 4); ctx.shadowBlur = 0;
  }
}

function drawPropellerBlur(ctx, plane, timeSec) {
  ctx.save(); ctx.translate(0, -152);
  const disc = ctx.createRadialGradient(0, 0, 6, 0, 0, 92);
  disc.addColorStop(0, 'rgba(255,226,170,.08)');
  disc.addColorStop(0.78, 'rgba(90,55,45,.18)');
  disc.addColorStop(0.96, 'rgba(255,214,150,.55)');
  disc.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(0, 0, 106, 27, -0.05, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,180,.7)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 102, 25, -0.05, 0, 6.29); ctx.stroke();
  for (let i = 0; i < 2; i++) {
    const a = plane.propAngle + i * Math.PI;
    ctx.strokeStyle = 'rgba(66,38,28,.85)'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 84, Math.sin(a) * 21); ctx.stroke();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 70, Math.sin(a) * 17.5);
    ctx.lineTo(Math.cos(a) * 84, Math.sin(a) * 21); ctx.stroke();
  }
  ctx.fillStyle = '#6e3a20';
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 10, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(0, -2, 5.5, 0, 6.29); ctx.fill();
  ctx.restore();
}

/* Her shadow races over sea and fields below: altitude you can read. */
EMBER.drawAircraftShadowOnGround = function drawAircraftShadowOnGround(ctx, cam, plane) {
  const groundY = Math.max(2, EMBER.groundHeightAt(plane.x, plane.z));
  const q = EMBER.projectPoint(cam, plane.x + 60, groundY + 2, plane.z + 130);
  if (!q) return;
  const heightAbove = Math.max(0, plane.y - groundY);
  const size = Math.max(18, 196 - heightAbove * 0.26);
  ctx.fillStyle = `rgba(14,16,40,${Math.max(0.13, 0.44 - heightAbove * 0.0006)})`;
  ctx.beginPath(); ctx.ellipse(q.x, q.y, size, size * 0.30, -plane.roll * 0.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(q.x, q.y, size * 0.30, size * 0.52, 0, 0, 6.29); ctx.fill();
};

EMBER.drawChaseViewAircraft = function drawChaseViewAircraft(ctx, plane, timeSec, view, aircraft) {
  const ship = aircraft || plane.aircraft || EMBER.AIRCRAFT_FLEET[0];
  const pal = ship.palette;
  const cx = view && view.x != null ? view.x : 640;
  const cy = (view && view.y != null ? view.y : 462) - plane.pitch * 58
    + Math.sin(timeSec * 2.1) * 3;
  const s = view && view.scale ? view.scale : 0.62;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.8);
  /* v5: a whisper of shear with bank, so she reads three-quarter
     chase view — one flank catching light — not a flat top-down icon */
  ctx.transform(1, 0, -plane.roll * 0.20, 1, 0, 0);
  ctx.scale(s, s);

  /* wingtip contrails streaming back toward the camera */
  [-1, 1].forEach((side) => {
    const trail = ctx.createLinearGradient(side * 300, -52, side * 392, 210);
    trail.addColorStop(0, 'rgba(255,250,240,.55)');
    trail.addColorStop(1, 'rgba(255,250,240,0)');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(side * 296, -56);
    ctx.quadraticCurveTo(side * 348, 60, side * 398, 214);
    ctx.lineTo(side * 372, 218);
    ctx.quadraticCurveTo(side * 322, 66, side * 282, -44);
    ctx.closePath(); ctx.fill();
  });
  /* exhaust puffs curling off the cowling */
  for (let i = 0; i < 5; i++) {
    const t = ((timeSec * 1.7 + i / 5) % 1);
    ctx.fillStyle = `rgba(245,235,238,${0.18 * (1 - t)})`;
    ctx.beginPath();
    ctx.ellipse(30 + t * 96, -118 + t * 104, 8 + t * 24, 6 + t * 14, 0.5, 0, 6.29);
    ctx.fill();
  }

  const mono = ship.shape === 'monoplane';
  const sea = ship.shape === 'seaplane';
  const upperSpan = sea ? 338 : mono ? 332 : 316;

  /* far wing first (upper on a biplane, the only wing on the Kestrel) */
  paintPerspectiveWing(ctx, upperSpan, mono ? -34 : -66, mono ? 46 : 48, -16, pal,
    mono ? ['KESTREL', '⚡ RACE'] : sea ? ['ALBATROSS', '✉ POST'] : ['EMBER-1', '✉ MAIL']);

  /* fuselage: narrow nose to the horizon, broad tail to the camera */
  const body = ctx.createLinearGradient(-52, 0, 56, 0);
  body.addColorStop(0, pal.bodyDark); body.addColorStop(0.36, pal.body);
  body.addColorStop(0.56, pal.bodyLight); body.addColorStop(0.8, pal.body);
  body.addColorStop(1, pal.bodyDark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -148);
  ctx.quadraticCurveTo(26, -132, 33, -86);
  ctx.quadraticCurveTo(43, -30, 40, 34);
  ctx.quadraticCurveTo(37, 92, 27, 128);
  ctx.quadraticCurveTo(0, 142, -27, 128);
  ctx.quadraticCurveTo(-37, 92, -40, 34);
  ctx.quadraticCurveTo(-43, -30, -33, -86);
  ctx.quadraticCurveTo(-26, -132, 0, -148);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(46,22,26,.8)'; ctx.lineWidth = 3; ctx.stroke();
  /* spine highlight + panel seams */
  ctx.strokeStyle = 'rgba(255,246,220,.65)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -128); ctx.quadraticCurveTo(-8, -20, -5, 108); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,30,24,.5)'; ctx.lineWidth = 2.4;
  [-96, -58, 48, 88].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(-40 + Math.abs(y) * 0.06, y);
    ctx.quadraticCurveTo(0, y + 10, 42 - Math.abs(y) * 0.06, y);
    ctx.stroke();
  });
  /* cowling + exhaust stacks */
  ctx.fillStyle = pal.bodyDark;
  ctx.beginPath(); ctx.ellipse(0, -134, 31, 24, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = pal.cream; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, -136, 24, 17, 0, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = '#3c2418'; ctx.lineWidth = 7;
  [[-34, -116, -50, -92], [34, -116, 50, -92]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  });
  /* v5: exhaust stacks glow with throttle, flickering on the beat of
     the engine; a landing lamp burns in the cowling lip */
  [[-50, -92], [50, -92]].forEach(([x, y], i) => {
    const flicker = 0.72 + 0.28 * Math.sin(timeSec * 31 + i * 2.7);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 26);
    glow.addColorStop(0, `rgba(255,150,60,${0.75 * plane.throttle * flicker})`);
    glow.addColorStop(1, 'rgba(255,110,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = `rgba(255,214,150,${0.9 * plane.throttle})`;
    ctx.beginPath(); ctx.arc(x, y, 4.6, 0, 6.29); ctx.fill();
  });
  const lampGlow = ctx.createRadialGradient(0, -148, 0, 0, -148, 44);
  lampGlow.addColorStop(0, 'rgba(255,248,214,.85)');
  lampGlow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.ellipse(0, -148, 44, 20, 0, 0, 6.29); ctx.fill();
  drawPropellerBlur(ctx, plane, timeSec);
  if (sea) { /* cabin windows down the hull */
    ctx.fillStyle = 'rgba(170,225,255,.95)';
    [-64, -34, -4, 26].forEach((y) => {
      ctx.beginPath(); ctx.ellipse(-30, y, 7, 10, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(31, y, 7, 10, 0, 0, 6.29); ctx.fill();
    });
  }

  /* near (lower) wing passes behind the fuselage shoulders */
  if (!mono) {
    paintPerspectiveWing(ctx, sea ? 252 : 262, 26, 42, -12,
      { ...pal, wing: pal.wingDark, bodyLight: pal.wing }, null, false);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-46, -6); ctx.quadraticCurveTo(0, -18, 46, -6);
    ctx.quadraticCurveTo(44, 66, 34, 112); ctx.lineTo(-34, 112);
    ctx.quadraticCurveTo(-44, 66, -46, -6); ctx.closePath(); ctx.fill();
    /* interplane struts + rigging */
    ctx.strokeStyle = '#4e2c1e'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
    [-222, -128, 128, 222].forEach((x) => {
      ctx.beginPath(); ctx.moveTo(x, -62); ctx.lineTo(x * 0.88, 12); ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(255,240,210,.5)'; ctx.lineWidth = 1.6;
    [-222, -128, 128, 222].forEach((x) => {
      ctx.beginPath(); ctx.moveTo(x, -64); ctx.lineTo(x * 0.88 + 30, 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, -64); ctx.lineTo(x * 0.88 - 30, 14); ctx.stroke();
    });
  }

  /* scarf streaming in the slipstream (open cockpits only) */
  if (!mono) {
    const wave = (t) => Math.sin(timeSec * 11 - t * 5.2) * 11 * t;
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(14, -34);
    ctx.quadraticCurveTo(58, -30 + wave(0.4), 98, -12 + wave(0.75));
    ctx.quadraticCurveTo(130, 2 + wave(1), 158, 12 + wave(1.15));
    ctx.lineTo(150, 28 + wave(1.15));
    ctx.quadraticCurveTo(118, 16 + wave(0.9), 88, 2 + wave(0.6));
    ctx.quadraticCurveTo(50, -14 + wave(0.3), 12, -18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(110,28,20,.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = pal.cream; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(150, 16 + wave(1.1)); ctx.lineTo(164, 26 + wave(1.2));
    ctx.moveTo(144, 24 + wave(1.05)); ctx.lineTo(156, 36 + wave(1.15));
    ctx.stroke();
  }

  /* cockpit: glass canopy on the Kestrel, open pit + pilot otherwise */
  if (mono) {
    const glass = ctx.createLinearGradient(-30, -70, 34, 10);
    glass.addColorStop(0, 'rgba(210,240,255,.95)');
    glass.addColorStop(0.55, 'rgba(90,170,205,.9)');
    glass.addColorStop(1, 'rgba(30,80,115,.95)');
    ctx.fillStyle = glass;
    ctx.beginPath(); ctx.ellipse(0, -34, 30, 46, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = pal.bodyDark; ctx.lineWidth = 4; ctx.stroke();
    /* pilot silhouette under the glass, helmet and shoulders */
    ctx.fillStyle = 'rgba(24,32,52,.88)';
    ctx.beginPath(); ctx.arc(0, -46, 11.5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -20, 17, 15, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, -66); ctx.quadraticCurveTo(-20, -30, -12, 2); ctx.stroke();
    /* v5: second, warmer reflection streak — sunset on the canopy */
    ctx.strokeStyle = 'rgba(255,196,130,.75)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(13, -62); ctx.quadraticCurveTo(19, -28, 12, 0); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.ellipse(-11, -58, 4.5, 8, 0.35, 0, 6.29); ctx.fill();
  } else {
    ctx.fillStyle = '#33200f';
    ctx.beginPath(); ctx.ellipse(0, -24, 38, 34, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(0, -24, 38, 34, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#5e4030'; /* jacket shoulders */
    ctx.beginPath(); ctx.ellipse(0, -12, 27, 19, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8a6a44';
    ctx.beginPath(); ctx.ellipse(0, -21, 18, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8b48c'; /* head, helmet, goggles up */
    ctx.beginPath(); ctx.arc(0, -38, 14, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#5e3423';
    ctx.beginPath(); ctx.arc(0, -42, 14.5, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
    ctx.fillRect(-14, -47, 28, 8);
    ctx.beginPath(); ctx.ellipse(-16, -35, 5.5, 10, 0.2, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(16, -35, 5.5, 10, -0.2, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#2c1c14'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-12, -44); ctx.lineTo(12, -44); ctx.stroke();
    ctx.fillStyle = 'rgba(190,230,255,.95)';
    ctx.beginPath(); ctx.arc(-6.5, -44, 5.5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(6.5, -44, 5.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(-6.5, -44, 5.5, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(6.5, -44, 5.5, 0, 6.29); ctx.stroke();
    /* headrest fairing behind the pilot */
    ctx.fillStyle = pal.body;
    ctx.beginPath(); ctx.ellipse(0, 14, 16, 20, 0, 0, 6.29); ctx.fill();
  }
  /* mail hatch on the spine */
  ctx.fillStyle = pal.cream;
  ctx.beginPath(); ctx.ellipse(0, 76, 27, 16, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = pal.bodyDark; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 76, 27, 16, 0, 0, 6.29); ctx.stroke();
  ctx.fillStyle = pal.bodyDark; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('✉', 0, 82);

  /* tailplane big and close, fin rising toward the camera */
  paintPerspectiveWing(ctx, sea ? 172 : 164, 124, 38, -8, pal, null, false);
  const finShape = () => {
    ctx.beginPath();
    ctx.moveTo(-13, 132);
    ctx.quadraticCurveTo(-10, 66, 2, 38);
    ctx.quadraticCurveTo(16, 44, 18, 84);
    ctx.quadraticCurveTo(18, 114, 14, 134);
    ctx.closePath();
  };
  ctx.fillStyle = pal.body; finShape(); ctx.fill();
  ctx.save(); finShape(); ctx.clip();
  ctx.fillStyle = pal.cream; ctx.fillRect(-16, 104, 38, 12);
  ctx.fillStyle = pal.accent; ctx.fillRect(-16, 119, 38, 12);
  ctx.restore();
  ctx.strokeStyle = 'rgba(46,22,26,.85)'; ctx.lineWidth = 3; finShape(); ctx.stroke();
  ctx.fillStyle = pal.cream; ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('✦', 2, 88);
  if (sea) { /* twin fins on the Albatross tailplane tips */
    [-150, 150].forEach((x) => {
      ctx.fillStyle = pal.wing;
      ctx.beginPath();
      ctx.moveTo(x - 9, 134); ctx.quadraticCurveTo(x - 6, 92, x + 4, 82);
      ctx.quadraticCurveTo(x + 12, 104, x + 10, 136); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(46,22,26,.7)'; ctx.lineWidth = 2.4; ctx.stroke();
    });
  }

  /* undercarriage tucked close: spatted wheels, floats, or clean belly */
  if (sea) {
    [-62, 62].forEach((x) => {
      ctx.strokeStyle = '#4e2c1e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x * 0.45, 30); ctx.lineTo(x, 62); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x * 0.45, 74); ctx.lineTo(x, 92); ctx.stroke();
      const floatGrad = ctx.createLinearGradient(x - 18, 0, x + 18, 0);
      floatGrad.addColorStop(0, pal.wingDark); floatGrad.addColorStop(0.55, pal.wing);
      floatGrad.addColorStop(1, pal.wingDark);
      ctx.fillStyle = floatGrad;
      ctx.beginPath(); ctx.ellipse(x, 82, 16, 50, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(46,22,26,.75)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(x, 82, 16, 50, 0, 0, 6.29); ctx.stroke();
      ctx.fillStyle = pal.cream;
      ctx.beginPath(); ctx.ellipse(x, 40, 12, 9, 0, 0, 6.29); ctx.fill();
    });
  } else if (!mono) {
    ctx.strokeStyle = '#4e2c1e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-28, 40); ctx.lineTo(-54, 72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, 40); ctx.lineTo(54, 72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-54, 72); ctx.lineTo(54, 72); ctx.stroke();
    [-58, 58].forEach((x) => {
      ctx.fillStyle = pal.accent; /* wheel spat */
      ctx.beginPath(); ctx.ellipse(x, 80, 15, 22, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(46,22,26,.8)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(x, 80, 15, 22, 0, 0, 6.29); ctx.stroke();
      ctx.fillStyle = '#2c1c14';
      ctx.beginPath(); ctx.ellipse(x, 96, 11, 8, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.arc(x, 78, 4.5, 0, 6.29); ctx.fill();
    });
  }

  drawNavLamp(ctx, -upperSpan, mono ? -34 : -66, 'rgba(255,60,50,A)', timeSec, 0);
  drawNavLamp(ctx, upperSpan, mono ? -34 : -66, 'rgba(60,255,140,A)', timeSec, 2.4);
  drawNavLamp(ctx, 0, 140, 'rgba(255,250,220,A)', timeSec, 4.2);
  /* v5: white wingtip strobes, the real double-flash pattern */
  const strobePhase = (timeSec * 0.9) % 1;
  if (strobePhase < 0.045 || (strobePhase > 0.11 && strobePhase < 0.155)) {
    [-upperSpan, upperSpan].forEach((x) => {
      const y = mono ? -34 : -66;
      const flash = ctx.createRadialGradient(x, y, 0, x, y, 52);
      flash.addColorStop(0, 'rgba(255,255,255,.95)');
      flash.addColorStop(0.3, 'rgba(220,238,255,.45)');
      flash.addColorStop(1, 'rgba(220,238,255,0)');
      ctx.fillStyle = flash;
      ctx.beginPath(); ctx.arc(x, y, 52, 0, 6.29); ctx.fill();
    });
  }
  ctx.restore();
};
EMBER.drawEmberwingBiplane = EMBER.drawChaseViewAircraft;

EMBER.drawFallingParcel = function drawFallingParcel(ctx, cam, parcel) {
  const q = EMBER.projectPoint(cam, parcel.x, parcel.y, parcel.z);
  if (!q) return;
  const s = Math.max(7, 26 * q.scale);
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath(); ctx.arc(q.x, q.y - s * 1.3, s * 1.05, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6e3bc';
  ctx.beginPath(); ctx.arc(q.x, q.y - s * 1.3, s * 0.55, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,.9)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(q.x - s * 1.05, q.y - s * 1.3); ctx.lineTo(q.x - s * 0.32, q.y - s * 0.42);
  ctx.moveTo(q.x + s * 1.05, q.y - s * 1.3); ctx.lineTo(q.x + s * 0.32, q.y - s * 0.42);
  ctx.stroke();
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.sin(parcel.spin) * 0.35);
  ctx.fillStyle = '#c98d4e'; ctx.fillRect(-s / 2, -s / 2, s, s * 0.8);
  ctx.strokeStyle = '#7c4a22'; ctx.lineWidth = 2; ctx.strokeRect(-s / 2, -s / 2, s, s * 0.8);
  ctx.beginPath(); ctx.moveTo(-s / 2, 0); ctx.lineTo(s / 2, 0); ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.font = `bold ${Math.max(10, s * 0.45)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.fillText('✉', 0, s * 0.2);
  ctx.restore();
};

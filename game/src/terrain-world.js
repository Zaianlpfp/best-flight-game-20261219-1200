'use strict';
/* terrain-world.js — the seeded volcanic archipelago of the Long Dusk:
   teal sea with a sun path, layered green islands with farm patches and
   foam coasts, a lava-lit smoking volcano, a harbour town of lit
   windows, a beach runway with PAPI and approach lights, a lighthouse,
   and a strata-walled canyon to thread. Everything is procedural and
   deterministic: same seed, same world. */
window.EMBER = window.EMBER || {};

EMBER.makeSeededRandom = function makeSeededRandom(seed) {
  let s = seed >>> 0;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

EMBER.WORLD = (function buildArchipelago() {
  const rand = EMBER.makeSeededRandom(20261219);
  const islands = [
    { x: -650, z: -1350, rx: 620, rz: 980, h: 26, name: 'Ember Cay' },
    { x: 950, z: -650, rx: 760, rz: 640, h: 42, name: 'Lantern Port' },
    { x: -520, z: 1050, rx: 980, rz: 900, h: 60, name: 'Mount Vesper' },
    { x: 1150, z: 750, rx: 700, rz: 820, h: 48, name: 'Copper Isle' },
    { x: -1500, z: 150, rx: 560, rz: 720, h: 38, name: 'Gull Rock' },
    { x: 250, z: 2100, rx: 900, rz: 620, h: 44, name: 'Far Saffron' },
    { x: 1750, z: -1650, rx: 620, rz: 560, h: 34, name: 'Tidewater' },
    { x: -1750, z: -1900, rx: 700, rz: 620, h: 30, name: 'Low Ember' },
    { x: 60, z: -150, rx: 430, rz: 520, h: 30, name: 'Postmark Atoll' },
  ];
  const volcano = { x: -520, z: 1050, baseR: 640, peakY: 430 };
  const runway = { x: -650, zNear: -1850, zFar: -880, width: 46, heading: 0 };
  const lighthouse = { x: 330, z: -1180, h: 95 };
  const town = { x: 950, z: -650 };
  const canyon = { x: 1150, zStart: 150, zEnd: 1450, halfWidth: 95, wallY: 210 };

  const trees = [], houses = [], boats = [], clouds = [], sparkles = [], fields = [], birds = [];
  const fieldPalette = ['#d9a84e', '#8fae4a', '#c47b3a', '#6f9e4f', '#e3c26a', '#7d8f3e'];
  islands.forEach((isle) => {
    const count = Math.floor(isle.rx / 9);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.82;
      trees.push({ x: isle.x + Math.cos(a) * isle.rx * r, z: isle.z + Math.sin(a) * isle.rz * r, s: 7 + rand() * 11, tone: rand() });
    }
    /* farm patches: rotated rectangles of crop colour on the island flanks */
    for (let i = 0; i < 16; i++) {
      const a = rand() * Math.PI * 2, r = 0.25 + Math.sqrt(rand()) * 0.58;
      fields.push({
        x: isle.x + Math.cos(a) * isle.rx * r, z: isle.z + Math.sin(a) * isle.rz * r,
        w: 70 + rand() * 110, d: 48 + rand() * 80, rot: rand() * Math.PI,
        colour: fieldPalette[Math.floor(rand() * fieldPalette.length)],
      });
    }
  });
  for (let i = 0; i < 22; i++) {
    birds.push({ x: (rand() - 0.5) * 4200, y: 380 + rand() * 260, z: (rand() - 0.5) * 4200, phase: rand() * 6.28, s: 0.7 + rand() * 0.7 });
  }
  for (let i = 0; i < 130; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand());
    houses.push({
      x: town.x + Math.cos(a) * 430 * r, z: town.z + Math.sin(a) * 350 * r,
      w: 15 + rand() * 17, d: 15 + rand() * 15, h: 12 + rand() * 34,
      roof: rand(), lit: 0.45 + rand() * 0.55,
    });
  }
  for (let i = 0; i < 26; i++) boats.push({ x: (rand() - 0.5) * 5200, z: (rand() - 0.5) * 5600, a: rand() * 6.28, s: 14 + rand() * 22 });
  for (let i = 0; i < 46; i++) clouds.push({ x: (rand() - 0.5) * 9000, z: (rand() - 0.5) * 9000, y: 620 + rand() * 420, s: 160 + rand() * 340, drift: 2 + rand() * 5 });
  for (let i = 0; i < 240; i++) sparkles.push({ x: (rand() - 0.5) * 7000, z: (rand() - 0.5) * 7000, p: rand() * 6.28 });

  return { islands, volcano, runway, lighthouse, town, canyon, trees, houses, boats, clouds, sparkles, fields, birds };
})();

EMBER.groundHeightAt = function groundHeightAt(x, z) {
  const W = EMBER.WORLD;
  let h = 0;
  for (const isle of W.islands) {
    const q = ((x - isle.x) / isle.rx) ** 2 + ((z - isle.z) / isle.rz) ** 2;
    if (q < 1) h = Math.max(h, isle.h * (1 - q) + 4);
  }
  const vd = Math.hypot(x - W.volcano.x, z - W.volcano.z);
  if (vd < W.volcano.baseR) h = Math.max(h, W.volcano.peakY * (1 - vd / W.volcano.baseR) ** 1.25);
  const c = W.canyon;
  if (z > c.zStart && z < c.zEnd && Math.abs(x - c.x) > c.halfWidth && Math.abs(x - c.x) < c.halfWidth + 420) {
    h = Math.max(h, c.wallY * (1 - (Math.abs(x - c.x) - c.halfWidth) / 420));
  }
  const r = W.runway;
  if (Math.abs(x - r.x) < r.width && z > r.zNear - 60 && z < r.zFar + 60) h = Math.min(h, 6);
  return h;
};

EMBER.projectPoint = function projectPoint(cam, x, y, z) {
  const dx = x - cam.x, dz = z - cam.z;
  const sinH = Math.sin(cam.heading), cosH = Math.cos(cam.heading);
  const fwd = dx * sinH + dz * cosH;
  const right = dx * cosH - dz * sinH;
  if (fwd < 6) return null;
  /* cam.zoom is the banking camera's speed kick: a few percent of
     extra focal length when she is fast and banked (v5 depth-fx) */
  const scale = 880 * (cam.zoom || 1) / fwd;
  let sx = 640 + right * scale;
  let sy = 292 + cam.pitch * 540 + (cam.y - y) * scale;
  const roll = -cam.roll * 0.82;
  const ox = sx - 640, oy = sy - 360;
  sx = 640 + ox * Math.cos(roll) - oy * Math.sin(roll);
  sy = 360 + ox * Math.sin(roll) + oy * Math.cos(roll);
  return { x: sx, y: sy, fwd, scale };
};

function traceProjectedPolygon(ctx, cam, points, fillStyle) {
  const projected = [];
  for (const p of points) {
    const q = EMBER.projectPoint(cam, p[0], p[1], p[2]);
    if (!q) return false;
    projected.push(q);
  }
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(projected[0].x, projected[0].y);
  for (let i = 1; i < projected.length; i++) ctx.lineTo(projected[i].x, projected[i].y);
  ctx.closePath(); ctx.fill();
  return true;
}

function islandOutlinePoints(isle, shrink, lift) {
  const pts = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const wobble = 1 + 0.10 * Math.sin(a * 3 + isle.x * 0.01) + 0.06 * Math.sin(a * 5 + isle.z * 0.01);
    pts.push([isle.x + Math.cos(a) * isle.rx * shrink * wobble, lift, isle.z + Math.sin(a) * isle.rz * shrink * wobble]);
  }
  return pts;
}

EMBER.drawSkyAndSea = function drawSkyAndSea(ctx, cam, mood, timeSec) {
  const palettes = {
    dusk: ['#2b1b4d', '#6d2a5e', '#c44b4e', '#f08a3c', '#ffd98a'],
    storm: ['#1c2438', '#33415e', '#4d5d78', '#7d8aa0', '#a8b2c0'],
    night: ['#050914', '#0b1530', '#16264d', '#24406e', '#31588c'],
    dawn: ['#33204f', '#7a3560', '#d96a52', '#ffb36b', '#ffe3a3'],
  };
  const pal = palettes[mood] || palettes.dusk;
  const sky = ctx.createLinearGradient(0, 0, 0, 430);
  pal.forEach((c, i) => sky.addColorStop(i / (pal.length - 1), c));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);

  if (mood === 'night') {
    ctx.fillStyle = 'rgba(255,250,220,.9)';
    const rand = EMBER.makeSeededRandom(77);
    for (let i = 0; i < 170; i++) ctx.fillRect(rand() * 1280, rand() * 330, 2, 2);
    ctx.beginPath(); ctx.arc(1055, 92, 34, 0, 6.29); ctx.fillStyle = '#f4ecd2'; ctx.fill();
    ctx.beginPath(); ctx.arc(1040, 82, 30, 0, 6.29); ctx.fillStyle = pal[1]; ctx.fill();
  } else {
    const sunX = 640 - Math.sin(cam.heading - 2.35) * 520;
    const sunY = 292 + cam.pitch * 540 - 58;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
    glow.addColorStop(0, 'rgba(255,236,170,.95)');
    glow.addColorStop(0.25, 'rgba(255,170,80,.55)');
    glow.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
    ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, 6.29); ctx.fillStyle = '#ffe9ad'; ctx.fill();
  }

  const horizonY = 292 + cam.pitch * 540;
  const sea = ctx.createLinearGradient(0, horizonY, 0, 720);
  if (mood === 'night') { sea.addColorStop(0, '#16365e'); sea.addColorStop(1, '#081a33'); }
  else if (mood === 'storm') { sea.addColorStop(0, '#3d5a6e'); sea.addColorStop(1, '#1d3547'); }
  else { sea.addColorStop(0, '#e8875a'); sea.addColorStop(0.18, '#2e7f86'); sea.addColorStop(1, '#0e4d63'); }
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(-80, horizonY + Math.tan(-cam.roll * 0.82) * -720);
  ctx.lineTo(1360, horizonY + Math.tan(-cam.roll * 0.82) * 720);
  ctx.lineTo(1360, 740); ctx.lineTo(-80, 740); ctx.closePath(); ctx.fill();

  /* v5: two distant ridge silhouettes on the horizon, parallaxed by
     heading, so the sky has a far shore instead of ending flat.
     The nearer ridge is darker; both catch a rim of the mood light. */
  const ridgeLayers = mood === 'night'
    ? [['rgba(24,38,72,.85)', 34, 0.35], ['rgba(13,24,50,.95)', 58, 0.7]]
    : mood === 'storm'
      ? [['rgba(70,86,112,.8)', 30, 0.35], ['rgba(46,60,86,.92)', 52, 0.7]]
      : [['rgba(122,58,96,.72)', 36, 0.35], ['rgba(84,38,74,.9)', 62, 0.7]];
  ridgeLayers.forEach(([colour, height, parallax], layer) => {
    const shift = -cam.heading * 260 * parallax;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-90, horizonY + 6);
    for (let x = -90; x <= 1370; x += 58) {
      const peak = height * (0.45
        + 0.34 * Math.sin((x + shift) * 0.008 + layer * 2.4)
        + 0.21 * Math.sin((x + shift) * 0.021 + layer * 5.1));
      ctx.lineTo(x, horizonY + 4 - Math.max(6, peak)
        + Math.tan(-cam.roll * 0.82) * (x - 640));
    }
    ctx.lineTo(1370, horizonY + 10);
    ctx.closePath(); ctx.fill();
  });

  ctx.strokeStyle = mood === 'night' ? 'rgba(190,220,255,.35)' : 'rgba(255,214,150,.5)';
  ctx.lineWidth = 2;
  for (const sp of EMBER.WORLD.sparkles) {
    const q = EMBER.projectPoint(cam, sp.x, 0, sp.z);
    if (!q || q.fwd > 4200 || q.y < horizonY) continue;
    const tw = 0.5 + 0.5 * Math.sin(timeSec * 2.2 + sp.p);
    if (tw < 0.45) continue;
    const len = Math.min(46, 900 / q.fwd) * tw;
    ctx.beginPath(); ctx.moveTo(q.x - len / 2, q.y); ctx.lineTo(q.x + len / 2, q.y); ctx.stroke();
  }

  /* sun path: a shimmering column of light on the water under the sun */
  if (mood !== 'night' && mood !== 'storm') {
    const sunX = 640 - Math.sin(cam.heading - 2.35) * 520;
    const rand = EMBER.makeSeededRandom(4242);
    for (let i = 0; i < 46; i++) {
      const t = i / 46;
      const y = horizonY + 14 + t * t * 330;
      const spread = 26 + t * 190;
      const x = sunX + (rand() - 0.5) * spread * 2
        + Math.sin(timeSec * 1.6 + i * 1.7) * 9;
      const len = 16 + t * 74 * (0.5 + rand() * 0.5);
      ctx.strokeStyle = `rgba(255,${190 - Math.floor(t * 60)},110,${0.55 - t * 0.3})`;
      ctx.lineWidth = 2 + t * 2.4;
      ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    }
  }

  /* storm sea: white wave crests marching under the squall */
  if (mood === 'storm') {
    ctx.strokeStyle = 'rgba(225,240,250,.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    const rand = EMBER.makeSeededRandom(9182);
    for (let i = 0; i < 90; i++) {
      const wx = cam.x + (rand() - 0.5) * 3600;
      const wz = cam.z + rand() * 3000 - 200;
      const q = EMBER.projectPoint(cam, wx, 3 + Math.sin(timeSec * 2 + i) * 2, wz);
      if (!q || q.fwd > 3200 || q.y < horizonY + 6) continue;
      const w = Math.min(90, 26000 / q.fwd);
      ctx.beginPath();
      ctx.moveTo(q.x - w / 2, q.y);
      ctx.quadraticCurveTo(q.x, q.y - w * 0.16, q.x + w / 2, q.y);
      ctx.stroke();
    }
  }

  /* gulls riding the dusk thermals, wings beating */
  if (mood !== 'night') {
    ctx.strokeStyle = mood === 'storm' ? 'rgba(30,38,56,.9)' : 'rgba(52,26,48,.85)';
    ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (const bird of EMBER.WORLD.birds) {
      const bx = bird.x + Math.sin(timeSec * 0.11 + bird.phase) * 260;
      const bz = bird.z + Math.cos(timeSec * 0.09 + bird.phase) * 260;
      const q = EMBER.projectPoint(cam, bx, bird.y + Math.sin(timeSec * 0.7 + bird.phase) * 16, bz);
      if (!q || q.fwd > 3400 || q.fwd < 260) continue;
      const w = Math.min(30, 9000 / q.fwd) * bird.s;
      const flap = Math.sin(timeSec * 7 + bird.phase) * w * 0.42;
      ctx.beginPath();
      ctx.moveTo(q.x - w, q.y - flap);
      ctx.quadraticCurveTo(q.x - w * 0.4, q.y + w * 0.18, q.x, q.y);
      ctx.quadraticCurveTo(q.x + w * 0.4, q.y + w * 0.18, q.x + w, q.y - flap);
      ctx.stroke();
    }
  }
};

EMBER.drawClouds = function drawClouds(ctx, cam, mood, timeSec) {
  const tint = mood === 'night' ? 'rgba(40,55,95,.62)' : mood === 'storm' ? 'rgba(52,64,88,.8)' : 'rgba(255,178,140,.55)';
  const shade = mood === 'dusk' || mood === 'dawn' ? 'rgba(146,64,96,.55)' : 'rgba(20,28,48,.7)';
  const sorted = [...EMBER.WORLD.clouds].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const cloud of sorted) {
    const driftX = cloud.x + ((timeSec * cloud.drift) % 900);
    const q = EMBER.projectPoint(cam, driftX, cloud.y, cloud.z);
    if (!q || q.fwd > 6500 || q.fwd < 880) continue;
    const w = Math.min(296, cloud.s * q.scale * 1.65);
    if (w < 18) continue;
    ctx.fillStyle = shade;
    ctx.beginPath(); ctx.ellipse(q.x, q.y + w * 0.10, w * 0.62, w * 0.20, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = tint;
    [[-0.34, 0.02, 0.34], [0, -0.10, 0.46], [0.36, 0.0, 0.36], [0.05, 0.08, 0.52]].forEach(([ox, oy, r]) => {
      ctx.beginPath(); ctx.ellipse(q.x + ox * w, q.y + oy * w, r * w, r * w * 0.42, 0, 0, 6.29); ctx.fill();
    });
    /* sunlit rim along the cloud tops, so layers read with depth */
    if (mood === 'dusk' || mood === 'dawn') {
      ctx.strokeStyle = 'rgba(255,226,170,.75)';
      ctx.lineWidth = Math.max(2, w * 0.018);
      ctx.beginPath();
      ctx.ellipse(q.x, q.y - w * 0.06, w * 0.56, w * 0.20, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
  }
};

EMBER.drawArchipelago = function drawArchipelago(ctx, cam, mood, timeSec) {
  const W = EMBER.WORLD;
  const night = mood === 'night';
  const far = [...W.islands].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const isle of far) {
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 1.10, -2).map(([px, py, pz]) => [px + 46, py, pz - 30]), night ? 'rgba(6,24,44,.55)' : 'rgba(8,62,80,.5)');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 1.06, 0), night ? '#8a7a52' : '#e8c98d');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 0.97, 5), night ? '#173d2c' : '#2e7d46');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 0.84, 9), night ? '#1a4530' : '#358a4a');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 0.72, 14), night ? '#1d4c34' : '#3f9a52');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 0.56, 19), night ? '#225438' : '#4ea75c');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 0.45, 24), night ? '#265c3c' : '#5cb364');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 0.28, 30), night ? '#2c6844' : '#74c474');
    /* foam lace where the sea meets the sand, breathing with the swell */
    const foamPts = islandOutlinePoints(isle, 1.09 + Math.sin(timeSec * 1.3 + isle.x) * 0.008, 1)
      .map((p) => EMBER.projectPoint(cam, p[0], p[1], p[2]));
    if (foamPts.every(Boolean)) {
      ctx.strokeStyle = night ? 'rgba(190,220,255,.4)' : 'rgba(255,250,235,.8)';
      ctx.lineWidth = 3; ctx.setLineDash([16, 11]); ctx.lineDashOffset = -timeSec * 22;
      ctx.beginPath();
      foamPts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath(); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  /* farm patches: crop-colour rectangles stitched across the flanks */
  for (const field of W.fields) {
    const baseY = EMBER.groundHeightAt(field.x, field.z) + 3;
    const cosR = Math.cos(field.rot), sinR = Math.sin(field.rot);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
      const lx = sx * field.w / 2, lz = sz * field.d / 2;
      return [field.x + lx * cosR - lz * sinR, baseY, field.z + lx * sinR + lz * cosR];
    });
    const probe = EMBER.projectPoint(cam, field.x, baseY, field.z);
    if (!probe || probe.fwd > 3600 || probe.fwd < 330) continue;
    if (baseY > 90) continue;
    traceProjectedPolygon(ctx, cam, corners, night ? '#274d33' : field.colour);
    if (!night && probe.fwd < 2400) {
      ctx.strokeStyle = 'rgba(70,44,18,.45)'; ctx.lineWidth = Math.max(1.2, 2600 / probe.fwd);
      for (let row = 1; row <= 3; row++) {
        const t = row / 4;
        const a = EMBER.projectPoint(cam,
          corners[0][0] + (corners[3][0] - corners[0][0]) * t, baseY + 1,
          corners[0][2] + (corners[3][2] - corners[0][2]) * t);
        const b = EMBER.projectPoint(cam,
          corners[1][0] + (corners[2][0] - corners[1][0]) * t, baseY + 1,
          corners[1][2] + (corners[2][2] - corners[1][2]) * t);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
    }
  }

  /* volcano cone with lava seams and a drifting smoke plume */
  const v = W.volcano;
  const peak = EMBER.projectPoint(cam, v.x, v.peakY, v.z);
  if (peak) {
    for (let i = 0; i < 14; i++) {
      const a1 = (i / 14) * 6.283, a2 = ((i + 1) / 14) * 6.283;
      const p1 = EMBER.projectPoint(cam, v.x + Math.cos(a1) * v.baseR, 8, v.z + Math.sin(a1) * v.baseR);
      const p2 = EMBER.projectPoint(cam, v.x + Math.cos(a2) * v.baseR, 8, v.z + Math.sin(a2) * v.baseR);
      if (!p1 || !p2) continue;
      ctx.fillStyle = i % 2 ? (night ? '#2c2a3e' : '#5c4a52') : (night ? '#38344c' : '#75555a');
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(peak.x, peak.y); ctx.closePath(); ctx.fill();
    }
    /* lava seams with a hot glow underlay, brightest at the crater */
    for (let i = 0; i < 5; i++) {
      const a = 0.7 + i * 1.28;
      const foot = EMBER.projectPoint(cam, v.x + Math.cos(a) * v.baseR * 0.55, v.peakY * 0.34, v.z + Math.sin(a) * v.baseR * 0.55);
      if (!foot) continue;
      ctx.strokeStyle = 'rgba(255,90,25,.35)';
      ctx.lineWidth = Math.max(5, peak.scale * 20); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(peak.x, peak.y + 4);
      ctx.quadraticCurveTo((peak.x + foot.x) / 2 + 12, (peak.y + foot.y) / 2, foot.x, foot.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,150,45,.95)';
      ctx.lineWidth = Math.max(2, peak.scale * 7);
      ctx.beginPath(); ctx.moveTo(peak.x, peak.y + 4);
      ctx.quadraticCurveTo((peak.x + foot.x) / 2 + 12, (peak.y + foot.y) / 2, foot.x, foot.y); ctx.stroke();
    }
    const craterGlowR = Math.max(26, peak.scale * 300);
    const craterGlow = ctx.createRadialGradient(peak.x, peak.y, 2, peak.x, peak.y, craterGlowR);
    craterGlow.addColorStop(0, 'rgba(255,160,60,.55)');
    craterGlow.addColorStop(1, 'rgba(255,110,40,0)');
    ctx.fillStyle = craterGlow;
    ctx.beginPath(); ctx.arc(peak.x, peak.y, craterGlowR, 0, 6.29); ctx.fill();
    const craterR = Math.max(7, peak.scale * 95);
    ctx.beginPath(); ctx.ellipse(peak.x, peak.y, craterR, craterR * 0.34, 0, 0, 6.29);
    ctx.fillStyle = '#ff7a26'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(peak.x, peak.y, craterR * 0.55, craterR * 0.19, 0, 0, 6.29);
    ctx.fillStyle = '#ffd23e'; ctx.fill();
    for (let i = 0; i < 9; i++) {
      const rise = ((timeSec * 26 + i * 62) % 560);
      const puff = EMBER.projectPoint(cam, v.x + rise * 0.42, v.peakY + 30 + rise, v.z - rise * 0.1);
      if (!puff) continue;
      const r = (26 + rise * 0.30) * puff.scale * 1.6;
      ctx.fillStyle = `rgba(235,225,235,${0.34 - rise / 2200})`;
      ctx.beginPath(); ctx.ellipse(puff.x, puff.y, r, r * 0.55, 0, 0, 6.29); ctx.fill();
    }
  }

  /* river ribbon down Copper Isle */
  ctx.strokeStyle = night ? 'rgba(110,180,255,.8)' : 'rgba(120,220,235,.95)';
  ctx.lineWidth = 5; ctx.beginPath();
  let started = false;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const q = EMBER.projectPoint(cam, 900 + Math.sin(t * 7) * 190 + t * 420, 34 - t * 26, 1250 - t * 1050);
    if (!q) { started = false; continue; }
    if (!started) { ctx.moveTo(q.x, q.y); started = true; } else ctx.lineTo(q.x, q.y);
  }
  ctx.stroke();


  /* coast roads with dashed centrelines, streetlights after dark */
  const roadPaths = [
    [[-650, -880], [-560, -520], [-300, -260], [60, -150], [420, -420], [820, -700], [950, -650]],
    [[950, -650], [820, -300], [700, 80], [900, 480], [1150, 750]],
    [[-650, -1350], [-1050, -1050], [-1400, -500], [-1500, 150]],
  ];
  for (const path of roadPaths) {
    for (let i = 1; i < path.length; i++) {
      const a = EMBER.projectPoint(cam, path[i - 1][0], EMBER.groundHeightAt(path[i - 1][0], path[i - 1][1]) + 4, path[i - 1][1]);
      const b = EMBER.projectPoint(cam, path[i][0], EMBER.groundHeightAt(path[i][0], path[i][1]) + 4, path[i][1]);
      if (!a || !b || a.fwd > 4200) continue;
      ctx.strokeStyle = night ? '#4c4658' : '#e6d3a3';
      ctx.lineWidth = Math.max(2, 15000 / a.fwd); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = night ? 'rgba(255,214,130,.8)' : 'rgba(150,90,40,.75)';
      ctx.lineWidth = Math.max(1.2, 5000 / a.fwd);
      ctx.setLineDash([10, 9]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
      if (night || mood === 'dusk') {
        for (let t = 0.15; t < 1; t += 0.28) {
          const lx = a.x + (b.x - a.x) * t, ly = a.y + (b.y - a.y) * t;
          const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 13);
          glow.addColorStop(0, 'rgba(255,220,140,.85)');
          glow.addColorStop(1, 'rgba(255,220,140,0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(lx, ly, 13, 0, 6.29); ctx.fill();
        }
      }
    }
  }

  /* trees: dark canopy with a sunlit crown, trunks when close */
  for (const tree of W.trees) {
    const groundY = EMBER.groundHeightAt(tree.x, tree.z);
    if (groundY > 130) continue;   /* no trees on the volcano cone or canyon rims */
    const q = EMBER.projectPoint(cam, tree.x, groundY + tree.s, tree.z);
    if (!q || q.fwd > 3400) continue;
    const r = Math.max(1.6, tree.s * q.scale * 0.9);
    if (q.fwd < 1500) {
      const base = EMBER.projectPoint(cam, tree.x, groundY, tree.z);
      if (base) {
        ctx.strokeStyle = '#4a3220'; ctx.lineWidth = Math.max(1.4, r * 0.22);
        ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(q.x, q.y + r * 0.4); ctx.stroke();
      }
    }
    ctx.fillStyle = night ? '#17402a' : (tree.tone > 0.5 ? '#2c7a3e' : '#1f6334');
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 6.29); ctx.fill();
    ctx.fillStyle = night ? 'rgba(90,160,110,.5)' : 'rgba(150,220,120,.55)';
    ctx.beginPath(); ctx.arc(q.x - r * 0.32, q.y - r * 0.36, r * 0.52, 0, 6.29); ctx.fill();
  }

  /* harbour town: warm windows, copper roofs */
  const houses = [...W.houses].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const house of houses) {
    const baseY = EMBER.groundHeightAt(house.x, house.z);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) =>
      EMBER.projectPoint(cam, house.x + sx * house.w / 2, baseY, house.z + sz * house.d / 2));
    const tops = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) =>
      EMBER.projectPoint(cam, house.x + sx * house.w / 2, baseY + house.h, house.z + sz * house.d / 2));
    if (corners.some((c) => !c) || tops.some((c) => !c)) continue;
    if (corners[0].fwd > 3800) continue;
    const wallPalette = ['#e8dcc4', '#dfb98f', '#d9a0a0', '#b8c4d4', '#e3cfa8'];
    ctx.fillStyle = night ? '#3a3350' : wallPalette[Math.floor(house.roof * wallPalette.length) % wallPalette.length];
    ctx.beginPath();
    ctx.moveTo(corners[3].x, corners[3].y); ctx.lineTo(corners[2].x, corners[2].y);
    ctx.lineTo(tops[2].x, tops[2].y); ctx.lineTo(tops[3].x, tops[3].y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = night ? '#4a4066' : '#b89a78';
    ctx.beginPath();
    ctx.moveTo(corners[2].x, corners[2].y); ctx.lineTo(corners[1].x, corners[1].y);
    ctx.lineTo(tops[1].x, tops[1].y); ctx.lineTo(tops[2].x, tops[2].y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = house.roof > 0.5 ? '#a8522f' : '#7c4a63';
    ctx.beginPath();
    ctx.moveTo(tops[0].x, tops[0].y); ctx.lineTo(tops[1].x, tops[1].y);
    ctx.lineTo(tops[2].x, tops[2].y); ctx.lineTo(tops[3].x, tops[3].y); ctx.closePath(); ctx.fill();
    if (corners[0].fwd < 2600) {
      /* a grid of lit windows on the harbour-facing wall */
      const rows = Math.max(1, Math.min(4, Math.floor(house.h / 11)));
      const cols = Math.max(1, Math.min(3, Math.floor(house.w / 11)));
      const ws = Math.max(2.2, house.w * corners[0].scale * 0.15);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const u = (col + 0.5) / cols, v = (row + 0.5) / rows;
          const wx = corners[3].x + (corners[2].x - corners[3].x) * u;
          const wyTop = tops[3].y + (tops[2].y - tops[3].y) * u;
          const wyBot = corners[3].y + (corners[2].y - corners[3].y) * u;
          const wy = wyTop + (wyBot - wyTop) * v;
          const litWindow = ((row * 7 + col * 3 + Math.floor(house.lit * 10)) % 4) !== 0;
          ctx.fillStyle = litWindow
            ? `rgba(255,${196 + row * 8},92,${house.lit})`
            : 'rgba(40,36,60,.85)';
          ctx.fillRect(wx - ws / 2, wy - ws * 0.62, ws, ws * 1.24);
        }
      }
      /* v5: a few harbour roofs carry neon signs after dark — pink,
         cyan and amber tubes with a halo, the town's night face */
      if (night && house.roof > 0.80) {
        const neon = ['#ff5fa2', '#37e0d4', '#ffb02e'][Math.floor(house.lit * 3) % 3];
        const signW = Math.max(10, house.w * corners[0].scale * 0.85);
        const signX = (tops[2].x + tops[3].x) / 2;
        const signY = Math.min(tops[2].y, tops[3].y) - signW * 0.16;
        ctx.save();
        ctx.shadowColor = neon; ctx.shadowBlur = 13;
        ctx.strokeStyle = neon; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(signX - signW / 2, signY - signW * 0.17, signW, signW * 0.34, 4);
        ctx.stroke();
        ctx.fillStyle = neon;
        ctx.beginPath(); ctx.arc(signX, signY, Math.max(2, signW * 0.07), 0, 6.29); ctx.fill();
        ctx.restore();
      }
    }
  }

  /* boats with cream sails */
  for (const boat of W.boats) {
    const q = EMBER.projectPoint(cam, boat.x, 4, boat.z);
    if (!q || q.fwd > 3000 || q.fwd < 720) continue;
    const s = Math.min(24, boat.s * q.scale);
    ctx.fillStyle = '#5a3a28';
    ctx.beginPath(); ctx.moveTo(q.x - s, q.y); ctx.lineTo(q.x + s, q.y); ctx.lineTo(q.x + s * 0.6, q.y + s * 0.34); ctx.lineTo(q.x - s * 0.6, q.y + s * 0.34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(240,250,255,.65)'; ctx.lineWidth = Math.max(1.4, s * 0.10);
    ctx.beginPath();
    ctx.moveTo(q.x - s * 0.7, q.y + s * 0.3); ctx.lineTo(q.x - s * 2.6, q.y + s * 0.95);
    ctx.moveTo(q.x + s * 0.7, q.y + s * 0.3); ctx.lineTo(q.x + s * 2.6, q.y + s * 0.95);
    ctx.stroke();
    ctx.fillStyle = night ? '#cfd6e8' : '#fff3d6';
    ctx.beginPath(); ctx.moveTo(q.x, q.y - s * 1.7); ctx.lineTo(q.x, q.y); ctx.lineTo(q.x + s * 0.85, q.y); ctx.closePath(); ctx.fill();
  }

  if (night) { /* warm glow pooling over the harbour town */
    const townQ = EMBER.projectPoint(cam, W.town.x, 60, W.town.z);
    if (townQ && townQ.fwd < 4200) {
      const glowR = Math.max(90, 340000 / townQ.fwd);
      const glow = ctx.createRadialGradient(townQ.x, townQ.y, 4, townQ.x, townQ.y, glowR);
      glow.addColorStop(0, 'rgba(255,190,100,.34)');
      glow.addColorStop(1, 'rgba(255,190,100,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(townQ.x, townQ.y, glowR, glowR * 0.42, 0, 0, 6.29); ctx.fill();
    }
  }
  EMBER.drawRunwayAndLighthouse(ctx, cam, mood, timeSec);
};

EMBER.drawRunwayAndLighthouse = function drawRunwayAndLighthouse(ctx, cam, mood, timeSec) {
  const W = EMBER.WORLD, r = W.runway;
  const night = mood === 'night';
  traceProjectedPolygon(ctx, cam, [
    [r.x - r.width, 30, r.zNear], [r.x + r.width, 30, r.zNear],
    [r.x + r.width, 30, r.zFar], [r.x - r.width, 30, r.zFar],
  ], night ? '#232733' : '#3c414d');
  /* threshold stripes + centreline dashes */
  ctx.fillStyle = '#f5f2e4';
  for (let i = -3; i <= 3; i++) {
    traceProjectedPolygon(ctx, cam, [
      [r.x + i * 11 - 3, 31, r.zNear + 26], [r.x + i * 11 + 3, 31, r.zNear + 26],
      [r.x + i * 11 + 3, 31, r.zNear + 96], [r.x + i * 11 - 3, 31, r.zNear + 96],
    ], '#f5f2e4');
  }
  for (let z = r.zNear + 150; z < r.zFar - 60; z += 110) {
    traceProjectedPolygon(ctx, cam, [
      [r.x - 2.4, 31, z], [r.x + 2.4, 31, z], [r.x + 2.4, 31, z + 56], [r.x - 2.4, 31, z + 56],
    ], '#ffe9a8');
  }
  /* touchdown-zone bars the pilot aims between */
  [-1, 1].forEach((side) => {
    [150, 240].forEach((dz) => {
      traceProjectedPolygon(ctx, cam, [
        [r.x + side * 13 - 3.4, 31, r.zNear + dz], [r.x + side * 13 + 3.4, 31, r.zNear + dz],
        [r.x + side * 13 + 3.4, 31, r.zNear + dz + 62], [r.x + side * 13 - 3.4, 31, r.zNear + dz + 62],
      ], '#ffffff');
    });
  });
  /* painted runway designator, readable on short final */
  const numberAt = EMBER.projectPoint(cam, r.x + 17, 32, r.zNear + 178);
  if (numberAt && numberAt.fwd < 2400) {
    ctx.save();
    ctx.translate(numberAt.x, numberAt.y);
    ctx.rotate(-cam.roll * 0.82);
    ctx.scale(1, 0.42);
    ctx.fillStyle = 'rgba(245,242,228,.95)';
    ctx.font = `bold ${Math.max(14, 34000 / numberAt.fwd)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('36', 0, 0);
    ctx.restore();
  }
  /* edge + approach lights: the night-landing string */
  for (let z = r.zNear - 420; z <= r.zFar; z += 78) {
    const approach = z < r.zNear;
    [-1, 1].forEach((side) => {
      const q = EMBER.projectPoint(cam, r.x + side * (r.width + 9), 33, z);
      if (!q || q.fwd > 4200) return;
      const pulse = approach ? 0.55 + 0.45 * Math.sin(timeSec * 5 - z * 0.02) : 1;
      const rad = Math.max(2, 260 / q.fwd) * (night ? 1.5 : 1);
      const glow = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad * 4);
      glow.addColorStop(0, `rgba(255,220,130,${0.95 * pulse})`);
      glow.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(q.x, q.y, rad * 4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff2c0';
      ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, 6.29); ctx.fill();
    });
  }
  /* v5: sequenced approach flashers — the "rabbit" — a strobe that
     races down the centreline toward the threshold, punching through
     dawn fog so the runway announces itself before it is visible */
  for (let i = 0; i < 6; i++) {
    const z = r.zNear - 420 + i * 78;
    const q = EMBER.projectPoint(cam, r.x, 34, z);
    if (!q || q.fwd > 4200) continue;
    const phase = (timeSec * 1.6 - i / 6) % 1;
    const flash = phase < 0.16 ? 1 - phase / 0.16 : 0;
    const rad = Math.max(2.4, 340 / q.fwd) * (0.7 + flash * 1.5);
    const glow = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad * 4.2);
    glow.addColorStop(0, `rgba(255,252,235,${0.35 + flash * 0.65})`);
    glow.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(q.x, q.y, rad * 4.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fffdf2';
    ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, 6.29); ctx.fill();
  }
  /* PAPI bar beside the threshold: two red, two white means on glide;
     the split follows the aircraft against the glidepath line */
  const distToThreshold = Math.max(0, r.zNear - cam.z);
  const glideDeviation = cam.y - EMBER.glidepathHeightAt(distToThreshold);
  const whiteCount = glideDeviation > 46 ? 4 : glideDeviation > 14 ? 3
    : glideDeviation < -46 ? 0 : glideDeviation < -14 ? 1 : 2;
  for (let i = 0; i < 4; i++) {
    const q = EMBER.projectPoint(cam, r.x + r.width + 20 + i * 13, 36, r.zNear + 130);
    if (!q) continue;
    const rad = Math.max(3, 520 / q.fwd);
    const colour = i < 4 - whiteCount ? '#ff4438' : '#ffffff';
    const glow = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad * 3.4);
    glow.addColorStop(0, colour === '#ffffff' ? 'rgba(255,255,240,.85)' : 'rgba(255,70,50,.85)');
    glow.addColorStop(1, 'rgba(255,120,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(q.x, q.y, rad * 3.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, 6.29); ctx.fill();
  }

  const lh = W.lighthouse;
  const base = EMBER.projectPoint(cam, lh.x, 4, lh.z);
  const top = EMBER.projectPoint(cam, lh.x, lh.h, lh.z);
  if (base && top && base.fwd < 4600) {
    const w = Math.max(3, 16 * base.scale);
    for (let i = 0; i < 5; i++) {
      const y1 = base.y + (top.y - base.y) * (i / 5);
      const y2 = base.y + (top.y - base.y) * ((i + 1) / 5);
      ctx.fillStyle = i % 2 ? '#c63d2e' : '#f3ead2';
      ctx.fillRect(base.x - w * (1 - i * 0.09), y2, w * 2 * (1 - i * 0.09), y1 - y2);
    }
    const beamAngle = timeSec * 0.55;
    const beamEnd = EMBER.projectPoint(cam, lh.x + Math.sin(beamAngle) * 620, lh.h - 12, lh.z + Math.cos(beamAngle) * 620);
    if (beamEnd) {
      const beam = ctx.createLinearGradient(top.x, top.y, beamEnd.x, beamEnd.y);
      beam.addColorStop(0, 'rgba(255,240,180,.5)');
      beam.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(top.x, top.y);
      ctx.lineTo(beamEnd.x, beamEnd.y - 26); ctx.lineTo(beamEnd.x, beamEnd.y + 26);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(3, 380 / top.fwd), 0, 6.29); ctx.fill();
  }

  /* Copper Canyon: vertical cliff faces with strata bands above, a
     sandy floor and a river ribbon. Only drawn when she is near enough
     for the walls to read as walls, not as a slab on the horizon. */
  const c = W.canyon;
  if (Math.hypot(cam.x - c.x, cam.z - 800) > 2500) return;
  traceProjectedPolygon(ctx, cam, [
    [c.x - c.halfWidth, 30, c.zStart - 40], [c.x + c.halfWidth, 30, c.zStart - 40],
    [c.x + c.halfWidth, 30, c.zEnd + 320], [c.x - c.halfWidth, 30, c.zEnd + 320],
  ], night ? '#4a3a34' : '#c99a68');
  ctx.strokeStyle = night ? 'rgba(110,180,255,.85)' : mood === 'dusk' ? 'rgba(255,186,104,.95)' : 'rgba(90,215,230,.95)';
  ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath();
  let riverStarted = false;
  for (let z = c.zStart - 240; z <= c.zEnd + 300; z += 90) {
    const q = EMBER.projectPoint(cam, c.x + Math.sin(z * 0.006) * 34, 33, z);
    if (!q) { riverStarted = false; continue; }
    if (!riverStarted) { ctx.moveTo(q.x, q.y); riverStarted = true; } else ctx.lineTo(q.x, q.y);
  }
  ctx.stroke();
  const strata = night
    ? ['#33262e', '#3f3038', '#4c3a3e', '#5a4442']
    : ['#7a3b26', '#9c4f2c', '#bc6536', '#d67f42'];   /* v5: red-rock gold hour */
  [-1, 1].forEach((side) => {
    for (let z = c.zStart; z < c.zEnd + 160; z += 150) {
      const innerX = c.x + side * c.halfWidth;
      /* vertical cliff face, floor to near the rim, in two strata */
      traceProjectedPolygon(ctx, cam, [
        [innerX, 30, z], [innerX, 96, z], [innerX, 96, z + 150], [innerX, 30, z + 150],
      ], strata[0]);
      traceProjectedPolygon(ctx, cam, [
        [innerX, 96, z], [innerX, 152, z], [innerX, 152, z + 150], [innerX, 96, z + 150],
      ], strata[1]);
      /* rock cracks down the cliff face */
      const crackTop = EMBER.projectPoint(cam, innerX, 152, z + 40);
      const crackBot = EMBER.projectPoint(cam, innerX, 34, z + 78);
      if (crackTop && crackBot) {
        ctx.strokeStyle = 'rgba(46,26,18,.55)';
        ctx.lineWidth = Math.max(1.6, 1800 / crackTop.fwd);
        ctx.beginPath(); ctx.moveTo(crackTop.x, crackTop.y); ctx.lineTo(crackBot.x, crackBot.y); ctx.stroke();
      }
      /* sloping strata shoulder from the cliff top out to the rim */
      for (let band = 0; band < 2; band++) {
        const t0 = band / 2, t1 = (band + 1) / 2;
        const x0 = c.x + side * (c.halfWidth + 400 * t0);
        const x1 = c.x + side * (c.halfWidth + 400 * t1);
        const y0 = 152 + (c.wallY - 152) * t0;
        const y1 = 152 + (c.wallY - 152) * t1;
        traceProjectedPolygon(ctx, cam, [
          [x0, y0, z], [x1, y1, z], [x1, y1, z + 150], [x0, y0, z + 150],
        ], strata[band + 2]);
      }
      /* sunlit rim lip along the top edge */
      const rimInner = EMBER.projectPoint(cam, c.x + side * (c.halfWidth + 400), c.wallY, z);
      const rimOuter = EMBER.projectPoint(cam, c.x + side * (c.halfWidth + 400), c.wallY, z + 150);
      if (rimInner && rimOuter) {
        ctx.strokeStyle = night ? 'rgba(200,170,150,.5)' : 'rgba(255,214,150,.9)';
        ctx.lineWidth = Math.max(2, 2600 / rimInner.fwd);
        ctx.beginPath(); ctx.moveTo(rimInner.x, rimInner.y); ctx.lineTo(rimOuter.x, rimOuter.y); ctx.stroke();
      }
    }
  });

  /* rock spires on the rims and a rope bridge across the gorge */
  const spireRand = EMBER.makeSeededRandom(777);
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const sz = c.zStart + spireRand() * (c.zEnd - c.zStart);
    const sx = c.x + side * (c.halfWidth + 130 + spireRand() * 220);
    const base = EMBER.projectPoint(cam, sx, 150, sz);
    const tip = EMBER.projectPoint(cam, sx + (spireRand() - 0.5) * 30, 196 + spireRand() * 32, sz);
    if (!base || !tip || base.fwd < 680) continue;
    const half = Math.max(3, Math.min(30, 26000 / base.fwd));
    ctx.fillStyle = night ? '#46343c' : (i % 3 ? '#9a5c38' : '#b06c40');
    ctx.beginPath();
    ctx.moveTo(base.x - half, base.y); ctx.lineTo(tip.x, tip.y); ctx.lineTo(base.x + half, base.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = night ? 'rgba(220,190,170,.35)' : 'rgba(255,220,170,.55)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y); ctx.lineTo(base.x + half, base.y); ctx.lineTo(base.x + half * 0.2, base.y);
    ctx.closePath(); ctx.fill();
  }
  const bridgeL = EMBER.projectPoint(cam, c.x - c.halfWidth - 60, 196, 900);
  const bridgeR = EMBER.projectPoint(cam, c.x + c.halfWidth + 60, 196, 900);
  if (bridgeL && bridgeR) {
    ctx.strokeStyle = '#5e3a24'; ctx.lineWidth = Math.max(2.4, 9000 / bridgeL.fwd);
    ctx.beginPath(); ctx.moveTo(bridgeL.x, bridgeL.y);
    ctx.quadraticCurveTo((bridgeL.x + bridgeR.x) / 2, Math.max(bridgeL.y, bridgeR.y) + 26, bridgeR.x, bridgeR.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(246,227,188,.9)'; ctx.lineWidth = Math.max(1.4, 4200 / bridgeL.fwd);
    ctx.beginPath(); ctx.moveTo(bridgeL.x, bridgeL.y - 12);
    ctx.quadraticCurveTo((bridgeL.x + bridgeR.x) / 2, Math.max(bridgeL.y, bridgeR.y) + 12, bridgeR.x, bridgeR.y - 12);
    ctx.stroke();
  }
};

EMBER.drawTargetRing = function drawTargetRing(ctx, cam, ring, isNext, timeSec) {
  const points = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const localX = Math.cos(a) * ring.r, localY = Math.sin(a) * ring.r;
    /* gates face the approaching pilot, so they read round, not slivers */
    const facing = (ring.heading || 0) * 0.25 + cam.heading * 0.75;
    const sinH = Math.sin(facing), cosH = Math.cos(facing);
    points.push(EMBER.projectPoint(cam,
      ring.x + localX * cosH, ring.y + localY, ring.z - localX * sinH));
  }
  if (points.some((p) => !p)) return;
  const pulse = isNext ? 0.75 + 0.25 * Math.sin(timeSec * 4) : 0.45;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = `rgba(255,170,40,${0.35 * pulse})`;
  ctx.lineWidth = Math.max(6, 5200 / points[0].fwd);
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = isNext ? '#ffd23e' : 'rgba(255,210,110,.75)';
  ctx.lineWidth = Math.max(4.5, 3800 / points[0].fwd);
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath(); ctx.stroke();
ctx.strokeStyle = 'rgba(255,250,225,.9)';
  ctx.lineWidth = Math.max(1.8, 1500 / points[0].fwd);
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath(); ctx.stroke();
  const centre = EMBER.projectPoint(cam, ring.x, ring.y, ring.z);
  if (centre && isNext) {
    /* chevrons on the rim pointing through the ring, readable at a glance */
    const radiusPx = Math.hypot(points[0].x - centre.x, points[0].y - centre.y);
    ctx.fillStyle = '#ffd23e';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4 + timeSec * 0.6;
      const tipX = centre.x + Math.cos(a) * radiusPx * 0.80;
      const tipY = centre.y + Math.sin(a) * radiusPx * 0.80;
      const size = Math.max(7, radiusPx * 0.13);
      ctx.save(); ctx.translate(tipX, tipY); ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -size); ctx.lineTo(size * 0.75, size * 0.7); ctx.lineTo(-size * 0.75, size * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    /* label pill above the ring centre, dark-backed so it never washes out */
    const label = String(ring.label || '');
    if (label) {
      const fontPx = Math.max(16, Math.min(30, 11000 / centre.fwd));
      ctx.font = `bold ${fontPx}px Georgia, serif`;
      const labelW = ctx.measureText(label).width + 22;
      const labelY = centre.y - radiusPx * 0.72;
      ctx.fillStyle = 'rgba(58,26,10,.82)';
      ctx.beginPath();
      ctx.roundRect(centre.x - labelW / 2, labelY - fontPx * 0.95, labelW, fontPx * 1.45, 9);
      ctx.fill();
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff3c4'; ctx.textAlign = 'center';
      ctx.fillText(label, centre.x, labelY + fontPx * 0.18);
    }
  }
};

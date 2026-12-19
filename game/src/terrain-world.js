'use strict';
/* terrain-world.js — the seeded volcanic archipelago of the Long Dusk:
   teal sea, green islands, a smoking volcano, a lit harbour town, a beach
   runway with approach lights, a lighthouse, and a canyon to thread.
   Everything is procedural and deterministic: same seed, same world. */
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

  const trees = [], houses = [], boats = [], clouds = [], sparkles = [];
  islands.forEach((isle) => {
    const count = Math.floor(isle.rx / 9);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.82;
      trees.push({ x: isle.x + Math.cos(a) * isle.rx * r, z: isle.z + Math.sin(a) * isle.rz * r, s: 7 + rand() * 11, tone: rand() });
    }
  });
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

  return { islands, volcano, runway, lighthouse, town, canyon, trees, houses, boats, clouds, sparkles };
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
  const scale = 880 / fwd;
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
};

EMBER.drawClouds = function drawClouds(ctx, cam, mood, timeSec) {
  const tint = mood === 'night' ? 'rgba(40,55,95,.8)' : mood === 'storm' ? 'rgba(52,64,88,.88)' : 'rgba(255,178,140,.72)';
  const shade = mood === 'dusk' || mood === 'dawn' ? 'rgba(146,64,96,.75)' : 'rgba(20,28,48,.8)';
  const sorted = [...EMBER.WORLD.clouds].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const cloud of sorted) {
    const driftX = cloud.x + ((timeSec * cloud.drift) % 900);
    const q = EMBER.projectPoint(cam, driftX, cloud.y, cloud.z);
    if (!q || q.fwd > 6500) continue;
    const w = cloud.s * q.scale * 1.5;
    if (w < 18) continue;
    ctx.fillStyle = shade;
    ctx.beginPath(); ctx.ellipse(q.x, q.y + w * 0.10, w * 0.62, w * 0.20, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = tint;
    [[-0.34, 0.02, 0.34], [0, -0.10, 0.46], [0.36, 0.0, 0.36], [0.05, 0.08, 0.52]].forEach(([ox, oy, r]) => {
      ctx.beginPath(); ctx.ellipse(q.x + ox * w, q.y + oy * w, r * w, r * w * 0.42, 0, 0, 6.29); ctx.fill();
    });
  }
};

EMBER.drawArchipelago = function drawArchipelago(ctx, cam, mood, timeSec) {
  const W = EMBER.WORLD;
  const night = mood === 'night';
  const far = [...W.islands].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const isle of far) {
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 1.06, 0), night ? '#8a7a52' : '#e8c98d');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 0.97, 5), night ? '#173d2c' : '#2e7d46');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 0.72, 14), night ? '#1d4c34' : '#3f9a52');
    traceProjectedPolygon(ctx, cam, islandOutlinePoints(isle, 0.45, 24), night ? '#265c3c' : '#5cb364');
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
    ctx.strokeStyle = 'rgba(255,120,40,.9)'; ctx.lineWidth = Math.max(2, peak.scale * 7);
    for (let i = 0; i < 4; i++) {
      const a = 0.7 + i * 1.45;
      const foot = EMBER.projectPoint(cam, v.x + Math.cos(a) * v.baseR * 0.55, v.peakY * 0.34, v.z + Math.sin(a) * v.baseR * 0.55);
      if (!foot) continue;
      ctx.beginPath(); ctx.moveTo(peak.x, peak.y + 4);
      ctx.quadraticCurveTo((peak.x + foot.x) / 2 + 12, (peak.y + foot.y) / 2, foot.x, foot.y); ctx.stroke();
    }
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

  /* trees as lit canopy dots */
  for (const tree of W.trees) {
    const q = EMBER.projectPoint(cam, tree.x, EMBER.groundHeightAt(tree.x, tree.z) + tree.s, tree.z);
    if (!q || q.fwd > 3400) continue;
    const r = Math.max(1.6, tree.s * q.scale * 0.85);
    ctx.fillStyle = night ? '#17402a' : (tree.tone > 0.5 ? '#2c7a3e' : '#1f6334');
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 6.29); ctx.fill();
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
    ctx.fillStyle = night ? '#3a3350' : '#e8dcc4';
    ctx.beginPath();
    ctx.moveTo(corners[3].x, corners[3].y); ctx.lineTo(corners[2].x, corners[2].y);
    ctx.lineTo(tops[2].x, tops[2].y); ctx.lineTo(tops[3].x, tops[3].y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = night ? '#4a4066' : '#cdbb98';
    ctx.beginPath();
    ctx.moveTo(corners[2].x, corners[2].y); ctx.lineTo(corners[1].x, corners[1].y);
    ctx.lineTo(tops[1].x, tops[1].y); ctx.lineTo(tops[2].x, tops[2].y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = house.roof > 0.5 ? '#a8522f' : '#7c4a63';
    ctx.beginPath();
    ctx.moveTo(tops[0].x, tops[0].y); ctx.lineTo(tops[1].x, tops[1].y);
    ctx.lineTo(tops[2].x, tops[2].y); ctx.lineTo(tops[3].x, tops[3].y); ctx.closePath(); ctx.fill();
    if (corners[0].fwd < 2400) {
      ctx.fillStyle = `rgba(255,196,92,${house.lit})`;
      const wx = (corners[3].x + corners[2].x) / 2, wy = (tops[3].y + corners[3].y) / 2;
      const ws = Math.max(2, house.w * corners[0].scale * 0.16);
      ctx.fillRect(wx - ws, wy - ws * 0.6, ws, ws * 1.2);
      ctx.fillRect(wx + ws * 0.4, wy - ws * 0.6, ws, ws * 1.2);
    }
  }

  /* boats with cream sails */
  for (const boat of W.boats) {
    const q = EMBER.projectPoint(cam, boat.x, 4, boat.z);
    if (!q || q.fwd > 3000) continue;
    const s = boat.s * q.scale;
    ctx.fillStyle = '#5a3a28';
    ctx.beginPath(); ctx.moveTo(q.x - s, q.y); ctx.lineTo(q.x + s, q.y); ctx.lineTo(q.x + s * 0.6, q.y + s * 0.34); ctx.lineTo(q.x - s * 0.6, q.y + s * 0.34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = night ? '#cfd6e8' : '#fff3d6';
    ctx.beginPath(); ctx.moveTo(q.x, q.y - s * 1.7); ctx.lineTo(q.x, q.y); ctx.lineTo(q.x + s * 0.85, q.y); ctx.closePath(); ctx.fill();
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
  /* PAPI pair beside the threshold */
  [[-1, '#ff4444'], [1, '#ffffff']].forEach(([side, colour]) => {
    const q = EMBER.projectPoint(cam, r.x + side * (r.width + 26), 36, r.zNear + 130);
    if (!q) return;
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(3, 420 / q.fwd), 0, 6.29); ctx.fill();
  });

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
    const beamEnd = EMBER.projectPoint(cam, lh.x + Math.sin(beamAngle) * 900, lh.h - 12, lh.z + Math.cos(beamAngle) * 900);
    if (beamEnd) {
      const beam = ctx.createLinearGradient(top.x, top.y, beamEnd.x, beamEnd.y);
      beam.addColorStop(0, 'rgba(255,240,180,.75)');
      beam.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(top.x, top.y);
      ctx.lineTo(beamEnd.x, beamEnd.y - 26); ctx.lineTo(beamEnd.x, beamEnd.y + 26);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(3, 380 / top.fwd), 0, 6.29); ctx.fill();
  }

  /* canyon walls on Copper Isle */
  const c = W.canyon;
  [-1, 1].forEach((side) => {
    for (let z = c.zStart; z < c.zEnd; z += 150) {
      const innerX = c.x + side * c.halfWidth;
      const outerX = c.x + side * (c.halfWidth + 400);
      traceProjectedPolygon(ctx, cam, [
        [innerX, 30, z], [outerX, c.wallY, z], [outerX, c.wallY, z + 150], [innerX, 30, z + 150],
      ], side < 0 ? '#8a5a44' : '#a06a4a');
    }
  });
};

EMBER.drawTargetRing = function drawTargetRing(ctx, cam, ring, isNext, timeSec) {
  const points = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const localX = Math.cos(a) * ring.r, localY = Math.sin(a) * ring.r;
    const sinH = Math.sin(ring.heading || 0), cosH = Math.cos(ring.heading || 0);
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
  ctx.lineWidth = Math.max(3, 2600 / points[0].fwd);
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath(); ctx.stroke();
  const centre = EMBER.projectPoint(cam, ring.x, ring.y, ring.z);
  if (centre && isNext) {
    ctx.fillStyle = '#fff3c4';
    ctx.font = `bold ${Math.max(15, 9000 / centre.fwd)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(String(ring.label || ''), centre.x, centre.y - Math.max(10, 5200 / centre.fwd));
  }
};

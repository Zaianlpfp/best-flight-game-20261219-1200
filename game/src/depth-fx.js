'use strict';
/* depth-fx.js — EMBERWING v5 depth layer. The archipelago used to end
   at one flat horizon; this module puts three more planes of world
   between the camera and that horizon:
   - vapour ribbons off the wingtips, driven live by bank, airspeed
     and how wet the air is in each mood (storm air wrings out white,
     dusk air only blushes);
   - foreground terrain that passes close under the wing — canyon
     cliff slabs with strata, a fogged approach village, storm wave
     crests, a neon pier — all parallax-shifted by heading and roll;
   - foreground cloud wisps that cross the frame edges after the
     aircraft is drawn, speed streaks, and a low-sun lens flare;
   - the steerable searchlight's ground target, aimed with the mouse.
   Everything here is a function of flight state, so it behaves the
   same in free flight as it does in the posed screenshots. */
window.EMBER = window.EMBER || {};

const VAPOUR_HUMIDITY = { storm: 1.0, dawn: 0.78, dusk: 0.58, night: 0.46 };

/* How hard the wingtips are wringing vapour out of the air right now:
   hard bank and speed in wet air trails white; gentle cruise in dry
   dusk air barely wisps. main.js smooths this so trails grow and
   fade instead of snapping on. */
EMBER.vapourTargetIntensity = function vapourTargetIntensity(plane, mood) {
  const humidity = VAPOUR_HUMIDITY[mood] || 0.5;
  const load = 0.30 + Math.abs(plane.roll) * 1.15 + plane.speedMps / 95;
  return Math.max(0, Math.min(1, humidity * load));
};

/* Twin vapour ribbons streaming from the wingtips back past the
   camera: a soft tapered core plus puffs that are born at the tip,
   swell and dissolve as they sweep down and out of frame. */
EMBER.drawVapourRibbons = function drawVapourRibbons(ctx, plane, view, mood, timeSec, intensity, halfSpan) {
  if (intensity < 0.04) return;
  const cx = view && view.x != null ? view.x : 640;
  const cy = (view && view.y != null ? view.y : 462) - plane.pitch * 58;
  const s = view && view.scale ? view.scale : 0.62;
  const roll = plane.roll * 0.8;
  const tint = mood === 'night' ? '205,226,255' : mood === 'storm' ? '245,250,255'
    : mood === 'dawn' ? '255,232,222' : '255,240,218';
  [-1, 1].forEach((side) => {
    const localX = side * halfSpan * s;
    const localY = -58 * s;
    const tipX = cx + localX * Math.cos(roll) - localY * Math.sin(roll);
    const tipY = cy + localX * Math.sin(roll) + localY * Math.cos(roll);
    const endX = tipX + side * (150 + intensity * 130);
    const endY = tipY + 250 + intensity * 90;
    const ctrlX = tipX + side * 46;
    const ctrlY = tipY + 118;
    /* tapered core: three nested strokes, widest faintest */
    [[30, 0.10], [17, 0.16], [8, 0.26]].forEach(([width, alpha]) => {
      ctx.strokeStyle = `rgba(${tint},${alpha * intensity})`;
      ctx.lineWidth = width * (0.55 + intensity * 0.7);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.stroke();
    });
    /* puffs travelling the same curve, born tight, dying wide */
    for (let i = 0; i < 9; i++) {
      const t = (timeSec * 0.55 + i / 9) % 1;
      const mt = 1 - t;
      const px = mt * mt * tipX + 2 * mt * t * ctrlX + t * t * endX;
      const py = mt * mt * tipY + 2 * mt * t * ctrlY + t * t * endY;
      const r = (5 + t * 34) * (0.6 + intensity * 0.6);
      const puff = ctx.createRadialGradient(px, py, 0, px, py, r);
      puff.addColorStop(0, `rgba(${tint},${0.34 * intensity * (1 - t * 0.75)})`);
      puff.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = puff;
      ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
    }
  });
};

/* Low sun only: a horizontal anamorphic streak plus ghost circles
   marching from the sun through frame centre, the way a real lens
   complains about flying straight into the dusk. */
EMBER.drawLensFlare = function drawLensFlare(ctx, cam, mood) {
  if (mood !== 'dusk' && mood !== 'dawn') return;
  const sunX = 640 - Math.sin(cam.heading - 2.35) * 520;
  const sunY = 292 + cam.pitch * 540 - 58;
  if (sunX < -120 || sunX > 1400) return;
  const streak = ctx.createLinearGradient(sunX - 330, sunY, sunX + 330, sunY);
  streak.addColorStop(0, 'rgba(255,190,110,0)');
  streak.addColorStop(0.5, 'rgba(255,214,150,.34)');
  streak.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = streak;
  ctx.fillRect(sunX - 330, sunY - 2.5, 660, 5);
  [[0.38, 20, '255,170,120', 0.16], [0.62, 34, '255,150,170', 0.12],
   [0.88, 16, '170,220,255', 0.13], [1.18, 48, '255,200,130', 0.09]].forEach(([t, r, rgb, a]) => {
    const gx = sunX + (640 - sunX) * t;
    const gy = sunY + (350 - sunY) * t;
    ctx.strokeStyle = `rgba(${rgb},${a + 0.10})`;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = `rgba(${rgb},${a})`;
    ctx.beginPath(); ctx.arc(gx, gy, r, 0, 6.29); ctx.fill(); ctx.stroke();
  });
};

/* Air itself made visible at the frame edges when she is fast. */
EMBER.drawSpeedStreaks = function drawSpeedStreaks(ctx, plane, timeSec) {
  const strength = Math.max(0, Math.min(1, (plane.speedMps - 34) / 42));
  if (strength < 0.05) return;
  const rand = EMBER.makeSeededRandom(Math.floor(timeSec * 18) * 131 + 17);
  ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const a = rand() * Math.PI * 2;
    const radius = 430 + rand() * 230;
    const x = 640 + Math.cos(a) * radius;
    const y = 345 + Math.sin(a) * radius * 0.62;
    if (y > 600) continue;
    const len = (26 + rand() * 54) * strength;
    ctx.strokeStyle = `rgba(255,246,230,${0.16 * strength})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * 0.62);
    ctx.stroke();
  }
};

/* One strata-banded cliff slab for the near foreground: layered rock
   bands clipped to a jagged silhouette, sunlit rim, crack lines and
   pine silhouettes standing on the lip. */
function drawForegroundCliff(ctx, points, mood, seed) {
  const bands = mood === 'night'
    ? ['#2c2129', '#382a30', '#46343a', '#55414a']
    : ['#5e3423', '#7c452a', '#9a5834', '#b96f3e', '#d18a4c'];
  ctx.save();
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  const topY = Math.min(...points.map((p) => p[1]));
  const bandH = (730 - topY) / bands.length;
  bands.forEach((colour, i) => {
    ctx.fillStyle = colour;
    const wobble = Math.sin(seed + i * 2.1) * 14;
    ctx.beginPath();
    ctx.moveTo(-40, topY + i * bandH + wobble);
    ctx.quadraticCurveTo(640, topY + i * bandH - wobble, 1320, topY + i * bandH + wobble * 0.6);
    ctx.lineTo(1320, 740); ctx.lineTo(-40, 740); ctx.closePath(); ctx.fill();
  });
  /* shadowed gullies running down the face */
  const rand = EMBER.makeSeededRandom(seed);
  ctx.strokeStyle = 'rgba(30,14,10,.5)';
  for (let i = 0; i < 7; i++) {
    const x = points[0][0] + rand() * (points[points.length - 2][0] - points[0][0]);
    ctx.lineWidth = 3 + rand() * 6;
    ctx.beginPath();
    ctx.moveTo(x, topY + 12 + rand() * 50);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 60, 560, x + (rand() - 0.5) * 90, 720);
    ctx.stroke();
  }
  ctx.restore();
  /* sunlit rim along the lip */
  ctx.strokeStyle = mood === 'night' ? 'rgba(215,190,170,.55)' : 'rgba(255,222,160,.95)';
  ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath();
  points.slice(0, -2).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  /* pines on the rim, black against the light */
  ctx.fillStyle = mood === 'night' ? '#101c26' : '#2e1c20';
  for (let i = 1; i < points.length - 2; i++) {
    const [x, y] = points[i];
    const h = 22 + ((i * 37 + seed) % 17);
    ctx.beginPath();
    ctx.moveTo(x, y - h); ctx.lineTo(x + 9, y + 2); ctx.lineTo(x - 9, y + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 1.6, y, 3.2, 8);
  }
}

/* The approach village east of Ember Cay runway: real houses in world
   space, windows lit against the dawn fog, a church spire to aim by.
   It sits there in every dawn sortie, not just the screenshot. */
const APPROACH_VILLAGE = (() => {
  const rand = EMBER.makeSeededRandom(5150);
  const houses = [];
  for (let i = 0; i < 34; i++) {
    houses.push({
      x: -430 + rand() * 380, z: -2350 + rand() * 950,
      w: 17 + rand() * 16, h: 13 + rand() * 24, lit: 0.5 + rand() * 0.5,
    });
  }
  return houses;
})();

function drawApproachVillage(ctx, cam, timeSec) {
  const sorted = [...APPROACH_VILLAGE].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const house of sorted) {
    const base = EMBER.projectPoint(cam, house.x, 26, house.z);
    const top = EMBER.projectPoint(cam, house.x, 26 + house.h, house.z);
    if (!base || !top || base.fwd > 3000 || base.fwd < 180) continue;
    const w = Math.max(5, house.w * base.scale);
    ctx.fillStyle = 'rgba(40,30,60,.35)';
    ctx.beginPath(); ctx.ellipse(base.x + w * 0.22, base.y + 3, w * 0.62, w * 0.16, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#4a3550';
    ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
    ctx.fillStyle = '#33243e';
    ctx.beginPath();
    ctx.moveTo(base.x - w * 0.62, top.y);
    ctx.lineTo(base.x, top.y - w * 0.34);
    ctx.lineTo(base.x + w * 0.62, top.y);
    ctx.closePath(); ctx.fill();
    /* lit windows, one flickers like a faulty porch lamp */
    const cols = Math.max(1, Math.floor(w / 13));
    const rows = Math.max(1, Math.floor((base.y - top.y) / 15));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r * 5 + c * 3 + Math.floor(house.lit * 9)) % 3 === 0) continue;
        const flicker = (r === 0 && c === 0)
          ? 0.65 + 0.35 * Math.sin(timeSec * 9 + house.x) : 1;
        ctx.fillStyle = `rgba(255,205,110,${house.lit * flicker})`;
        const ws = Math.max(2.4, w * 0.13);
        ctx.fillRect(base.x - w / 2 + (c + 0.5) * (w / cols) - ws / 2,
          top.y + (r + 0.5) * ((base.y - top.y) / rows) - ws / 2, ws, ws * 1.3);
      }
    }
  }
  /* church spire with a red aircraft-warning lamp */
  const spireBase = EMBER.projectPoint(cam, -330, 26, -2060);
  const spireTop = EMBER.projectPoint(cam, -330, 124, -2060);
  if (spireBase && spireTop && spireBase.fwd < 3000) {
    const w = Math.max(6, 26 * spireBase.scale);
    ctx.fillStyle = '#3c2c48';
    ctx.fillRect(spireBase.x - w / 2, spireTop.y + w * 1.7, w, spireBase.y - spireTop.y - w * 1.7);
    ctx.beginPath();
    ctx.moveTo(spireBase.x - w * 0.62, spireTop.y + w * 1.8);
    ctx.lineTo(spireBase.x, spireTop.y);
    ctx.lineTo(spireBase.x + w * 0.62, spireTop.y + w * 1.8);
    ctx.closePath(); ctx.fill();
    if (Math.sin(timeSec * 2.6) > -0.2) {
      const glow = ctx.createRadialGradient(spireTop.x, spireTop.y, 0, spireTop.x, spireTop.y, 20);
      glow.addColorStop(0, 'rgba(255,80,60,.9)');
      glow.addColorStop(1, 'rgba(255,80,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(spireTop.x, spireTop.y, 20, 0, 6.29); ctx.fill();
    }
  }
}

/* Dawn fog: layered banks the approach lights punch through. The
   banks drift and breathe; the lowest one swallows the shoreline. */
function drawDawnFog(ctx, cam, timeSec) {
  const drift = Math.sin(timeSec * 0.07) * 36 - cam.heading * 120;
  [[312, 44, 0.40], [372, 60, 0.48], [446, 82, 0.52], [540, 108, 0.55]].forEach(([y, ry, alpha], i) => {
    for (let k = 0; k < 4; k++) {
      const x = ((k * 430 + drift * (i + 1) * 0.6 + i * 170) % 1720) - 220;
      const fog = ctx.createRadialGradient(x, y, 8, x, y, 330);
      fog.addColorStop(0, `rgba(255,238,228,${alpha})`);
      fog.addColorStop(1, 'rgba(255,238,228,0)');
      ctx.fillStyle = fog;
      ctx.beginPath(); ctx.ellipse(x, y, 340, ry, 0, 0, 6.29); ctx.fill();
    }
  });
}

/* Storm foreground: three ranks of wave crests rolling under the
   wing, foam tearing off their tops, spray in the air. */
function drawStormForeground(ctx, cam, timeSec) {
  [[512, '#27506a', 0.85], [556, '#1d415c', 0.95], [606, '#16334c', 1]].forEach(([baseY, colour, alpha], rank) => {
    ctx.fillStyle = colour;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(-30, 730);
    for (let x = -30; x <= 1310; x += 46) {
      const y = baseY + Math.sin(x * 0.011 + timeSec * (1.5 + rank * 0.4) + rank * 2.2) * 17
        + Math.sin(x * 0.031 - timeSec * 2.3) * 6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(1310, 730); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    /* foam caps on the crest line */
    ctx.strokeStyle = 'rgba(240,250,255,.8)';
    ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    for (let x = 10 + rank * 60; x < 1280; x += 132) {
      const y = baseY + Math.sin(x * 0.011 + timeSec * (1.5 + rank * 0.4) + rank * 2.2) * 17 - 4;
      ctx.beginPath();
      ctx.moveTo(x - 34, y + 7);
      ctx.quadraticCurveTo(x, y - 9, x + 38, y + 6);
      ctx.stroke();
    }
  });
  /* wind-torn spray flecks close to the camera */
  const rand = EMBER.makeSeededRandom(Math.floor(timeSec * 11) * 71 + 5);
  ctx.fillStyle = 'rgba(235,246,255,.5)';
  for (let i = 0; i < 46; i++) {
    ctx.beginPath();
    ctx.arc(rand() * 1280, 300 + rand() * 320, 1.4 + rand() * 2.6, 0, 6.29);
    ctx.fill();
  }
  /* scud cloud tearing across the top corners */
  ctx.fillStyle = 'rgba(30,40,62,.78)';
  [[-60, 66, 360, 62], [240, 30, 300, 48], [1120, 52, 380, 66], [900, 16, 260, 42]].forEach(([x, y, rx, ry]) => {
    const driftX = x + Math.sin(timeSec * 0.5 + x) * 22;
    ctx.beginPath(); ctx.ellipse(driftX, y, rx, ry, 0, 0, 6.29); ctx.fill();
  });
}

/* Night foreground: the neon pier she is delivering to, close enough
   to read the signs — string lights, masts, reflections shivering
   on the harbour water, and two ground searchlights sweeping. */
function drawNeonPier(ctx, cam, timeSec) {
  /* sweeping ground searchlight beams behind the pier */
  [[1010, 560, 0.9], [1246, 548, 2.4]].forEach(([bx, by, phase]) => {
    const sweep = Math.sin(timeSec * 0.45 + phase) * 0.55;
    const tx = bx + Math.sin(sweep) * 560;
    const ty = by - Math.cos(sweep) * 560;
    const beam = ctx.createLinearGradient(bx, by, tx, ty);
    beam.addColorStop(0, 'rgba(210,230,255,.30)');
    beam.addColorStop(1, 'rgba(210,230,255,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx - 42, ty);
    ctx.lineTo(tx + 42, ty);
    ctx.closePath(); ctx.fill();
  });
  /* pier deck + warehouse silhouettes, bottom right */
  ctx.fillStyle = '#131a30';
  ctx.beginPath();
  ctx.moveTo(858, 612); ctx.lineTo(902, 512); ctx.lineTo(1280, 478);
  ctx.lineTo(1280, 612); ctx.closePath(); ctx.fill();
  const buildings = [
    [918, 452, 74, 92, 'PIER 9', '#ff5fa2'],
    [1004, 430, 64, 116, 'MAIL', '#37e0d4'],
    [1080, 462, 88, 84, 'CAFÉ', '#ffb02e'],
    [1180, 438, 78, 108, 'HOTEL', '#7ab8ff'],
  ];
  buildings.forEach(([x, y, w, h, sign, neon]) => {
    ctx.fillStyle = '#1a2140';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#11172e';
    ctx.beginPath();
    ctx.moveTo(x - 5, y); ctx.lineTo(x + w / 2, y - 17); ctx.lineTo(x + w + 5, y);
    ctx.closePath(); ctx.fill();
    /* warm windows */
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if ((r * 3 + c + x) % 4 === 0) continue;
        ctx.fillStyle = 'rgba(255,205,110,.9)';
        ctx.fillRect(x + 9 + c * (w - 18) / 3, y + 34 + r * (h - 44) / 3, 8, 11);
      }
    }
    /* neon sign with a real glow halo */
    ctx.save();
    ctx.shadowColor = neon; ctx.shadowBlur = 16;
    ctx.strokeStyle = neon; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(x + 5, y + 6, w - 10, 24, 6); ctx.stroke();
    ctx.fillStyle = neon;
    ctx.font = `bold ${sign.length > 5 ? 14 : 16}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(sign, x + w / 2, y + 23);
    ctx.restore();
    /* reflection shivering below the sign */
    for (let i = 0; i < 5; i++) {
      const ry = 566 + i * 10;
      const wobble = Math.sin(timeSec * 3.1 + i * 1.7 + x) * 7;
      ctx.strokeStyle = neon;
      ctx.globalAlpha = 0.34 - i * 0.055;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 8 + wobble, ry);
      ctx.lineTo(x + w - 8 + wobble, ry);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  });
  /* string lights sagging between the warehouses */
  ctx.strokeStyle = 'rgba(255,220,160,.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < buildings.length - 1; i++) {
    const [x1, y1, w1] = buildings[i];
    const [x2, y2] = buildings[i + 1];
    const ax = x1 + w1, ay = y1 + 12, bx = x2, by = y2 + 12;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 30, bx, by);
    ctx.stroke();
    for (let t = 0.12; t < 1; t += 0.16) {
      const lx = ax + (bx - ax) * t;
      const ly = ay + (by - ay) * t + Math.sin(t * Math.PI) * 26;
      const bulb = ctx.createRadialGradient(lx, ly, 0, lx, ly, 11);
      bulb.addColorStop(0, 'rgba(255,224,150,.95)');
      bulb.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = bulb;
      ctx.beginPath(); ctx.arc(lx, ly, 11, 0, 6.29); ctx.fill();
    }
  }
  /* moored masts with riding lights, left of the pier */
  [[838, 596, 128], [874, 602, 104]].forEach(([x, baseY, h], i) => {
    ctx.strokeStyle = '#0d1326'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x + 6, baseY - h); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,220,255,.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 6, baseY - h); ctx.lineTo(x - 30, baseY - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 6, baseY - h); ctx.lineTo(x + 36, baseY - 10); ctx.stroke();
    if (Math.sin(timeSec * 2 + i * 2) > -0.4) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(x + 6, baseY - h, 3.4, 0, 6.29); ctx.fill();
    }
  });
}

/* The near plane of the world, drawn after the archipelago and the
   objective but before the aircraft, so she flies *through* the
   frame instead of on top of a postcard. Parallax comes from heading
   and roll; the shapes are anchored to where she actually is. */
EMBER.drawForegroundDepth = function drawForegroundDepth(ctx, cam, mood, timeSec) {
  const canyon = EMBER.WORLD.canyon;
  const nearCanyon = Math.abs(cam.x - canyon.x) < 900 && cam.z > canyon.zStart - 1400 && cam.z < canyon.zEnd + 500;
  ctx.save();
  ctx.translate(640, 720);
  ctx.rotate(-cam.roll * 0.16);
  ctx.translate(-640, -720);
  if (nearCanyon && mood !== 'storm') {
    /* canyon walls shouldering past the wingtips, close and huge */
    const slide = ((cam.z * 0.45) % 90) - 45;
    drawForegroundCliff(ctx, [
      [-40, 486 + slide * 0.2], [70, 438], [168, 470], [252, 428], [330, 492],
      [372, 612], [372, 740], [-40, 740],
    ], mood, 331);
    drawForegroundCliff(ctx, [
      [1280 + 40, 452 - slide * 0.2], [1178, 420], [1086, 466], [1002, 436],
      [936, 508], [908, 612], [908, 740], [1320, 740],
    ], mood, 977);
  } else if (mood === 'dusk') {
    /* a near headland sliding past low on the left, rim-lit */
    const slide = Math.sin(cam.heading * 2.2) * 46;
    drawForegroundCliff(ctx, [
      [-40, 548], [86 + slide, 512], [196 + slide, 540], [292 + slide, 566],
      [336 + slide, 612], [336 + slide, 740], [-40, 740],
    ], mood, 733);
  }
  ctx.restore();
  if (mood === 'dawn') {
    drawApproachVillage(ctx, cam, timeSec);
    drawDawnFog(ctx, cam, timeSec);
  }
  if (mood === 'storm') drawStormForeground(ctx, cam, timeSec);
  if (mood === 'night') drawNeonPier(ctx, cam, timeSec);
};

/* Foreground cloud wisps crossing the frame edges, drawn after the
   aircraft: the cheapest honest depth cue there is — something in
   the sky is nearer than she is. Kept to the edges so the objective
   and instruments stay clean. */
EMBER.drawForegroundWisps = function drawForegroundWisps(ctx, cam, mood, timeSec) {
  const tint = mood === 'night' ? '150,175,225' : mood === 'storm' ? '190,205,228'
    : mood === 'dawn' ? '255,230,216' : '255,214,182';
  const drift = Math.sin(timeSec * 0.16) * 30 - cam.heading * 90;
  [[-70 + drift, 96, 360, 52, 0.30], [1330 - drift, 210, 300, 46, 0.26],
   [1210 + drift * 0.6, 588, 380, 58, 0.30], [-90 - drift * 0.5, 566, 320, 50, 0.24]].forEach(([x, y, rx, ry, alpha]) => {
    for (let layer = 0; layer < 3; layer++) {
      const wisp = ctx.createRadialGradient(x, y, 6, x, y, rx);
      wisp.addColorStop(0, `rgba(${tint},${alpha * (1 - layer * 0.28)})`);
      wisp.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = wisp;
      ctx.beginPath();
      ctx.ellipse(x + layer * 26 - 26, y + layer * 7, rx * (1 - layer * 0.16), ry, 0, 0, 6.29);
      ctx.fill();
    }
  });
};

/* Where the mouse-aimed searchlight lands: a ground point ahead of
   the aircraft, swung left/right by the aim. L toggles the lamp;
   the cone itself is the same one the rescue sortie uses. */
EMBER.searchlightGroundTarget = function searchlightGroundTarget(plane, aimX) {
  const ahead = 640;
  const right = (aimX - 640) * 1.15;
  const sinH = Math.sin(plane.heading), cosH = Math.cos(plane.heading);
  const x = plane.x + sinH * ahead + cosH * right;
  const z = plane.z + cosH * ahead - sinH * right;
  return { x, y: Math.max(4, EMBER.groundHeightAt(x, z)) + 4, z };
};

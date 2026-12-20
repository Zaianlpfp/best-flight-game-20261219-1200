'use strict';
/* sky-traffic.js — the archipelago is not empty. Rival and patrol
   aircraft fly real circuits with contrails, the race rival flies the
   actual ring course against the clock, and the rescue searchlight
   cone ties the mail plane to the soul she is saving. */
window.EMBER = window.EMBER || {};

EMBER.createSkyTraffic = function createSkyTraffic() {
  return {
    patrols: [
      { cx: -520, cz: 1050, radius: 980, y: 560, phase: 0.4, speed: 0.055, colour: '#e84a3c' },
      { cx: 950, cz: -650, radius: 760, y: 470, phase: 2.6, speed: -0.07, colour: '#4fc4b8' },
      { cx: 60, cz: -150, radius: 1150, y: 640, phase: 4.4, speed: 0.045, colour: '#ffd23e' },
    ],
    rival: null,
  };
};

/* The race rival flies spawn -> ring -> ring -> finish at a steady
   pace. Beat her to the last ring or watch her take the purse. */
EMBER.startRivalRace = function startRivalRace(traffic, mission) {
  const points = [{ x: mission.spawn.x, y: mission.spawn.y, z: mission.spawn.z },
    ...(mission.rings || [])];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x,
      points[i].y - points[i - 1].y, points[i].z - points[i - 1].z);
  }
  traffic.rival = {
    points, totalMetres: total, flownMetres: 0,
    speedMps: mission.rivalSpeedMps || 43, finished: false,
    x: points[0].x, y: points[0].y, z: points[0].z, heading: mission.spawn.heading || 0,
  };
  return traffic.rival;
};

EMBER.stepRivalRace = function stepRivalRace(traffic, dt) {
  const rival = traffic.rival;
  if (!rival || rival.finished) return rival;
  rival.flownMetres += rival.speedMps * dt;
  let remaining = rival.flownMetres;
  for (let i = 1; i < rival.points.length; i++) {
    const a = rival.points[i - 1], b = rival.points[i];
    const leg = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (remaining <= leg) {
      const t = leg ? remaining / leg : 0;
      rival.x = a.x + (b.x - a.x) * t;
      rival.y = a.y + (b.y - a.y) * t;
      rival.z = a.z + (b.z - a.z) * t;
      rival.heading = Math.atan2(b.x - a.x, b.z - a.z);
      return rival;
    }
    remaining -= leg;
  }
  rival.finished = true;
  const last = rival.points[rival.points.length - 1];
  rival.x = last.x; rival.y = last.y; rival.z = last.z;
  return rival;
};

/* One distant aircraft: fuselage, wing bar, tail, blinking beacon and
   a dotted contrail so motion reads even in a still frame. */
function drawDistantAircraft(ctx, q, size, colour, label, timeSec) {
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.strokeStyle = 'rgba(255,250,240,.55)';
  ctx.lineWidth = Math.max(1.6, size * 0.10);
  ctx.setLineDash([size * 0.55, size * 0.42]);
  ctx.beginPath(); ctx.moveTo(-size * 4.6, size * 0.85); ctx.lineTo(-size * 0.7, size * 0.12); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = colour;
  ctx.beginPath(); /* wing bar with dihedral */
  ctx.moveTo(-size * 1.9, -size * 0.34); ctx.lineTo(0, -size * 0.06);
  ctx.lineTo(size * 1.9, -size * 0.34); ctx.lineTo(size * 1.55, size * 0.22);
  ctx.lineTo(0, size * 0.30); ctx.lineTo(-size * 1.55, size * 0.22);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); /* fuselage + tail */
  ctx.ellipse(0, size * 0.10, size * 0.34, size * 0.95, 0, 0, 6.29); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-size * 0.85, size * 0.92); ctx.lineTo(size * 0.85, size * 0.92);
  ctx.lineTo(size * 0.55, size * 1.22); ctx.lineTo(-size * 0.55, size * 1.22);
  ctx.closePath(); ctx.fill();
  if (Math.sin(timeSec * 6) > 0.2) {
    ctx.fillStyle = '#ff5544';
    ctx.beginPath(); ctx.arc(0, size * 0.55, Math.max(2, size * 0.16), 0, 6.29); ctx.fill();
  }
  if (label) {
    ctx.fillStyle = 'rgba(58,26,10,.85)';
    ctx.font = `bold ${Math.max(13, size * 0.85)}px Georgia, serif`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 16;
    ctx.beginPath(); ctx.roundRect(-w / 2, -size * 1.75, w, size * 1.05, 7); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(label, 0, -size * 0.98);
  }
  ctx.restore();
}

EMBER.drawSkyTraffic = function drawSkyTraffic(ctx, cam, timeSec, traffic) {
  if (!traffic) return;
  for (const patrol of traffic.patrols) {
    const a = patrol.phase + timeSec * patrol.speed;
    const q = EMBER.projectPoint(cam,
      patrol.cx + Math.cos(a) * patrol.radius, patrol.y,
      patrol.cz + Math.sin(a) * patrol.radius);
    if (!q || q.fwd < 500 || q.fwd > 5200) continue;
    drawDistantAircraft(ctx, q, Math.min(30, 15000 / q.fwd), patrol.colour, null, timeSec);
  }
  const rival = traffic.rival;
  if (rival && !rival.finished) {
    const q = EMBER.projectPoint(cam, rival.x, rival.y, rival.z);
    if (q && q.fwd > 120) {
      drawDistantAircraft(ctx, q, Math.min(44, 21000 / q.fwd), '#e84a3c', '⚔ RIVAL', timeSec);
    }
  }
};

/* Searchlight cone from the aircraft (screen point) down to a world
   target: rescue raft, mail zone, survivor flare. */
EMBER.drawSearchlightCone = function drawSearchlightCone(ctx, cam, fromX, fromY, target, timeSec) {
  const q = EMBER.projectPoint(cam, target.x, target.y, target.z);
  if (!q) return;
  const flicker = 0.85 + 0.15 * Math.sin(timeSec * 13);
  const cone = ctx.createLinearGradient(fromX, fromY, q.x, q.y);
  cone.addColorStop(0, `rgba(255,246,200,${0.66 * flicker})`);
  cone.addColorStop(1, 'rgba(255,246,200,.05)');
  ctx.fillStyle = cone;
  const spread = Math.max(72, 42000 / q.fwd);
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(q.x - spread, q.y);
  ctx.lineTo(q.x + spread, q.y);
  ctx.closePath(); ctx.fill();
  const pool = ctx.createRadialGradient(q.x, q.y, 2, q.x, q.y, spread * 1.25);
  pool.addColorStop(0, 'rgba(255,240,190,.5)');
  pool.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.ellipse(q.x, q.y, spread * 1.25, spread * 0.4, 0, 0, 6.29); ctx.fill();
};

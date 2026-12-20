'use strict';
/* missions.js — twelve sorties for three aircraft, each with its own
   goal, weather, scoring and stars. Campaign unlocks persist in memory and
   localStorage; free flight is always open. */
window.EMBER = window.EMBER || {};

EMBER.MISSIONS = [
  {
    id: 'ring-run', number: 1, name: 'RING RUN', mood: 'dusk',
    brief: 'Thread 8 golden rings over Postmark Atoll before the light goes. Mind the crosswind.',
    goalKind: 'rings', weather: { gust: 0.35, crosswind: 2.4 },
    spawn: { x: 0, y: 300, z: -1900, heading: 0, throttle: 0.66 },
    rings: [
      { x: 0, y: 320, z: -1250, r: 62 }, { x: 160, y: 360, z: -700, r: 58 },
      { x: -60, y: 330, z: -180, r: 56 }, { x: -320, y: 390, z: 320, r: 54 },
      { x: -80, y: 440, z: 820, r: 52 }, { x: 320, y: 400, z: 1180, r: 50 },
      { x: 720, y: 360, z: 760, r: 48 }, { x: 920, y: 330, z: 240, r: 48 },
    ],
    parSeconds: 150,
  },
  {
    id: 'mail-drop', number: 2, name: 'MAIL DROP', mood: 'dawn',
    brief: 'Drop 3 parcels (SPACE) into the glowing harbour zones. Lead the fall!',
    goalKind: 'drops', weather: { gust: 0.3, crosswind: 2.2 },
    spawn: { x: 250, y: 380, z: -1750, heading: 0.35, throttle: 0.62 },
    zones: [
      { x: 820, z: -820, r: 130, label: 'PIER 9' },
      { x: 1120, z: -480, r: 120, label: 'LIGHTHOUSE POST' },
      { x: 760, z: -300, r: 115, label: 'FISH MARKET' },
    ],
    parSeconds: 180,
  },
  {
    id: 'volcano-survey', number: 3, name: 'VOLCANO SURVEY', mood: 'dusk',
    brief: 'Photograph 3 survey points around Mount Vesper crater. Mind the ash.',
    goalKind: 'photos', weather: { gust: 0.55, crosswind: -3 },
    spawn: { x: -80, y: 520, z: -250, heading: -0.4, throttle: 0.7 },
    rings: [
      { x: -520, y: 560, z: 520, r: 74, label: '📷 SOUTH RIM' },
      { x: -980, y: 600, z: 1080, r: 74, label: '📷 WEST RIM' },
      { x: -520, y: 640, z: 1620, r: 74, label: '📷 NORTH RIM' },
    ],
    parSeconds: 170,
  },
  {
    id: 'storm-rescue', number: 4, name: 'STORM RESCUE', mood: 'storm',
    brief: 'A sailor waits on a raft in the squall. Fly low and slow through the flare ring.',
    goalKind: 'rescue', weather: { gust: 1.25, crosswind: 6.5 },
    spawn: { x: -1250, y: 300, z: -1450, heading: 0.8, throttle: 0.68 },
    rings: [{ x: 190, y: 95, z: -1020, r: 66, label: '🆘 RAFT' }],
    parSeconds: 190,
  },
  {
    id: 'canyon-thread', number: 5, name: 'CANYON THREAD', mood: 'dawn',
    brief: 'Five tight rings down Copper Canyon. Walls and crosswind do not forgive wide turns.',
    goalKind: 'rings', weather: { gust: 0.55, crosswind: 3.1 },
    spawn: { x: 1150, y: 260, z: -420, heading: 0, throttle: 0.6 },
    rings: [
      { x: 1150, y: 230, z: 220, r: 44, label: 'CANYON 1' },
      { x: 1110, y: 205, z: 560, r: 42, label: 'CANYON 2' },
      { x: 1190, y: 235, z: 900, r: 40, label: 'CANYON 3' },
      { x: 1140, y: 210, z: 1220, r: 38, label: 'CANYON 4' },
      { x: 1150, y: 260, z: 1560, r: 44, label: 'CANYON 5' },
    ],
    parSeconds: 140,
  },
  {
    id: 'night-landing', number: 6, name: 'NIGHT LANDING', mood: 'night',
    brief: 'One approach, runway lights only, crosswind pushing. Land on Ember Cay: BUTTER beats HARD.',
    goalKind: 'landing', weather: { gust: 0.45, crosswind: -3.4 },
    spawn: { x: -650, y: 330, z: -3300, heading: 0, throttle: 0.5 },
    rings: [{ x: -650, y: 190, z: -2380, r: 70, label: 'FINAL' }],
    parSeconds: 160,
  },
  {
    id: 'rival-race', number: 7, name: 'RIVAL RACE', mood: 'dawn',
    brief: 'Race the red Kestrel through 7 rings. First to the last gate takes the purse.',
    goalKind: 'race', weather: { gust: 0.4, crosswind: 1.8 }, rivalSpeedMps: 40,
    spawn: { x: -300, y: 330, z: -1900, heading: 0.2, throttle: 0.8 },
    rings: [
      { x: -80, y: 340, z: -1250, r: 58 }, { x: 240, y: 380, z: -700, r: 54 },
      { x: 60, y: 330, z: -160, r: 52 }, { x: -360, y: 420, z: 360, r: 50 },
      { x: -60, y: 470, z: 860, r: 50 }, { x: 420, y: 400, z: 1120, r: 48 },
      { x: 860, y: 350, z: 620, r: 48 },
    ],
    parSeconds: 135,
  },
  {
    id: 'night-mail-drop', number: 8, name: 'NIGHT MAIL DROP', mood: 'night',
    brief: 'Drop 3 parcels (SPACE) into the lit harbour zones. The searchlight shows the way.',
    goalKind: 'drops', weather: { gust: 0.35, crosswind: -2.6 },
    spawn: { x: 350, y: 380, z: -1750, heading: 0.45, throttle: 0.62 },
    zones: [
      { x: 820, z: -820, r: 135, label: 'PIER 9' },
      { x: 1120, z: -480, r: 125, label: 'LIGHTHOUSE POST' },
      { x: 700, z: -260, r: 120, label: 'NIGHT MARKET' },
    ],
    parSeconds: 185,
  },
  {
    id: 'harbour-survey', number: 9, name: 'HARBOUR SURVEY', mood: 'dawn',
    brief: 'Photograph the lighthouse, the fleet and the market roof at first light.',
    goalKind: 'photos', weather: { gust: 0.3, crosswind: 2.0 },
    spawn: { x: -200, y: 300, z: -1750, heading: 0.5, throttle: 0.66 },
    rings: [
      { x: 330, y: 190, z: -1180, r: 72, label: '📷 LIGHTHOUSE' },
      { x: 820, y: 240, z: -820, r: 72, label: '📷 THE FLEET' },
      { x: 1050, y: 300, z: -420, r: 72, label: '📷 MARKET ROOF' },
    ],
    parSeconds: 165,
  },
  {
    id: 'dawn-patrol', number: 10, name: 'DAWN PATROL', mood: 'dawn',
    brief: 'Ten rings around the whole archipelago. Combos pay triple — do not break the streak.',
    goalKind: 'rings', weather: { gust: 0.5, crosswind: 3.0 },
    spawn: { x: -900, y: 380, z: -2100, heading: 0.3, throttle: 0.72 },
    rings: [
      { x: -650, y: 360, z: -1350, r: 56 }, { x: -60, y: 400, z: -700, r: 54 },
      { x: 480, y: 350, z: -1100, r: 52 }, { x: 950, y: 420, z: -650, r: 52 },
      { x: 1150, y: 380, z: 100, r: 50 }, { x: 700, y: 460, z: 700, r: 50 },
      { x: 60, y: 520, z: 1050, r: 52 }, { x: -520, y: 600, z: 1500, r: 56 },
      { x: -1150, y: 460, z: 700, r: 54 }, { x: -1500, y: 380, z: 150, r: 56 },
    ],
    parSeconds: 230,
  },
  {
    id: 'volcano-mail', number: 11, name: 'VOLCANO MAIL', mood: 'dusk',
    brief: 'Drop 3 parcels to the crater observatory camps. Ash, gusts and rising hot air.',
    goalKind: 'drops', weather: { gust: 0.9, crosswind: -4.2 },
    spawn: { x: 200, y: 620, z: -300, heading: -0.5, throttle: 0.7 },
    zones: [
      { x: -180, z: 700, r: 130, label: 'SOUTH CAMP' },
      { x: -900, z: 1050, r: 125, label: 'WEST CAMP' },
      { x: -520, z: 1550, r: 120, label: 'NORTH CAMP' },
    ],
    parSeconds: 200,
  },
  {
    id: 'final-gauntlet', number: 12, name: 'FINAL GAUNTLET', mood: 'night',
    brief: 'Canyon, crater, harbour, home: 8 night rings, then land her by the lights.',
    goalKind: 'rings', weather: { gust: 0.7, crosswind: 3.8 },
    spawn: { x: 1150, y: 280, z: -420, heading: 0, throttle: 0.7 },
    rings: [
      { x: 1150, y: 230, z: 220, r: 46, label: 'CANYON' },
      { x: 1140, y: 220, z: 900, r: 44, label: 'BRIDGE' },
      { x: 500, y: 420, z: 1250, r: 52, label: 'SAFFRON' },
      { x: -520, y: 640, z: 1620, r: 60, label: 'CRATER' },
      { x: -1100, y: 460, z: 700, r: 54, label: 'GULL ROCK' },
      { x: -650, y: 340, z: -300, r: 54, label: 'EMBER CAY' },
      { x: 330, y: 260, z: -1180, r: 56, label: 'LIGHTHOUSE' },
      { x: -650, y: 220, z: -2100, r: 62, label: 'HOME FINAL' },
    ],
    parSeconds: 260,
  },
];

EMBER.loadCampaignProgress = function loadCampaignProgress() {
  try {
    const raw = window.localStorage.getItem('emberwing-campaign');
    if (raw) return JSON.parse(raw);
  } catch (err) { /* private mode: campaign lives in memory */ }
  return { unlocked: 1, stars: {}, bestScore: {} };
};

EMBER.saveCampaignProgress = function saveCampaignProgress(progress) {
  try { window.localStorage.setItem('emberwing-campaign', JSON.stringify(progress)); }
  catch (err) { /* ignore: progress still counts this session */ }
};

EMBER.createMissionRun = function createMissionRun(mission) {
  return {
    mission,
    startedAt: performance.now(),
    elapsed: 0,
    objectiveIndex: 0,
    score: 0,
    combo: 0,
    parcelsLeft: mission.goalKind === 'drops' ? 6 : 0,
    parcelsDropped: [],
    finished: false,
    outcome: null,
  };
};

EMBER.currentObjective = function currentObjective(run) {
  const m = run.mission;
  if (m.goalKind === 'drops') {
    const zone = m.zones[run.objectiveIndex];
    return zone ? { x: zone.x, y: 30, z: zone.z, label: zone.label, r: zone.r } : null;
  }
  if (m.rings && run.objectiveIndex < m.rings.length) {
    const ring = m.rings[run.objectiveIndex];
    return { ...ring, label: ring.label || `RING ${run.objectiveIndex + 1}` };
  }
  if (m.goalKind === 'landing') {
    const r = EMBER.WORLD.runway;
    return { x: r.x, y: 30, z: r.zNear + 300, label: 'RUNWAY 36', r: 90 };
  }
  return null;
};

EMBER.objectiveDistanceMetres = function objectiveDistanceMetres(plane, objective) {
  if (!objective) return 0;
  return Math.round(Math.hypot(objective.x - plane.x, objective.y - plane.y, objective.z - plane.z));
};

EMBER.checkRingPassage = function checkRingPassage(run, plane, previousZSide) {
  const objective = EMBER.currentObjective(run);
  if (!objective || run.mission.goalKind === 'drops') return null;
  const dist = Math.hypot(objective.x - plane.x, objective.y - plane.y, objective.z - plane.z);
  const side = Math.sign((plane.z - objective.z) * Math.cos(plane.heading)
    + (plane.x - objective.x) * Math.sin(plane.heading));
  const crossedPlane = previousZSide !== 0 && side !== 0 && side !== previousZSide;
  if ((dist < objective.r * 0.92) || (crossedPlane && dist < objective.r * 1.25)) {
    run.combo += 1;
    const basePoints = 250 + run.combo * 50 + Math.max(0, Math.round((objective.r - dist) * 2));
    const points = Math.round(basePoints * EMBER.comboMultiplierForStreak(run.combo));
    run.score += points;
    run.objectiveIndex += 1;
    return { points, label: objective.label, complete: !EMBER.currentObjective(run) };
  }
  return null;
};

EMBER.starsForRun = function starsForRun(run, landingGrade) {
  const m = run.mission;
  let stars = 1;
  if (run.elapsed <= m.parSeconds) stars += 1;
  if (run.score >= 1400 || landingGrade === 'BUTTER') stars += 1;
  return Math.min(3, stars);
};

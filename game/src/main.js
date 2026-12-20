'use strict';
/* main.js — EMBERWING: THE LONG DUSK (v5). Twelve sorties, three
   aircraft, a rival racer, living sky traffic, parcel drops drifting
   on the wind field, storm rescue by searchlight, graded landings and
   the render loop that layers it all into one frame. v5 adds the
   depth layer (depth-fx.js): vapour ribbons off the wingtips, a
   banking camera with lag and a speed zoom-kick, foreground terrain
   passing close under the wing, and a mouse-aimed searchlight. */
(function startEmberwing() {
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const toast = document.getElementById('toast');
  const params = new URLSearchParams(window.location.search);
  const shotNumber = params.get('shot');
  const sound = EMBER.createSoundSynth();
  const progress = EMBER.loadCampaignProgress();

  let mode = 'menu';            // menu | flying | paused | ended
  let plane = EMBER.createAircraftState({ x: 0, y: 340, z: -1900, heading: 0.1, throttle: 0.66 });
  let run = null;
  let mood = 'dusk';
  let selectedCard = 0;
  let selectedAircraft = 0;
  const traffic = EMBER.createSkyTraffic();
  let endTitle = '', endLines = [], endAccent = '#ffd23e';
  let lastObjectiveSide = 0;
  let elapsedClock = 0;
  let toastTimer = 0;
  let windField = EMBER.createWindField(null);
  let currentWind = EMBER.sampleWindAt(windField, plane, 0);
  let planeView = null;   /* screenshot poses offset her so the objective reads */
  let vapourIntensity = 0;            /* smoothed wingtip vapour (depth-fx) */
  const camLag = { roll: 0, pitch: 0 };  /* banking camera trails her attitude */
  const searchlight = { on: false, aimX: 880 };  /* L toggles, mouse aims */

  function showToast(text) {
    if (shotNumber) return;
    toast.textContent = text;
    toast.classList.add('show');
    toastTimer = 2.6;
  }

  function startMission(mission) {
    run = mission ? EMBER.createMissionRun(mission) : null;
    windField = EMBER.createWindField(mission ? mission.weather : { gust: 0.25, crosswind: 1.2 });
    mood = mission ? mission.mood : 'dusk';
    plane = EMBER.createAircraftState(mission ? mission.spawn
      : { x: -300, y: 360, z: -2100, heading: 0.15, throttle: 0.64 });
    EMBER.applyAircraftStatsToPlane(plane, EMBER.aircraftByIndex(selectedAircraft));
    traffic.rival = null;
    if (mission && mission.goalKind === 'race') EMBER.startRivalRace(traffic, mission);
    lastObjectiveSide = 0;
    planeView = null;
    vapourIntensity = 0;
    camLag.roll = plane.roll; camLag.pitch = plane.pitch;
    searchlight.on = mood === 'night' || mood === 'storm';
    mode = 'flying';
    sound.unlock();
    showToast(mission ? `${mission.name} — ${mission.brief}` : 'FREE FLIGHT — the archipelago is yours');
  }

  function finishRun(title, lines, accent, completed) {
    mode = 'ended';
    endTitle = title; endLines = lines; endAccent = accent;
    if (completed && run) {
      const stars = EMBER.starsForRun(run, title);
      const id = run.mission.id;
      progress.stars[id] = Math.max(progress.stars[id] || 0, stars);
      progress.bestScore[id] = Math.max(progress.bestScore[id] || 0, run.score);
      progress.unlocked = Math.max(progress.unlocked, Math.min(12, run.mission.number + 1));
      EMBER.saveCampaignProgress(progress);
      endLines = [...lines, `★`.repeat(stars) + `☆`.repeat(3 - stars)
        + `   score ${run.score}   time ${Math.round(run.elapsed)}s`];
    }
  }

  function dropParcel() {
    if (!run || run.mission.goalKind !== 'drops') return;
    if (run.parcelsLeft <= 0) { showToast('No parcels left — land and reload'); return; }
    run.parcelsLeft -= 1;
    run.parcelsDropped.push({
      x: plane.x, y: plane.y - 6, z: plane.z,
      vx: Math.sin(plane.heading) * plane.speedMps,
      vy: plane.verticalMps, vz: Math.cos(plane.heading) * plane.speedMps,
      spin: 0, settled: false,
    });
    showToast(`Parcel away! ${run.parcelsLeft} left — lead the zone`);
  }

  function stepParcels(dt) {
    if (!run) return;
    for (const parcel of run.parcelsDropped) {
      if (parcel.settled) continue;
      parcel.vy -= 9.81 * dt;
      /* the same wind that pushes the plane drifts her parcels */
      parcel.vx += currentWind.crosswindMps * dt * 0.6;
      parcel.x += parcel.vx * dt; parcel.y += parcel.vy * dt; parcel.z += parcel.vz * dt;
      parcel.spin += dt * 2.4;
      const groundY = Math.max(2, EMBER.groundHeightAt(parcel.x, parcel.z));
      if (parcel.y <= groundY + 3) {
        parcel.y = groundY + 3; parcel.settled = true;
        sound.parcelThump();
        const zone = run.mission.zones[run.objectiveIndex];
        if (zone && Math.hypot(parcel.x - zone.x, parcel.z - zone.z) < zone.r) {
          const bullseye = Math.hypot(parcel.x - zone.x, parcel.z - zone.z) < zone.r * 0.35;
          const points = bullseye ? 600 : 400;
          run.score += points; run.objectiveIndex += 1;
          showToast(bullseye ? `BULLSEYE at ${zone.label}! +${points}` : `Delivered to ${zone.label} +${points}`);
          if (run.objectiveIndex >= run.mission.zones.length) {
            run.score += Math.round(plane.fuel) * 4;
            finishRun('ALL MAIL DELIVERED', ['Every harbour got its letters before dark.'], '#ffd23e', true);
          }
        } else {
          showToast('Splash — that parcel is feeding the fish');
        }
      }
    }
  }

  function handleGroundContact(contact) {
    if (!contact) return;
    if (contact.kind === 'landing') {
      sound.landingGrade(contact.grade);
      const gradeBonus = { BUTTER: 900, FIRM: 550, HARD: 250 }[contact.grade] || 300;
      if (run) run.score += gradeBonus + Math.round(plane.fuel) * 3;
      const lines = [
        `Touchdown ${Math.round(contact.speedKt)} kt · sink ${contact.sink.toFixed(1)} m/s`,
        `${Math.round(contact.centreOffset)} m from centreline`,
      ];
      if (run && run.mission.goalKind === 'landing') {
        finishRun(contact.grade + ' LANDING', lines, contact.grade === 'BUTTER' ? '#7dff9a' : '#ffd23e', true);
      } else if (run) {
        finishRun(contact.grade + ' LANDING', [...lines, 'Mission ended on the runway.'], '#ffd23e', false);
      } else {
        finishRun(contact.grade + ' LANDING', lines, '#7dff9a', false);
      }
    } else {
      sound.crashNoise(); sound.landingGrade('CRASH');
      EMBER.applyDamage(plane, 100, contact.grade);
      finishRun(contact.grade, [
        `Impact at ${Math.round(contact.speedKt)} kt · sink ${contact.sink.toFixed(1)} m/s`,
        run ? 'The mail will be late. The dusk forgives; try again.' : 'Free flight ends in the drink.',
      ], '#ff5544', false);
    }
  }

  function stepMission(dt) {
    if (!run) return;
    run.elapsed += dt;
    if (run.mission.goalKind === 'race' && traffic.rival) {
      EMBER.stepRivalRace(traffic, dt);
      if (traffic.rival.finished && !run.finished) {
        finishRun('RIVAL TAKES IT', ['The red Kestrel threaded the last ring first.',
          'More throttle, tighter lines — fly it again.'], '#ff7a5c', false);
        return;
      }
    }
    const objective = EMBER.currentObjective(run);
    if (objective && run.mission.goalKind !== 'drops' && run.mission.goalKind !== 'landing') {
      const side = Math.sign((plane.z - objective.z) * Math.cos(plane.heading)
        + (plane.x - objective.x) * Math.sin(plane.heading));
      const passed = EMBER.checkRingPassage(run, plane, lastObjectiveSide);
      lastObjectiveSide = side;
      if (passed) {
        lastObjectiveSide = 0;
        if (run.mission.goalKind === 'photos') { sound.photoShutter(); showToast(`📷 Survey photo taken +${passed.points}`); }
        else if (run.mission.goalKind === 'rescue') showToast(`Survivor aboard! +${passed.points}`);
        else { sound.ringChime(run.combo); showToast(`${passed.label} threaded! +${passed.points}`); }
        if (passed.complete) {
          run.score += Math.round(plane.fuel) * 4
            + Math.max(0, Math.round((run.mission.parSeconds - run.elapsed) * 6));
          const titles = {
            'ring-run': 'RING RUN COMPLETE', 'volcano-survey': 'SURVEY COMPLETE',
            'storm-rescue': 'RESCUE COMPLETE', 'canyon-thread': 'CANYON THREADED',
            'rival-race': 'YOU BEAT THE RIVAL!', 'harbour-survey': 'SURVEY COMPLETE',
            'dawn-patrol': 'PATROL COMPLETE', 'final-gauntlet': 'GAUNTLET CONQUERED',
          };
          finishRun(titles[run.mission.id] || 'MISSION COMPLETE',
            ['The Emberwing banks home through the last light.'], '#ffd23e', true);
        }
      }
    } else if (objective && run.mission.goalKind === 'landing' && run.objectiveIndex === 0) {
      const passed = EMBER.checkRingPassage(run, plane, lastObjectiveSide);
      lastObjectiveSide = Math.sign(plane.z - objective.z);
      if (passed) { sound.ringChime(1); showToast('On final — runway lights ahead, ease her down'); }
    }
    stepParcels(dt);
  }

  const input = EMBER.createInputControls(canvas, (action, point) => {
    sound.unlock();
    if (action === 'mute') { showToast(sound.toggleMute() ? 'Sound muted' : 'Sound on'); return; }
    if (mode === 'menu') {
      if (action === 'click' && point) {
        for (let i = 0; i < EMBER.AIRCRAFT_FLEET.length; i++) {
          const rect = EMBER.aircraftCardRect(i);
          if (point.x > rect.x && point.x < rect.x + rect.w && point.y > rect.y && point.y < rect.y + rect.h) {
            selectedAircraft = i;
            showToast(`${EMBER.aircraftByIndex(i).name} — ${EMBER.aircraftByIndex(i).role}`);
            return;
          }
        }
        const free = EMBER.freeFlightRect();
        if (point.x > free.x && point.x < free.x + free.w && point.y > free.y && point.y < free.y + free.h) {
          startMission(null);
          return;
        }
        for (let i = 0; i < EMBER.MISSIONS.length; i++) {
          const rect = EMBER.missionCardRect(i);
          if (point.x > rect.x && point.x < rect.x + rect.w && point.y > rect.y && point.y < rect.y + rect.h) {
            selectedCard = i;
            confirmSelection();
            return;
          }
        }
      }
      if (action === 'confirm' || action === 'action') confirmSelection();
      return;
    }
    if (action === 'pause' && (mode === 'flying' || mode === 'paused')) {
      mode = mode === 'flying' ? 'paused' : 'flying';
      showToast(mode === 'paused' ? 'Paused — P to resume' : 'Flying');
    }
    if (action === 'action' && mode === 'flying') dropParcel();
    if (action === 'searchlight' && mode === 'flying') {
      searchlight.on = !searchlight.on;
      showToast(searchlight.on ? 'Searchlight on — aim with the mouse' : 'Searchlight off');
    }
    if (action === 'restart' && mode !== 'menu') startMission(run ? run.mission : null);
    if (action === 'menu') { mode = 'menu'; run = null; mood = 'dusk'; }
    if (action === 'confirm' && mode === 'ended') startMission(run ? run.mission : null);
  });

  function confirmSelection() {
    const mission = EMBER.MISSIONS[selectedCard];
    if (mission.number > progress.unlocked) {
      showToast(`🔒 Finish mission ${mission.number - 1} to unlock ${mission.name}`);
      return;
    }
    startMission(mission);
  }

  window.addEventListener('keydown', (event) => {
    if (mode !== 'menu') return;
    if (event.code === 'ArrowRight') selectedCard = Math.min(11, selectedCard + 1);
    if (event.code === 'ArrowLeft') selectedCard = Math.max(0, selectedCard - 1);
    if (event.code === 'ArrowDown') selectedCard = Math.min(11, selectedCard + 4);
    if (event.code === 'ArrowUp') selectedCard = Math.max(0, selectedCard - 4);
    if (event.code === 'KeyQ') selectedAircraft = (selectedAircraft + 2) % 3;
    if (event.code === 'KeyE') selectedAircraft = (selectedAircraft + 1) % 3;
    if (event.code === 'KeyF') startMission(null);
  });

  function drawDropZones(cam) {
    if (!run || run.mission.goalKind !== 'drops') return;
    run.mission.zones.forEach((zone, i) => {
      const done = i < run.objectiveIndex, next = i === run.objectiveIndex;
      const pts = [];
      for (let k = 0; k < 28; k++) {
        const a = (k / 28) * Math.PI * 2;
        pts.push(EMBER.projectPoint(cam, zone.x + Math.cos(a) * zone.r, 26, zone.z + Math.sin(a) * zone.r));
      }
      if (pts.some((p) => !p)) return;
      ctx.beginPath();
      pts.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = done ? 'rgba(90,220,140,.30)' : next ? 'rgba(255,210,62,.34)' : 'rgba(255,210,62,.14)';
      ctx.fill();
      ctx.strokeStyle = done ? '#5adc8c' : '#ffd23e'; ctx.lineWidth = 3; ctx.stroke();
      const centre = EMBER.projectPoint(cam, zone.x, 90, zone.z);
      if (centre && (next || done)) {
        ctx.fillStyle = '#fff3c4'; ctx.textAlign = 'center';
        ctx.font = 'bold 20px Georgia, serif';
        ctx.fillText(`${done ? '✓' : '✉'} ${zone.label}`, centre.x, centre.y);
        const beamTop = EMBER.projectPoint(cam, zone.x, 420, zone.z);
        if (beamTop && next) {
          ctx.strokeStyle = 'rgba(255,220,120,.5)'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(centre.x, centre.y); ctx.lineTo(beamTop.x, beamTop.y); ctx.stroke();
        }
      }
    });
  }

  function drawRescueRaft(cam, timeSec) {
    if (!run || run.mission.goalKind !== 'rescue') return;
    const bobY = 8 + Math.sin(timeSec * 1.9) * 3;
    const raft = EMBER.projectPoint(cam, 190, bobY, -1020);
    if (!raft) return;
    const s = Math.max(16, Math.min(128, 60 * raft.scale));   /* v5: raft reads big */
    /* white water breaking around the raft */
    ctx.strokeStyle = 'rgba(235,248,255,.85)'; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const ringR = s * (1.25 + i * 0.5) + Math.sin(timeSec * 2.4 + i * 1.4) * s * 0.08;
      ctx.lineWidth = Math.max(2, s * 0.09);
      ctx.beginPath();
      ctx.ellipse(raft.x, raft.y + s * 0.16, ringR, ringR * 0.30, 0, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
    }
    /* orange inflatable raft with white canopy stripes */
    ctx.fillStyle = '#e8762c';
    ctx.beginPath(); ctx.ellipse(raft.x, raft.y, s, s * 0.36, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = Math.max(2, s * 0.10);
    ctx.beginPath(); ctx.ellipse(raft.x, raft.y, s * 0.82, s * 0.27, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#c6531d';
    ctx.beginPath(); ctx.ellipse(raft.x, raft.y - s * 0.10, s * 0.58, s * 0.20, 0, 0, 6.29); ctx.fill();
    /* survivor sitting up in a yellow jacket, waving both arms */
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.ellipse(raft.x, raft.y - s * 0.30, s * 0.19, s * 0.24, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8b48c';
    ctx.beginPath(); ctx.arc(raft.x, raft.y - s * 0.62, s * 0.145, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(raft.x, raft.y - s * 0.68, s * 0.145, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = Math.max(3, s * 0.10); ctx.lineCap = 'round';
    const wave = Math.sin(timeSec * 7) * s * 0.13;
    ctx.beginPath();
    ctx.moveTo(raft.x - s * 0.12, raft.y - s * 0.40);
    ctx.lineTo(raft.x - s * 0.48, raft.y - s * 0.86 + wave);
    ctx.moveTo(raft.x + s * 0.12, raft.y - s * 0.40);
    ctx.lineTo(raft.x + s * 0.48, raft.y - s * 0.86 - wave);
    ctx.stroke();
    /* distress flare in her raised hand: bright core, contained glow,
       smoke trail bending downwind */
    const flareX = raft.x + s * 0.50, flareY = raft.y - s * 1.55;
    ctx.strokeStyle = 'rgba(240,230,230,.5)'; ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.beginPath(); ctx.moveTo(flareX, flareY);
    ctx.quadraticCurveTo(flareX + s * 0.8, flareY - s * 0.55, flareX + s * 1.9, flareY - s * 0.42);
    ctx.stroke();
    const flare = ctx.createRadialGradient(flareX, flareY, 0, flareX, flareY, s * 1.65);
    flare.addColorStop(0, 'rgba(255,130,70,.9)');
    flare.addColorStop(0.35, 'rgba(255,85,50,.42)');
    flare.addColorStop(1, 'rgba(255,85,50,0)');
    ctx.fillStyle = flare;
    ctx.beginPath(); ctx.arc(flareX, flareY, s * 1.65, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(flareX, flareY, Math.max(3, s * 0.11), 0, 6.29); ctx.fill();
  }

  function drawStormRain(timeSec) {
    if (mood !== 'storm') return;
    /* slanting rain, two depths so the squall has volume */
    [[150, 'rgba(200,220,255,.34)', 2, 30], [90, 'rgba(225,238,255,.6)', 2.8, 46]].forEach(([count, colour, width, len]) => {
      ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round';
      const rand = EMBER.makeSeededRandom(Math.floor(timeSec * 14) + count);
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const x = rand() * 1380 - 50, y = rand() * 720;
        ctx.moveTo(x, y); ctx.lineTo(x - len * 0.38, y + len);
      }
      ctx.stroke();
    });
    /* lightning: a branched bolt and a brief sky flash, twice a cycle */
    const cycle = (timeSec * 0.8) % 1;
    const flashing = cycle < 0.055 || (cycle > 0.11 && cycle < 0.15);
    if (flashing) {
      ctx.fillStyle = 'rgba(230,240,255,.20)'; ctx.fillRect(0, 0, 1280, 720);
      const boltRand = EMBER.makeSeededRandom(Math.floor(timeSec * 0.8) * 31 + 7);
      let boltX = 860 + boltRand() * 320, boltY = 30;
      ctx.strokeStyle = 'rgba(255,252,220,.95)'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(190,210,255,.9)'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.moveTo(boltX, boltY);
      while (boltY < 330) {
        boltY += 42 + boltRand() * 40;
        boltX += (boltRand() - 0.62) * 64;
        ctx.lineTo(boltX, boltY);
      }
      ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(boltX + 30, 170); ctx.lineTo(boltX + 96, 240); ctx.lineTo(boltX + 82, 306);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }

  function renderFrame(timeSec) {
    /* v5 banking camera: roll/pitch trail the aircraft by a beat and
       the focal length kicks a few percent with speed and bank, so
       the world swings and breathes instead of sliding flat */
    const cam = {
      x: plane.x, y: plane.y, z: plane.z, heading: plane.heading,
      pitch: camLag.pitch, roll: camLag.roll,
      zoom: 1 + Math.min(0.09, plane.speedMps / 760 + Math.abs(plane.roll) * 0.055),
    };
    EMBER.drawSkyAndSea(ctx, cam, mood, timeSec);
    EMBER.drawClouds(ctx, cam, mood, timeSec);
    EMBER.drawArchipelago(ctx, cam, mood, timeSec);
    EMBER.drawSkyTraffic(ctx, cam, timeSec, traffic);
    drawDropZones(cam);
    drawRescueRaft(cam, timeSec);
    const objective = run ? EMBER.currentObjective(run) : null;
    if (run && run.mission.rings) {
      /* the next ring plus the three beyond it, so a course reads as a
         course — canyon gates especially must queue up in the distance */
      const lookAhead = run.mission.id === 'canyon-thread' ? 0 : 1;  /* canyon gates: one at a time */
      run.mission.rings.forEach((ring, i) => {
        if (i < run.objectiveIndex || i > run.objectiveIndex + lookAhead) return;
        EMBER.drawTargetRing(ctx, cam, { ...ring, label: ring.label || (i + 1) }, i === run.objectiveIndex, timeSec);
      });
    }
    if (run) run.parcelsDropped.forEach((parcel) => EMBER.drawFallingParcel(ctx, cam, parcel));
    /* v5 depth: foreground terrain/fog/waves/neon pier pass close
       under the wing, in front of the world, behind the aircraft */
    if (mode !== 'menu') EMBER.drawForegroundDepth(ctx, cam, mood, timeSec);
    drawStormRain(timeSec);
    if (mode !== 'menu') {
      EMBER.drawLensFlare(ctx, cam, mood);
      EMBER.drawAircraftShadowOnGround(ctx, cam, plane);
      const viewX = planeView && planeView.x != null ? planeView.x : 640;
      const viewY = planeView && planeView.y != null ? planeView.y : 462;
      if (run && run.mission.goalKind === 'rescue') {
        EMBER.drawSearchlightCone(ctx, cam, viewX, viewY - 30, { x: 190, y: 10, z: -1020 }, timeSec);
      }
      if (run && run.mission.goalKind === 'drops' && mood === 'night' && objective) {
        EMBER.drawSearchlightCone(ctx, cam, viewX, viewY - 30, objective, timeSec);
      }
      /* steerable searchlight (L + mouse): a second, pilot-aimed cone */
      if (searchlight.on) {
        EMBER.drawSearchlightCone(ctx, cam, viewX, viewY - 24,
          EMBER.searchlightGroundTarget(plane, searchlight.aimX), timeSec);
      }
      const ship = EMBER.aircraftByIndex(selectedAircraft);
      const halfSpan = ship.shape === 'seaplane' ? 338 : ship.shape === 'monoplane' ? 332 : 316;
      EMBER.drawVapourRibbons(ctx, plane, planeView, mood, timeSec, vapourIntensity, halfSpan);
      EMBER.drawChaseViewAircraft(ctx, plane, timeSec, planeView, ship);
      /* nearer than she is: wisps crossing the frame edges + speed air */
      EMBER.drawForegroundWisps(ctx, cam, mood, timeSec);
      EMBER.drawSpeedStreaks(ctx, plane, timeSec);
    }
    if (mode === 'flying' || mode === 'paused' || mode === 'ended') {
      EMBER.drawFlightHud(ctx, plane, run, objective, timeSec, currentWind);
      EMBER.drawInstrumentPanel(ctx, plane, run);
    }
    if (mode === 'paused') EMBER.drawEndScreen(ctx, 'PAUSED', ['The dusk waits for no one — except now.'], '#ffd98a');
    if (mode === 'ended') EMBER.drawEndScreen(ctx, endTitle, endLines, endAccent);
    if (mode === 'menu') EMBER.drawMissionMenu(ctx, progress, selectedCard, timeSec, selectedAircraft);
  }

  /* deterministic demo states for the four hand-in screenshots (?shot=1..4):
     the real game, posed mid-flight — never a composited image. v5 poses
     her in four unmistakably different worlds: canyon gold, fogged dawn
     final, storm rescue, neon night mail. She sits low and to one side
     so the gate, runway, raft or drop zone ahead reads whole. */
  function poseScreenshotState(number) {
    if (number === '1') {
      /* cover: canyon gold — banked biplane huge foreground left,
         strata cliffs shouldering past both wingtips, the golden
         canyon gate whole centre-frame, river of light below */
      selectedAircraft = 0;
      startMission(EMBER.MISSIONS[4]);   /* canyon-thread */
      mood = 'dusk';
      plane = EMBER.createAircraftState({ x: 1088, y: 242, z: -300, heading: 0.10, throttle: 0.74 });
      EMBER.applyAircraftStatsToPlane(plane, EMBER.aircraftByIndex(0));
      plane.pitch = 0.04; plane.roll = -0.30; plane.speedMps = 54; plane.fuel = 86;
      plane.verticalMps = 2.6; plane.propAngle = 0.7;
      planeView = { x: 292, y: 456, scale: 0.85 };
      run.score = 1250; run.elapsed = 38; run.combo = 3;
    } else if (number === '2') {
      /* fog approach: dawn final through layered fog banks, the
         sequenced flashers racing to the threshold, PAPI two-and-two,
         the approach village lit up east of the runway */
      selectedAircraft = 0;
      startMission(EMBER.MISSIONS[5]);   /* night-landing, flown at dawn */
      mood = 'dawn';
      run.objectiveIndex = 1; run.score = 400; run.elapsed = 72;
      plane = EMBER.createAircraftState({ x: -742, y: 163, z: -2260, heading: 0.14, throttle: 0.46 });
      EMBER.applyAircraftStatsToPlane(plane, EMBER.aircraftByIndex(0));
      plane.pitch = -0.04; plane.roll = 0.06; plane.speedMps = 38; plane.fuel = 64;
      plane.verticalMps = -3.2; plane.propAngle = 2.1;
      planeView = { x: 330, y: 460, scale: 0.80 };
    } else if (number === '3') {
      /* storm rescue: searchlight cone down to a big raft + survivor
         + flare, wave crests rolling under the wing, rain, lightning,
         vapour tearing off the Albatross wingtips */
      selectedAircraft = 2;
      startMission(EMBER.MISSIONS[3]);
      plane = EMBER.createAircraftState({ x: -40, y: 118, z: -1480, heading: 0.22, throttle: 0.78 });
      EMBER.applyAircraftStatsToPlane(plane, EMBER.aircraftByIndex(2));
      plane.pitch = -0.02; plane.roll = 0.26; plane.speedMps = 44; plane.fuel = 71;
      plane.verticalMps = 1.8; plane.propAngle = 4.0;
      planeView = { x: 330, y: 448, scale: 0.84 };
      run.score = 300; run.elapsed = 54;
      searchlight.aimX = 820;
    } else if (number === '4') {
      /* neon night mail: Kestrel over the harbour, parcel under
         parachute, steerable searchlight on the zone, the neon pier
         with readable signs and reflections foreground right */
      selectedAircraft = 1;
      startMission(EMBER.MISSIONS[7]);
      plane = EMBER.createAircraftState({ x: 210, y: 335, z: -1880, heading: 0.40, throttle: 0.62 });
      EMBER.applyAircraftStatsToPlane(plane, EMBER.aircraftByIndex(1));
      plane.pitch = 0.03; plane.roll = -0.22; plane.speedMps = 57; plane.fuel = 78;
      plane.verticalMps = 1.2; plane.propAngle = 1.3;
      planeView = { x: 332, y: 448, scale: 0.86 };
      run.score = 900; run.elapsed = 64; run.combo = 2;
      run.parcelsLeft = 5;
      run.parcelsDropped.push({
        x: 545, y: 292, z: -1480, vx: 20, vy: -6, vz: 40, spin: 1.2, settled: false,
      });
      searchlight.aimX = 760;
    }
    /* settle the v5 systems at their posed steady state */
    camLag.roll = plane.roll; camLag.pitch = plane.pitch;
    vapourIntensity = EMBER.vapourTargetIntensity(plane, mood);
    currentWind = EMBER.sampleWindAt(windField, plane, 12.5);
  }
  if (shotNumber) poseScreenshotState(shotNumber);

  let previousStamp = performance.now();
  function animationLoop(stamp) {
    const dt = Math.min(0.05, (stamp - previousStamp) / 1000);
    previousStamp = stamp;
    if (!shotNumber) elapsedClock += dt;
    const timeSec = shotNumber ? 12.5 : elapsedClock;
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toast.classList.remove('show');
    }
    if (!shotNumber && mode === 'menu') {
      plane.heading += dt * 0.045;
      plane.roll = Math.sin(elapsedClock * 0.4) * 0.14;
      plane.x += Math.sin(plane.heading) * 30 * dt;
      plane.z += Math.cos(plane.heading) * 30 * dt;
    }
    if (!shotNumber && mode === 'flying') {
      const controls = input.readFlightControls();
      currentWind = EMBER.sampleWindAt(windField, plane, elapsedClock);
      EMBER.stepFlightPhysics(plane, controls, dt, currentWind);
      stepMission(dt);
      if (mode === 'flying') handleGroundContact(EMBER.checkGroundContact(plane));
      sound.updateEngine(plane.throttle, plane.speedMps, plane.stalled, dt);
      const aim = input.mouseAim();
      if (aim.active) searchlight.aimX = aim.x;
    }
    /* v5 systems ease toward flight state every frame: the banking
       camera trails attitude, vapour grows/fades with load + humidity */
    if (!shotNumber) {
      const camEase = 1 - Math.exp(-dt * 5.2);
      camLag.roll += (plane.roll - camLag.roll) * camEase;
      camLag.pitch += (plane.pitch - camLag.pitch) * camEase;
      const vapourEase = 1 - Math.exp(-dt * 2.6);
      vapourIntensity += (EMBER.vapourTargetIntensity(plane, mood) - vapourIntensity) * vapourEase;
    }
    renderFrame(timeSec);
    requestAnimationFrame(animationLoop);
  }
  requestAnimationFrame(animationLoop);
})();

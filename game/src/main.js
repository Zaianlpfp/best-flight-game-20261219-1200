'use strict';
/* main.js — EMBERWING: THE LONG DUSK (v1). Game state, mission flow, parcel
   drops, storm rain, landing verdicts and the render loop that layers sky,
   archipelago, rings, the biplane and her lit cockpit into one frame.
   Six missions, free flight, graded landings, synthesized sound. */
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
  let endTitle = '', endLines = [], endAccent = '#ffd23e';
  let lastObjectiveSide = 0;
  let elapsedClock = 0;
  let toastTimer = 0;

  function showToast(text) {
    if (shotNumber) return;
    toast.textContent = text;
    toast.classList.add('show');
    toastTimer = 2.6;
  }

  function startMission(mission) {
    run = mission ? EMBER.createMissionRun(mission) : null;
    mood = mission ? mission.mood : 'dusk';
    plane = EMBER.createAircraftState(mission ? mission.spawn
      : { x: -300, y: 360, z: -2100, heading: 0.15, throttle: 0.64 });
    lastObjectiveSide = 0;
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
      progress.unlocked = Math.max(progress.unlocked, Math.min(6, run.mission.number + 1));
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
      parcel.vx += (run.mission.weather.crosswind || 0) * dt * 0.6;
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
        for (let i = 0; i < 7; i++) {
          const x = 86 + (i % 4) * 282, y = 168 + Math.floor(i / 4) * 196;
          if (point.x > x && point.x < x + 258 && point.y > y && point.y < y + 172) {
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
    if (action === 'restart' && mode !== 'menu') startMission(run ? run.mission : null);
    if (action === 'menu') { mode = 'menu'; run = null; mood = 'dusk'; }
    if (action === 'confirm' && mode === 'ended') startMission(run ? run.mission : null);
  });

  function confirmSelection() {
    if (selectedCard >= EMBER.MISSIONS.length) { startMission(null); return; }
    const mission = EMBER.MISSIONS[selectedCard];
    if (mission.number > progress.unlocked) {
      showToast(`🔒 Finish mission ${mission.number - 1} to unlock ${mission.name}`);
      return;
    }
    startMission(mission);
  }

  window.addEventListener('keydown', (event) => {
    if (mode !== 'menu') return;
    if (event.code === 'ArrowRight') selectedCard = Math.min(6, selectedCard + 1);
    if (event.code === 'ArrowLeft') selectedCard = Math.max(0, selectedCard - 1);
    if (event.code === 'ArrowDown') selectedCard = Math.min(6, selectedCard + 4);
    if (event.code === 'ArrowUp') selectedCard = Math.max(0, selectedCard - 4);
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
      if (centre) {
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
    const raft = EMBER.projectPoint(cam, 330, 8, -1180);
    if (!raft) return;
    const s = Math.max(8, 42 * raft.scale);
    ctx.fillStyle = '#e8762c';
    ctx.beginPath(); ctx.ellipse(raft.x, raft.y, s, s * 0.34, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(raft.x, raft.y - s * 0.55, s * 0.30, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = Math.max(2, s * 0.14); ctx.lineCap = 'round';
    const wave = Math.sin(timeSec * 6) * s * 0.3;
    ctx.beginPath(); ctx.moveTo(raft.x, raft.y - s * 0.35);
    ctx.lineTo(raft.x + s * 0.7, raft.y - s * 1.15 + wave); ctx.stroke();
    const flare = ctx.createRadialGradient(raft.x, raft.y - s * 2.2, 0, raft.x, raft.y - s * 2.2, s * 2.4);
    flare.addColorStop(0, 'rgba(255,90,60,.9)'); flare.addColorStop(1, 'rgba(255,90,60,0)');
    ctx.fillStyle = flare;
    ctx.beginPath(); ctx.arc(raft.x, raft.y - s * 2.2, s * 2.4, 0, 6.29); ctx.fill();
  }

  function drawStormRain(timeSec) {
    if (mood !== 'storm') return;
    ctx.strokeStyle = 'rgba(200,220,255,.45)'; ctx.lineWidth = 2;
    const rand = EMBER.makeSeededRandom(Math.floor(timeSec * 14));
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = rand() * 1340 - 30, y = rand() * 720;
      ctx.moveTo(x, y); ctx.lineTo(x - 13, y + 34);
    }
    ctx.stroke();
    if (Math.sin(timeSec * 0.9) > 0.985) { ctx.fillStyle = 'rgba(230,240,255,.35)'; ctx.fillRect(0, 0, 1280, 720); }
  }

  function renderFrame(timeSec) {
    const cam = { x: plane.x, y: plane.y, z: plane.z, heading: plane.heading, pitch: plane.pitch, roll: plane.roll };
    EMBER.drawSkyAndSea(ctx, cam, mood, timeSec);
    EMBER.drawClouds(ctx, cam, mood, timeSec);
    EMBER.drawArchipelago(ctx, cam, mood, timeSec);
    drawDropZones(cam);
    drawRescueRaft(cam, timeSec);
    const objective = run ? EMBER.currentObjective(run) : null;
    if (run && run.mission.rings) {
      run.mission.rings.forEach((ring, i) => {
        if (i < run.objectiveIndex || i > run.objectiveIndex + 1) return;
        EMBER.drawTargetRing(ctx, cam, { ...ring, label: ring.label || (i + 1) }, i === run.objectiveIndex, timeSec);
      });
    }
    if (run) run.parcelsDropped.forEach((parcel) => EMBER.drawFallingParcel(ctx, cam, parcel));
    drawStormRain(timeSec);
    if (mode !== 'menu') EMBER.drawEmberwingBiplane(ctx, plane, timeSec);
    if (mode === 'flying' || mode === 'paused' || mode === 'ended') {
      EMBER.drawFlightHud(ctx, plane, run, objective, timeSec);
      EMBER.drawInstrumentPanel(ctx, plane, run);
    }
    if (mode === 'paused') EMBER.drawEndScreen(ctx, 'PAUSED', ['The dusk waits for no one — except now.'], '#ffd98a');
    if (mode === 'ended') EMBER.drawEndScreen(ctx, endTitle, endLines, endAccent);
    if (mode === 'menu') EMBER.drawMissionMenu(ctx, progress, selectedCard, timeSec);
  }

  /* deterministic demo states for the four hand-in screenshots (?shot=1..4):
     the real game, posed mid-flight — never a composited image. */
  function poseScreenshotState(number) {
    if (number === '1') {
      startMission(EMBER.MISSIONS[0]);
      plane = EMBER.createAircraftState({ x: -150, y: 272, z: -1850, heading: 0.06, throttle: 0.72 });
      plane.pitch = 0.08; plane.roll = -0.16; plane.speedMps = 52; plane.fuel = 86;
      run.score = 750; run.elapsed = 38;
    } else if (number === '2') {
      startMission(EMBER.MISSIONS[5]);
      mood = 'dusk';
      run.objectiveIndex = 1; run.score = 400; run.elapsed = 72;
      plane = EMBER.createAircraftState({ x: -845, y: 215, z: -2320, heading: 0.16, throttle: 0.46 });
      plane.pitch = -0.04; plane.roll = 0.05; plane.speedMps = 38; plane.fuel = 64;
    } else if (number === '3') {
      startMission(EMBER.MISSIONS[3]);
      plane = EMBER.createAircraftState({ x: -60, y: 215, z: -1500, heading: 0.62, throttle: 0.78 });
      plane.pitch = 0.02; plane.roll = 0.24; plane.speedMps = 49; plane.fuel = 71;
      run.score = 300; run.elapsed = 54;
    } else if (number === '4') {
      mode = 'menu'; run = null; mood = 'dusk'; selectedCard = 0;
      progress.unlocked = 6;
      progress.stars = { 'ring-run': 3, 'mail-drop': 2, 'volcano-survey': 3, 'storm-rescue': 2 };
      plane = EMBER.createAircraftState({ x: 0, y: 360, z: -1900, heading: 0.1, throttle: 0.66 });
    }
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
      const weather = run ? run.mission.weather : { gust: 0.22, crosswind: 0 };
      EMBER.stepFlightPhysics(plane, controls, dt, weather);
      stepMission(dt);
      if (mode === 'flying') handleGroundContact(EMBER.checkGroundContact(plane));
      sound.updateEngine(plane.throttle, plane.speedMps, plane.stalled, dt);
    }
    renderFrame(timeSec);
    requestAnimationFrame(animationLoop);
  }
  requestAnimationFrame(animationLoop);
})();

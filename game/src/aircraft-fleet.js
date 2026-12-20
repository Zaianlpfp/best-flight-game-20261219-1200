'use strict';
/* aircraft-fleet.js — three flyable aircraft, not three paint jobs.
   The mail biplane is balanced, the Kestrel monoplane is fast and
   twitchy on a small tank, the Albatross seaplane is slow, steady and
   carries fuel for the long way home. Stats feed the physics, the
   menu stat bars and the chase-view renderer. */
window.EMBER = window.EMBER || {};

EMBER.AIRCRAFT_FLEET = [
  {
    id: 'ember-1', name: 'EMBER-1', role: 'Mail biplane · balanced',
    shape: 'biplane', speed: 3, agility: 3, fuel: 3,
    topSpeedMps: 86, thrust: 1.0, turn: 1.0, fuelBurn: 1.0, stallKt: 52,
    palette: { body: '#c9743a', bodyDark: '#7c3a22', bodyLight: '#f0b06a',
      wing: '#b45a2e', wingDark: '#8a3f20', accent: '#d94f3d', cream: '#f6e3bc' },
  },
  {
    id: 'kestrel', name: 'KESTREL', role: 'Racer monoplane · fast, thirsty',
    shape: 'monoplane', speed: 5, agility: 5, fuel: 2,
    topSpeedMps: 104, thrust: 1.35, turn: 1.45, fuelBurn: 1.55, stallKt: 60,
    palette: { body: '#1f7a7d', bodyDark: '#0f4a52', bodyLight: '#4fc4b8',
      wing: '#176a72', wingDark: '#0d454e', accent: '#e84a3c', cream: '#fff3d6' },
  },
  {
    id: 'albatross', name: 'ALBATROSS', role: 'Seaplane · slow, huge tank',
    shape: 'seaplane', speed: 2, agility: 2, fuel: 5,
    topSpeedMps: 72, thrust: 0.82, turn: 0.78, fuelBurn: 0.55, stallKt: 46,
    palette: { body: '#e8dcc0', bodyDark: '#9a8a68', bodyLight: '#fff8e2',
      wing: '#2e5f8a', wingDark: '#1d4066', accent: '#e8762c', cream: '#ffffff' },
  },
];

EMBER.aircraftByIndex = function aircraftByIndex(index) {
  const fleet = EMBER.AIRCRAFT_FLEET;
  return fleet[((index % fleet.length) + fleet.length) % fleet.length];
};

/* Bolt the chosen aircraft's character onto a fresh flight state:
   top speed, thrust, turn rate, fuel burn and stall speed all move. */
EMBER.applyAircraftStatsToPlane = function applyAircraftStatsToPlane(plane, aircraft) {
  plane.aircraft = aircraft;
  plane.stats = {
    topSpeedMps: aircraft.topSpeedMps, thrust: aircraft.thrust,
    turn: aircraft.turn, fuelBurn: aircraft.fuelBurn, stallKt: aircraft.stallKt,
  };
  return plane;
};

/* Five-notch stat bars for the hangar cards: SPEED / AGILITY / FUEL. */
EMBER.drawAircraftStatBars = function drawAircraftStatBars(ctx, x, y, aircraft, width) {
  const rows = [['SPD', aircraft.speed], ['AGI', aircraft.agility], ['FUEL', aircraft.fuel]];
  rows.forEach(([label, value], i) => {
    const rowY = y + i * 17;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,227,174,.85)';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText(label, x, rowY + 9);
    for (let notch = 0; notch < 5; notch++) {
      ctx.fillStyle = notch < value ? '#ffd23e' : 'rgba(255,243,214,.18)';
      ctx.fillRect(x + 42 + notch * ((width - 42) / 5), rowY, (width - 42) / 5 - 4, 9);
    }
  });
};

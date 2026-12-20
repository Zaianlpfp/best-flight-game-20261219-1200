'use strict';
/* input-controls.js — keyboard throttle/pitch/roll plus gentle mouse steer.
   Keys are read as held state each frame; taps (pause, drop, mute) fire once. */
window.EMBER = window.EMBER || {};

EMBER.createInputControls = function createInputControls(canvas, onTapAction) {
  const held = new Set();
  const mouse = { x: 0, y: 0, active: false };
  const tapKeys = {
    Space: 'action', KeyP: 'pause', KeyR: 'restart', KeyM: 'mute',
    Enter: 'confirm', Escape: 'menu', KeyC: 'camera', KeyL: 'searchlight',
  };
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat && tapKeys[event.code]) onTapAction(tapKeys[event.code]);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    mouse.active = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.active = false; });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    onTapAction('click', {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    });
  });

  return {
    readFlightControls() {
      let throttleDelta = 0, pitchInput = 0, rollInput = 0;
      if (held.has('KeyW') || held.has('ShiftLeft') || held.has('ShiftRight')) throttleDelta += 1;
      if (held.has('KeyS') || held.has('ControlLeft') || held.has('ControlRight')) throttleDelta -= 1;
      if (held.has('ArrowUp')) pitchInput -= 1;
      if (held.has('ArrowDown')) pitchInput += 1;
      if (held.has('ArrowLeft') || held.has('KeyA')) rollInput -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) rollInput += 1;
      if (mouse.active && !rollInput && !pitchInput) {
        if (Math.abs(mouse.x) > 0.16) rollInput = Math.max(-1, Math.min(1, mouse.x * 1.15));
        if (Math.abs(mouse.y) > 0.20) pitchInput = Math.max(-1, Math.min(1, -mouse.y * 0.8));
      }
      return { throttleDelta, pitchInput, rollInput };
    },
    isHeld(code) { return held.has(code); },
    /* mouse position in canvas pixels, for aiming the searchlight */
    mouseAim() {
      return { x: (mouse.x + 1) / 2 * 1280, y: (mouse.y + 1) / 2 * 720, active: mouse.active };
    },
  };
};

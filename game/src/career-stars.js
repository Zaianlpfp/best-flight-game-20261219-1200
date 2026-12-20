'use strict';
/* career-stars.js — the long game across all twelve sorties: stars
   banked per mission, combo multipliers for clean streaks, and the
   pilot rank the archipelago calls you by. */
window.EMBER = window.EMBER || {};

EMBER.totalCareerStars = function totalCareerStars(progress) {
  return Object.values(progress.stars || {}).reduce((sum, n) => sum + n, 0);
};

EMBER.pilotRankTitleForStars = function pilotRankTitleForStars(totalStars) {
  if (totalStars >= 30) return 'LEGEND OF THE LONG DUSK';
  if (totalStars >= 21) return 'ARCHIPELAGO ACE';
  if (totalStars >= 13) return 'MAIL CAPTAIN';
  if (totalStars >= 6) return 'DUSK COURIER';
  if (totalStars >= 1) return 'ROOKIE POSTIE';
  return 'UNRANKED PILOT';
};

/* Clean objectives in a row pay more: the combo is the reason to fly
   the tight line instead of the safe one. */
EMBER.comboMultiplierForStreak = function comboMultiplierForStreak(combo) {
  if (combo >= 6) return 3;
  if (combo >= 4) return 2;
  if (combo >= 2) return 1.5;
  return 1;
};

EMBER.careerSummaryLine = function careerSummaryLine(progress) {
  const stars = EMBER.totalCareerStars(progress);
  return `${EMBER.pilotRankTitleForStars(stars)} · ★ ${stars}/36 · 12 sorties · 3 aircraft`;
};

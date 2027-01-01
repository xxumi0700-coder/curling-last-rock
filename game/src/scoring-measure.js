// scoring-measure.js — measurement to the button decides every end.
import { SHEET } from './physics-collision.js';

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
}

export function stonesInHouse(stones) {
  return stones.filter((s) => !s.removed
    && distanceToButton(s) <= SHEET.houseRadius + SHEET.stoneRadius);
}

// Closest stone in the house is shot rock; its team scores one point for
// every stone closer than the opponent's best. No stones in = blank end.
export function measureShotRock(stones) {
  const inHouse = stonesInHouse(stones)
    .map((stone) => ({ stone, distance: distanceToButton(stone) }))
    .sort((a, b) => a.distance - b.distance);
  if (inHouse.length === 0) {
    return { scoringTeam: null, points: 0, shotRock: null, ranked: [], blank: true };
  }
  const winner = inHouse[0].stone.team;
  const opponentBest = inHouse.find((entry) => entry.stone.team !== winner);
  const limit = opponentBest ? opponentBest.distance : Infinity;
  const points = inHouse.filter((e) => e.stone.team === winner && e.distance < limit).length;
  return { scoringTeam: winner, points, shotRock: inHouse[0], ranked: inHouse, blank: false };
}

// Hammer (last rock) passes to the team that did not score; a blank end
// keeps the hammer where it is.
export function nextHammerTeam(currentHammer, scoringTeam) {
  if (!scoringTeam) return currentHammer;
  return scoringTeam === 'red' ? 'yellow' : 'red';
}

export function formatScoreboard(endScores, totalEnds) {
  const rows = { red: [], yellow: [] };
  for (let end = 0; end < totalEnds; end++) {
    const score = endScores[end];
    rows.red.push(score ? score.red : '·');
    rows.yellow.push(score ? score.yellow : '·');
  }
  return rows;
}

export function matchWinner(totals) {
  if (totals.red === totals.yellow) return null;
  return totals.red > totals.yellow ? 'red' : 'yellow';
}

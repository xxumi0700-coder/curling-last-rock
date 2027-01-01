// ai-skip.js — the Yellow skip reads the house and calls a real shot:
// takeout on shot rock, freeze on a buried counter, guard a lead, else draw.
import { SHEET, weightForDistance } from './physics-collision.js';
import { measureShotRock, distanceToButton } from './scoring-measure.js';

function aimAngle(fromX, fromY, toX, toY) { return Math.atan2(toY - fromY, toX - fromX); }

// stones: live stones; stonesLeft: Yellow stones remaining incl. this one.
export function chooseAiShot(stones, stonesLeft, rng = Math.random) {
  const live = stones.filter((s) => !s.removed);
  const measured = measureShotRock(live);
  const hack = { x: SHEET.hackX, y: SHEET.centerY };
  const jitter = () => (rng() - 0.5) * 0.011;         // small human error
  const weightJitter = () => Math.round((rng() - 0.5) * 4);
  const call = (kind, targetX, targetY, weight, note) => ({
    kind, targetX, targetY, note,
    angle: aimAngle(hack.x, hack.y, targetX, targetY) + jitter(),
    weight: Math.min(100, Math.max(20, weight + weightJitter())),
    spin: targetY <= SHEET.centerY ? 1 : -1,
  });

  const shot = measured.shotRock;
  // Red holds shot rock: remove it, unless it is buried behind a guard
  // stone sitting on the direct line — then freeze onto it instead.
  if (shot && shot.stone.team === 'red') {
    const target = shot.stone;
    const guardBlocking = live.some((s) => s !== target && s.team === 'red'
      && s.x > SHEET.hogFarX && s.x < target.x - 60
      && Math.abs(s.y - (hack.y + (target.y - hack.y) * ((s.x - hack.x) / (target.x - hack.x)))) < 34);
    if (guardBlocking && distanceToButton(target) < 70) {
      return call('freeze', target.x - 8, target.y, weightForDistance(target.x - hack.x) + 3,
        'Yellow skip: freeze on the buried red counter.');
    }
    return call('takeout', target.x, target.y, 92,
      'Yellow skip: takeout on red shot rock!');
  }
  // Yellow already counting: protect it with a centre guard.
  if (shot && shot.stone.team === 'yellow' && stonesLeft > 1) {
    const guardX = SHEET.hogFarX + 92;
    return call('guard', guardX, SHEET.centerY + (shot.stone.y - SHEET.centerY) * 0.35,
      weightForDistance(guardX - hack.x), 'Yellow skip: guard in front of the house.');
  }
  // Empty house or last stone: draw to the button, favouring the open side.
  const openSide = live.some((s) => s.y < SHEET.centerY - 40) ? 26 : -26;
  return call('draw', SHEET.houseX - 6, SHEET.houseY + openSide,
    weightForDistance(SHEET.houseX - hack.x), 'Yellow skip: draw to the button.');
}

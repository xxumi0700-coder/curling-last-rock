// physics-collision.js — stone motion on ice: friction, curl, collisions.
// Pure functions, no DOM, so Node can unit-test the same code the game runs.

export const SHEET = {
  left: 46, right: 1234, top: 118, bottom: 652,
  centerY: 385, hackX: 150, hogFarX: 748, teeX: 1032,
  houseX: 1032, houseY: 385, houseRadius: 152,
  stoneRadius: 23,
};
export const ICE_FRICTION = 68;          // px/s^2 of plain sliding deceleration
export const CURL_ACCEL = 8;             // px/s^2 sideways at full curl
export const STOP_SPEED = 4;             // below this a stone is at rest
export const RESTITUTION = 0.93;         // stone-on-stone bounciness

export function createStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 1, moving: false,
           touchedStone: false, removed: false, trail: [] };
}

export function stoneSpeed(stone) { return Math.hypot(stone.vx, stone.vy); }

export function launchStone(stone, angleRad, speed, spin) {
  stone.vx = Math.cos(angleRad) * speed;
  stone.vy = Math.sin(angleRad) * speed;
  stone.spin = spin >= 0 ? 1 : -1;
  stone.moving = true;
  stone.touchedStone = false;
  stone.trail = [{ x: stone.x, y: stone.y }];
  return stone;
}

// Weight (20..100 on the meter) -> launch speed. Draw weight to the button
// lands near 48; takeout weight lives up at 85+.
export function speedForWeight(weight) { return 150 + weight * 4.1; }
export function weightForDistance(distancePx, friction = ICE_FRICTION) {
  const speed = Math.sqrt(2 * friction * Math.max(0, distancePx));
  return Math.round(Math.min(100, Math.max(20, (speed - 150) / 4.1)));
}

// One physics step for one stone. sweepFactor (0..1) is supplied by
// sweep-friction.js: sweeping lowers friction and straightens the curl.
export function stepStoneMotion(stone, dt, sweepFactor = 0) {
  if (!stone.moving) return stone;
  const speed = stoneSpeed(stone);
  if (speed <= STOP_SPEED) { stone.vx = 0; stone.vy = 0; stone.moving = false; return stone; }
  const ux = stone.vx / speed, uy = stone.vy / speed;
  // Curl grows as the stone slows: the late bend skips play for.
  const curlAmount = CURL_ACCEL * stone.spin * (1 - 0.72 * sweepFactor)
    * Math.min(1, 190 / (speed + 60));
  const friction = ICE_FRICTION * (1 - 0.13 * sweepFactor);
  stone.vx += (-ux * friction - uy * curlAmount) * dt;
  stone.vy += (-uy * friction + ux * curlAmount) * dt;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  const last = stone.trail[stone.trail.length - 1];
  if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 26) {
    stone.trail.push({ x: stone.x, y: stone.y });
    if (stone.trail.length > 40) stone.trail.shift();
  }
  if (stoneSpeed(stone) <= STOP_SPEED) { stone.vx = 0; stone.vy = 0; stone.moving = false; }
  return stone;
}

// Elastic equal-mass collision: exchange the normal velocity components,
// keep the tangential ones, separate any overlap. Returns true on impact.
export function resolveStoneCollision(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const minDist = SHEET.stoneRadius * 2;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq === 0) return false;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist, ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const aNormal = a.vx * nx + a.vy * ny;
  const bNormal = b.vx * nx + b.vy * ny;
  const impulse = (bNormal - aNormal) * RESTITUTION;
  if (impulse < 0) { // only when actually closing on each other
    a.vx += impulse * nx; a.vy += impulse * ny;
    b.vx -= impulse * nx; b.vy -= impulse * ny;
  }
  a.moving = stoneSpeed(a) > STOP_SPEED;
  b.moving = stoneSpeed(b) > STOP_SPEED;
  a.touchedStone = true; b.touchedStone = true;
  return true;
}

export function resolveAllCollisions(stones) {
  let impacts = 0;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      if (stones[i].removed || stones[j].removed) continue;
      if (resolveStoneCollision(stones[i], stones[j])) impacts++;
    }
  }
  return impacts;
}

export function isOutOfPlay(stone) {
  const r = SHEET.stoneRadius;
  return stone.x - r > SHEET.right || stone.y - r < SHEET.top - 6
    || stone.y + r > SHEET.bottom + 6 || stone.x + r < SHEET.left;
}

// A delivered stone that stops short of the far hog line without touching
// another stone is hogged and removed.
export function isHoggedStone(stone) {
  return !stone.moving && !stone.touchedStone && stone.x < SHEET.hogFarX;
}

export function anyStoneMoving(stones) {
  return stones.some((s) => !s.removed && s.moving);
}

// Advance the whole sheet; returns stones newly out of play this step.
export function stepSheetPhysics(stones, dt, sweepFactorFor) {
  const subSteps = 4, subDt = dt / subSteps;
  for (let k = 0; k < subSteps; k++) {
    for (const stone of stones) {
      if (stone.removed) continue;
      stepStoneMotion(stone, subDt, sweepFactorFor ? sweepFactorFor(stone) : 0);
    }
    resolveAllCollisions(stones);
  }
  const gone = [];
  for (const stone of stones) {
    if (!stone.removed && isOutOfPlay(stone)) { stone.removed = true; stone.moving = false; gone.push(stone); }
  }
  return gone;
}

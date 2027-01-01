// sweep-friction.js — sweeping warms the ice in front of a running stone:
// friction drops, the stone runs farther and holds its line (less curl).

export function createSweepState() {
  return { active: false, intensity: 0, brushPhase: 0, dragSweeping: false };
}

// Ease intensity in/out so the effect is visible but never a teleport.
export function updateSweepIntensity(state, wantSweep, dt) {
  const target = wantSweep ? 1 : 0;
  const rate = wantSweep ? 3.2 : 2.0;
  state.intensity += Math.sign(target - state.intensity)
    * Math.min(Math.abs(target - state.intensity), rate * dt);
  state.active = state.intensity > 0.04;
  if (state.active) state.brushPhase += dt * 14; // brush strokes per second-ish
  return state;
}

// Only the delivered stone of the throwing team can be swept, and only
// while it is still travelling toward the house.
export function sweepFactorForStone(state, stone, deliveredStone) {
  if (!state.active || stone !== deliveredStone || !stone.moving) return 0;
  return state.intensity;
}

export function describeSweepEffect(intensity) {
  if (intensity <= 0.04) return 'Ice is cold: full friction, full curl.';
  if (intensity < 0.6) return 'Sweeping: friction easing, line holding.';
  return 'Hard sweeping: stone running long and straight!';
}

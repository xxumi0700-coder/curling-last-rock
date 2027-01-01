// input-throw.js — mouse aim, weight meter, shot calls, throw and sweep.
import { SHEET, weightForDistance } from './physics-collision.js';
import { measureShotRock } from './scoring-measure.js';

export const SHOT_CALLS = ['draw', 'guard', 'takeout', 'freeze'];

// Where each call wants the stone, and at what weight. The player can still
// move the aim point and change the weight after calling the shot.
export function presetForShotCall(call, stones) {
  const hackX = SHEET.hackX;
  const measured = measureShotRock(stones.filter((s) => !s.removed));
  const enemyShot = measured.shotRock && measured.shotRock.stone.team === 'yellow'
    ? measured.shotRock.stone : null;
  if (call === 'guard') {
    const x = SHEET.hogFarX + 96;
    return { targetX: x, targetY: SHEET.centerY - 18,
             weight: weightForDistance(x - hackX),
             hint: 'Guard called: park it in front of the house.' };
  }
  if (call === 'takeout') {
    const target = enemyShot || { x: SHEET.houseX, y: SHEET.houseY };
    return { targetX: target.x, targetY: target.y, weight: 92,
             hint: enemyShot ? 'Takeout called: drive yellow shot rock out!'
                             : 'Takeout weight set: aim at a yellow stone.' };
  }
  if (call === 'freeze') {
    const target = enemyShot || { x: SHEET.houseX, y: SHEET.houseY };
    return { targetX: target.x - 10, targetY: target.y,
             weight: Math.min(100, weightForDistance(target.x - hackX) + 3),
             hint: 'Freeze called: stop touching their counter.' };
  }
  return { targetX: SHEET.houseX - 8, targetY: SHEET.houseY + 24,
           weight: weightForDistance(SHEET.houseX - hackX),
           hint: 'Draw called: slide it onto the button.' };
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

// handlers: onAim(point), onThrow(), onSweepChange(bool), onWeightDelta(n),
// onCall(call). Sweep is hold-S, hold the sweep button, or click-drag while
// the stone is running.
export function bindThrowInput(canvas, elements, handlers) {
  let dragging = false;
  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(canvas, event);
    if (dragging) handlers.onSweepChange(true);
    else handlers.onAim(point);
  });
  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    handlers.onAim(canvasPoint(canvas, event));
    handlers.onSweepChange(true);
  });
  const release = () => { dragging = false; handlers.onSweepChange(false); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);
  canvas.addEventListener('dblclick', () => handlers.onThrow());

  elements.throwBtn.addEventListener('click', () => handlers.onThrow());
  elements.newMatchBtn.addEventListener('click', () => handlers.onNewMatch());
  elements.weightRange.addEventListener('input', () => {
    handlers.onWeight(Number(elements.weightRange.value));
  });
  const sweepOn = (event) => { event.preventDefault(); handlers.onSweepChange(true); };
  const sweepOff = () => handlers.onSweepChange(false);
  elements.sweepBtn.addEventListener('pointerdown', sweepOn);
  elements.sweepBtn.addEventListener('pointerup', sweepOff);
  elements.sweepBtn.addEventListener('pointerleave', sweepOff);
  for (const call of SHOT_CALLS) {
    const button = elements.callButtons[call];
    if (button) button.addEventListener('click', () => handlers.onCall(call));
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') { event.preventDefault(); handlers.onThrow(); }
    else if (event.code === 'KeyS') handlers.onSweepChange(true);
    else if (event.code === 'ArrowUp' || event.code === 'ArrowRight') {
      event.preventDefault(); handlers.onWeightDelta(2);
    } else if (event.code === 'ArrowDown' || event.code === 'ArrowLeft') {
      event.preventDefault(); handlers.onWeightDelta(-2);
    } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(event.code)) {
      handlers.onCall(SHOT_CALLS[Number(event.code.slice(-1)) - 1]);
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'KeyS') handlers.onSweepChange(false);
  });
}

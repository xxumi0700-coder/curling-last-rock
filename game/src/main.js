// main.js — LAST ROCK: Championship Point. Four ends, eight stones a team,
// you skip Red against the Yellow AI skip, hammer to the last rock.
import {
  SHEET, createStone, launchStone, speedForWeight, stepSheetPhysics,
  anyStoneMoving, isHoggedStone,
} from './physics-collision.js';
import { createSweepState, updateSweepIntensity, sweepFactorForStone, describeSweepEffect }
  from './sweep-friction.js';
import { chooseAiShot } from './ai-skip.js';
import { measureShotRock, nextHammerTeam, matchWinner } from './scoring-measure.js';
import {
  drawHudBar, drawIceSheet, drawStone, drawStoneTrail, drawSweepersForStone,
  drawAimGuide, drawMomentBanner, drawMeasurement, drawScoreboardPanel, drawTrophy,
} from './render-sheet.js';
import { presetForShotCall, bindThrowInput } from './input-throw.js';

const TOTAL_ENDS = 4;
const STONES_PER_TEAM = 8;
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const elements = {
  throwBtn: document.getElementById('throwBtn'),
  sweepBtn: document.getElementById('sweepBtn'),
  newMatchBtn: document.getElementById('newMatchBtn'),
  weightRange: document.getElementById('weightRange'),
  weightValue: document.getElementById('weightValue'),
  statusLine: document.getElementById('statusLine'),
  callButtons: {
    draw: document.getElementById('callDraw'),
    guard: document.getElementById('callGuard'),
    takeout: document.getElementById('callTakeout'),
    freeze: document.getElementById('callFreeze'),
  },
};

const game = {
  stones: [], delivered: null, phase: 'aim', // aim | moving | endDone | matchDone
  end: 1, hammer: 'red', turn: 0, // turn 0..15 within the end
  totals: { red: 0, yellow: 0 }, endScores: [],
  call: 'draw', aimX: SHEET.houseX, aimY: SHEET.houseY, weight: 62,
  sweep: createSweepState(), wantSweep: false, banner: '', bannerTeam: 'red',
  message: '', aiTimer: 0, endTimer: 0, scene: null, lastTime: 0,
};

function throwingTeam() {
  const first = game.hammer === 'red' ? 'yellow' : 'red';
  return game.turn % 2 === 0 ? first : game.hammer;
}
function shotNumber() { return Math.min(STONES_PER_TEAM, Math.floor(game.turn / 2) + 1); }
function viewState(extra = {}) {
  return { end: game.end, totalEnds: TOTAL_ENDS, hammer: game.hammer,
           totals: game.totals, shot: shotNumber(), shotsPerEnd: STONES_PER_TEAM, ...extra };
}
function setMessage(text) {
  game.message = text;
  elements.statusLine.textContent = text;
}
function syncWeightUi() {
  elements.weightRange.value = String(game.weight);
  elements.weightValue.textContent = String(game.weight);
}
function syncCallUi() {
  for (const [call, button] of Object.entries(elements.callButtons)) {
    button.classList.toggle('isActive', call === game.call);
  }
}

function applyShotCall(call) {
  if (game.phase !== 'aim' || throwingTeam() !== 'red') return;
  game.call = call;
  const preset = presetForShotCall(call, game.stones);
  game.aimX = preset.targetX; game.aimY = preset.targetY; game.weight = preset.weight;
  syncWeightUi(); syncCallUi();
  setMessage(`${preset.hint} Aim with the mouse, weight ${game.weight}, SPACE to throw.`);
}

function startEnd() {
  game.stones = [];
  game.delivered = null;
  game.turn = 0;
  game.phase = 'aim';
  game.banner = '';
  beginTurn();
}

function beginTurn() {
  game.delivered = null;
  game.phase = 'aim';
  game.wantSweep = false;
  const team = throwingTeam();
  if (team === 'yellow') {
    setMessage(`End ${game.end}: Yellow skip is reading the house…`);
    game.aiTimer = 1.0;
  } else {
    applyShotCall(game.call);
    setMessage(`End ${game.end}, shot ${shotNumber()}/8 for Red. ${game.message}`);
  }
}

function throwStone(team, angle, weight, spin) {
  const stone = createStone(team, SHEET.hackX, SHEET.centerY);
  launchStone(stone, angle, speedForWeight(weight), spin);
  game.stones.push(stone);
  game.delivered = stone;
  game.phase = 'moving';
  game.banner = team === 'red' ? `${game.call.toUpperCase()} AWAY — SWEEP WITH S!`
                               : 'YELLOW STONE RUNNING…';
  game.bannerTeam = team;
}

function playerThrow() {
  if (game.scene || game.phase !== 'aim' || throwingTeam() !== 'red') return;
  const angle = Math.atan2(game.aimY - SHEET.centerY, game.aimX - SHEET.hackX);
  const spin = game.aimY <= SHEET.centerY ? 1 : -1; // curl back to centre
  throwStone('red', angle, game.weight, spin);
  setMessage('Stone running! Hold S or click-drag to sweep it long and straight.');
}

function aiThrow() {
  const stonesLeft = STONES_PER_TEAM - Math.floor(game.turn / 2);
  const choice = chooseAiShot(game.stones, stonesLeft);
  game.banner = choice.note.replace('Yellow skip: ', 'YELLOW: ').toUpperCase();
  throwStone('yellow', choice.angle, choice.weight, choice.spin);
  game.bannerTeam = 'yellow';
  setMessage(choice.note);
}

function finishDelivery() {
  const stone = game.delivered;
  if (stone && !stone.removed && isHoggedStone(stone)) {
    stone.removed = true;
    setMessage('Hogged! The stone stopped short of the hog line and is removed.');
  }
  game.delivered = null;
  game.wantSweep = false;
  game.turn += 1;
  if (game.turn >= STONES_PER_TEAM * 2) scoreEnd();
  else beginTurn();
}

function scoreEnd() {
  const measured = measureShotRock(game.stones);
  const score = { red: 0, yellow: 0 };
  if (measured.scoringTeam) {
    score[measured.scoringTeam] = measured.points;
    game.totals[measured.scoringTeam] += measured.points;
    game.banner = `${measured.scoringTeam.toUpperCase()} SCORES ${measured.points} IN END ${game.end}`;
    game.bannerTeam = measured.scoringTeam;
  } else {
    game.banner = `BLANK END ${game.end} — HAMMER STAYS`;
    game.bannerTeam = game.hammer;
  }
  game.endScores.push(score);
  game.hammer = nextHammerTeam(game.hammer, measured.scoringTeam);
  setMessage(game.banner + `. Match: RED ${game.totals.red}–${game.totals.yellow} YELLOW.`);
  if (game.end >= TOTAL_ENDS) {
    game.phase = 'matchDone';
  } else {
    game.phase = 'endDone';
    game.endTimer = 3.2;
  }
}

function resetMatch() {
  game.end = 1; game.hammer = 'red';
  game.totals = { red: 0, yellow: 0 };
  game.endScores = [];
  game.call = 'draw';
  startEnd();
}

function update(dt) {
  if (game.scene) return; // deterministic screenshot frame
  if (game.phase === 'aim' && throwingTeam() === 'yellow') {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0) aiThrow();
  }
  if (game.phase === 'endDone') {
    game.endTimer -= dt;
    if (game.endTimer <= 0) { game.end += 1; startEnd(); }
  }
  const aiSweeping = game.phase === 'moving' && game.delivered
    && game.delivered.team === 'yellow';
  updateSweepIntensity(game.sweep, game.wantSweep || aiSweeping, dt);
  elements.sweepBtn.classList.toggle('isSweeping', game.sweep.active);
  if (game.phase === 'moving') {
    stepSheetPhysics(game.stones, dt,
      (stone) => sweepFactorForStone(game.sweep, stone, game.delivered));
    if (game.sweep.active && game.delivered && game.delivered.team === 'red') {
      setMessage(describeSweepEffect(game.sweep.intensity));
    }
    if (!anyStoneMoving(game.stones)) finishDelivery();
  }
}

function render() {
  ctx.clearRect(0, 0, 1280, 720);
  drawHudBar(ctx, viewState());
  drawIceSheet(ctx);
  for (const stone of game.stones) if (!stone.removed) drawStoneTrail(ctx, stone);
  const measured = (game.phase === 'endDone' || game.phase === 'matchDone' || game.scene === 'hammer')
    ? measureShotRock(game.stones) : null;
  for (const stone of game.stones) {
    if (stone.removed) continue;
    drawStone(ctx, stone, Boolean(measured && measured.shotRock && measured.shotRock.stone === stone));
  }
  if (measured && game.scene !== 'scoreboard') drawMeasurement(ctx, measured.ranked);
  if (game.delivered && game.delivered.moving && game.sweep.active) {
    drawSweepersForStone(ctx, game.delivered, game.sweep.brushPhase);
  }
  if (!game.scene && game.phase === 'aim' && throwingTeam() === 'red') {
    drawStone(ctx, createStone('red', SHEET.hackX, SHEET.centerY), true);
    drawAimGuide(ctx, SHEET.hackX, SHEET.centerY, game.aimX, game.aimY, 'red');
  }
  if (game.phase === 'matchDone' || game.scene === 'scoreboard') {
    const winner = matchWinner(game.totals);
    drawScoreboardPanel(ctx, viewState({
      headline: winner ? `${winner.toUpperCase()} WINS THE TITLE!` : 'A TIED FINAL!',
      subline: winner === 'red' ? 'Last rock taken — championship point!'
        : 'Yellow takes it — press NEW MATCH.',
    }), game.endScores);
    drawTrophy(ctx, 742, 300, 1.15);
  }
  if (game.banner) {
    drawMomentBanner(ctx, game.banner, game.bannerTeam, game.scene ? 656 : 592);
  }
}

// ---- Deterministic screenshot scenes (?shot=cover|takeout|hammer|scoreboard)
function sceneStone(team, x, y, vx = 0, vy = 0) {
  const stone = createStone(team, x, y);
  stone.vx = vx; stone.vy = vy; stone.moving = vx !== 0 || vy !== 0;
  game.stones.push(stone);
  return stone;
}
function trailBehind(stone, fromX, bendY) {
  stone.trail = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    stone.trail.push({ x: fromX + (stone.x - fromX) * t,
                       y: SHEET.centerY + (stone.y - SHEET.centerY) * t + Math.sin(t * Math.PI) * bendY });
  }
}
function setupScene(name) {
  game.scene = name;
  game.end = 4; game.hammer = 'red'; game.turn = 15; // shot 8/8, last rock
  game.totals = { red: 4, yellow: 3 };
  game.sweep.intensity = 1; game.sweep.active = true; game.sweep.brushPhase = 2.2;
  document.body.classList.add('shotMode');
  if (name === 'cover') {
    sceneStone('yellow', 1052, 322); sceneStone('red', 1008, 348);
    sceneStone('yellow', 1102, 392); sceneStone('red', 1066, 424);
    sceneStone('yellow', 982, 438); sceneStone('red', 976, 318);
    sceneStone('yellow', 888, 478); sceneStone('red', 862, 282);
    game.delivered = sceneStone('red', 716, 400, 265, -12);
    trailBehind(game.delivered, SHEET.hackX, 26);
    game.banner = 'SWEEP! RED DRAWING TO THE BUTTON';
    game.bannerTeam = 'red';
  } else if (name === 'takeout') {
    game.turn = 13;
    sceneStone('red', 1012, 442); sceneStone('yellow', 1072, 434);
    sceneStone('red', 966, 334); sceneStone('yellow', 1114, 352);
    sceneStone('yellow', 884, 322);
    game.sweep.active = false; game.sweep.intensity = 0;
    game.delivered = sceneStone('red', 1002, 374, 300, -30);
    trailBehind(game.delivered, SHEET.hackX, -20);
    const ejected = sceneStone('yellow', 1150, 266, 390, -175);
    trailBehind(ejected, 1032, -8);
    game.banner = 'TAKEOUT! YELLOW DRIVEN OUT OF THE HOUSE';
    game.bannerTeam = 'red';
  } else if (name === 'hammer') {
    sceneStone('red', 1046, 372); sceneStone('yellow', 982, 432);
    sceneStone('red', 1098, 448); sceneStone('yellow', 1100, 326);
    sceneStone('red', 958, 348); sceneStone('yellow', 884, 458);
    sceneStone('red', 856, 312);
    game.delivered = null;
    game.banner = 'HAMMER LAST ROCK · RED HOLDS SHOT ROCK';
    game.bannerTeam = 'red';
  } else if (name === 'scoreboard') {
    game.totals = { red: 6, yellow: 3 };
    game.endScores = [
      { red: 1, yellow: 0 }, { red: 0, yellow: 2 },
      { red: 2, yellow: 0 }, { red: 3, yellow: 1 },
    ];
    sceneStone('red', 1046, 372); sceneStone('yellow', 998, 414);
    sceneStone('red', 1088, 430); sceneStone('yellow', 1096, 330);
    sceneStone('red', 962, 352); sceneStone('yellow', 884, 452);
    game.phase = 'matchDone';
    game.banner = '';
  }
}

bindThrowInput(canvas, elements, {
  onAim(point) {
    if (game.phase === 'aim' && throwingTeam() === 'red') {
      game.aimX = Math.max(SHEET.hackX + 40, Math.min(1230, point.x));
      game.aimY = Math.max(SHEET.top + 16, Math.min(SHEET.bottom - 16, point.y));
    }
  },
  onThrow: playerThrow,
  onSweepChange(active) { game.wantSweep = active && game.phase === 'moving'; },
  onWeight(value) { game.weight = value; syncWeightUi(); },
  onWeightDelta(delta) {
    game.weight = Math.min(100, Math.max(20, game.weight + delta));
    syncWeightUi();
  },
  onCall: applyShotCall,
  onNewMatch() { if (!game.scene) resetMatch(); },
});

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (['cover', 'takeout', 'hammer', 'scoreboard'].includes(shotParam)) setupScene(shotParam);
else resetMatch();
syncWeightUi(); syncCallUi();

function frame(now) {
  const dt = Math.min(0.033, game.lastTime ? (now - game.lastTime) / 1000 : 0.016);
  game.lastTime = now;
  update(dt);
  render();
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);

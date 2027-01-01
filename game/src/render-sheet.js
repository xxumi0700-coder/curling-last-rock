// render-sheet.js — one clean broadcast frame: full top-down sheet, house
// on the right, both teams' stones, sweepers with a visible brush trail,
// and a single large HUD line. No thick ribbons, no stacked callouts.
import { SHEET } from './physics-collision.js';

export const TEAM_COLORS = {
  red: { main: '#d7263d', dark: '#8f1224', light: '#ff8fa0', label: 'RED' },
  yellow: { main: '#f4b400', dark: '#9a7000', light: '#ffe08a', label: 'YELLOW' },
};
const FONT = '"Segoe UI", system-ui, Arial, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawHudBar(ctx, view) {
  ctx.fillStyle = '#0a2140';
  ctx.fillRect(0, 0, 1280, 92);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 92, 1280, 5);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('LAST ROCK', 34, 33);
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#9fc6ee';
  ctx.fillText('CHAMPIONSHIP POINT', 35, 64);
  // The one big line a shrunken cover must still read in one second.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 31px ${FONT}`;
  const hammer = TEAM_COLORS[view.hammer].label;
  ctx.fillText(
    `END ${view.end}/${view.totalEnds}  ·  HAMMER ${hammer}  ·  RED ${view.totals.red}–${view.totals.yellow} YELLOW  ·  SHOT ${view.shot}/${view.shotsPerEnd}`,
    1246, 47);
  ctx.textAlign = 'left';
}

export function drawIceSheet(ctx) {
  const { left, right, top, bottom, centerY } = SHEET;
  const ice = ctx.createLinearGradient(left, top, right, bottom);
  ice.addColorStop(0, '#e8f3fb');
  ice.addColorStop(0.55, '#d7e9f6');
  ice.addColorStop(1, '#c9e0f2');
  ctx.fillStyle = '#10283f';
  ctx.fillRect(0, 97, 1280, 623);
  ctx.fillStyle = ice;
  roundRect(ctx, left, top, right - left, bottom - top, 18);
  ctx.fill();
  ctx.save();
  roundRect(ctx, left, top, right - left, bottom - top, 18);
  ctx.clip();
  // Faint pebbled-ice lanes, kept subtle so stones stay the subject.
  ctx.strokeStyle = 'rgba(120,165,205,.16)';
  ctx.lineWidth = 10;
  for (let y = top + 34; y < bottom; y += 46) {
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
  }
  // Faint centre-ice logo, broadcast style, kept behind the play.
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.strokeStyle = '#2b6cb0';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(452, centerY, 96, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#2b6cb0';
  ctx.font = `900 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('LAST', 452, centerY - 14);
  ctx.fillText('ROCK', 452, centerY + 26);
  ctx.restore();
  // Centre line and tee line.
  ctx.strokeStyle = 'rgba(30,80,140,.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(left, centerY); ctx.lineTo(right, centerY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.teeX, top); ctx.lineTo(SHEET.teeX, bottom); ctx.stroke();
  // Hog lines.
  ctx.fillStyle = 'rgba(215,38,61,.75)';
  ctx.fillRect(300, top, 7, bottom - top);
  ctx.fillRect(SHEET.hogFarX, top, 7, bottom - top);
  ctx.fillStyle = '#37597c';
  ctx.font = `800 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.hogFarX + 3, top + 22);
  // Hack at the delivery end.
  ctx.fillStyle = '#22364e';
  roundRect(ctx, SHEET.hackX - 26, centerY - 30, 16, 60, 5); ctx.fill();
  ctx.fillStyle = '#37597c';
  ctx.fillText('HACK', SHEET.hackX - 18, centerY + 58);
  drawHouse(ctx);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, left, top, right - left, bottom - top, 18);
  ctx.stroke();
}

export function drawHouse(ctx) {
  const rings = [
    [SHEET.houseRadius, '#2b6cb0'],
    [104, '#ffffff'],
    [58, '#d7263d'],
    [20, '#ffffff'],
  ];
  for (const [radius, color] of rings) {
    ctx.beginPath();
    ctx.arc(SHEET.houseX, SHEET.houseY, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,45,75,.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(SHEET.houseX, SHEET.houseY, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#14263d';
  ctx.fill();
  ctx.fillStyle = '#37597c';
  ctx.font = `800 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('THE HOUSE', SHEET.houseX, SHEET.houseY + SHEET.houseRadius + 26);
}

// Thin dotted trail only — the old thick ribbon is gone for good.
export function drawStoneTrail(ctx, stone) {
  if (!stone.trail || stone.trail.length < 2) return;
  ctx.save();
  ctx.strokeStyle = TEAM_COLORS[stone.team].main;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.setLineDash([2, 11]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
  for (const point of stone.trail.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.lineTo(stone.x, stone.y);
  ctx.stroke();
  ctx.restore();
}

export function drawStone(ctx, stone, highlighted = false) {
  const r = SHEET.stoneRadius;
  const colors = TEAM_COLORS[stone.team];
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(stone.x + 4, stone.y + 7, r, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(25,55,90,.28)';
  ctx.fill();
  const body = ctx.createRadialGradient(stone.x - 8, stone.y - 9, 4, stone.x, stone.y, r);
  body.addColorStop(0, '#f4f7fa');
  body.addColorStop(0.65, '#b9c6d4');
  body.addColorStop(1, '#7e93a9');
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = highlighted ? 5 : 3;
  ctx.strokeStyle = highlighted ? '#ffd23f' : '#4a6076';
  ctx.stroke();
  // Team ring + handle: readable even at thumbnail size.
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r - 6, 0, Math.PI * 2);
  ctx.lineWidth = 7;
  ctx.strokeStyle = colors.main;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, 8, 0, Math.PI * 2);
  ctx.fillStyle = colors.dark;
  ctx.fill();
  ctx.strokeStyle = colors.light;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(stone.x - 10, stone.y);
  ctx.lineTo(stone.x + 10, stone.y);
  ctx.stroke();
  ctx.restore();
}

// One sweeper: head, torso, legs, and a broom working the ice ahead of the
// stone, with pale brush streaks trailing the broom head.
export function drawSweeper(ctx, x, y, facing, team, brushPhase, flip) {
  const colors = TEAM_COLORS[team];
  const sway = Math.sin(brushPhase) * 9;
  const broomX = x + Math.cos(facing) * 44 + Math.cos(facing + Math.PI / 2) * sway;
  const broomY = y + Math.sin(facing) * 44 + Math.sin(facing + Math.PI / 2) * sway;
  ctx.save();
  // Brush trail: short pale streaks on the ice behind the broom.
  ctx.strokeStyle = 'rgba(55,115,180,.95)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const back = 12 + i * 13;
    const side = (i - 1.5) * 7;
    ctx.globalAlpha = 0.75 - i * 0.16;
    ctx.beginPath();
    ctx.moveTo(broomX - Math.cos(facing) * back + Math.cos(facing + Math.PI / 2) * side,
               broomY - Math.sin(facing) * back + Math.sin(facing + Math.PI / 2) * side);
    ctx.lineTo(broomX - Math.cos(facing) * (back + 16) + Math.cos(facing + Math.PI / 2) * side,
               broomY - Math.sin(facing) * (back + 16) + Math.sin(facing + Math.PI / 2) * side);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Legs mid-stride.
  ctx.strokeStyle = '#22364e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x, y + 8); ctx.lineTo(x - 14 * flip, y + 30);
  ctx.moveTo(x, y + 8); ctx.lineTo(x + 16 * flip, y + 28);
  ctx.stroke();
  // Torso in team colours, leaning into the sweep.
  ctx.strokeStyle = colors.main;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(x, y + 10);
  ctx.lineTo(x + Math.cos(facing) * 16, y - 18);
  ctx.stroke();
  // Arms to the broom handle.
  ctx.strokeStyle = colors.dark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(facing) * 14, y - 12);
  ctx.lineTo(broomX, broomY);
  ctx.stroke();
  // Head.
  ctx.beginPath();
  ctx.arc(x + Math.cos(facing) * 18, y - 30, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c49b';
  ctx.fill();
  ctx.strokeStyle = colors.dark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Broom head on the ice.
  ctx.save();
  ctx.translate(broomX, broomY);
  ctx.rotate(facing + Math.PI / 2);
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, -17, -6, 34, 12, 5);
  ctx.fill();
  ctx.strokeStyle = '#8a6d00';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function drawSweepersForStone(ctx, stone, brushPhase) {
  if (!stone || !stone.moving) return;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const facing = Math.atan2(uy, ux);
  for (const side of [-1, 1]) {
    const x = stone.x + ux * 58 - uy * side * 46;
    const y = stone.y + uy * 58 + ux * side * 46;
    drawSweeper(ctx, x, y, facing, stone.team, brushPhase + side, side);
  }
}

export function drawAimGuide(ctx, fromX, fromY, targetX, targetY, team) {
  ctx.save();
  ctx.strokeStyle = TEAM_COLORS[team].main;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 3;
  ctx.setLineDash([3, 12]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(targetX, targetY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(targetX, targetY, 15, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(targetX - 22, targetY); ctx.lineTo(targetX + 22, targetY);
  ctx.moveTo(targetX, targetY - 22); ctx.lineTo(targetX, targetY + 22);
  ctx.stroke();
  ctx.restore();
}

// Single bottom-left pill for the moment's story; never stacked callouts.
export function drawMomentBanner(ctx, text, team = 'red', y = 656) {
  ctx.save();
  ctx.font = `900 30px ${FONT}`;
  const width = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(8,24,44,.92)';
  roundRect(ctx, 34, y, width, 50, 12);
  ctx.fill();
  ctx.fillStyle = TEAM_COLORS[team].main;
  roundRect(ctx, 34, y, 10, 50, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 58, y + 26);
  ctx.restore();
}

export function drawMeasurement(ctx, ranked) {
  ctx.save();
  ctx.font = `800 19px ${FONT}`;
  ctx.textAlign = 'center';
  for (const entry of ranked.slice(0, 3)) {
    const { stone, distance } = entry;
    ctx.strokeStyle = '#14263d';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(SHEET.houseX, SHEET.houseY);
    ctx.lineTo(stone.x, stone.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const label = `${Math.round(distance)}`;
    const mx = SHEET.houseX + (stone.x - SHEET.houseX) * 0.62;
    const my = SHEET.houseY + (stone.y - SHEET.houseY) * 0.62 - 22;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, mx - 24, my - 15, 48, 30, 8);
    ctx.fill();
    ctx.strokeStyle = '#14263d';
    ctx.stroke();
    ctx.fillStyle = '#14263d';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, mx, my + 1);
  }
  ctx.restore();
}

export function drawTrophy(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffd23f';
  ctx.strokeStyle = '#9a7000';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-42, -58); ctx.lineTo(42, -58); ctx.lineTo(36, 6);
  ctx.quadraticCurveTo(30, 38, 0, 42);
  ctx.quadraticCurveTo(-30, 38, -36, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-52, -34, 20, Math.PI * 0.4, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(52, -34, 20, Math.PI * 1.5, Math.PI * 0.6, true); ctx.stroke();
  ctx.fillRect(-9, 42, 18, 26);
  roundRect(ctx, -34, 68, 68, 14, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8f1224';
  ctx.font = `900 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, -16);
  ctx.restore();
}

export function drawScoreboardPanel(ctx, view, endScores) {
  const x = 86, y = 168, w = 560, h = 400;
  ctx.save();
  ctx.fillStyle = 'rgba(8,24,44,.95)';
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 40px ${FONT}`;
  ctx.fillText(view.headline, x + 34, y + 52);
  ctx.font = `700 20px ${FONT}`;
  ctx.fillStyle = '#9fc6ee';
  ctx.fillText('FINAL SCOREBOARD · PER END', x + 36, y + 92);
  const colX = [x + 215, x + 290, x + 365, x + 440, x + 512];
  ctx.font = `900 22px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ['1', '2', '3', '4', 'TOT'].forEach((label, i) => ctx.fillText(label, colX[i], y + 140));
  const rows = [
    ['red', 'RED', view.totals.red],
    ['yellow', 'YELLOW', view.totals.yellow],
  ];
  rows.forEach(([team, label, total], row) => {
    const ry = y + 196 + row * 66;
    ctx.fillStyle = TEAM_COLORS[team].main;
    ctx.beginPath(); ctx.arc(x + 52, ry, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 21px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 80, ry);
    ctx.textAlign = 'center';
    ctx.font = `900 30px ${FONT}`;
    for (let end = 0; end < 4; end++) {
      const score = endScores[end];
      ctx.fillText(score ? String(score[team]) : '·', colX[end], ry);
    }
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(String(total), colX[4], ry);
  });
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 21px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(view.subline, x + 34, y + h - 42);
  ctx.restore();
}

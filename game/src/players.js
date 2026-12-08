// The two teams: formations, the controlled player, stamina, and the
// simple AI — chase the ball, mark up, support the attack, and a
// goalkeeper who holds the line and dives at close shots.
import { PITCH, TEAMS, TUNING } from './constants.js';

const FORMATIONS = {
  // [role, x fraction of the pitch, y fraction] — red attacks right.
  red: [
    ['GK', 0.05, 0.50],
    ['DF', 0.28, 0.28],
    ['DF', 0.28, 0.72],
    ['FW', 0.55, 0.32],
    ['FW', 0.55, 0.68],
  ],
  blue: [
    ['GK', 0.95, 0.50],
    ['DF', 0.72, 0.28],
    ['DF', 0.72, 0.72],
    ['FW', 0.45, 0.32],
    ['FW', 0.45, 0.68],
  ],
};

export function createTeams() {
  const teams = {};
  for (const key of ['red', 'blue']) {
    const def = TEAMS[key];
    teams[key] = FORMATIONS[key].map(([role, fx, fy], i) => ({
      team: key,
      role,
      number: i + 1,
      x: PITCH.x + fx * PITCH.width,
      y: PITCH.y + fy * PITCH.height,
      homeX: PITCH.x + fx * PITCH.width,
      homeY: PITCH.y + fy * PITCH.height,
      vx: 0, vy: 0,
      stamina: 100,
      sprinting: false,
      controlled: false,
      dive: 0, // goalkeeper dive timer, seconds left
    }));
  }
  return teams;
}

export function resetPositions(teams, kickoffTeam) {
  for (const key of ['red', 'blue']) {
    for (const p of teams[key]) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.dive = 0;
    }
  }
  // The kickoff team's forwards take the centre spots.
  const takers = teams[kickoffTeam].filter((p) => p.role === 'FW');
  takers[0].x = PITCH.cx - 26;
  takers[0].y = PITCH.cy;
  takers[1].x = PITCH.cx + 26;
  takers[1].y = PITCH.cy;
}

export function nearestToBall(players, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best;
}

function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { player.vx = 0; player.vy = 0; return; }
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  player.vx = (dx / d) * s;
  player.vy = (dy / d) * s;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
}

function clampToPitch(player) {
  const r = TUNING.playerRadius;
  player.x = Math.max(PITCH.x + r, Math.min(PITCH.right - r, player.x));
  player.y = Math.max(PITCH.y + r, Math.min(PITCH.bottom - r, player.y));
}

function separatePlayers(all) {
  // Cheap pairwise push-apart so players never stack on one spot.
  for (let i = 0; i < all.length; i += 1) {
    for (let j = i + 1; j < all.length; j += 1) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = TUNING.playerRadius * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

// The human's player: WASD / arrows to run, Shift to sprint.
export function updateControlled(player, input, dt) {
  const ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(ix, iy) || 1;
  const wantSprint = input.sprint && player.stamina > 1 && (ix !== 0 || iy !== 0);
  player.sprinting = wantSprint;
  const speed = TUNING.runSpeed * (wantSprint ? TUNING.sprintMultiplier : 1);
  player.vx = (ix / len) * speed;
  player.vy = (iy / len) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (wantSprint) player.stamina = Math.max(0, player.stamina - TUNING.staminaDrain * dt);
  else player.stamina = Math.min(100, player.stamina + TUNING.staminaRegen * dt);
  clampToPitch(player);
}

// One AI brain for every non-controlled player.
export function updateAiPlayer(player, teams, ball, dt) {
  const team = TEAMS[player.team];
  const ownGoalX = team.attack === 1 ? PITCH.x : PITCH.right;
  const oppGoalX = team.attack === 1 ? PITCH.right : PITCH.x;
  const hasBall = ball.lastTouch && ball.lastTouch.team === player.team;
  const ballNear = Math.hypot(player.x - ball.x, player.y - ball.y);
  const teamMates = teams[player.team];
  const chaser = nearestToBall(teamMates.filter((p) => p.role !== 'GK'), ball);

  if (player.role === 'GK') {
    updateGoalkeeper(player, ball, ownGoalX, dt);
    return;
  }

  if (!hasBall) {
    if (player === chaser) {
      // Press: chase the ball carrier.
      moveToward(player, ball.x, ball.y, TUNING.aiSpeed * 1.06, dt);
    } else {
      // Mark: hold the lane between the ball and our goal.
      const tx = player.homeX * 0.55 + (ball.x * 0.25 + ownGoalX * 0.2);
      const ty = player.homeY * 0.6 + ball.y * 0.4;
      moveToward(player, tx, ty, TUNING.aiSpeed * 0.7, dt);
    }
  } else {
    // We have it: forwards make runs at goal, defenders offer a safe
    // outlet behind the ball.
    if (player.role === 'FW') {
      const tx = oppGoalX + (team.attack === 1 ? -120 : 120);
      const ty = PITCH.cy + (player.number === 4 ? -150 : 150);
      moveToward(player, tx, ty, TUNING.aiSpeed * 0.9, dt);
    } else {
      moveToward(player, player.homeX, player.homeY * 0.7 + ball.y * 0.3, TUNING.aiSpeed * 0.65, dt);
    }
  }
  // AI players recover stamina while they jog.
  player.stamina = Math.min(100, player.stamina + TUNING.staminaRegen * dt);
  clampToPitch(player);
  void ballNear;
}

function updateGoalkeeper(player, ball, ownGoalX, dt) {
  const lineX = ownGoalX + (ownGoalX === PITCH.x ? 26 : -26);
  const ballComing = Math.abs(ball.x - ownGoalX) < 260 && Math.abs(ball.vx) > 120;
  if (player.dive > 0) {
    player.dive -= dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    clampToPitch(player);
    return;
  }
  if (ballComing && Math.abs(ball.y - player.y) < 130) {
    // Dive at the shot: burst toward the ball's line.
    player.dive = 0.45;
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    player.vx = (dx / d) * 420;
    player.vy = (dy / d) * 420;
    return;
  }
  // Hold the line, tracking the ball's height.
  const ty = PITCH.cy + (ball.y - PITCH.cy) * 0.45;
  moveToward(player, lineX, ty, TUNING.aiSpeed * 0.85, dt);
}

export function updateTeams(teams, ball, controlled, input, dt) {
  const all = [...teams.red, ...teams.blue];
  for (const p of all) {
    if (p === controlled) updateControlled(p, input, dt);
    else updateAiPlayer(p, teams, ball, dt);
  }
  separatePlayers(all);
  for (const p of all) clampToPitch(p);
}

export function drawPlayers(ctx, teams, controlled) {
  for (const key of ['red', 'blue']) {
    for (const p of teams[key]) drawPlayer(ctx, p, p === controlled);
  }
}

function drawPlayer(ctx, player, isControlled) {
  const team = TEAMS[player.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + 9, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isControlled) {
    // Gold ring + arrow: this is you.
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, TUNING.playerRadius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - TUNING.playerRadius - 16);
    ctx.lineTo(player.x - 6, player.y - TUNING.playerRadius - 7);
    ctx.lineTo(player.x + 6, player.y - TUNING.playerRadius - 7);
    ctx.closePath();
    ctx.fill();
  }

  // Kit: coloured body, dark trim, white number.
  ctx.fillStyle = team.main;
  ctx.beginPath();
  ctx.arc(player.x, player.y, TUNING.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);

  // Stamina bar under the controlled player only.
  if (isControlled) {
    const w = 34;
    const x = player.x - w / 2;
    const y = player.y + TUNING.playerRadius + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 1, y - 1, w + 2, 6);
    ctx.fillStyle = player.stamina > 30 ? '#7ee081' : '#ff9f1c';
    ctx.fillRect(x, y, (w * player.stamina) / 100, 4);
  }
}

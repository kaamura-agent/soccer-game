// The ball: friction, post bounces, dribbling at a player's feet, and
// goal detection when it crosses a line inside the mouth.
import { PITCH, GOAL, TUNING } from './constants.js';

export function createBall() {
  return {
    x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0,
    trail: [], lastTouch: null, free: true,
  };
}

export function resetBall(ball) {
  ball.x = PITCH.cx;
  ball.y = PITCH.cy;
  ball.vx = 0;
  ball.vy = 0;
  ball.trail.length = 0;
  ball.lastTouch = null;
  ball.free = true;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function kickBall(ball, angle, power, kicker) {
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.lastTouch = kicker;
  ball.free = true;
}

// A slow ball at a player's feet sticks to them: the dribble. A fast ball
// just deflects off the player instead.
export function dribbleBall(ball, player, dt) {
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > TUNING.dribbleRadius) return false;
  if (ballSpeed(ball) > 260) {
    // Deflect: the ball keeps most of its pace, nudged by the player.
    ball.vx += player.vx * 0.25;
    ball.vy += player.vy * 0.25;
    ball.lastTouch = player;
    return false;
  }
  const ahead = 16;
  const mx = player.vx === 0 && player.vy === 0 ? 1 : player.vx;
  const my = player.vx === 0 && player.vy === 0 ? 0 : player.vy;
  const len = Math.hypot(mx, my) || 1;
  ball.x = player.x + (mx / len) * ahead;
  ball.y = player.y + (my / len) * ahead;
  ball.vx = player.vx;
  ball.vy = player.vy;
  ball.lastTouch = player;
  ball.free = false;
  return true;
}

export function updateBall(ball, players, dt) {
  // Dribble first: whoever is closest to a slow ball takes it with them.
  let dribbler = null;
  for (const p of players) {
    if (dribbleBall(ball, p, dt)) { dribbler = p; break; }
  }
  if (!dribbler) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const damp = Math.exp(-TUNING.ballFriction * dt);
    ball.vx *= damp;
    ball.vy *= damp;
    if (ballSpeed(ball) < 4) { ball.vx = 0; ball.vy = 0; }
    ball.free = true;
  }

  // Bounce off the posts (four small circles at the mouth corners).
  for (const side of [1, -1]) {
    const lineX = side === 1 ? PITCH.x : PITCH.right;
    for (const py of [PITCH.cy - GOAL.mouth / 2, PITCH.cy + GOAL.mouth / 2]) {
      const dx = ball.x - lineX;
      const dy = ball.y - py;
      const d = Math.hypot(dx, dy);
      const min = TUNING.ballRadius + GOAL.postRadius;
      if (d > 0 && d < min) {
        const nx = dx / d;
        const ny = dy / d;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          // Reflect with restitution: v' = v - (1 + e)(v.n)n.
          const impulse = (1 + TUNING.ballBounce) * dot;
          ball.vx -= impulse * nx;
          ball.vy -= impulse * ny;
          ball.x = lineX + nx * min;
          ball.y = py + ny * min;
        }
      }
    }
  }

  // Walls: top and bottom of the pitch always bounce; the goal lines
  // bounce everywhere except inside the mouth, where a goal is checked
  // by the match instead (so checkGoal runs before this clamps).
  if (ball.y - TUNING.ballRadius < PITCH.y) {
    ball.y = PITCH.y + TUNING.ballRadius;
    ball.vy = Math.abs(ball.vy) * TUNING.ballBounce;
  }
  if (ball.y + TUNING.ballRadius > PITCH.bottom) {
    ball.y = PITCH.bottom - TUNING.ballRadius;
    ball.vy = -Math.abs(ball.vy) * TUNING.ballBounce;
  }
  const inMouth = Math.abs(ball.y - PITCH.cy) < GOAL.mouth / 2 - TUNING.ballRadius;
  if (!inMouth) {
    if (ball.x - TUNING.ballRadius < PITCH.x) {
      ball.x = PITCH.x + TUNING.ballRadius;
      ball.vx = Math.abs(ball.vx) * TUNING.ballBounce;
    }
    if (ball.x + TUNING.ballRadius > PITCH.right) {
      ball.x = PITCH.right - TUNING.ballRadius;
      ball.vx = -Math.abs(ball.vx) * TUNING.ballBounce;
    }
  }

  // Trail for the motion blur at speed.
  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.pop();
}

// Returns 'red' when the ball crossed blue's line (red attacks right),
// 'blue' for the other end, or null. The ball must be fully past the line.
export function checkGoal(ball) {
  const inMouth = Math.abs(ball.y - PITCH.cy) < GOAL.mouth / 2;
  if (!inMouth) return null;
  if (ball.x > PITCH.right + GOAL.depth * 0.4) return 'red';
  if (ball.x < PITCH.x - GOAL.depth * 0.4) return 'blue';
  return null;
}

export function drawBall(ctx, ball) {
  // Motion trail: fading white circles behind the ball.
  for (let i = ball.trail.length - 1; i >= 1; i -= 1) {
    const p = ball.trail[i];
    const alpha = 0.22 * (1 - i / ball.trail.length);
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, TUNING.ballRadius * (1 - i / (ball.trail.length * 1.4)), 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow, then the classic black-and-white ball.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 5, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, TUNING.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + ball.x * 0.01;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 6.4, ball.y + Math.sin(a) * 6.4, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

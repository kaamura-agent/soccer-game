// Draws the night stadium: stands full of crowd dots, floodlight glow,
// the striped pitch and its markings, and the two goals with nets.
import { PITCH, GOAL, VIEW } from './constants.js';
import { mulberry32, range } from './rng.js';

const STAND_TOP = 0;
const STAND_HEIGHT = 104;
const CROWD_ROWS = 5;

// Crowd dots are fixed at build time from a seed, so every render agrees.
function buildCrowd(seed) {
  const rng = mulberry32(seed);
  const dots = [];
  const palette = ['#ffd166', '#f4f1de', '#e07a5f', '#81b29a', '#f2cc8f', '#ffffff', '#ef8354'];
  for (let row = 0; row < CROWD_ROWS; row += 1) {
    const y = 14 + row * 17 + range(rng, -2, 2);
    for (let x = 8; x < VIEW.width - 8; x += 11) {
      if (rng() < 0.16) continue; // gaps keep the stand from looking solid
      dots.push({
        x: x + range(rng, -3, 3), y,
        r: range(rng, 2.2, 4.2),
        color: palette[Math.floor(rng() * palette.length)],
        phase: rng() * Math.PI * 2,
        amp: range(rng, 2, 7),
      });
    }
  }
  return dots;
}

let crowdCache = null;
let crowdSeed = 0;

export function drawStadium(ctx, state, timeMs) {
  const { excitement } = state;
  const t = timeMs / 1000;

  // Night sky above the stands.
  const sky = ctx.createLinearGradient(0, 0, 0, STAND_HEIGHT + 24);
  sky.addColorStop(0, '#060a18');
  sky.addColorStop(1, '#0d1b3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, STAND_TOP, VIEW.width, STAND_HEIGHT + 24);

  // Floodlight towers and their glow cones.
  drawFloodlight(ctx, 70, 6, t);
  drawFloodlight(ctx, VIEW.width - 70, 6, t);
  const glow = ctx.createRadialGradient(PITCH.cx, PITCH.cy, 120, PITCH.cx, PITCH.cy, 900);
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.10)');
  glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Stands: dark bowl behind the crowd.
  ctx.fillStyle = '#101c33';
  ctx.fillRect(0, 8, VIEW.width, STAND_HEIGHT - 8);
  ctx.fillStyle = '#0a1428';
  ctx.fillRect(0, STAND_HEIGHT - 14, VIEW.width, 14);

  // The crowd, bouncing when the game excites it.
  if (!crowdCache || crowdSeed !== state.seed) {
    crowdCache = buildCrowd(state.seed);
    crowdSeed = state.seed;
  }
  for (const dot of crowdCache) {
    const jump = excitement > 0.05 ? Math.abs(Math.sin(t * 9 + dot.phase)) * dot.amp * excitement : 0;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - jump, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Advertising boards between stands and pitch.
  drawBoards(ctx);
  drawPitch(ctx);
  drawGoals(ctx);
}

function drawFloodlight(ctx, x, y, t) {
  ctx.save();
  ctx.fillStyle = '#1b2a4a';
  ctx.fillRect(x - 3, y + 18, 6, 66);
  ctx.fillStyle = '#dfe8ff';
  ctx.beginPath();
  ctx.arc(x, y + 12, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6c8';
  ctx.beginPath();
  ctx.arc(x, y + 12, 9, 0, Math.PI * 2);
  ctx.fill();
  const flicker = 0.05 + 0.012 * Math.sin(t * 2.3 + x);
  const cone = ctx.createLinearGradient(x, y + 20, x, PITCH.y + 60);
  cone.addColorStop(0, `rgba(255, 246, 200, ${flicker + 0.10})`);
  cone.addColorStop(1, 'rgba(255, 246, 200, 0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 20);
  ctx.lineTo(x + 14, y + 20);
  ctx.lineTo(x + 130, PITCH.y + 60);
  ctx.lineTo(x - 130, PITCH.y + 60);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBoards(ctx) {
  const ads = [
    ['FLOODLIGHT COLA', '#e63946'],
    ['NIGHT LEAGUE', '#f4d35e'],
    ['MAKE.FUN CUP', '#2f7fe0'],
    ['COMETS ENERGY', '#e63946'],
    ['ARROWS AIR', '#2f7fe0'],
  ];
  const boardY = PITCH.y - 20;
  const boardH = 16;
  const w = PITCH.width / ads.length;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ads.forEach(([label, color], i) => {
    ctx.fillStyle = color;
    ctx.fillRect(PITCH.x + i * w + 1, boardY, w - 2, boardH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, PITCH.x + i * w + w / 2, boardY + boardH / 2 + 0.5);
  });
}

export function drawPitch(ctx) {
  // Mown stripes.
  const stripes = 12;
  const stripeW = PITCH.width / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8c3c';
    ctx.fillRect(PITCH.x + i * stripeW, PITCH.y, stripeW + 1, PITCH.height);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;

  // Outer boundary.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(PITCH.cx, PITCH.y);
  ctx.lineTo(PITCH.cx, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes and spots, both ends.
  for (const side of [1, -1]) {
    const boxX = side === 1 ? PITCH.x : PITCH.right - 168;
    const sixX = side === 1 ? PITCH.x : PITCH.right - 68;
    const spotX = side === 1 ? PITCH.x + 118 : PITCH.right - 118;
    ctx.strokeRect(boxX, PITCH.cy - 172, 168, 344);
    ctx.strokeRect(sixX, PITCH.cy - 108, 68, 216);
    ctx.beginPath();
    ctx.arc(spotX, PITCH.cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cx = side === 1 ? PITCH.x : PITCH.right;
    const cyTop = PITCH.y;
    const cyBottom = PITCH.bottom;
    ctx.beginPath();
    ctx.arc(cx, cyTop, 18, side === 1 ? 0 : Math.PI / 2, side === 1 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cyBottom, 18, side === 1 ? -Math.PI / 2 : Math.PI, side === 1 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [1, -1]) {
    const lineX = side === 1 ? PITCH.x : PITCH.right;
    const outX = side === 1 ? lineX - GOAL.depth : lineX;
    const top = PITCH.cy - GOAL.mouth / 2;
    // Net: pale mesh behind the mouth.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(outX, top, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let gx = outX + 6; gx < outX + GOAL.depth; gx += 8) {
      ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, top + GOAL.mouth); ctx.stroke();
    }
    for (let gy = top + 8; gy < top + GOAL.mouth; gy += 10) {
      ctx.beginPath(); ctx.moveTo(outX, gy); ctx.lineTo(outX + GOAL.depth, gy); ctx.stroke();
    }
    // Frame: white posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, top);
    ctx.lineTo(outX, top);
    ctx.lineTo(outX, top + GOAL.mouth);
    ctx.lineTo(lineX, top + GOAL.mouth);
    ctx.stroke();
    // Post caps.
    ctx.fillStyle = '#ffffff';
    for (const py of [top, top + GOAL.mouth]) {
      ctx.beginPath();
      ctx.arc(lineX, py, GOAL.postRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Floodlight Soccer: boot, game loop, shooting and passing, and the
// deterministic screenshot modes (?shot=kickoff|play|goal|final&seed=N).
import { VIEW, PITCH, TEAMS, TUNING, SHOT_MODES } from './constants.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { createMatch, updateMatch, switchControl, cycleControl, restartMatch } from './match.js';
import { updateTeams } from './players.js';
import { kickBall } from './ball.js';
import { drawFrame } from './render.js';
import { pickSeedFromUrl, mulberry32, range } from './rng.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = pickSeedFromUrl(window.location.search);
const shotMode = params.get('shot');
const sounds = new SoundFX();
const input = new Input(canvas);
const match = createMatch(seed);

window.addEventListener('keydown', () => sounds.unlock(), { once: true });
window.addEventListener('mousedown', () => sounds.unlock(), { once: true });

// ---- shooting and passing ----------------------------------------------

// The controlled player can only strike a ball within reach.
function canStrike(player, ball) {
  return Math.hypot(player.x - ball.x, player.y - ball.y) <= TUNING.kickRadius + 8;
}

function shootAtGoal(player, ball) {
  const team = TEAMS[player.team];
  const goalX = team.attack === 1 ? PITCH.right : PITCH.x;
  // Aim at the goal mouth, nudged toward the cursor's height when the
  // mouse has moved: a shot that rises toward the corner you point at.
  let aimY = PITCH.cy + (player.number % 2 === 0 ? -52 : 52);
  if (input.mouseMoved) aimY = PITCH.cy + (input.mouseY - PITCH.cy) * 0.55;
  aimY = Math.max(PITCH.cy - 88, Math.min(PITCH.cy + 88, aimY));
  const angle = Math.atan2(aimY - ball.y, goalX - ball.x);
  kickBall(ball, angle, TUNING.shootPower, player);
  sounds.thump();
  match.excitement = Math.max(match.excitement, 0.35);
}

function passToTeammate(player, ball, targetPoint) {
  const mates = match.teams[player.team].filter((p) => p !== player);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - ball.x;
    const dy = mate.y - ball.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Prefer a mate in the direction of the click, and not too far.
    const tx = targetPoint.x - ball.x;
    const ty = targetPoint.y - ball.y;
    const tLen = Math.hypot(tx, ty) || 1;
    const alignment = (dx * tx + dy * ty) / (dist * tLen);
    const score = alignment * 2 - dist / 900;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  if (!best) return;
  // Lead the receiver slightly so the pass travels to their run.
  const leadX = best.x + best.vx * 0.35;
  const leadY = best.y + best.vy * 0.35;
  const angle = Math.atan2(leadY - ball.y, leadX - ball.x);
  kickBall(ball, angle, TUNING.passPower, player);
  sounds.thump();
}

function handleActions(pressed) {
  const player = match.controlled;
  const ball = match.ball;
  if (pressed.switch) cycleControl(match);
  if (pressed.pause) match.paused = !match.paused;
  if (pressed.restart && match.phase === 'fulltime') restartMatch(match);
  if (match.phase !== 'play' || match.paused) return;
  if (pressed.shoot && canStrike(player, ball)) shootAtGoal(player, ball);
  if (pressed.pass && canStrike(player, ball)) {
    passToTeammate(player, ball, { x: input.mouseX, y: input.mouseY });
  }
  if (pressed.click && canStrike(player, ball)) {
    passToTeammate(player, ball, pressed.click);
  }
}

// ---- deterministic screenshot staging -----------------------------------

function placeMidfieldBattle(rng) {
  // A mid-play scene: Comets pressing the Arrows' box, 1-0, 34:12.
  const m = match;
  m.score.red = 1;
  m.score.blue = 0;
  m.elapsed = (34.2 / 90) * TUNING.matchSeconds;
  const ball = m.ball;
  ball.x = PITCH.right - 250;
  ball.y = PITCH.cy - 60;
  ball.vx = 120;
  ball.vy = 40;
  ball.lastTouch = m.teams.red[3];
  const red = m.teams.red;
  const blue = m.teams.blue;
  red[3].x = ball.x - 24; red[3].y = ball.y + 10;   // dribbling forward
  red[4].x = PITCH.right - 150; red[4].y = PITCH.cy + 120;
  red[1].x = PITCH.cx + 120; red[1].y = PITCH.cy - 180;
  red[2].x = PITCH.cx + 60; red[2].y = PITCH.cy + 200;
  red[0].x = PITCH.x + 40; red[0].y = PITCH.cy;
  blue[1].x = ball.x + 70; blue[1].y = ball.y - 50; // closing defender
  blue[2].x = PITCH.right - 130; blue[2].y = PITCH.cy - 40;
  blue[3].x = PITCH.cx + 260; blue[3].y = PITCH.cy + 90;
  blue[4].x = PITCH.cx + 200; blue[4].y = PITCH.cy - 160;
  blue[0].x = PITCH.right - 34; blue[0].y = PITCH.cy - 30; // keeper set
  for (const p of [...red, ...blue]) { p.vx = 0; p.vy = 0; }
  switchControl(m, red[3]);
  void rng;
}

function placeGoalCelebration() {
  // Comets have just scored their second, 2-1, 67:45: ball in the net,
  // GOAL! banner up, crowd jumping, confetti falling.
  const m = match;
  m.score.red = 2;
  m.score.blue = 1;
  m.elapsed = (67.75 / 90) * TUNING.matchSeconds;
  m.phase = 'goal';
  m.phaseTime = 0.9;
  m.goalScorer = 'red';
  m.goalMessage = 'Crimson Comets 2 - 1';
  m.excitement = 1;
  const ball = m.ball;
  ball.x = PITCH.right + 14;
  ball.y = PITCH.cy + 18;
  ball.vx = 0; ball.vy = 0;
  ball.trail.length = 0;
  const red = m.teams.red;
  const blue = m.teams.blue;
  red[3].x = PITCH.right - 150; red[3].y = PITCH.cy - 40;
  red[4].x = PITCH.right - 210; red[4].y = PITCH.cy + 90;
  red[1].x = PITCH.cx + 180; red[1].y = PITCH.cy - 140;
  red[2].x = PITCH.cx + 120; red[2].y = PITCH.cy + 170;
  red[0].x = PITCH.x + 40; red[0].y = PITCH.cy;
  blue[0].x = PITCH.right - 60; blue[0].y = PITCH.cy + 70; // beaten keeper
  blue[0].dive = 0.3;
  blue[1].x = PITCH.right - 120; blue[1].y = PITCH.cy - 110;
  blue[2].x = PITCH.right - 90; blue[2].y = PITCH.cy + 130;
  blue[3].x = PITCH.cx + 300; blue[3].y = PITCH.cy + 60;
  blue[4].x = PITCH.cx + 240; blue[4].y = PITCH.cy - 120;
  for (let i = 0; i < 140; i += 1) {
    m.confetti.push({
      x: PITCH.cx + (m.rng() - 0.5) * 700,
      y: PITCH.y + m.rng() * 200,
      vx: (m.rng() - 0.5) * 120,
      vy: 50 + m.rng() * 120,
      size: 4 + m.rng() * 5,
      color: ['#ffd166', '#e63946', '#ffffff', '#7ee081'][Math.floor(m.rng() * 4)],
      spin: m.rng() * Math.PI * 2,
      spinSpeed: (m.rng() - 0.5) * 8,
    });
  }
}

function placeFullTime() {
  // The whistle has gone: Comets win 3-2 at 90:00.
  const m = match;
  m.score.red = 3;
  m.score.blue = 2;
  m.elapsed = TUNING.matchSeconds;
  m.phase = 'fulltime';
  m.phaseTime = 0;
  m.winner = 'red';
  m.excitement = 0.8;
  const rng = mulberry32(seed + 7);
  for (const p of [...m.teams.red, ...m.teams.blue]) {
    p.x = PITCH.x + range(rng, 60, PITCH.width - 60);
    p.y = PITCH.y + range(rng, 60, PITCH.height - 60);
    p.vx = 0; p.vy = 0;
  }
  m.ball.x = PITCH.cx + 120;
  m.ball.y = PITCH.cy - 80;
  m.ball.vx = 0; m.ball.vy = 0;
  m.ball.trail.length = 0;
  for (let i = 0; i < 200; i += 1) {
    m.confetti.push({
      x: PITCH.cx + (m.rng() - 0.5) * 900,
      y: PITCH.y + m.rng() * 160,
      vx: (m.rng() - 0.5) * 100,
      vy: 40 + m.rng() * 100,
      size: 4 + m.rng() * 5,
      color: ['#ffd166', '#e63946', '#2f7fe0', '#ffffff'][Math.floor(m.rng() * 4)],
      spin: m.rng() * Math.PI * 2,
      spinSpeed: (m.rng() - 0.5) * 8,
    });
  }
}

function stageShot(mode) {
  const rng = mulberry32(seed + 3);
  if (mode === 'play') placeMidfieldBattle(rng);
  else if (mode === 'goal') placeGoalCelebration();
  else if (mode === 'final') placeFullTime();
  // Let the scene settle for a few frames so trails and confetti read.
  for (let i = 0; i < 12; i += 1) {
    updateMatch(match, updateTeams, input, 1 / 60, sounds);
  }
  // The settle frames advance the clock a little; kickoff starts at 00:00.
  if (mode === 'kickoff') { match.elapsed = 0; match.phaseTime = 0; }
  drawFrame(ctx, match, performance.now());
  window.__shotReady = true;
}

// ---- main loop ------------------------------------------------------------

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;
  const pressed = input.consume();
  handleActions(pressed);
  if (!shotMode || !SHOT_MODES.includes(shotMode)) {
    updateMatch(match, updateTeams, input, dt, sounds);
  }
  drawFrame(ctx, match, now);
  if (!window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (shotMode && SHOT_MODES.includes(shotMode)) {
  stageShot(shotMode);
} else {
  requestAnimationFrame(frame);
}

export { match, VIEW };

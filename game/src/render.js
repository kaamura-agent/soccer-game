// Everything drawn on top of the stadium: the scoreboard and clock,
// the goal / full-time banners, confetti, and the controls hint.
import { VIEW, PITCH, TEAMS } from './constants.js';
import { clockText } from './match.js';
import { drawStadium } from './pitch.js';
import { drawPlayers } from './players.js';
import { drawBall } from './ball.js';

export function drawFrame(ctx, match, timeMs) {
  // Clear and lay down the night surround first: the floodlight glow is
  // translucent, so without a fresh base it would accumulate frame over
  // frame and wash the pitch surround out to beige.
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#0a2e16';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawStadium(ctx, match, timeMs);
  drawPlayers(ctx, match.teams, match.controlled);
  drawBall(ctx, match.ball);
  drawConfetti(ctx, match);
  drawScoreboard(ctx, match);
  if (match.phase === 'goal') drawGoalBanner(ctx, match);
  if (match.phase === 'fulltime') drawFullTimeBanner(ctx, match);
  if (match.paused) drawPausedBanner(ctx);
  drawControlsHint(ctx, match);
}

function drawConfetti(ctx, match) {
  for (const c of match.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

export function drawScoreboard(ctx, match) {
  const w = 460;
  const h = 64;
  const x = (VIEW.width - w) / 2;
  const y = 18;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 10, 25, 0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillStyle = TEAMS.red.main;
  ctx.textAlign = 'right';
  ctx.fillText('COMETS', x + 128, y + h / 2);
  ctx.fillStyle = TEAMS.blue.main;
  ctx.textAlign = 'left';
  ctx.fillText('ARROWS', x + w - 128, y + h / 2);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.red}  :  ${match.score.blue}`, x + w / 2, y + h / 2 - 2);

  // Clock chip under the score.
  const cw = 92;
  const ch = 26;
  ctx.fillStyle = '#0a1428';
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - cw / 2, y + h - 4, cw, ch, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = match.phase === 'fulltime' ? '#ff9f1c' : '#ffffff';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText(`⏱ ${clockText(match)}`, x + w / 2, y + h + 9);
  ctx.restore();
}

function bannerBox(ctx, w, h) {
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2 - 40;
  ctx.fillStyle = 'rgba(5, 10, 25, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  return { x, y };
}

function drawGoalBanner(ctx, match) {
  const { x, y } = bannerBox(ctx, 560, 130);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 56px Verdana, sans-serif';
  ctx.fillText('GOAL!', VIEW.width / 2, y + 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText(match.goalMessage, VIEW.width / 2, y + 100);
  void x;
}

function drawFullTimeBanner(ctx, match) {
  const { y } = bannerBox(ctx, 620, 170);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 46px Verdana, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, y + 42);
  const { red, blue } = match.score;
  const result = match.winner
    ? `${TEAMS[match.winner].name} win ${red} - ${blue}`
    : `Draw ${red} - ${blue}`;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText(result, VIEW.width / 2, y + 94);
  ctx.fillStyle = '#c9d6ff';
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('Press R to play again', VIEW.width / 2, y + 134);
}

function drawPausedBanner(ctx) {
  ctx.fillStyle = 'rgba(5, 10, 25, 0.75)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED — press P to resume', VIEW.width / 2, VIEW.height / 2);
}

function drawControlsHint(ctx, match) {
  const hint = match.phase === 'fulltime'
    ? 'R — play again'
    : 'WASD / arrows — run   Shift — sprint   Space — shoot   X / click — pass   Tab — switch player   P — pause';
  ctx.font = '13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(hint).width + 28;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 26;
  ctx.fillStyle = 'rgba(5, 10, 25, 0.7)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#dfe6ff';
  ctx.fillText(hint, VIEW.width / 2, y + 11);
  void PITCH;
}

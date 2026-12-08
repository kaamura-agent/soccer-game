// The match itself: clock, score, kickoff / goal / full-time phases,
// switching the controlled player, and the confetti that follows a goal.
import { PITCH, TEAMS, TUNING } from './constants.js';
import { createBall, resetBall, checkGoal, updateBall } from './ball.js';
import { createTeams, resetPositions, nearestToBall } from './players.js';
import { mulberry32 } from './rng.js';

export function createMatch(seed) {
  const teams = createTeams();
  const ball = createBall();
  resetPositions(teams, 'red');
  const match = {
    seed,
    teams,
    ball,
    phase: 'play',           // play | goal | fulltime
    phaseTime: 0,
    elapsed: 0,              // real seconds of play
    score: { red: 0, blue: 0 },
    controlled: teams.red[3],
    goalScorer: null,
    goalMessage: '',
    winner: null,
    excitement: 0,
    confetti: [],
    rng: mulberry32(seed),
    paused: false,
    kickoffTeam: 'red',
  };
  match.controlled.controlled = true;
  return match;
}

export function matchClock(match) {
  // 3 real minutes stand in for 90 match minutes.
  const total = Math.min(match.elapsed / TUNING.matchSeconds, 1) * 90;
  const minutes = Math.floor(total);
  const seconds = Math.floor((total - minutes) * 60);
  return { minutes, seconds, total };
}

export function clockText(match) {
  const { minutes, seconds } = matchClock(match);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function switchControl(match, target) {
  match.controlled.controlled = false;
  match.controlled = target;
  target.controlled = true;
}

export function switchToNearestRed(match) {
  const best = nearestToBall(match.teams.red, match.ball);
  if (best && best !== match.controlled) switchControl(match, best);
}

export function cycleControl(match) {
  const reds = match.teams.red;
  const idx = reds.indexOf(match.controlled);
  switchControl(match, reds[(idx + 1) % reds.length]);
}

function spawnConfetti(match, count) {
  const colors = ['#ffd166', '#e63946', '#2f7fe0', '#ffffff', '#7ee081'];
  for (let i = 0; i < count; i += 1) {
    match.confetti.push({
      x: PITCH.cx + (match.rng() - 0.5) * 500,
      y: PITCH.y + match.rng() * 120,
      vx: (match.rng() - 0.5) * 160,
      vy: 60 + match.rng() * 160,
      size: 4 + match.rng() * 5,
      color: colors[Math.floor(match.rng() * colors.length)],
      spin: match.rng() * Math.PI * 2,
      spinSpeed: (match.rng() - 0.5) * 10,
    });
  }
}

function updateConfetti(match, dt) {
  for (const c of match.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 60 * dt;
    c.spin += c.spinSpeed * dt;
  }
  match.confetti = match.confetti.filter((c) => c.y < PITCH.bottom + 10);
}

function awardGoal(match, scoringTeam) {
  match.score[scoringTeam] += 1;
  match.phase = 'goal';
  match.phaseTime = 0;
  match.goalScorer = scoringTeam;
  const scorer = TEAMS[scoringTeam];
  match.goalMessage = `${scorer.name} ${match.score.red} - ${match.score.blue}`;
  match.excitement = 1;
  spawnConfetti(match, 160);
}

function endMatch(match) {
  match.phase = 'fulltime';
  match.phaseTime = 0;
  const { red, blue } = match.score;
  match.winner = red === blue ? null : red > blue ? 'red' : 'blue';
  match.excitement = match.winner ? 0.8 : 0.25;
  if (match.winner) spawnConfetti(match, 220);
}

export function restartMatch(match) {
  match.score.red = 0;
  match.score.blue = 0;
  match.elapsed = 0;
  match.phase = 'play';
  match.phaseTime = 0;
  match.winner = null;
  match.goalScorer = null;
  match.confetti.length = 0;
  match.excitement = 0;
  match.kickoffTeam = 'red';
  resetBall(match.ball);
  resetPositions(match.teams, 'red');
  switchControl(match, match.teams.red[3]);
}

function kickoffAfterGoal(match) {
  const conceding = match.goalScorer === 'red' ? 'blue' : 'red';
  match.kickoffTeam = conceding;
  match.phase = 'play';
  match.phaseTime = 0;
  resetBall(match.ball);
  resetPositions(match.teams, conceding);
  switchToNearestRed(match);
}

export function updateMatch(match, updateTeamsFn, input, dt, sounds) {
  if (match.paused) return;
  match.phaseTime += dt;
  match.excitement = Math.max(0, match.excitement - dt * 0.25);
  updateConfetti(match, dt);

  if (match.phase === 'fulltime') return;

  if (match.phase === 'goal') {
    if (match.phaseTime >= TUNING.goalCelebrateSeconds) {
      if (match.score.red >= TUNING.winGoals || match.score.blue >= TUNING.winGoals) {
        endMatch(match);
        sounds.whistle(3);
      } else {
        kickoffAfterGoal(match);
      }
    }
    return;
  }

  // Live play.
  match.elapsed += dt;
  updateTeamsFn(match.teams, match.ball, match.controlled, input, dt);
  updateBall(match.ball, [...match.teams.red, ...match.teams.blue], dt);

  // Auto-switch: when the other team wins the ball, hand the human the
  // red shirt nearest to it; when a red shirt traps it, hand it to them.
  const carrier = match.ball.lastTouch;
  if (carrier && carrier.team === 'blue' && match.ball.free === false) switchToNearestRed(match);
  if (carrier && carrier.team === 'red' && carrier !== match.controlled) {
    const d = Math.hypot(carrier.x - match.ball.x, carrier.y - match.ball.y);
    if (d < 30) switchControl(match, carrier);
  }

  const goal = checkGoal(match.ball);
  if (goal) {
    awardGoal(match, goal);
    sounds.goalCheer();
    return;
  }

  if (match.elapsed >= TUNING.matchSeconds) {
    endMatch(match);
    sounds.whistle(3);
  }
}

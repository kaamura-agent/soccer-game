// Shared tuning and layout for Floodlight Soccer: one place holds every
// number the pitch, the players and the ball agree on.
export const VIEW = { width: 1280, height: 800 };

// The pitch sits under the stands; the scoreboard hangs above it.
export const PITCH = {
  x: 64, y: 128, width: 1152, height: 632,
  get cx() { return this.x + this.width / 2; },
  get cy() { return this.y + this.height / 2; },
  get right() { return this.x + this.width; },
  get bottom() { return this.y + this.height; },
};

export const GOAL = {
  mouth: 200,          // goal mouth height in px
  depth: 30,           // how far the net sticks out past the line
  postRadius: 6,
};

export const TEAMS = {
  red: {
    key: 'red', name: 'Crimson Comets', short: 'COM', attack: 1,
    main: '#e63946', dark: '#8f1d27', light: '#ff8a94', text: '#ffffff',
  },
  blue: {
    key: 'blue', name: 'Azure Arrows', short: 'ARR', attack: -1,
    main: '#2f7fe0', dark: '#173f73', light: '#8fc2ff', text: '#ffffff',
  },
};

export const TUNING = {
  matchSeconds: 180,        // a full match lasts 3 real minutes
  winGoals: 3,              // first to 3 also ends the match
  playerRadius: 13,
  ballRadius: 8,
  runSpeed: 195,            // px per second, controlled player
  aiSpeed: 168,
  sprintMultiplier: 1.38,
  staminaDrain: 34,         // per second while sprinting
  staminaRegen: 16,
  ballFriction: 0.42,       // exponential damping per second
  ballBounce: 0.62,         // post / wall restitution
  shootPower: 780,
  passPower: 520,
  dribbleRadius: 26,
  kickRadius: 30,
  goalCelebrateSeconds: 3.2,
};

export const SHOT_MODES = ['kickoff', 'play', 'goal', 'final'];

// Keyboard and mouse: arrows/WASD to run, Shift to sprint, Space to
// shoot, X or click to pass, Tab to switch player, P to pause, R to
// restart after full time.
export class Input {
  constructor(canvas) {
    this.up = false;
    this.down = false;
    this.left = false;
    this.right = false;
    this.sprint = false;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseMoved = false;
    this.clicked = null;   // {x, y} consumed once by the game loop
    this.shootPressed = false;
    this.passPressed = false;
    this.switchPressed = false;
    this.pausePressed = false;
    this.restartPressed = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
      this.mouseMoved = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.clicked = {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
    });
    window.addEventListener('blur', () => this.releaseAll());
  }

  onKey(e, down) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    switch (k) {
      case 'arrowup': case 'w': this.up = down; break;
      case 'arrowdown': case 's': this.down = down; break;
      case 'arrowleft': case 'a': this.left = down; break;
      case 'arrowright': case 'd': this.right = down; break;
      case 'shift': this.sprint = down; break;
      case ' ': if (down && !e.repeat) this.shootPressed = true; break;
      case 'x': if (down && !e.repeat) this.passPressed = true; break;
      case 'tab': if (down && !e.repeat) { this.switchPressed = true; e.preventDefault(); } break;
      case 'p': if (down && !e.repeat) this.pausePressed = true; break;
      case 'r': if (down && !e.repeat) this.restartPressed = true; break;
      default: break;
    }
  }

  releaseAll() {
    this.up = this.down = this.left = this.right = this.sprint = false;
  }

  // Edge-triggered presses are consumed once per frame by the game.
  consume() {
    const out = {
      shoot: this.shootPressed,
      pass: this.passPressed,
      switch: this.switchPressed,
      pause: this.pausePressed,
      restart: this.restartPressed,
      click: this.clicked,
    };
    this.shootPressed = false;
    this.passPressed = false;
    this.switchPressed = false;
    this.pausePressed = false;
    this.restartPressed = false;
    this.clicked = null;
    return out;
  }
}

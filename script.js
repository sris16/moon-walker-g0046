'use strict';

const GAME_CONFIG = {
  width: 800,
  height: 540,
  debug: false,
};

const GAME_STATES = {
  START: 'START',
  PLAYING: 'PLAYING',
  LEVEL_CLEAR: 'LEVEL_CLEAR',
  GAME_OVER: 'GAME_OVER',
  WIN: 'WIN',
};

let gameState = GAME_STATES.START;
let overlayCooldown = 0;

const PHYSICS_CONFIG = {
  gravity: 380,
  jumpImpulse: -360,
  moveAccel: 950,
  airControlFactor: 0.65,
  groundFriction: 0.86,
  airDrag: 0.985,
  maxSpeedX: 240,
  maxFallSpeed: 420,
};

const player = {
  x: 80,
  y: 420,
  width: 28,
  height: 38,
  vx: 0,
  vy: 0,
  isGrounded: false,
  facing: 'right',
  spawnX: 80,
  spawnY: 420,
};

/**
 * Reset the player to their spawn coordinates and clear motion state.
 */
function resetPlayer() {
  player.x = player.spawnX;
  player.y = player.spawnY;
  player.vx = 0;
  player.vy = 0;
  player.isGrounded = false;
  player.facing = 'right';
}

let currentLevel = 1;
let platforms = [];
let blockers = [];
let crystals = [];
let particles = [];
let score = 0;
let elapsedTime = 0;
let crystalAnimPhase = 0;
let starfieldTime = 0;

const stars = Array.from({ length: 70 }, (_, i) => {
  const seedA = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  const seedB = Math.sin(i * 93.9898 + 19.133) * 24634.6345;
  const randA = seedA - Math.floor(seedA);
  const randB = seedB - Math.floor(seedB);

  return {
    x: randA * GAME_CONFIG.width,
    y: randB * (GAME_CONFIG.height - 90),
    radius: 0.8 + (i % 3) * 0.55,
    baseAlpha: 0.35 + ((i * 7) % 10) * 0.05,
    twinkleSpeed: 1.2 + (i % 5) * 0.45,
    twinklePhase: i * 0.73,
    parallax: 0.02 + (i % 4) * 0.015,
  };
});

/**
 * Patrol obstacle that moves along a single axis between minBound and maxBound.
 */
class MovingBlocker {
  /**
   * @param {Object} config
   * @param {number} config.x
   * @param {number} config.y
   * @param {number} config.width
   * @param {number} config.height
   * @param {'x'|'y'} [config.axis='x']
   * @param {number} config.minBound
   * @param {number} config.maxBound
   * @param {number} config.speed
   * @param {number} [config.dir=1]
   */
  constructor({ x, y, width, height, axis = 'x', minBound, maxBound, speed, dir = 1 }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.axis = axis;
    this.minBound = minBound;
    this.maxBound = maxBound;
    this.speed = speed;
    this.dir = dir;
    this.pulsePhase = 0;
  }

  /**
   * Advance patrol position and pulse animation by delta time in seconds.
   * @param {number} dt
   */
  update(dt) {
    this.pulsePhase += dt * 5;
    this[this.axis] += this.dir * this.speed * dt;

    if (this[this.axis] <= this.minBound) {
      this[this.axis] = this.minBound;
      this.dir = 1;
    } else if (this[this.axis] >= this.maxBound) {
      this[this.axis] = this.maxBound;
      this.dir = -1;
    }
  }
}

const goalBeacon = {
  x: 705,
  y: 88,
  width: 34,
  height: 52,
  active: true,
  pulsePhase: 0,
};

const LEVELS = {
  1: {
    name: 'Level 1: Lunar Training',
    spawn: { x: 80, y: 432 },
    platforms: [
      { x: 20, y: 470, width: 200, height: 70 },
      { x: 270, y: 425, width: 130, height: 22 },
      { x: 460, y: 360, width: 140, height: 22 },
      { x: 240, y: 275, width: 150, height: 22 },
      { x: 460, y: 200, width: 130, height: 22 },
      { x: 630, y: 140, width: 150, height: 26 },
    ],
    goal: { x: 705, y: 88, width: 34, height: 52 },
    blockers: [],
    crystals: [
      { x: 325, y: 380, width: 16, height: 16 },
      { x: 520, y: 315, width: 16, height: 16 },
      { x: 305, y: 230, width: 16, height: 16 },
    ],
  },
  2: {
    name: 'Level 2: Orbit Gauntlet',
    spawn: { x: 40, y: 442 },
    platforms: [
      { x: 20, y: 480, width: 110, height: 60 },
      { x: 220, y: 430, width: 95, height: 20 },
      { x: 415, y: 365, width: 85, height: 20 },
      { x: 615, y: 295, width: 95, height: 20 },
      { x: 380, y: 215, width: 90, height: 20 },
      { x: 155, y: 155, width: 95, height: 20 },
      { x: 560, y: 110, width: 120, height: 24 },
    ],
    goal: { x: 603, y: 58, width: 34, height: 52 },
    blockers: [
      {
        x: 260,
        y: 392,
        width: 34,
        height: 18,
        axis: 'x',
        minBound: 210,
        maxBound: 385,
        speed: 95,
        dir: 1,
      },
      {
        x: 540,
        y: 240,
        width: 22,
        height: 34,
        axis: 'y',
        minBound: 220,
        maxBound: 335,
        speed: 85,
        dir: 1,
      },
      {
        x: 310,
        y: 120,
        width: 40,
        height: 18,
        axis: 'x',
        minBound: 270,
        maxBound: 500,
        speed: 120,
        dir: 1,
      },
    ],
    crystals: [
      { x: 260, y: 385, width: 16, height: 16 },
      { x: 450, y: 320, width: 16, height: 16 },
      { x: 415, y: 170, width: 16, height: 16 },
      { x: 195, y: 110, width: 16, height: 16 },
    ],
  },
};

/**
 * Load a level by number, updating HUD, platforms, goal beacon, and player spawn.
 * @param {number} levelNum
 */
function loadLevel(levelNum) {
  const targetLevel = LEVELS[levelNum] ? levelNum : 1;
  const levelData = LEVELS[targetLevel];

  currentLevel = targetLevel;
  dom.hudLevel.textContent = levelData.name;
  platforms = levelData.platforms.map((platform) => ({ ...platform }));
  blockers = (levelData.blockers || []).map((blocker) => new MovingBlocker(blocker));
  crystals = (levelData.crystals || []).map((crystal) => ({ ...crystal, collected: false }));
  particles = [];

  if (targetLevel === 1) {
    score = 0;
    elapsedTime = 0;
  }

  goalBeacon.x = levelData.goal.x;
  goalBeacon.y = levelData.goal.y;
  goalBeacon.width = levelData.goal.width;
  goalBeacon.height = levelData.goal.height;
  goalBeacon.active = true;
  goalBeacon.pulsePhase = 0;

  player.spawnX = levelData.spawn.x;
  player.spawnY = levelData.spawn.y;
  resetPlayer();
  updateHUD();
}

const input = {
  left: false,
  right: false,
  jump: false,
  jumpPressed: false,
};

const PREVENT_DEFAULT_KEYS = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

/**
 * Clear all active input flags (e.g., on window blur).
 */
function resetInput() {
  input.left = false;
  input.right = false;
  input.jump = false;
  input.jumpPressed = false;
}

window.addEventListener('keydown', (e) => {
  soundFX.unlock();
  if (PREVENT_DEFAULT_KEYS.has(e.code)) {
    e.preventDefault();
  }

  if (gameState !== GAME_STATES.PLAYING) {
    if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && overlayCooldown <= 0) {
      e.preventDefault();
      handleOverlayAction();
    }
    return;
  }

  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    input.left = true;
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    input.right = true;
  } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    if (!e.repeat) {
      input.jumpPressed = true;
    }
    input.jump = true;
  } else if (e.code === 'KeyR' && !e.repeat) {
    restartMission();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    input.left = false;
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    input.right = false;
  } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    input.jump = false;
  }
});

window.addEventListener('blur', resetInput);

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const dom = {
  hudLevel: document.getElementById('hud-level'),
  hudScore: document.getElementById('hud-score'),
  hudTimer: document.getElementById('hud-timer'),
  restartBtn: document.getElementById('restart-btn'),
  overlay: document.getElementById('overlay'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayMessage: document.getElementById('overlay-message'),
  overlayStats: document.getElementById('overlay-stats'),
  overlayBtn: document.getElementById('overlay-btn'),
};

/**
 * Format elapsed seconds as MM:SS.d.
 * @param {number} seconds
 * @returns {string}
 */
function formatTime(seconds) {
  const totalTenths = Math.floor(Math.max(0, seconds) * 10);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const secs = totalSeconds % 60;
  const mins = Math.floor(totalSeconds / 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

/**
 * Synchronize level, score, and timer readouts in the top HUD bar.
 */
function updateHUD() {
  dom.hudLevel.textContent = LEVELS[currentLevel].name;
  dom.hudScore.textContent = `Score: ${score}`;
  dom.hudTimer.textContent = `Time: ${formatTime(elapsedTime)}`;
}

/**
 * Restart the mission from Level 1 and blur the restart button to keep Spacebound to jump.
 */
function restartMission() {
  loadLevel(1);
  setGameState(GAME_STATES.PLAYING);
  dom.restartBtn.blur();
}

/**
 * Show the modal overlay with populated title, message, stats, and action button text.
 * @param {string} title
 * @param {string} message
 * @param {string} statsText
 * @param {string} buttonText
 */
function showOverlay(title, message, statsText, buttonText) {
  dom.overlayTitle.textContent = title;
  dom.overlayMessage.textContent = message;
  dom.overlayStats.textContent = statsText;
  dom.overlayBtn.textContent = buttonText;
  dom.overlay.classList.remove('hidden');
}

/**
 * Hide the modal overlay.
 */
function hideOverlay() {
  dom.overlay.classList.add('hidden');
}

/**
 * Transition the game state machine and update the overlay UI accordingly.
 * @param {string} newState
 */
function setGameState(newState) {
  gameState = newState;
  dom.overlay.dataset.state = newState;
  resetInput();

  if (newState === GAME_STATES.START) {
    overlayCooldown = 0;
    showOverlay(
      'G0046: MOON WALKER',
      'Master low-gravity arcs to reach the extraction beacon.',
      'Controls: A/D or Arrows to Move • Space/W/Up to Jump',
      'Launch Mission'
    );
  } else if (newState === GAME_STATES.PLAYING) {
    overlayCooldown = 0;
    hideOverlay();
    dom.overlayBtn.blur();
  } else if (newState === GAME_STATES.LEVEL_CLEAR) {
    overlayCooldown = 0.25;
    showOverlay(
      'SECTOR 1 CLEARED',
      'Prepare for Orbital Patrols in Level 2.',
      `Score: ${score}  •  Time: ${formatTime(elapsedTime)}`,
      'Continue to Level 2'
    );
  } else if (newState === GAME_STATES.GAME_OVER) {
    overlayCooldown = 0.25;
    showOverlay(
      'MISSION FAILED',
      'You drifted into a lunar hazard or crater pit.',
      `Score: ${score}  •  Time: ${formatTime(elapsedTime)}`,
      'Retry Mission'
    );
  } else if (newState === GAME_STATES.WIN) {
    overlayCooldown = 0.25;
    showOverlay(
      'EXTRACTION COMPLETE',
      'All lunar sectors cleared!',
      `Score: ${score}  •  Time: ${formatTime(elapsedTime)}`,
      'Play Again'
    );
  }
}

/**
 * Handle overlay action button clicks and Enter/Space keyboard shortcuts.
 */
function handleOverlayAction() {
  if (gameState === GAME_STATES.START) {
    loadLevel(1);
    setGameState(GAME_STATES.PLAYING);
  } else if (gameState === GAME_STATES.LEVEL_CLEAR) {
    loadLevel(2);
    setGameState(GAME_STATES.PLAYING);
  } else if (gameState === GAME_STATES.GAME_OVER || gameState === GAME_STATES.WIN) {
    loadLevel(1);
    setGameState(GAME_STATES.PLAYING);
  }
}

const soundFX = (() => {
  let audioCtx = null;

  /**
   * Lazily create and resume the Web Audio context on user interaction.
   * @returns {AudioContext|null}
   */
  function getContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      if (!audioCtx) {
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  /**
   * Schedule a single synthesized oscillator tone with an exponential gain fade.
   */
  function playTone({ type = 'sine', startFreq, endFreq = startFreq, duration, gain = 0.12, delay = 0 }) {
    try {
      const ctxAudio = getContext();
      if (!ctxAudio) {
        return;
      }

      const now = ctxAudio.currentTime + delay;
      const osc = ctxAudio.createOscillator();
      const gainNode = ctxAudio.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + duration);
      }

      gainNode.gain.setValueAtTime(gain, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gainNode);
      gainNode.connect(ctxAudio.destination);

      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Gracefully ignore audio errors in restricted environments
    }
  }

  return {
    unlock() {
      getContext();
    },
    playJump() {
      playTone({ type: 'triangle', startFreq: 190, endFreq: 420, duration: 0.16, gain: 0.12 });
    },
    playLand() {
      playTone({ type: 'sine', startFreq: 110, endFreq: 55, duration: 0.08, gain: 0.08 });
    },
    playCrystal() {
      playTone({ type: 'sine', startFreq: 587.33, duration: 0.09, gain: 0.12, delay: 0 });
      playTone({ type: 'sine', startFreq: 880, duration: 0.12, gain: 0.12, delay: 0.07 });
    },
    playLevelClear() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        playTone({ type: 'triangle', startFreq: freq, duration: 0.14, gain: 0.12, delay: idx * 0.08 });
      });
    },
    playWin() {
      this.playLevelClear();
    },
    playGameOver() {
      playTone({ type: 'sawtooth', startFreq: 220, endFreq: 95, duration: 0.35, gain: 0.11 });
    },
  };
})();

dom.restartBtn.addEventListener('click', () => {
  soundFX.unlock();
  restartMission();
});

dom.overlayBtn.addEventListener('click', () => {
  soundFX.unlock();
  handleOverlayAction();
});

/**
 * Fill the viewport with a deep lunar-night sky gradient and a subtle bottom horizon glow.
 */
function clearCanvas() {
  const { width, height } = GAME_CONFIG;

  const skyGradient = ctx.createLinearGradient(0, 0, 0, height);
  skyGradient.addColorStop(0, '#050811');
  skyGradient.addColorStop(1, '#0c1428');
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, width, height);

  const horizonGlow = ctx.createLinearGradient(0, height - 90, 0, height);
  horizonGlow.addColorStop(0, 'rgba(56, 189, 248, 0)');
  horizonGlow.addColorStop(1, 'rgba(56, 189, 248, 0.14)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, height - 90, width, 90);
}

const MAX_DELTA_TIME = 0.05;

let lastTimestamp = 0;
let animationFrameId = null;

/**
 * Update horizontal velocity with lunar acceleration/air control, friction, and position.
 * @param {number} dt
 */
function updatePlayerHorizontal(dt) {
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

  if (moveDir > 0) {
    player.facing = 'right';
  } else if (moveDir < 0) {
    player.facing = 'left';
  }

  if (moveDir !== 0) {
    const accel =
      PHYSICS_CONFIG.moveAccel * (player.isGrounded ? 1 : PHYSICS_CONFIG.airControlFactor);
    player.vx += moveDir * accel * dt;
  } else {
    const damping = player.isGrounded ? PHYSICS_CONFIG.groundFriction : PHYSICS_CONFIG.airDrag;
    player.vx *= Math.pow(damping, dt * 60);
    if (Math.abs(player.vx) < 2) {
      player.vx = 0;
    }
  }

  player.vx = Math.max(-PHYSICS_CONFIG.maxSpeedX, Math.min(player.vx, PHYSICS_CONFIG.maxSpeedX));
  player.x += player.vx * dt;
}

/**
 * Apply lunar gravity, clamp terminal velocity, and integrate vertical position.
 * @param {number} dt
 */
function updatePlayerVertical(dt) {
  player.vy += PHYSICS_CONFIG.gravity * dt;

  if (player.vy > PHYSICS_CONFIG.maxFallSpeed) {
    player.vy = PHYSICS_CONFIG.maxFallSpeed;
  }

  player.y += player.vy * dt;
}

/**
 * Spawn lightweight particles with randomized spread velocities and lifespans.
 * @param {number} x
 * @param {number} y
 * @param {number} count
 * @param {Object} [options]
 */
function spawnParticles(x, y, count, options = {}) {
  const {
    colors = ['#e2e8f0'],
    speedMin = 20,
    speedMax = 90,
    angleMin = 0,
    angleMax = Math.PI * 2,
    radiusMin = 1.5,
    radiusMax = 3.5,
    lifeMin = 0.25,
    lifeMax = 0.55,
    gravity = 120,
  } = options;

  for (let i = 0; i < count; i++) {
    const angle = angleMin + Math.random() * (angleMax - angleMin);
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    const maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: radiusMin + Math.random() * (radiusMax - radiusMin),
      color: colors[i % colors.length],
      life: maxLife,
      maxLife,
      gravity,
    });
  }
}

/**
 * Trigger lunar jump impulse when grounded and apply variable jump height damping.
 */
function handlePlayerJump() {
  if (input.jumpPressed && player.isGrounded) {
    player.vy = PHYSICS_CONFIG.jumpImpulse;
    player.isGrounded = false;
    soundFX.playJump();
    spawnParticles(player.x + player.width / 2, player.y + player.height, 8, {
      colors: ['#38bdf8', '#e2e8f0'],
      speedMin: 35,
      speedMax: 105,
      angleMin: Math.PI * 0.15,
      angleMax: Math.PI * 0.85,
      radiusMin: 1.5,
      radiusMax: 3.2,
      lifeMin: 0.2,
      lifeMax: 0.45,
      gravity: 160,
    });
  }

  if (!input.jump && player.vy < -120) {
    player.vy *= 0.85;
  }

  input.jumpPressed = false;
}

/**
 * Check whether two axis-aligned bounding boxes intersect.
 * @param {{ x: number, y: number, width: number, height: number }} rectA
 * @param {{ x: number, y: number, width: number, height: number }} rectB
 * @returns {boolean}
 */
function isAABBOverlapping(rectA, rectB) {
  return (
    rectA.x < rectB.x + rectB.width &&
    rectA.x + rectA.width > rectB.x &&
    rectA.y < rectB.y + rectB.height &&
    rectA.y + rectA.height > rectB.y
  );
}

/**
 * Compute horizontal and vertical penetration depths between two AABBs.
 * @param {{ x: number, y: number, width: number, height: number }} rectA
 * @param {{ x: number, y: number, width: number, height: number }} rectB
 * @returns {{ overlapX: number, overlapY: number }}
 */
function getOverlapDepth(rectA, rectB) {
  const overlapX =
    Math.min(rectA.x + rectA.width, rectB.x + rectB.width) - Math.max(rectA.x, rectB.x);
  const overlapY =
    Math.min(rectA.y + rectA.height, rectB.y + rectB.height) - Math.max(rectA.y, rectB.y);

  return {
    overlapX: Math.max(0, overlapX),
    overlapY: Math.max(0, overlapY),
  };
}

/**
 * Resolve player collisions against platforms (top, ceiling, and sides) and update grounded state.
 */
function resolvePlatformCollisions() {
  const wasGrounded = player.isGrounded;
  player.isGrounded = false;

  for (const platform of platforms) {
    if (!isAABBOverlapping(player, platform)) {
      continue;
    }

    const { overlapX, overlapY } = getOverlapDepth(player, platform);

    if (overlapY <= overlapX) {
      if (player.vy >= 0 && player.y + player.height - overlapY <= platform.y + 4) {
        player.y = platform.y - player.height;
        player.vy = 0;
        player.isGrounded = true;
      } else if (player.vy < 0) {
        player.y = platform.y + platform.height;
        player.vy = 0;
      }
    } else {
      const playerCenterX = player.x + player.width / 2;
      const platformCenterX = platform.x + platform.width / 2;

      if (playerCenterX < platformCenterX) {
        player.x = platform.x - player.width;
        if (player.vx > 0) {
          player.vx = 0;
        }
      } else {
        player.x = platform.x + platform.width;
        if (player.vx < 0) {
          player.vx = 0;
        }
      }
    }
  }

  if (!wasGrounded && player.isGrounded) {
    soundFX.playLand();
    spawnParticles(player.x + player.width / 2, player.y + player.height, 7, {
      colors: ['#94a3b8', '#cbd5e1'],
      speedMin: 25,
      speedMax: 80,
      angleMin: Math.PI * 1.05,
      angleMax: Math.PI * 1.95,
      radiusMin: 1.5,
      radiusMax: 3.5,
      lifeMin: 0.25,
      lifeMax: 0.5,
      gravity: 90,
    });
  }
}

/**
 * Handle player falling into a lunar pit below the viewport.
 */
function onPlayerPitFall() {
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }
  soundFX.playGameOver();
  setGameState(GAME_STATES.GAME_OVER);
}

/**
 * Clamp player within canvas walls/ceiling and detect bottom pit falls.
 */
function enforceWorldBounds() {
  if (player.x < 0) {
    player.x = 0;
    if (player.vx < 0) {
      player.vx = 0;
    }
  } else if (player.x + player.width > GAME_CONFIG.width) {
    player.x = GAME_CONFIG.width - player.width;
    if (player.vx > 0) {
      player.vx = 0;
    }
  }

  if (player.y < 0) {
    player.y = 0;
    if (player.vy < 0) {
      player.vy = 0;
    }
  }

  if (player.y > GAME_CONFIG.height) {
    onPlayerPitFall();
  }
}

/**
 * Handle reaching the extraction beacon for the current level.
 */
function onLevelGoalReached() {
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  if (currentLevel === 1) {
    soundFX.playLevelClear();
    setGameState(GAME_STATES.LEVEL_CLEAR);
  } else {
    soundFX.playWin();
    setGameState(GAME_STATES.WIN);
  }
}

/**
 * Check whether the player has overlapped the active extraction beacon.
 */
function checkGoalReached() {
  if (goalBeacon.active && isAABBOverlapping(player, goalBeacon)) {
    onLevelGoalReached();
  }
}

/**
 * Update all active moving blockers for the current frame.
 * @param {number} dt
 */
function updateBlockers(dt) {
  for (const blocker of blockers) {
    blocker.update(dt);
  }
}

/**
 * Handle player colliding with a moving hazard blocker.
 */
function onPlayerHazardHit() {
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }
  soundFX.playGameOver();
  setGameState(GAME_STATES.GAME_OVER);
}

/**
 * Check player collisions against moving blockers using a 2px forgiving inner hitbox padding.
 */
function checkBlockerCollisions() {
  const padding = 2;

  for (const blocker of blockers) {
    const paddedHitbox = {
      x: blocker.x + padding,
      y: blocker.y + padding,
      width: Math.max(0, blocker.width - padding * 2),
      height: Math.max(0, blocker.height - padding * 2),
    };

    if (isAABBOverlapping(player, paddedHitbox)) {
      onPlayerHazardHit();
      break;
    }
  }
}

/**
 * Handle player crystal collection and score updates.
 */
function updateCrystals() {
  for (const crystal of crystals) {
    if (!crystal.collected && isAABBOverlapping(player, crystal)) {
      crystal.collected = true;
      score += 100;
      dom.hudScore.textContent = `Score: ${score}`;
      soundFX.playCrystal();
      spawnParticles(crystal.x + crystal.width / 2, crystal.y + crystal.height / 2, 10, {
        colors: ['#fde047', '#38bdf8'],
        speedMin: 40,
        speedMax: 130,
        radiusMin: 1.5,
        radiusMax: 3.2,
        lifeMin: 0.3,
        lifeMax: 0.6,
        gravity: 60,
      });
    }
  }
}

/**
 * Update active particles and remove expired ones.
 * @param {number} dt
 */
function updateParticles(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    p.life -= dt;
  }

  particles = particles.filter((p) => p.life > 0);
}

/**
 * Advance game state by a frame-rate-independent delta time in seconds.
 * @param {number} dt
 */
function update(dt) {
  starfieldTime += dt;
  goalBeacon.pulsePhase += dt * 3;
  crystalAnimPhase += dt * 4;
  overlayCooldown = Math.max(0, overlayCooldown - dt);

  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  elapsedTime += dt;
  updateBlockers(dt);
  checkBlockerCollisions();
  handlePlayerJump();
  updatePlayerHorizontal(dt);
  updatePlayerVertical(dt);
  resolvePlatformCollisions();
  enforceWorldBounds();
  updateCrystals();
  updateParticles(dt);
  checkGoalReached();
  updateHUD();
}

/**
 * Draw a rounded rectangle path on the 2D canvas context.
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {number} radius
 */
function drawRoundedRect(x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Render the 2D astronaut inside the player's hitbox with directional facing.
 */
function drawPlayer() {
  const { x, y, width, height, facing, isGrounded } = player;
  const facingRight = facing === 'right';
  const bootOffset = isGrounded ? 0 : -2;

  ctx.save();

  // Life-support backpack on the side opposite the facing direction
  const packX = facingRight ? x + 1 : x + width - 6;
  ctx.fillStyle = '#64748b';
  drawRoundedRect(packX, y + 15, 5, 13, 2);
  ctx.fill();

  // Spacesuit torso
  ctx.fillStyle = '#e2e8f0';
  drawRoundedRect(x + 6, y + 14, width - 12, 15, 4);
  ctx.fill();

  // Chest control panel accent
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x + 10, y + 18, 8, 4);

  // Lunar boots (with subtle tuck when airborne)
  const bootY = y + height - 9 + bootOffset;
  ctx.fillStyle = '#475569';
  drawRoundedRect(x + 7, bootY, 6, 9, 2);
  ctx.fill();
  drawRoundedRect(x + width - 13, bootY, 6, 9, 2);
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x + 7, bootY + 6, 6, 2);
  ctx.fillRect(x + width - 13, bootY + 6, 6, 2);

  // Astronaut helmet
  ctx.fillStyle = '#f8fafc';
  drawRoundedRect(x + 5, y, width - 10, 15, 6);
  ctx.fill();

  // Reflective cyan visor on the facing side
  const visorX = facingRight ? x + width - 15 : x + 6;
  ctx.fillStyle = '#38bdf8';
  drawRoundedRect(visorX, y + 4, 9, 7, 3);
  ctx.fill();

  // Subtle visor glint
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(visorX + (facingRight ? 5 : 2), y + 5, 2, 2);

  ctx.restore();
}

/**
 * Render all lunar terrain platforms with regolith body, rim highlights, and crater details.
 */
function drawPlatforms() {
  ctx.save();

  for (const platform of platforms) {
    const { x, y, width, height } = platform;

    // Dark lunar regolith body
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(x, y, width, height, 4);
    ctx.fill();

    // Crisp slate top surface rim and cyan highlight line
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x, y, width, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x, y, width, 1.5);

    // Subtle lunar crater/panel detail marks
    ctx.fillStyle = '#0f172a';
    const markStep = 36;
    for (let offset = 16; offset < width - 16; offset += markStep) {
      ctx.beginPath();
      ctx.ellipse(x + offset, y + Math.min(height - 8, 12), 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle outer border
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    drawRoundedRect(x + 0.5, y + 0.5, width - 1, height - 1, 4);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Render the sci-fi lunar extraction beacon with pulsing energy beam and floating core.
 */
function drawGoalBeacon() {
  if (!goalBeacon.active) {
    return;
  }

  const { x, y, width, height, pulsePhase } = goalBeacon;
  const centerX = x + width / 2;
  const pulse = (Math.sin(pulsePhase) + 1) / 2;
  const beamWidth = 10 + pulse * 8;
  const beamAlpha = 0.25 + pulse * 0.25;

  ctx.save();

  // Vertical glowing cyan/emerald extraction beam
  const beamGradient = ctx.createLinearGradient(0, y + height - 6, 0, y);
  beamGradient.addColorStop(0, `rgba(52, 211, 153, ${beamAlpha + 0.15})`);
  beamGradient.addColorStop(0.6, `rgba(34, 211, 238, ${beamAlpha})`);
  beamGradient.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = beamGradient;
  ctx.fillRect(centerX - beamWidth / 2, y + 6, beamWidth, height - 12);

  // Inner bright core beam
  ctx.fillStyle = `rgba(167, 243, 208, ${0.4 + pulse * 0.35})`;
  ctx.fillRect(centerX - 2, y + 10, 4, height - 16);

  // Metallic base pad on the platform surface
  ctx.fillStyle = '#475569';
  drawRoundedRect(x + 2, y + height - 8, width - 4, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#34d399';
  ctx.fillRect(x + 8, y + height - 9, width - 16, 2);

  // Floating diamond energy core at the top
  const coreY = y + 12 + Math.sin(pulsePhase * 1.2) * 3;
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.moveTo(centerX, coreY - 8);
  ctx.lineTo(centerX + 8, coreY);
  ctx.lineTo(centerX, coreY + 8);
  ctx.lineTo(centerX - 8, coreY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ecfeff';
  ctx.beginPath();
  ctx.moveTo(centerX, coreY - 4);
  ctx.lineTo(centerX + 4, coreY);
  ctx.lineTo(centerX, coreY + 4);
  ctx.lineTo(centerX - 4, coreY);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Render all moving hazard blockers with armored cores and pulsing plasma highlights.
 */
function drawBlockers() {
  ctx.save();

  for (const blocker of blockers) {
    const { x, y, width, height, pulsePhase } = blocker;
    const pulse = (Math.sin(pulsePhase) + 1) / 2;

    // Dark crimson/charcoal armored body
    ctx.fillStyle = '#1f1224';
    drawRoundedRect(x, y, width, height, 4);
    ctx.fill();

    // Inner crimson casing
    ctx.fillStyle = '#991b1b';
    drawRoundedRect(x + 2, y + 2, width - 4, height - 4, 3);
    ctx.fill();

    // Pulsing plasma core
    const coreWidth = Math.max(6, width * 0.45);
    const coreHeight = Math.max(6, height * 0.45);
    const coreX = x + (width - coreWidth) / 2;
    const coreY = y + (height - coreHeight) / 2;
    ctx.fillStyle = `rgba(251, 113, 133, ${0.45 + pulse * 0.5})`;
    drawRoundedRect(coreX, coreY, coreWidth, coreHeight, 2);
    ctx.fill();

    // Glowing hazard border
    ctx.strokeStyle = pulse > 0.5 ? '#fb7185' : '#f43f5e';
    ctx.lineWidth = 1.5;
    drawRoundedRect(x + 0.5, y + 0.5, width - 1, height - 1, 4);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Render uncollected lunar crystals as gently bobbing glowing diamond shards.
 */
function drawCrystals() {
  ctx.save();

  crystals.forEach((crystal, index) => {
    if (crystal.collected) {
      return;
    }

    const bobOffset = Math.sin(crystalAnimPhase + index * 1.1) * 3;
    const centerX = crystal.x + crystal.width / 2;
    const centerY = crystal.y + crystal.height / 2 + bobOffset;
    const halfW = crystal.width / 2;
    const halfH = crystal.height / 2;

    // Outer glow
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.arc(centerX, centerY, halfW + 4, 0, Math.PI * 2);
    ctx.fill();

    // Cyan outer diamond shard
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - halfH);
    ctx.lineTo(centerX + halfW, centerY);
    ctx.lineTo(centerX, centerY + halfH);
    ctx.lineTo(centerX - halfW, centerY);
    ctx.closePath();
    ctx.fill();

    // Warm amber inner core
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - halfH * 0.45);
    ctx.lineTo(centerX + halfW * 0.45, centerY);
    ctx.lineTo(centerX, centerY + halfH * 0.45);
    ctx.lineTo(centerX - halfW * 0.45, centerY);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}

/**
 * Render the twinkling parallax starfield and distant blue-marble Earth.
 */
function drawStarfield() {
  const { width } = GAME_CONFIG;

  ctx.save();

  for (const star of stars) {
    const rawX = star.x - player.x * star.parallax;
    const starX = ((rawX % width) + width) % width;
    const alpha = Math.max(
      0.1,
      Math.min(1, star.baseAlpha + Math.sin(starfieldTime * star.twinkleSpeed + star.twinklePhase) * 0.25)
    );

    ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
    ctx.beginPath();
    ctx.arc(starX, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant blue-marble Earth in the upper-right sky
  const earthX = 640;
  const earthY = 95;
  const earthRadius = 28;

  const atmoGlow = ctx.createRadialGradient(
    earthX,
    earthY,
    earthRadius * 0.7,
    earthX,
    earthY,
    earthRadius * 1.7
  );
  atmoGlow.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
  atmoGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = atmoGlow;
  ctx.beginPath();
  ctx.arc(earthX, earthY, earthRadius * 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(earthX, earthY, earthRadius, 0, Math.PI * 2);
  ctx.clip();

  const oceanGrad = ctx.createLinearGradient(
    earthX - earthRadius,
    earthY - earthRadius,
    earthX + earthRadius,
    earthY + earthRadius
  );
  oceanGrad.addColorStop(0, '#38bdf8');
  oceanGrad.addColorStop(0.55, '#0284c7');
  oceanGrad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(earthX - earthRadius, earthY - earthRadius, earthRadius * 2, earthRadius * 2);

  // Subtle landmass / cloud swirls
  ctx.fillStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.beginPath();
  ctx.ellipse(earthX - 8, earthY - 6, 9, 5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(earthX + 4, earthY + 8, 7, 4, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Crescent night-side shadow
  ctx.fillStyle = 'rgba(5, 8, 17, 0.68)';
  ctx.beginPath();
  ctx.arc(earthX + 12, earthY + 6, earthRadius * 1.02, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

/**
 * Render active particles with fade-out alpha.
 */
function drawParticles() {
  ctx.save();

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Render the current frame to the 2D canvas.
 */
function render() {
  clearCanvas();
  drawStarfield();
  drawPlatforms();
  drawCrystals();
  drawBlockers();
  drawGoalBeacon();
  drawPlayer();
  drawParticles();
}

/**
 * Main requestAnimationFrame loop with clamped delta time.
 * @param {DOMHighResTimeStamp} timestamp
 */
function gameLoop(timestamp) {
  const dt = Math.max(0, Math.min((timestamp - lastTimestamp) / 1000, MAX_DELTA_TIME));
  lastTimestamp = timestamp;

  update(dt);
  render();

  animationFrameId = requestAnimationFrame(gameLoop);
}

/**
 * Initialize engine timing and start the main game loop.
 */
function startEngine() {
  loadLevel(1);
  setGameState(GAME_STATES.START);
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
  }
  lastTimestamp = performance.now();
  animationFrameId = requestAnimationFrame(gameLoop);
}

startEngine();

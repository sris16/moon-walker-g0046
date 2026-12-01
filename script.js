'use strict';

const GAME_CONFIG = {
  width: 800,
  height: 540,
  debug: false,
};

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

clearCanvas();

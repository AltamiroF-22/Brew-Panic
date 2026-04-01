/**
 * main.js
 * Responsabilidade: Configuração do Phaser e registro de cenas — ponto de entrada do jogo
 * Depende de: BootScene.js, GameScene.js, constants.js
 */

import { GAME_WIDTH, GAME_HEIGHT } from './config/constants.js';
import BootScene from './scenes/BootScene.js';
import GameScene from './scenes/GameScene.js';

const config = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#1a1030',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, GameScene],
  parent: 'game-container',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};

// DebugConsole.system('main: starting Phaser', config)
const game = new Phaser.Game(config);

// Prevent the Phaser canvas from intercepting mouse events so that HTML
// overlays (DebugConsole, etc.) can receive clicks normally.
game.canvas.style.pointerEvents = 'none';

/**
 * BootScene.js
 * Responsabilidade: Inicializa o Poki SDK, carrega assets e transiciona para GameScene
 * Depende de: PokiService.js
 */

import PokiService from '../systems/PokiService.js';
import { PLAYER_FRAME_WIDTH, PLAYER_FRAME_HEIGHT } from '../config/constants.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  /**
   * init() roda antes de preload — inicializa o SDK aqui.
   * Phaser aguarda a Promise antes de continuar.
   */
  init() {
    // SDK deve ser inicializado antes de qualquer asset ser carregado
    return PokiService.init();
  }

  preload() {
    this.load.image('floor',       'assets/sprites/floor.png');
    this.load.image('shop_floor',  'assets/sprites/shop_floor.png');
    this.load.image('counter',     'assets/sprites/counter.png');
    this.load.spritesheet('player', 'assets/sprites/player.png', {
      frameWidth: PLAYER_FRAME_WIDTH,
      frameHeight: PLAYER_FRAME_HEIGHT,
    });
  }

  create() {
    // Sinaliza ao Poki que o carregamento terminou
    PokiService.loadingFinished();

    // Quebra comercial opcional entre loading e gameplay
    PokiService.commercialBreak().then(() => {
      // DebugConsole.system('BootScene: iniciando GameScene')
      this.scene.start('GameScene');
    });
  }
}

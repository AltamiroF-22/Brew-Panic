/**
 * Player.js
 * Responsabilidade: Personagem controlável pelo jogador — movimento WASD/setas, animações por direção
 * Depende de: constants.js
 */

import { PLAYER_SPEED, PLAYER_SCALE, PLAYER_FRAME_WIDTH, PLAYER_FRAME_HEIGHT } from '../config/constants.js';

// Nomes das animações
const ANIM = {
  IDLE:           'idle',
  WALK_DOWN:      'walk-down',
  WALK_DOWN_SIDE: 'walk-down-right',
  WALK_SIDE:      'walk-right',
  WALK_UP_SIDE:   'walk-up-right',
  WALK_UP:        'walk-up',
};

const FRAME_RATE = 8;

export default class Player {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   */
  constructor(scene, x, y) {
    this.scene = scene;

    // Sprite com física
    this.sprite = scene.physics.add.sprite(x, y, 'player', 0);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setScale(PLAYER_SCALE);
    this.sprite.setBlendMode(Phaser.BlendModes.NORMAL);
    this.sprite.body.setSize(PLAYER_FRAME_WIDTH * PLAYER_SCALE, PLAYER_FRAME_HEIGHT * PLAYER_SCALE);
    this.sprite.setDepth(10);

    this._createAnims();

    this.sprite.play(ANIM.IDLE);

    // Input
    this._cursors = scene.input.keyboard.createCursorKeys();
    this._wasd = scene.input.keyboard.addKeys({
      up:    Phaser.Input.Keyboard.KeyCodes.W,
      down:  Phaser.Input.Keyboard.KeyCodes.S,
      left:  Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });

    // DebugConsole.system('Player: created', { x, y })
  }

  // ─── Animações ────────────────────────────────────────────────────────────

  _createAnims() {
    const anims = this.scene.anims;

    // Evita recriar se a cena for reiniciada
    if (anims.exists(ANIM.IDLE)) return;

    const cfg = (key, start, end) => ({
      key,
      frames: anims.generateFrameNumbers('player', { start, end }),
      frameRate: FRAME_RATE,
      repeat: -1,
    });

    anims.create(cfg(ANIM.IDLE,           0,  3));
    anims.create(cfg(ANIM.WALK_DOWN,      4,  7));
    anims.create(cfg(ANIM.WALK_DOWN_SIDE, 8,  11));
    anims.create(cfg(ANIM.WALK_SIDE,      12, 15));
    anims.create(cfg(ANIM.WALK_UP_SIDE,   16, 19));
    anims.create(cfg(ANIM.WALK_UP,        20, 23));
  }

  // ─── Update ───────────────────────────────────────────────────────────────

  update() {
    const { left, right, up, down } = this._cursors;
    const wasd = this._wasd;

    const goLeft  = left.isDown  || wasd.left.isDown;
    const goRight = right.isDown || wasd.right.isDown;
    const goUp    = up.isDown    || wasd.up.isDown;
    const goDown  = down.isDown  || wasd.down.isDown;

    let vx = 0;
    let vy = 0;

    if (goLeft)  vx = -PLAYER_SPEED;
    if (goRight) vx =  PLAYER_SPEED;
    if (goUp)    vy = -PLAYER_SPEED;
    if (goDown)  vy =  PLAYER_SPEED;

    // Normaliza diagonal
    if (vx !== 0 && vy !== 0) {
      const f = 1 / Math.SQRT2;
      vx *= f;
      vy *= f;
    }

    this.sprite.body.setVelocity(vx, vy);

    this._updateAnim(goLeft, goRight, goUp, goDown, vx, vy);
  }

  _updateAnim(goLeft, goRight, goUp, goDown, vx, vy) {
    const moving = vx !== 0 || vy !== 0;

    if (!moving) {
      this.sprite.play(ANIM.IDLE, true);
      return;
    }

    // Direções espelhadas usam flipX — lado direito é a fonte
    const facingLeft = goLeft && !goRight;

    if (goUp && !goDown) {
      if (goLeft || goRight) {
        // diagonal cima
        this.sprite.play(ANIM.WALK_UP_SIDE, true);
        this.sprite.setFlipX(facingLeft);
      } else {
        this.sprite.play(ANIM.WALK_UP, true);
        this.sprite.setFlipX(false);
      }
    } else if (goDown && !goUp) {
      if (goLeft || goRight) {
        // diagonal baixo
        this.sprite.play(ANIM.WALK_DOWN_SIDE, true);
        this.sprite.setFlipX(facingLeft);
      } else {
        this.sprite.play(ANIM.WALK_DOWN, true);
        this.sprite.setFlipX(false);
      }
    } else {
      // horizontal puro
      this.sprite.play(ANIM.WALK_SIDE, true);
      this.sprite.setFlipX(facingLeft);
    }
  }

  destroy() {
    this.sprite.destroy();
  }
}

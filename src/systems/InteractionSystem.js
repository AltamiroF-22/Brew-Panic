/**
 * InteractionSystem.js
 * Responsabilidade: Detecta proximidade entre jogador e interatables, exibe prompt "E",
 *                   e despacha interact() ao pressionar a tecla de ação
 * Depende de: constants.js, DebugConsole.js
 */

import { INTERACTION_RADIUS } from '../config/constants.js';
import DebugConsole from '../ui/DebugConsole.js';

export default class InteractionSystem {
  /**
   * @param {Phaser.Scene}  scene
   * @param {import('../entities/Player.js').default} player
   * @param {import('../entities/interactables/Interactable.js').default[]} interactables
   */
  constructor(scene, player, interactables) {
    this._scene         = scene;
    this._player        = player;
    this._interactables = interactables;
    this._active        = null;

    // Floating "E" prompt — sits above the nearest interactable
    this._prompt = scene.add.text(0, 0, '[E]', {
      fontSize:         '14px',
      color:            '#ffd700',
      backgroundColor:  '#00000099',
      padding:          { x: 4, y: 2 },
    })
      .setOrigin(0.5, 1)
      .setDepth(20)
      .setVisible(false);

    // Interaction keys
    this._keyE     = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this._keySpace = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    DebugConsole.system('InteractionSystem: initialized', { count: interactables.length });
  }

  // ─── Update ───────────────────────────────────────────────────────────────

  update() {
    const px = this._player.sprite.x;
    const py = this._player.sprite.y;

    const nearest = this._findNearest(px, py);

    // Log enter / exit transitions
    if (nearest !== this._active) {
      if (this._active) {
        DebugConsole.system('InteractionSystem: exited range', { id: this._active.id });
      }
      if (nearest) {
        DebugConsole.system('InteractionSystem: entered range', { id: nearest.id });
      }
      this._active = nearest;
    }

    if (nearest) {
      // Place prompt above the interactable's top-center
      this._prompt
        .setPosition(nearest.x, nearest.y - nearest.h / 2 - 8)
        .setVisible(true);

      // Fire interact on key press
      if (Phaser.Input.Keyboard.JustDown(this._keyE) ||
          Phaser.Input.Keyboard.JustDown(this._keySpace)) {
        nearest.interact(this._player);
        DebugConsole.system('InteractionSystem: interact fired', { id: nearest.id });
      }
    } else {
      this._prompt.setVisible(false);
    }
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  /**
   * Returns the currently active (nearest in-range) interactable, or null.
   * @returns {import('../entities/interactables/Interactable.js').default | null}
   */
  getActiveInteractable() {
    return this._active;
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  /**
   * Returns the nearest interactable within INTERACTION_RADIUS of the player,
   * measured as distance from player center to the nearest point on the
   * interactable's bounding rectangle.
   *
   * @param {number} px  player center X
   * @param {number} py  player center Y
   * @returns {import('../entities/interactables/Interactable.js').default | null}
   */
  _findNearest(px, py) {
    let nearest  = null;
    let minDist  = Infinity;

    for (const item of this._interactables) {
      const dist = this._rectDist(px, py, item);
      if (dist <= INTERACTION_RADIUS && dist < minDist) {
        minDist = dist;
        nearest = item;
      }
    }

    return nearest;
  }

  /**
   * Distance from point (px, py) to the nearest point on the item's AABB.
   * Returns 0 when the point is inside the rectangle.
   */
  _rectDist(px, py, item) {
    const halfW   = item.w / 2;
    const halfH   = item.h / 2;
    const nearestX = Math.max(item.x - halfW, Math.min(px, item.x + halfW));
    const nearestY = Math.max(item.y - halfH, Math.min(py, item.y + halfH));
    return Phaser.Math.Distance.Between(px, py, nearestX, nearestY);
  }
}

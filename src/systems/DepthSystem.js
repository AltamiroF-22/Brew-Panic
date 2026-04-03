/**
 * DepthSystem.js
 * Responsabilidade: Atualiza o depth de objetos registrados com base na posição Y (Y-sorting)
 * Depende de: DebugConsole.js
 */

import DebugConsole from '../ui/DebugConsole.js';

export default class DepthSystem {
  constructor() {
    this._objects     = [];
    this._initialized = false;
  }

  /** Register a Phaser game object for Y-based depth sorting. */
  add(gameObject) {
    this._objects.push(gameObject);
  }

  /** Unregister a game object. */
  remove(gameObject) {
    const idx = this._objects.indexOf(gameObject);
    if (idx !== -1) this._objects.splice(idx, 1);
  }

  /**
   * Call every frame from GameScene.update().
   * Each object's depth = its Y center + half its display height (bottom edge).
   * This ensures objects higher on screen render behind objects lower on screen.
   */
  update() {
    if (!this._initialized) {
      DebugConsole.system('DepthSystem: active', { objects: this._objects.length });
      this._initialized = true;
    }

    for (const obj of this._objects) {
      obj.setDepth(obj.y + obj.displayHeight / 2);
    }
  }
}

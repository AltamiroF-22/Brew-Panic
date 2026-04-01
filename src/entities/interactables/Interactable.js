/**
 * Interactable.js
 * Responsabilidade: Classe base para todos os objetos interagíveis do mapa
 * Depende de: nada
 */

export default class Interactable {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x          center X
   * @param {number} y          center Y
   * @param {number} w          width
   * @param {number} h          height
   * @param {object} [opts]
   * @param {string}  [opts.id]
   * @param {number}  [opts.color]       fill color (hex number)
   * @param {number}  [opts.strokeColor] border color (hex number)
   * @param {number}  [opts.strokeWidth] border width in px (default 2)
   * @param {string}  [opts.label]       text shown on the element
   * @param {object}  [opts.labelStyle]  Phaser text style overrides
   * @param {number}  [opts.depth]       render depth (default 4)
   */
  constructor(scene, x, y, w, h, opts = {}) {
    this.scene = scene;
    this.x     = x;
    this.y     = y;
    this.w     = w;
    this.h     = h;
    this.id    = opts.id   ?? `interactable_${x}_${y}`;
    this.label = opts.label ?? '';

    const depth = opts.depth ?? 4;

    // ── Visual rectangle ─────────────────────────────────────────────────────
    this._rect = scene.add.rectangle(x, y, w, h, opts.color ?? 0x888888);
    if (opts.strokeColor !== undefined) {
      this._rect.setStrokeStyle(opts.strokeWidth ?? 2, opts.strokeColor);
    }
    this._rect.setDepth(depth);

    // ── Optional label ───────────────────────────────────────────────────────
    if (opts.label) {
      const style = Object.assign(
        { fontSize: '11px', color: '#ffffff', align: 'center' },
        opts.labelStyle ?? {}
      );
      this._label = scene.add
        .text(x, y, opts.label, style)
        .setOrigin(0.5, 0.5)
        .setDepth(depth + 1);
    }
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  /**
   * Returns the Phaser game object — used by MapBuilder to add to staticGroup.
   * @returns {Phaser.GameObjects.Rectangle}
   */
  getGameObject() {
    return this._rect;
  }

  /**
   * Called when player presses the interact key while in range.
   * Override in subclasses (M3+).
   * @param {import('../Player.js').default} _player
   */
  // eslint-disable-next-line no-unused-vars
  interact(_player) {
    // stub — override in subclasses
  }

  destroy() {
    this._rect.destroy();
    if (this._label) this._label.destroy();
  }
}

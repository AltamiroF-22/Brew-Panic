/**
 * CameraSystem.js
 * Responsabilidade: Gerencia toda a lógica de câmera — follow suave, bounds, zoom
 * Depende de: constants.js
 */

import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  CAMERA_LERP,
  CAMERA_ZOOM_DEFAULT,
  CAMERA_ZOOM_DURATION,
} from '../config/constants.js';

export default class CameraSystem {
  /**
   * @param {Phaser.Cameras.Scene2D.Camera} camera  — scene.cameras.main
   * @param {Phaser.Physics.Arcade.Image}   target  — sprite to follow
   */
  constructor(camera, target) {
    this._camera = camera;
    this._target = target;

    this._configure();

    // DebugConsole.system('CameraSystem: initialized', {
    //   worldW: WORLD_WIDTH, worldH: WORLD_HEIGHT,
    //   lerp: CAMERA_LERP, zoom: CAMERA_ZOOM_DEFAULT,
    // })
  }

  // ─── Setup ────────────────────────────────────────────────────────────────

  _configure() {
    const cam = this._camera;

    // Keep camera inside world boundaries
    cam.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Smooth follow — lerpX and lerpY control how fast the camera catches the target
    cam.startFollow(this._target, true, CAMERA_LERP, CAMERA_LERP);

    // Apply initial zoom
    cam.setZoom(CAMERA_ZOOM_DEFAULT);
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  /**
   * Swap the follow target (e.g. when switching control between entities).
   * @param {Phaser.GameObjects.GameObject} target
   */
  setTarget(target) {
    this._target = target;
    this._camera.startFollow(target, true, CAMERA_LERP, CAMERA_LERP);
    // DebugConsole.system('CameraSystem: target changed')
  }

  /**
   * Animated zoom transition.
   * @param {number} zoom
   * @param {number} [duration] ms — defaults to CAMERA_ZOOM_DURATION
   */
  zoomTo(zoom, duration = CAMERA_ZOOM_DURATION) {
    this._camera.zoomTo(zoom, duration);
    // DebugConsole.system('CameraSystem: zoomTo', { zoom, duration })
  }

  /**
   * Snap zoom with no animation.
   * @param {number} zoom
   */
  setZoom(zoom) {
    this._camera.setZoom(zoom);
  }

  /**
   * Shake the camera — useful for impactful events.
   * @param {number} [duration] ms
   * @param {number} [intensity] pixels
   */
  shake(duration = 200, intensity = 0.01) {
    this._camera.shake(duration, intensity);
  }

  /**
   * Flash the camera — useful for transitions.
   * @param {number} [duration] ms
   * @param {number} [r] 0-255
   * @param {number} [g] 0-255
   * @param {number} [b] 0-255
   */
  flash(duration = 300, r = 255, g = 255, b = 255) {
    this._camera.flash(duration, r, g, b);
  }

  /**
   * Stop following the current target (e.g. for FULL MAP mode).
   * Call resumeFollow() to restore.
   */
  stopFollow() {
    this._camera.stopFollow();
  }

  /**
   * Resume following the stored target after stopFollow().
   */
  resumeFollow() {
    this._camera.startFollow(this._target, true, CAMERA_LERP, CAMERA_LERP);
  }

  /**
   * Manually scroll the camera to a world position (top-left corner).
   * @param {number} x
   * @param {number} y
   */
  setScroll(x, y) {
    this._camera.setScroll(x, y);
  }

  /** Resize world bounds — call after loading a new map. */
  setWorldBounds(width, height) {
    this._camera.setBounds(0, 0, width, height);
    // DebugConsole.system('CameraSystem: world bounds updated', { width, height })
  }

  get zoom() {
    return this._camera.zoom;
  }
}

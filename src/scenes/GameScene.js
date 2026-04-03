/**
 * GameScene.js
 * Responsabilidade: Cena principal — wires map, player, collision e interaction
 * Depende de: Player.js, CameraSystem.js, MapBuilder.js, InteractionSystem.js,
 *             PokiService.js, DebugConsole.js, constants.js
 */

import { WORLD_WIDTH, WORLD_HEIGHT, FLOOR_TILE_SCALE } from '../config/constants.js';
import Player             from '../entities/Player.js';
import CameraSystem       from '../systems/CameraSystem.js';
import MapBuilder         from '../systems/MapBuilder.js';
import InteractionSystem  from '../systems/InteractionSystem.js';
import DepthSystem        from '../systems/DepthSystem.js';
import PokiService        from '../systems/PokiService.js';
import DebugConsole       from '../ui/DebugConsole.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    // Physics world bounds
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Floor tile — depth -1 so it sits below every map object
    this.add.tileSprite(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 'floor')
      .setOrigin(0, 0)
      .setTileScale(FLOOR_TILE_SCALE)
      .setDepth(-1);

    // Build map — returns static collision group, interactables, spawn points, and depth objects
    const { staticGroup, interactables, spawnPoints, depthObjects } = MapBuilder.build(this);

    // Player spawns at the position defined in constants
    this._player = new Player(this, spawnPoints.player.x, spawnPoints.player.y);

    // Player collides with all static map objects (elements + locked zone walls)
    this.physics.add.collider(this._player.sprite, staticGroup);

    // Interaction proximity system
    this._interaction = new InteractionSystem(this, this._player, interactables);

    // Camera follows player
    this._camera = new CameraSystem(this.cameras.main, this._player.sprite);

    // Y-based depth sorting — player + all map objects sort by their screen Y
    this._depth = new DepthSystem();
    this._depth.add(this._player.sprite);
    for (const obj of depthObjects) {
      this._depth.add(obj);
    }

    PokiService.gameplayStart();

    // Provide live context to the debug overlay (no-op when devmode is off)
    DebugConsole.setContext({
      player:            this._player,
      interactionSystem: this._interaction,
      cameraSystem:      this._camera,
    });

    DebugConsole.system('GameScene: created', {
      spawn: spawnPoints.player,
      interactables: interactables.length,
    });
  }

  update() {
    this._player.update();
    this._interaction.update();
    this._depth.update();
    DebugConsole.update();
  }

  /** Pause gameplay — call before menus, death screen, etc. */
  _pauseGameplay() {
    PokiService.gameplayStop();
    DebugConsole.system('GameScene: gameplay pausado');
  }

  /** Resume gameplay — call after pause or commercial break. */
  _resumeGameplay() {
    PokiService.gameplayStart();
    DebugConsole.system('GameScene: gameplay retomado');
  }
}

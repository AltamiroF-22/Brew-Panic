/**
 * MapBuilder.js
 * Responsabilidade: Constrói todo o mapa visual e físico — caverna, salas, corredores, colisões
 * Depende de: constants.js, Interactable.js, DebugConsole.js
 */

import {
  ZONE_FARMING, ZONE_STORAGE,
  ZONE_CAULDRON, ZONE_SHOP,
  PLOT_SIZE, CAULDRON_SIZE, BARREL_SIZE, CRATE_SIZE,
  COUNTER_W, COUNTER_H, SHELF_H,
  PLAYER_SPAWN, CUSTOMER_SPAWN,
  WORLD_WIDTH, WORLD_HEIGHT,
  FLOOR_TILE_SCALE,
  SHOP_FLOOR_TILE_SCALE,
  COUNTER_SCALE,
} from '../config/constants.js';
import Interactable from '../entities/interactables/Interactable.js';
import DebugConsole from '../ui/DebugConsole.js';

// ─── Render depths ────────────────────────────────────────────────────────────
const DEPTH_WALL_BG    = 0;   // full-world cave wall background
const DEPTH_FLOOR      = 1;   // carved walkable floor areas
const DEPTH_BORDER     = 2;   // cave stone border decoration
const DEPTH_HATCH      = 3;   // locked room hatch overlay
const DEPTH_HATCH_LABEL= 4;   // locked room label
const DEPTH_ELEMENT    = 5;   // interactive objects
const DEPTH_ELEM_LABEL = 6;   // object labels

// ─── Colors ───────────────────────────────────────────────────────────────────
const COL_WALL_BG    = 0x12091f;  // very dark purple — cave rock
const COL_FLOOR      = 0x1a1030;  // dark purple — walkable floor
const COL_FLOOR_LOCK = 0x110820;  // darker — locked room floor (slightly different tone)
const COL_BORDER     = 0x0d0619;  // near-black — cave stone edge thickness

// Element fills (from CLAUDE.md)
const COL_HERB        = 0x44cc44;
const COL_CRYSTAL     = 0x4fc3f7;
const COL_MUSHROOM    = 0xcc6622;
const COL_PLOT_LOCKED = 0x333333;
const COL_CAULDRON_ACT = 0x3a3a3a;
const COL_BARREL      = 0x8b5e3c;
const COL_CRATE       = 0x6b4226;
const COL_COUNTER     = 0x6b4226;
const COL_SHELF       = 0x8b5e3c;

// ─── Cave room definitions ────────────────────────────────────────────────────
const BORDER = 16; // px — cave stone border thickness around each room

const ROOMS = [
  { id: 'farming',    x: 64,   y: 320,  w: 740,  h: 860,  locked: false, color: COL_FLOOR,      label: 'Farming Zone'       },
  { id: 'rareGarden', x: 64,   y: 64,   w: 740,  h: 256,  locked: true,  color: COL_FLOOR_LOCK,  label: 'Rare Garden'        },
  { id: 'storage',    x: 804,  y: 64,   w: 460,  h: 360,  locked: false, color: COL_FLOOR,      label: 'Ingredient Storage' },
  { id: 'upgrade',    x: 1264, y: 64,   w: 420,  h: 256,  locked: false, color: COL_FLOOR,      label: 'Upgrade Table'      },
  { id: 'cauldron',   x: 804,  y: 424,  w: 860,  h: 700,  locked: false, color: COL_FLOOR,      label: 'Cauldron Zone'      },
  { id: 'distill',    x: 1664, y: 320,  w: 700,  h: 900,  locked: true,  color: COL_FLOOR_LOCK,  label: 'Distillation Zone'  },
  { id: 'shop',       x: 64,   y: 1460, w: 2300, h: 420,  locked: false, color: COL_FLOOR,      label: 'Shop Zone'          },
];

// Corridors — walkable passages connecting rooms
// cauldron_shop extended to y:1124 so it directly joins Cauldron room bottom to Shop top
const CORRIDORS = [
  { id: 'farm_cauldron',    x: 740,  y: 560,  w: 128, h: 200 },
  { id: 'storage_cauldron', x: 804,  y: 400,  w: 460, h: 64  },
  { id: 'cauldron_shop',    x: 550,  y: 1120, w: 300, h: 380 }, // connects Cauldron(y:1124) → Shop(y:1460)
  { id: 'upgrade_cauldron', x: 1264, y: 300,  w: 128, h: 160 },
];

export default class MapBuilder {
  /**
   * Builds the entire map and wires up physics.
   *
   * @param {Phaser.Scene} scene
   * @returns {{ staticGroup: Phaser.Physics.Arcade.StaticGroup,
   *             interactables: Interactable[],
   *             spawnPoints: { player: {x,y}, customer: {x,y} } }}
   */
  static build(scene) {
    const staticGroup   = scene.physics.add.staticGroup();
    const interactables = [];

    MapBuilder._drawCave(scene);
    MapBuilder._placeWalls(scene, staticGroup);
    MapBuilder._placeFarming(scene, staticGroup, interactables);
    MapBuilder._placeStorage(scene, staticGroup, interactables);
    MapBuilder._placeCauldron(scene, staticGroup, interactables);
    const counterSprite = MapBuilder._placeShop(scene, staticGroup, interactables);

    // Depth-sortable objects: all interactable game objects + the counter sprite
    const depthObjects = [
      ...interactables.map(i => i.getGameObject()),
      counterSprite,
    ];

    DebugConsole.system('MapBuilder: cave map built', {
      rooms: ROOMS.length,
      corridors: CORRIDORS.length,
      interactables: interactables.length,
      depthObjects: depthObjects.length,
    });

    return {
      staticGroup,
      interactables,
      depthObjects,
      spawnPoints: {
        player:   { x: PLAYER_SPAWN.x,   y: PLAYER_SPAWN.y   },
        customer: { x: CUSTOMER_SPAWN.x, y: CUSTOMER_SPAWN.y },
      },
    };
  }

  // ─── Cave Drawing ──────────────────────────────────────────────────────────

  static _drawCave(scene) {
    // Step 1 — Full-world cave wall background (covers floor tile below)
    const wallGfx = scene.add.graphics().setDepth(DEPTH_WALL_BG);
    wallGfx.fillStyle(COL_WALL_BG, 1);
    wallGfx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Step 2 — Carve walkable floor rooms on top of wall
    // Active rooms use the floor.png tile texture; locked rooms use solid color.
    for (const room of ROOMS) {
      if (room.locked) {
        // Locked room: solid dark fill (hatch overlay comes in Step 3)
        const gfx = scene.add.graphics().setDepth(DEPTH_FLOOR);
        gfx.fillStyle(room.color, 1);
        gfx.fillRect(room.x, room.y, room.w, room.h);
      } else if (room.id === 'shop') {
        scene.add.tileSprite(
          room.x + room.w / 2,
          room.y + room.h / 2,
          room.w,
          room.h,
          'shop_floor',
        ).setTileScale(SHOP_FLOOR_TILE_SCALE).setDepth(DEPTH_FLOOR);
      } else {
        scene.add.tileSprite(
          room.x + room.w / 2,
          room.y + room.h / 2,
          room.w,
          room.h,
          'floor',
        ).setTileScale(FLOOR_TILE_SCALE).setDepth(DEPTH_FLOOR);
      }
    }
    // Corridors also get floor tile texture
    for (const corridor of CORRIDORS) {
      scene.add.tileSprite(
        corridor.x + corridor.w / 2,
        corridor.y + corridor.h / 2,
        corridor.w,
        corridor.h,
        'floor',
      ).setTileScale(FLOOR_TILE_SCALE).setDepth(DEPTH_FLOOR);
    }

    // Step 3 — Locked room: hatch overlay + label
    for (const room of ROOMS) {
      if (!room.locked) continue;

      const hatchGfx = scene.add.graphics().setDepth(DEPTH_HATCH);
      MapBuilder._drawHatch(hatchGfx, room.x, room.y, room.w, room.h);

      scene.add.text(
        room.x + room.w / 2,
        room.y + room.h / 2,
        `🔒 ${room.label}\nLOCKED`,
        { fontSize: '16px', color: '#555555', align: 'center' }
      ).setOrigin(0.5, 0.5).setDepth(DEPTH_HATCH_LABEL);
    }

    // Step 4 — Cave stone border: dark ring around each room edge
    const borderGfx = scene.add.graphics().setDepth(DEPTH_BORDER);
    borderGfx.lineStyle(BORDER, COL_BORDER, 1);

    for (const room of ROOMS) {
      const half = BORDER / 2;
      borderGfx.strokeRect(
        room.x + half,
        room.y + half,
        room.w - BORDER,
        room.h - BORDER,
      );
    }
    for (const corridor of CORRIDORS) {
      // Only draw border on corridor sides that don't merge with a room edge
      MapBuilder._drawCorridorBorder(borderGfx, corridor);
    }
  }

  /**
   * Draw border lines only on the corridor's left and right sides
   * (top/bottom edges are where rooms connect — no border needed there).
   * For horizontal corridors (w > h) draw top/bottom. For vertical (h > w) draw left/right.
   */
  static _drawCorridorBorder(gfx, corridor) {
    const { x, y, w, h } = corridor;
    const half = BORDER / 2;

    if (h >= w) {
      // Vertical corridor — border on left and right sides only
      gfx.lineBetween(x + half,     y, x + half,     y + h);
      gfx.lineBetween(x + w - half, y, x + w - half, y + h);
    } else {
      // Horizontal corridor — border on top and bottom sides only
      gfx.lineBetween(x, y + half,     x + w, y + half);
      gfx.lineBetween(x, y + h - half, x + w, y + h - half);
    }
  }

  /** Draw 45° diagonal hatch inside rectangle. */
  static _drawHatch(gfx, x, y, w, h) {
    gfx.lineStyle(1, 0x333333, 0.35);
    const step = 24;
    for (let d = 0; d < w + h; d += step) {
      const x1 = x + Math.min(d, w);
      const y1 = y + Math.max(0, d - w);
      const x2 = x + Math.max(0, d - h);
      const y2 = y + Math.min(d, h);
      gfx.lineBetween(x1, y1, x2, y2);
    }
  }

  // ─── Collision Walls ──────────────────────────────────────────────────────

  static _placeWalls(scene, staticGroup) {
    // Locked rooms: player can see the floor but cannot enter
    for (const room of ROOMS) {
      if (!room.locked) continue;
      const cx = room.x + room.w / 2;
      const cy = room.y + room.h / 2;
      const wall = scene.add.rectangle(cx, cy, room.w, room.h).setAlpha(0);
      staticGroup.add(wall);
    }

    // Cave wall between Cauldron room bottom (y:1124) and Shop top (y:1460),
    // flanking the cauldron_shop corridor (x:550–850).
    // Two invisible rectangles: one left of corridor, one right.
    //   gap height = 1460 - 1124 = 336  |  gap cy = (1124 + 1460) / 2 = 1292
    const gapLeft  = { cx: 275,  cy: 1292, w: 550,  h: 336 }; // x:0–550,   y:1124–1460
    const gapRight = { cx: 1705, cy: 1292, w: 1710, h: 336 }; // x:850–2560, y:1124–1460

    for (const seg of [gapLeft, gapRight]) {
      const wall = scene.add.rectangle(seg.cx, seg.cy, seg.w, seg.h).setAlpha(0);
      staticGroup.add(wall);
    }

    DebugConsole.system('MapBuilder: collision walls placed');
  }

  // ─── Farming Zone ─────────────────────────────────────────────────────────

  static _placeFarming(scene, staticGroup, interactables) {
    const z    = ZONE_FARMING;
    const gap  = 24;
    const cols = 2;
    const rows = 3;

    const gridW = cols * PLOT_SIZE + (cols - 1) * gap;
    const gridH = rows * PLOT_SIZE + (rows - 1) * gap;

    const startX = z.x + (z.w - gridW) / 2 + PLOT_SIZE / 2;
    const startY = z.y + (z.h - gridH) / 2 + PLOT_SIZE / 2;

    const plots = [
      { id: 'PLOT_1', color: COL_HERB,        label: 'HERBS',     locked: false },
      { id: 'PLOT_2', color: COL_CRYSTAL,     label: 'CRYSTALS',  locked: false },
      { id: 'PLOT_3', color: COL_MUSHROOM,    label: 'MUSHROOMS', locked: false },
      { id: 'PLOT_4', color: COL_PLOT_LOCKED, label: '🔒',        locked: true  },
      { id: 'PLOT_5', color: COL_PLOT_LOCKED, label: '🔒',        locked: true  },
      { id: 'PLOT_6', color: COL_PLOT_LOCKED, label: '🔒',        locked: true  },
    ];

    let idx = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const { id, color, label, locked } = plots[idx++];
        const cx = startX + col * (PLOT_SIZE + gap);
        const cy = startY + row * (PLOT_SIZE + gap);

        const strokeColor = locked ? 0x555555 : 0x88ff88;
        const interactable = new Interactable(scene, cx, cy, PLOT_SIZE, PLOT_SIZE, {
          id,
          color,
          strokeColor,
          label,
          labelStyle: { fontSize: '12px', color: locked ? '#555555' : '#ffffff' },
          depth: DEPTH_ELEMENT,
        });

        staticGroup.add(interactable.getGameObject());

        if (!locked) {
          interactables.push(interactable);
        }
      }
    }

    DebugConsole.system('MapBuilder: farming plots placed');
  }

  // ─── Storage Zone ─────────────────────────────────────────────────────────

  static _placeStorage(scene, staticGroup, interactables) {
    const z = ZONE_STORAGE;

    const elements = [
      { id: 'BARREL_A', cx: z.x + 120,             cy: z.y + 120, w: BARREL_SIZE, h: BARREL_SIZE, color: COL_BARREL, label: 'BARREL A' },
      { id: 'BARREL_B', cx: z.x + 120 + 144,       cy: z.y + 120, w: BARREL_SIZE, h: BARREL_SIZE, color: COL_BARREL, label: 'BARREL B' },
      { id: 'CRATE_A',  cx: z.x + 120 + 144 + 144, cy: z.y + 120, w: CRATE_SIZE,  h: CRATE_SIZE,  color: COL_CRATE,  label: 'CRATE A'  },
    ];

    for (const { id, cx, cy, w, h, color, label } of elements) {
      const item = new Interactable(scene, cx, cy, w, h, {
        id,
        color,
        strokeColor: 0xaa8855,
        label,
        labelStyle: { fontSize: '10px', color: '#ffffff' },
        depth: DEPTH_ELEMENT,
      });
      staticGroup.add(item.getGameObject());
      interactables.push(item);
    }

    DebugConsole.system('MapBuilder: storage elements placed');
  }

  // ─── Cauldron Zone ────────────────────────────────────────────────────────

  static _placeCauldron(scene, staticGroup, interactables) {
    const z   = ZONE_CAULDRON;
    const gap = 32;

    // Row 1 — active cauldrons (3 items)
    const row1Count  = 3;
    const row1W      = row1Count * CAULDRON_SIZE + (row1Count - 1) * gap;
    const row1StartX = z.x + (z.w - row1W) / 2 + CAULDRON_SIZE / 2;
    const row1Y      = z.y + 300;

    const row1Items = [
      { id: 'CAULDRON_1', label: 'CAULDRON 1' },
      { id: 'CAULDRON_2', label: 'CAULDRON 2' },
      { id: 'CAULDRON_3', label: 'CAULDRON 3' },
    ];

    row1Items.forEach(({ id, label }, i) => {
      const cx = row1StartX + i * (CAULDRON_SIZE + gap);
      const cy = row1Y;
      const item = new Interactable(scene, cx, cy, CAULDRON_SIZE, CAULDRON_SIZE, {
        id,
        color: COL_CAULDRON_ACT,
        strokeColor: 0x888888,
        label,
        labelStyle: { fontSize: '10px', color: '#cccccc' },
        depth: DEPTH_ELEMENT,
      });
      staticGroup.add(item.getGameObject());
      interactables.push(item);
    });

    // Row 2 — expansion slots (4 items)
    const row2Count  = 4;
    const row2W      = row2Count * CAULDRON_SIZE + (row2Count - 1) * gap;
    const row2StartX = z.x + (z.w - row2W) / 2 + CAULDRON_SIZE / 2;
    const row2Y      = row1Y + CAULDRON_SIZE + gap;

    const row2Items = [
      { id: 'SLOT_1', type: 'expand' },
      { id: 'SLOT_2', type: 'expand' },
      { id: 'SLOT_3', type: 'locked' },
      { id: 'SLOT_4', type: 'locked' },
    ];

    row2Items.forEach(({ id, type }, i) => {
      const cx = row2StartX + i * (CAULDRON_SIZE + gap);
      const cy = row2Y;

      if (type === 'expand') {
        const item = new Interactable(scene, cx, cy, CAULDRON_SIZE, CAULDRON_SIZE, {
          id,
          color: 0x111111,
          strokeColor: 0xffffff,
          label: '+',
          labelStyle: { fontSize: '28px', color: '#ffffff' },
          depth: DEPTH_ELEMENT,
        });
        staticGroup.add(item.getGameObject());
      } else {
        const item = new Interactable(scene, cx, cy, CAULDRON_SIZE, CAULDRON_SIZE, {
          id,
          color: 0x222222,
          strokeColor: 0x444444,
          label: '🔒',
          labelStyle: { fontSize: '18px', color: '#444444' },
          depth: DEPTH_ELEMENT,
        });
        staticGroup.add(item.getGameObject());
      }
    });

    DebugConsole.system('MapBuilder: cauldron elements placed');
  }

  // ─── Shop Zone ────────────────────────────────────────────────────────────

  static _placeShop(scene, staticGroup, interactables) {
    // Returns the counter sprite (for DepthSystem registration in build())
    const z = ZONE_SHOP;

    const shelfW   = 260;
    const shelfCY  = z.y + 16 + SHELF_H / 2;
    const counterY = z.y + 80;
    const queueY   = counterY + COUNTER_H / 2 + 24 + 200;

    const shelves = [
      { id: 'SHELF_LEFT',   cx: z.x + 80              + shelfW / 2, cy: shelfCY },
      { id: 'SHELF_CENTER', cx: z.x + (z.w / 2) - 130 + shelfW / 2, cy: shelfCY },
      { id: 'SHELF_RIGHT',  cx: z.x + z.w - 340        + shelfW / 2, cy: shelfCY },
    ];

    for (const { id, cx, cy } of shelves) {
      const item = new Interactable(scene, cx, cy, shelfW, SHELF_H, {
        id,
        color:       COL_SHELF,
        strokeColor: 0x5a3820,
        strokeWidth: 2,
        label:       id.replace('_', ' '),
        labelStyle:  { fontSize: '10px', color: '#ddbb99' },
        depth:       DEPTH_ELEMENT,
      });
      staticGroup.add(item.getGameObject());
      interactables.push(item);
    }

    // Counter — real sprite with static physics body
    const counterCX     = z.x + z.w / 2;
    const counterSprite = scene.add.image(counterCX, counterY, 'counter');
    counterSprite.setScale(COUNTER_SCALE);
    counterSprite.setDepth(DEPTH_ELEMENT);
    staticGroup.add(counterSprite);

    // Physics body covers only the front (bottom 40%) of the counter sprite,
    // so the player can walk behind the top/back portion.
    const dh = counterSprite.displayHeight;
    const dw = counterSprite.displayWidth;
    counterSprite.body.setSize(dw * 0.9, dh * 0.35);
    counterSprite.body.setOffset(dw * 0.05, dh * 0.65);
    counterSprite.body.reset(counterCX, counterY);

    // Customer Queue — visual only, no collision
    const queueGfx = scene.add.graphics().setDepth(DEPTH_ELEMENT);
    const queueW   = COUNTER_W;
    const queueH   = 400;
    const qx       = counterCX - queueW / 2;
    const qy       = queueY    - queueH / 2;
    MapBuilder._drawDashedRect(queueGfx, qx, qy, queueW, queueH, 0xffffff, 0.3);

    scene.add.text(counterCX, queueY, 'CUSTOMER QUEUE', {
      fontSize: '11px', color: '#555555', align: 'center',
    }).setOrigin(0.5, 0.5).setDepth(DEPTH_ELEM_LABEL);

    DebugConsole.system('MapBuilder: shop elements placed');

    return counterSprite;
  }

  /** Draw a dashed rectangle outline. */
  static _drawDashedRect(gfx, x, y, w, h, color = 0xffffff, alpha = 0.4) {
    gfx.lineStyle(1, color, alpha);
    const dash = 12;
    const gap  = 8;

    for (const edge of [y, y + h]) {
      let pos = x;
      while (pos < x + w) {
        const end = Math.min(pos + dash, x + w);
        gfx.lineBetween(pos, edge, end, edge);
        pos += dash + gap;
      }
    }
    for (const edge of [x, x + w]) {
      let pos = y;
      while (pos < y + h) {
        const end = Math.min(pos + dash, y + h);
        gfx.lineBetween(edge, pos, edge, end);
        pos += dash + gap;
      }
    }
  }
}

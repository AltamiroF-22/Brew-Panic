/**
 * MapBuilder.js
 * Responsabilidade: Constrói todo o mapa visual e físico — zonas, elementos, colisões
 * Depende de: constants.js, Interactable.js, DebugConsole.js
 */

import {
  ZONE_FARMING, ZONE_RARE_GARDEN, ZONE_STORAGE, ZONE_UPGRADE,
  ZONE_CAULDRON, ZONE_DISTILLATION, ZONE_SHOP,
  PLOT_SIZE, CAULDRON_SIZE, BARREL_SIZE, CRATE_SIZE,
  COUNTER_W, COUNTER_H, SHELF_H,
  PLAYER_SPAWN, CUSTOMER_SPAWN,
} from '../config/constants.js';
import Interactable from '../entities/interactables/Interactable.js';
import DebugConsole from '../ui/DebugConsole.js';

// ─── Render depths ────────────────────────────────────────────────────────────
const DEPTH_ZONE_BG     = 0;
const DEPTH_ZONE_LABEL  = 1;
const DEPTH_HATCH       = 2;
const DEPTH_ELEMENT     = 3;
const DEPTH_ELEM_LABEL  = 4;

// ─── Colors ───────────────────────────────────────────────────────────────────
// Zone fills
const COL_FARMING      = 0x2d5a1b;
const COL_STORAGE      = 0x3a3a3a;
const COL_UPGRADE      = 0x7a6000;
const COL_CAULDRON     = 0x2a1a4a;
const COL_SHOP         = 0x3d2010;
const COL_RARE_GARDEN  = 0x0f1f0a;
const COL_DISTILLATION = 0x1a0a2a;

// Element fills (from CLAUDE.md)
const COL_HERB         = 0x44cc44;
const COL_CRYSTAL      = 0x4fc3f7;
const COL_MUSHROOM     = 0xcc6622;
const COL_PLOT_LOCKED  = 0x333333;
const COL_CAULDRON_ACT = 0x3a3a3a;
const COL_BARREL       = 0x8b5e3c;
const COL_CRATE        = 0x6b4226;
const COL_COUNTER      = 0x6b4226;
const COL_SHELF        = 0x8b5e3c;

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
    const staticGroup  = scene.physics.add.staticGroup();
    const interactables = [];

    MapBuilder._drawZoneBackgrounds(scene);
    MapBuilder._placeLocked(scene, staticGroup);
    MapBuilder._placeFarming(scene, staticGroup, interactables);
    MapBuilder._placeStorage(scene, staticGroup, interactables);
    MapBuilder._placeCauldron(scene, staticGroup, interactables);
    MapBuilder._placeShop(scene, staticGroup, interactables);

    DebugConsole.system('MapBuilder: map built', {
      interactables: interactables.length,
    });

    return {
      staticGroup,
      interactables,
      spawnPoints: {
        player:   { x: PLAYER_SPAWN.x,   y: PLAYER_SPAWN.y   },
        customer: { x: CUSTOMER_SPAWN.x, y: CUSTOMER_SPAWN.y },
      },
    };
  }

  // ─── Zone Backgrounds ─────────────────────────────────────────────────────

  static _drawZoneBackgrounds(scene) {
    // Active zones
    const activeZones = [
      { zone: ZONE_FARMING,  fill: COL_FARMING,  border: 0x4a8a2e, name: 'Farming Zone'      },
      { zone: ZONE_STORAGE,  fill: COL_STORAGE,  border: 0x666666, name: 'Ingredient Storage' },
      { zone: ZONE_UPGRADE,  fill: COL_UPGRADE,  border: 0xb08800, name: 'Upgrade Table'      },
      { zone: ZONE_CAULDRON, fill: COL_CAULDRON, border: 0x4a2a7a, name: 'Cauldron Zone'      },
      { zone: ZONE_SHOP,     fill: COL_SHOP,     border: 0x6b3820, name: 'Shop Zone'          },
    ];

    for (const { zone, fill, border, name } of activeZones) {
      const gfx = scene.add.graphics().setDepth(DEPTH_ZONE_BG);
      gfx.fillStyle(fill, 1);
      gfx.fillRect(zone.x, zone.y, zone.w, zone.h);
      gfx.lineStyle(2, border, 1);
      gfx.strokeRect(zone.x, zone.y, zone.w, zone.h);

      // Top-left label
      scene.add.text(zone.x + 8, zone.y + 6, name, {
        fontSize: '12px', color: '#aaaaaa',
      }).setDepth(DEPTH_ZONE_LABEL);
    }

    // Locked zones
    const lockedZones = [
      { zone: ZONE_RARE_GARDEN,  fill: COL_RARE_GARDEN,  border: 0x1f3a10, name: 'Rare Garden'       },
      { zone: ZONE_DISTILLATION, fill: COL_DISTILLATION, border: 0x2a1040, name: 'Distillation Zone' },
    ];

    for (const { zone, fill, border, name } of lockedZones) {
      const gfx = scene.add.graphics().setDepth(DEPTH_ZONE_BG);
      gfx.fillStyle(fill, 1);
      gfx.fillRect(zone.x, zone.y, zone.w, zone.h);
      gfx.lineStyle(2, border, 1);
      gfx.strokeRect(zone.x, zone.y, zone.w, zone.h);

      // Diagonal hatch overlay
      const hatch = scene.add.graphics().setDepth(DEPTH_HATCH);
      MapBuilder._drawHatch(hatch, zone.x, zone.y, zone.w, zone.h);

      // Centered "LOCKED" label
      scene.add.text(
        zone.x + zone.w / 2,
        zone.y + zone.h / 2,
        `🔒 ${name}\nLOCKED`,
        { fontSize: '16px', color: '#555555', align: 'center' }
      ).setOrigin(0.5, 0.5).setDepth(DEPTH_ZONE_LABEL);
    }
  }

  /** Draw 45° diagonal hatch inside rectangle (x,y,w,h). */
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

  // ─── Locked Zone Walls ────────────────────────────────────────────────────

  static _placeLocked(scene, staticGroup) {
    for (const zone of [ZONE_RARE_GARDEN, ZONE_DISTILLATION]) {
      const cx = zone.x + zone.w / 2;
      const cy = zone.y + zone.h / 2;
      const wall = scene.add.rectangle(cx, cy, zone.w, zone.h).setAlpha(0);
      staticGroup.add(wall);
    }
    DebugConsole.system('MapBuilder: locked zone walls placed');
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
      { id: 'PLOT_1', color: COL_HERB,      label: 'HERBS',     locked: false },
      { id: 'PLOT_2', color: COL_CRYSTAL,   label: 'CRYSTALS',  locked: false },
      { id: 'PLOT_3', color: COL_MUSHROOM,  label: 'MUSHROOMS', locked: false },
      { id: 'PLOT_4', color: COL_PLOT_LOCKED, label: '🔒',      locked: true  },
      { id: 'PLOT_5', color: COL_PLOT_LOCKED, label: '🔒',      locked: true  },
      { id: 'PLOT_6', color: COL_PLOT_LOCKED, label: '🔒',      locked: true  },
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
      { id: 'BARREL_A', cx: z.x + 120,       cy: z.y + 120, w: BARREL_SIZE, h: BARREL_SIZE, color: COL_BARREL, label: 'BARREL A' },
      { id: 'BARREL_B', cx: z.x + 120 + 144, cy: z.y + 120, w: BARREL_SIZE, h: BARREL_SIZE, color: COL_BARREL, label: 'BARREL B' },
      { id: 'CRATE_A',  cx: z.x + 120 + 144 + 144, cy: z.y + 120, w: CRATE_SIZE, h: CRATE_SIZE, color: COL_CRATE,  label: 'CRATE A'  },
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
    const row1Count = 3;
    const row1W = row1Count * CAULDRON_SIZE + (row1Count - 1) * gap;
    const row1StartX = z.x + (z.w - row1W) / 2 + CAULDRON_SIZE / 2;
    const row1Y = z.y + 300;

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

    // Row 2 — slots (4 items)
    const row2Count = 4;
    const row2W = row2Count * CAULDRON_SIZE + (row2Count - 1) * gap;
    const row2StartX = z.x + (z.w - row2W) / 2 + CAULDRON_SIZE / 2;
    const row2Y = row1Y + CAULDRON_SIZE + gap;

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
        // Expandable slot — white outline, "+" label
        const item = new Interactable(scene, cx, cy, CAULDRON_SIZE, CAULDRON_SIZE, {
          id,
          color: 0x111111,
          strokeColor: 0xffffff,
          label: '+',
          labelStyle: { fontSize: '28px', color: '#ffffff' },
          depth: DEPTH_ELEMENT,
        });
        staticGroup.add(item.getGameObject());
        // Not added to interactables — not usable in M2
      } else {
        // Locked slot
        const item = new Interactable(scene, cx, cy, CAULDRON_SIZE, CAULDRON_SIZE, {
          id,
          color: 0x222222,
          strokeColor: 0x444444,
          label: '🔒',
          labelStyle: { fontSize: '18px', color: '#444444' },
          depth: DEPTH_ELEMENT,
        });
        staticGroup.add(item.getGameObject());
        // Not added to interactables — locked
      }
    });

    DebugConsole.system('MapBuilder: cauldron elements placed');
  }

  // ─── Shop Zone ────────────────────────────────────────────────────────────

  static _placeShop(scene, staticGroup, interactables) {
    const z = ZONE_SHOP;

    // Y positions relative to zone top
    // Shelves sit at the top of the shop zone with 16px padding
    const shelfW   = 260;
    const shelfCY  = z.y + 16 + SHELF_H / 2;
    const counterY = z.y + 16 + SHELF_H + 48 + COUNTER_H / 2;
    const queueY   = counterY + COUNTER_H / 2 + 24 + 200;

    // Three clearly separated shelves — positions given as left-edge X,
    // converted to center X for the Interactable constructor.
    // Gaps between shelves are ~810px each at the new world scale.
    const shelves = [
      { id: 'SHELF_LEFT',   cx: z.x + 80                      + shelfW / 2, cy: shelfCY },
      { id: 'SHELF_CENTER', cx: z.x + (z.w / 2) - 130         + shelfW / 2, cy: shelfCY },
      { id: 'SHELF_RIGHT',  cx: z.x + z.w - 340               + shelfW / 2, cy: shelfCY },
    ];

    for (const { id, cx, cy } of shelves) {
      const item = new Interactable(scene, cx, cy, shelfW, SHELF_H, {
        id,
        color:       COL_SHELF,
        strokeColor: 0x5a3820,   // darker border so each shelf reads as a separate object
        strokeWidth: 2,
        label:       id.replace('_', ' '),
        labelStyle:  { fontSize: '10px', color: '#ddbb99' },
        depth:       DEPTH_ELEMENT,
      });
      staticGroup.add(item.getGameObject());
      interactables.push(item);
    }

    // Counter
    const counterCX = z.x + z.w / 2;
    const counter = new Interactable(scene, counterCX, counterY, COUNTER_W, COUNTER_H, {
      id: 'COUNTER',
      color: COL_COUNTER,
      strokeColor: 0xaa7755,
      label: 'COUNTER',
      labelStyle: { fontSize: '12px', color: '#ddbb99' },
      depth: DEPTH_ELEMENT,
    });
    staticGroup.add(counter.getGameObject());
    interactables.push(counter);

    // Customer Queue — visual only (dashed outline, no collision)
    const queueGfx = scene.add.graphics().setDepth(DEPTH_ELEMENT);
    const queueW = COUNTER_W;
    const queueH = 400;
    const qx = counterCX - queueW / 2;
    const qy = queueY - queueH / 2;
    MapBuilder._drawDashedRect(queueGfx, qx, qy, queueW, queueH, 0xffffff, 0.3);

    scene.add.text(counterCX, queueY, 'CUSTOMER QUEUE', {
      fontSize: '11px', color: '#555555', align: 'center',
    }).setOrigin(0.5, 0.5).setDepth(DEPTH_ELEM_LABEL);

    DebugConsole.system('MapBuilder: shop elements placed');
  }

  /** Draw a dashed rectangle outline. */
  static _drawDashedRect(gfx, x, y, w, h, color = 0xffffff, alpha = 0.4) {
    gfx.lineStyle(1, color, alpha);
    const dash = 12;
    const gap  = 8;

    // Top & bottom edges
    for (let edge of [y, y + h]) {
      let pos = x;
      while (pos < x + w) {
        const end = Math.min(pos + dash, x + w);
        gfx.lineBetween(pos, edge, end, edge);
        pos += dash + gap;
      }
    }
    // Left & right edges
    for (let edge of [x, x + w]) {
      let pos = y;
      while (pos < y + h) {
        const end = Math.min(pos + dash, y + h);
        gfx.lineBetween(edge, pos, edge, end);
        pos += dash + gap;
      }
    }
  }
}

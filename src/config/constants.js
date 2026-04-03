/**
 * constants.js
 * Responsabilidade: Centraliza todas as constantes globais do jogo
 * Depende de: nada
 */

export const TILE_SIZE = 64;

export const GAME_WIDTH  = 960;
export const GAME_HEIGHT = 640;

// ─── World ────────────────────────────────────────────────────────────────────
export const WORLD_WIDTH  = 2560;
export const WORLD_HEIGHT = 1920;

// ─── Player ───────────────────────────────────────────────────────────────────
export const PLAYER_SPEED        = 200;
export const PLAYER_FRAME_WIDTH  = 256;
export const PLAYER_FRAME_HEIGHT = 256;
export const PLAYER_SCALE        = 0.22;

export const BG_COLOR = 0x1a1030;

// ─── Floor ────────────────────────────────────────────────────────────────────
export const FLOOR_TILE_SCALE      = 0.18;
export const SHOP_FLOOR_TILE_SCALE = 0.12;
export const COUNTER_SCALE         = 0.2
;

// ─── Camera ───────────────────────────────────────────────────────────────────
export const CAMERA_LERP          = 0.08;
export const CAMERA_ZOOM_DEFAULT  = 2.0;
export const CAMERA_ZOOM_DURATION = 300;

// ─── Map Zones  (x, y = top-left corner; w, h = size) ────────────────────────
export const ZONE_FARMING      = { x: 0,    y: 320,  w: 800,  h: 900  };
export const ZONE_RARE_GARDEN  = { x: 0,    y: 0,    w: 800,  h: 320  };
export const ZONE_STORAGE      = { x: 800,  y: 0,    w: 560,  h: 400  };
export const ZONE_UPGRADE      = { x: 1360, y: 0,    w: 560,  h: 320  };
export const ZONE_CAULDRON     = { x: 800,  y: 400,  w: 960,  h: 800  };
export const ZONE_DISTILLATION = { x: 1760, y: 320,  w: 800,  h: 1000 };
export const ZONE_SHOP         = { x: 0,    y: 1520, w: 2560, h: 400  };

// ─── Element Sizes ────────────────────────────────────────────────────────────
export const PLOT_SIZE     = 96;
export const CAULDRON_SIZE = 80;
export const BARREL_SIZE   = 72;
export const CRATE_SIZE    = 64;
export const COUNTER_W     = 900;
export const COUNTER_H     = 64;
export const SHELF_H       = 80;

// ─── Spawn Points ─────────────────────────────────────────────────────────────
export const PLAYER_SPAWN   = { x: 1100, y: 960  };
export const CUSTOMER_SPAWN = { x: 1280, y: 1880 };

// ─── Map Rules ────────────────────────────────────────────────────────────────
export const CORRIDOR_MIN = 192;

// ─── Interaction ──────────────────────────────────────────────────────────────
export const INTERACTION_RADIUS = 60;

// ─── Debug zoom presets ───────────────────────────────────────────────────────
export const DEBUG_ZOOM_OUT = 0.8;
export const DEBUG_ZOOM_IN  = 2.5;

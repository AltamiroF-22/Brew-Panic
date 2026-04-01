/**
 * DebugConsole.js
 * Responsabilidade: Overlay de debug in-game (devmode only) —
 *                   toggle button fixo, info ao vivo, câmera e log collapsable.
 * Depende de: constants.js
 *
 * Para ativar:    localStorage.setItem('devmode', 'true')  → recarregar
 * Para desativar: localStorage.removeItem('devmode')
 */

import {
  ZONE_FARMING, ZONE_RARE_GARDEN, ZONE_STORAGE, ZONE_UPGRADE,
  ZONE_CAULDRON, ZONE_DISTILLATION, ZONE_SHOP,
  WORLD_WIDTH, WORLD_HEIGHT, GAME_WIDTH, GAME_HEIGHT,
  CAMERA_ZOOM_DEFAULT, DEBUG_ZOOM_OUT, DEBUG_ZOOM_IN,
} from '../config/constants.js';

// ─── Style tokens ─────────────────────────────────────────────────────────────
const GREEN       = '#39ff14';
const GREEN_DIM   = 'rgba(57,255,20,0.4)';
const GREEN_FAINT = 'rgba(57,255,20,0.07)';
const DARK        = '#0d0d0d';
const DARK_BG     = 'rgba(13,13,13,0.85)';
const FONT        = 'monospace';

const LOG_COLORS = {
  log:    '#ffffff',
  warn:   '#ffd700',
  error:  '#ff4444',
  system: '#4fc3f7',
};

const MAX_LOG_LINES = 50;

// ─── Zone table ───────────────────────────────────────────────────────────────
const ZONES = [
  { name: 'Rare Garden',        z: ZONE_RARE_GARDEN  },
  { name: 'Farming Zone',       z: ZONE_FARMING      },
  { name: 'Ingredient Storage', z: ZONE_STORAGE      },
  { name: 'Upgrade Table',      z: ZONE_UPGRADE      },
  { name: 'Cauldron Zone',      z: ZONE_CAULDRON     },
  { name: 'Distillation Zone',  z: ZONE_DISTILLATION },
  { name: 'Shop Zone',          z: ZONE_SHOP         },
];

// ─── Module ───────────────────────────────────────────────────────────────────

const DebugConsole = (() => {
  const _active = true; // DEV: hardcoded on — trocar para localStorage check em produção

  // ── Context refs ────────────────────────────────────────────────────────────
  let _player            = null;
  let _interactionSystem = null;
  let _cameraSystem      = null;

  // ── Toggle button & panel state ─────────────────────────────────────────────
  let _toggleBtn  = null;
  let _panel      = null;
  let _panelOpen  = false;

  // ── Info section DOM refs ────────────────────────────────────────────────────
  let _elPos    = null;
  let _elZone   = null;
  let _elAction = null;

  // ── Camera button state ──────────────────────────────────────────────────────
  let _btns      = {};
  let _activeBtn = null;
  let _isFullMap = false;

  // ── Camera button apply fns (stored so listeners can be bound after append) ──
  let _camDefs = [];

  // ── Log section DOM refs ─────────────────────────────────────────────────────
  let _logOutput   = null;
  let _logVisible  = true;
  let _logToggleEl = null;
  let _logHeader   = null;

  let _initialized = false;

  // ─── Helpers ────────────────────────────────────────────────────────────────

  function _pad(n) {
    return String(Math.max(0, Math.round(n))).padStart(4, '0');
  }

  function _getZoneName(px, py) {
    for (const { name, z } of ZONES) {
      if (px >= z.x && px < z.x + z.w && py >= z.y && py < z.y + z.h) {
        return name;
      }
    }
    return 'Corridor';
  }

  // ─── DOM Construction (no event listeners — just element building) ───────────

  function _buildToggleButton() {
    _toggleBtn = document.createElement('button');
    Object.assign(_toggleBtn.style, {
      position:      'fixed',
      top:           '4px',
      right:         '4px',
      zIndex:        '99999',
      pointerEvents: 'auto',
      cursor:        'pointer',
      background:    DARK_BG,
      color:         GREEN,
      border:        `1px solid ${GREEN_DIM}`,
      fontFamily:    FONT,
      fontSize:      '10px',
      padding:       '4px 10px',
      letterSpacing: '1px',
      outline:       'none',
      userSelect:    'none',
    });
    _toggleBtn.textContent = '⚗ DEV';
  }

  function _buildPanel() {
    _panel = document.createElement('div');
    Object.assign(_panel.style, {
      position:      'fixed',
      top:           '32px',    // sits just below the toggle button
      right:         '0',
      width:         '260px',
      background:    DARK_BG,
      border:        `1px solid ${GREEN_DIM}`,
      fontFamily:    FONT,
      fontSize:      '11px',
      color:         GREEN,
      zIndex:        '99999',
      pointerEvents: 'auto',
      userSelect:    'none',
      display:       'none',    // FIX 4 — starts hidden
    });

    _panel.appendChild(_buildPanelHeader());
    _panel.appendChild(_buildInfoSection());
    _panel.appendChild(_buildCameraSection());
    _panel.appendChild(_buildLogSection());
  }

  function _buildPanelHeader() {
    const el = document.createElement('div');
    Object.assign(el.style, {
      background:    GREEN_FAINT,
      borderBottom:  `1px solid ${GREEN_DIM}`,
      padding:       '5px 8px',
      fontSize:      '10px',
      letterSpacing: '1.5px',
    });
    el.textContent = '⚗ DEV MODE';
    return el;
  }

  function _buildSectionTitle(text) {
    const el = document.createElement('div');
    Object.assign(el.style, {
      fontSize:      '9px',
      color:         'rgba(57,255,20,0.45)',
      letterSpacing: '1.5px',
      marginBottom:  '5px',
    });
    el.textContent = text;
    return el;
  }

  function _buildInfoRow(label) {
    const row = document.createElement('div');
    Object.assign(row.style, {
      display:      'flex',
      gap:          '6px',
      marginBottom: '3px',
      lineHeight:   '1.4',
    });

    const lbl = document.createElement('span');
    Object.assign(lbl.style, { color: 'rgba(57,255,20,0.45)', minWidth: '50px' });
    lbl.textContent = label;

    const val = document.createElement('span');
    val.textContent = '—';

    row.appendChild(lbl);
    row.appendChild(val);
    return { row, val };
  }

  function _buildInfoSection() {
    const sec = document.createElement('div');
    Object.assign(sec.style, {
      padding:      '7px 10px',
      borderBottom: `1px solid ${GREEN_DIM}`,
    });

    sec.appendChild(_buildSectionTitle('INFO'));

    const posRow    = _buildInfoRow('POS');
    const zoneRow   = _buildInfoRow('ZONE');
    const actionRow = _buildInfoRow('ACTION');

    _elPos    = posRow.val;
    _elZone   = zoneRow.val;
    _elAction = actionRow.val;

    sec.appendChild(posRow.row);
    sec.appendChild(zoneRow.row);
    sec.appendChild(actionRow.row);

    return sec;
  }

  function _buildCameraSection() {
    const sec = document.createElement('div');
    Object.assign(sec.style, {
      padding:      '7px 10px',
      borderBottom: `1px solid ${GREEN_DIM}`,
    });

    sec.appendChild(_buildSectionTitle('CAMERA'));

    const grid = document.createElement('div');
    Object.assign(grid.style, {
      display:             'grid',
      gridTemplateColumns: '1fr 1fr',
      gap:                 '4px',
    });

    const fullMapZoom = Math.min(GAME_WIDTH / WORLD_WIDTH, GAME_HEIGHT / WORLD_HEIGHT);

    _camDefs = [
      {
        key:   'default',
        label: 'DEFAULT',
        apply: () => {
          if (_isFullMap) { _cameraSystem.resumeFollow(); _isFullMap = false; }
          _cameraSystem.zoomTo(CAMERA_ZOOM_DEFAULT);
        },
      },
      {
        key:   'zoomOut',
        label: 'ZOOM OUT',
        apply: () => {
          if (_isFullMap) { _cameraSystem.resumeFollow(); _isFullMap = false; }
          _cameraSystem.zoomTo(DEBUG_ZOOM_OUT);
        },
      },
      {
        key:   'zoomIn',
        label: 'ZOOM IN',
        apply: () => {
          if (_isFullMap) { _cameraSystem.resumeFollow(); _isFullMap = false; }
          _cameraSystem.zoomTo(DEBUG_ZOOM_IN);
        },
      },
      {
        key:   'fullMap',
        label: 'FULL MAP',
        apply: () => {
          _isFullMap = true;
          _cameraSystem.stopFollow();
          _cameraSystem.setScroll(0, 0);
          _cameraSystem.setZoom(fullMapZoom);
        },
      },
    ];

    for (const { key, label } of _camDefs) {
      const btn = _buildCamButtonEl(label);
      _btns[key] = btn;
      grid.appendChild(btn);
    }

    sec.appendChild(grid);
    return sec;
  }

  /** Build a camera button element — no listeners yet (added after DOM append). */
  function _buildCamButtonEl(label) {
    const btn = document.createElement('button');
    Object.assign(btn.style, {
      background:    DARK,
      color:         GREEN,
      border:        `1px solid ${GREEN_DIM}`,
      fontFamily:    FONT,
      fontSize:      '10px',
      padding:       '5px 0',
      cursor:        'pointer',
      letterSpacing: '0.5px',
      outline:       'none',
    });
    btn.textContent = label;
    return btn;
  }

  function _setActiveBtn(btn) {
    if (_activeBtn) {
      Object.assign(_activeBtn.style, { background: DARK, color: GREEN, filter: '' });
    }
    _activeBtn = btn;
    Object.assign(_activeBtn.style, { background: GREEN, color: DARK, filter: '' });
  }

  function _buildLogSection() {
    const sec = document.createElement('div');

    _logHeader = document.createElement('div');
    Object.assign(_logHeader.style, {
      background:     GREEN_FAINT,
      borderTop:      `1px solid ${GREEN_DIM}`,
      padding:        '4px 10px',
      cursor:         'pointer',
      fontSize:       '10px',
      display:        'flex',
      justifyContent: 'space-between',
      letterSpacing:  '0.5px',
    });

    _logToggleEl = document.createElement('span');
    _logToggleEl.textContent = '▼ LOGS';
    _logHeader.appendChild(_logToggleEl);

    _logOutput = document.createElement('div');
    Object.assign(_logOutput.style, {
      overflowY: 'auto',
      maxHeight: '160px',
      padding:   '3px 8px',
      fontSize:  '10px',
    });

    sec.appendChild(_logHeader);
    sec.appendChild(_logOutput);
    return sec;
  }

  // ─── Event Handlers ─────────────────────────────────────────────────────────

  function _togglePanel() {
    _panelOpen = !_panelOpen;
    _panel.style.display = _panelOpen ? 'block' : 'none';
    _write('system', 'DevMode panel toggled', { open: _panelOpen });
  }

  function _toggleLog() {
    _logVisible = !_logVisible;
    _logOutput.style.display = _logVisible ? 'block' : 'none';
    _logToggleEl.textContent = _logVisible ? '▼ LOGS' : '▶ LOGS';
  }

  // ─── Init — build → append → bind (FIX 2) ───────────────────────────────────

  function _init() {
    if (!_active || _initialized) return;
    _initialized = true;

    // Step 1 — build all elements (no listeners attached yet)
    _buildToggleButton();
    _buildPanel();

    // Step 2 — append to DOM
    document.body.appendChild(_toggleBtn);
    document.body.appendChild(_panel);

    // Step 3 — bind ALL event listeners AFTER elements are in the DOM (FIX 2)
    _toggleBtn.addEventListener('click', _togglePanel);

    _logHeader.addEventListener('click', _toggleLog);

    for (const { key, apply } of _camDefs) {
      const btn = _btns[key];
      btn.addEventListener('click', () => {
        if (!_cameraSystem) return;
        apply();
        _setActiveBtn(_btns[key]);
      });
      btn.addEventListener('mouseover', () => {
        if (btn !== _activeBtn) btn.style.filter = 'brightness(1.5)';
      });
      btn.addEventListener('mouseout', () => {
        btn.style.filter = '';
      });
    }

    // Mark DEFAULT as the initial active camera button
    _setActiveBtn(_btns.default);
  }

  // ─── Log Write ──────────────────────────────────────────────────────────────

  function _write(type, msg, data) {
    if (!_active) return;
    if (!_initialized) _init();
    if (!_logOutput) return;

    const now     = new Date();
    const ts      = `${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}.${String(now.getMilliseconds()).padStart(3, '0')}`;
    const dataStr = data !== undefined ? ` ${JSON.stringify(data)}` : '';
    const line    = `[${ts}][${type.toUpperCase().padEnd(6)}] ${msg}${dataStr}`;

    const el = document.createElement('div');
    el.style.color = LOG_COLORS[type] ?? '#ffffff';
    el.textContent = line;
    _logOutput.appendChild(el);

    while (_logOutput.children.length > MAX_LOG_LINES) {
      _logOutput.removeChild(_logOutput.firstChild);
    }
    _logOutput.scrollTop = _logOutput.scrollHeight;
  }

  // ─── Live Update ────────────────────────────────────────────────────────────

  function _update() {
    if (!_active || !_player || !_elPos) return;

    const px = _player.sprite.x;
    const py = _player.sprite.y;

    _elPos.textContent    = `X: ${_pad(px)}  Y: ${_pad(py)}`;
    _elZone.textContent   = _getZoneName(px, py);
    _elAction.textContent = _interactionSystem?.getActiveInteractable()?.label || '—';
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  return {
    log:    (msg, data) => _write('log',    msg, data),
    warn:   (msg, data) => _write('warn',   msg, data),
    error:  (msg, data) => _write('error',  msg, data),
    system: (msg, data) => _write('system', msg, data),

    setContext({ player, interactionSystem, cameraSystem }) {
      if (!_active) return;
      if (!_initialized) _init();
      _player            = player;
      _interactionSystem = interactionSystem;
      _cameraSystem      = cameraSystem;
    },

    update: _update,
  };
})();

export default DebugConsole;

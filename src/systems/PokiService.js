/**
 * PokiService.js
 * Responsabilidade: Wrapper centralizado para todas as chamadas do Poki SDK
 * Depende de: PokiSDK (global injetado via CDN no index.html)
 *
 * Fluxo obrigatório:
 *   PokiService.init()
 *     → assets carregados
 *     → PokiService.loadingFinished()
 *     → PokiService.commercialBreak()   ← opcional, entre carregamento e gameplay
 *     → PokiService.gameplayStart()
 *
 * Em pausa / game over:
 *   PokiService.gameplayStop()
 *     → PokiService.commercialBreak() ou rewardedBreak()
 *     → PokiService.gameplayStart()
 */

const PokiService = {
  _ready: false,

  // ─── Lifecycle ─────────────────────────────────────────────────────────────

  /**
   * Deve ser a primeira chamada — antes de carregar qualquer asset.
   * Retorna Promise que resolve quando o SDK está pronto.
   */
  init() {
    if (!this._sdkAvailable()) {
      // DebugConsole.warn('PokiService: SDK não disponível (modo local)')
      this._ready = true;
      return Promise.resolve();
    }

    return PokiSDK.init()
      .then(() => {
        this._ready = true;
        // DebugConsole.system('PokiService: SDK inicializado')
      })
      .catch(() => {
        // SDK falhou (ex: adblock) — continua o jogo normalmente
        this._ready = true;
        // DebugConsole.warn('PokiService: SDK init falhou, continuando sem ads')
      });
  },

  /**
   * Chamar quando todos os assets estiverem carregados.
   * Sinaliza ao Poki que o jogo terminou de carregar.
   */
  loadingFinished() {
    if (!this._sdkAvailable()) return;
    PokiSDK.gameLoadingFinished();
    // DebugConsole.system('PokiService: gameLoadingFinished')
  },

  /**
   * Chamar quando o jogador começa a interagir ativamente com o jogo.
   * Obrigatório antes de qualquer gameplay real.
   */
  gameplayStart() {
    if (!this._sdkAvailable()) return;
    PokiSDK.gameplayStart();
    // DebugConsole.system('PokiService: gameplayStart')
  },

  /**
   * Chamar quando o gameplay para — pausa, morte, fim de nível, menu.
   * Obrigatório antes de qualquer commercialBreak.
   */
  gameplayStop() {
    if (!this._sdkAvailable()) return;
    PokiSDK.gameplayStop();
    // DebugConsole.system('PokiService: gameplayStop')
  },

  // ─── Monetização ──────────────────────────────────────────────────────────

  /**
   * Anúncio em pausa natural (entre níveis, após morte, menu).
   * Retorna Promise — aguardar antes de chamar gameplayStart().
   * Requer gameplayStop() antes.
   */
  commercialBreak() {
    if (!this._sdkAvailable()) return Promise.resolve();
    return PokiSDK.commercialBreak().then(() => {
      // DebugConsole.system('PokiService: commercialBreak concluído')
    });
  },

  /**
   * Anúncio recompensado — player optou por assistir.
   * Retorna Promise com { success: bool }.
   * Requer gameplayStop() antes se interrompe gameplay ativo.
   * @returns {Promise<{ success: boolean }>}
   */
  rewardedBreak() {
    if (!this._sdkAvailable()) return Promise.resolve({ success: false });
    return PokiSDK.rewardedBreak().then((rewarded) => {
      // DebugConsole.system('PokiService: rewardedBreak', { rewarded })
      return { success: rewarded };
    });
  },

  // ─── Interno ──────────────────────────────────────────────────────────────

  _sdkAvailable() {
    return typeof PokiSDK !== 'undefined';
  },
};

export default PokiService;

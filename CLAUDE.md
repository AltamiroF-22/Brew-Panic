# CLAUDE.md — Guia do Projeto

## Visão Geral
Jogo 2D top-down estilo gestão/idle para publicação na plataforma **Poki**.
Inspiração principal: **Monkey Mart**.
Nome do jogo: **Brew Panic**

---

## Stack Técnica

| Item | Escolha | Motivo |
|---|---|---|
| Linguagem | JavaScript (ES6+) | Padrão web, sem build step |
| Framework | **Phaser.js 3** | Maduro, leve, HTML5 Canvas |
| Física | **Arcade Physics (Phaser)** | Simples, grid-friendly, sem overhead |
| ~~Matter.js~~ | ❌ Descartado | Física realista desnecessária para top-down sem gravidade |
| Build | Nenhum (MVP) | Arquivo único ou módulos simples |
| Deploy | HTML5 single file | Requisito Poki |

---

## Câmera
- Estilo: **Top-down 2D** (visão de cima)
- Referência visual: Monkey Mart
- Gerenciada exclusivamente por `src/systems/CameraSystem.js` — **nunca** configurar câmera diretamente na cena

### CameraSystem — decisões
| Parâmetro | Valor | Constante |
|---|---|---|
| Follow lerp (X e Y) | `0.08` | `CAMERA_LERP` |
| Zoom padrão | `1.5×` | `CAMERA_ZOOM_DEFAULT` |
| Duração zoom animado | `300 ms` | `CAMERA_ZOOM_DURATION` |
| Tamanho do mundo | `4800 × 3200` | `WORLD_WIDTH / WORLD_HEIGHT` |

### API pública do CameraSystem
```js
const cam = new CameraSystem(scene.cameras.main, playerSprite)

cam.setTarget(sprite)
cam.zoomTo(2.0)               // usa CAMERA_ZOOM_DURATION
cam.zoomTo(2.0, 500)          // duração customizada
cam.setZoom(1.0)              // instantâneo
cam.shake(200, 0.01)          // (ms, intensity)
cam.flash(300, 255, 255, 255) // (ms, r, g, b)
cam.setWorldBounds(width, height)
cam.zoom                      // getter
```

---

## Layout do Mapa

- Tamanho do mundo: **4800×3200px**
- Viewport/câmera: **800×600px**
- Grid: **64px por tile**
- Mapa aprovado — usar como referência absoluta de posicionamento

### Zonas

| Zona | X | Y | Largura | Altura | Status |
|---|---|---|---|---|---|
| Farming Zone | 0 | 400 | 1200 | 1400 | ✅ MVP |
| Rare Garden | 0 | 0 | 1200 | 400 | 🔒 Locked |
| Ingredient Storage | 1200 | 0 | 800 | 600 | ✅ MVP |
| Upgrade Table | 2000 | 0 | 800 | 400 | ✅ MVP |
| Cauldron Zone | 1200 | 600 | 1600 | 1200 | ✅ MVP |
| Distillation Zone | 2800 | 400 | 2000 | 1600 | 🔒 Locked |
| Shop Zone | 0 | 2400 | 4800 | 800 | ✅ MVP |

### Elementos por Zona

| Elemento | Tamanho | Status |
|---|---|---|
| PLOT_1 (HERBS) | 180×180 | ✅ ativo |
| PLOT_2 (CRYSTALS) | 180×180 | ✅ ativo |
| PLOT_3 (MUSHROOMS) | 180×180 | ✅ ativo |
| PLOT_4/5/6 | 180×180 | 🔒 locked |
| BARREL_A/B | 120×120 | ✅ ativo |
| CRATE_A | 100×100 | ✅ ativo |
| CAULDRON_1/2/3 | 128×128 | ✅ ativo |
| CAULDRON_SLOT_1/2 | 128×128 | ➕ expansível |
| CAULDRON_SLOT_3/4 | 128×128 | 🔒 locked |
| COUNTER | 1600×96 | ✅ ativo |
| SHELF_LEFT | 600×120 | ✅ ativo |
| SHELF_CENTER | 400×120 | ✅ ativo |
| SHELF_RIGHT | 600×120 | ✅ ativo |
| CUSTOMER_QUEUE | 1600×400 | ✅ ativo |

### Spawn Points
- **Player:** x:2000, y:1800
- **Customer:** x:2400, y:3100

### Regras de mapa
- Corredores mínimos entre zonas: **192px**
- Zonas locked: colisão total, sem interação, visual escurecido
- Slots expansíveis: visíveis com ícone `+`, inativos até desbloqueio

---

## Assets / Visual

- Estilo alvo: **Cartoon 2D** (não pixel art)
- Estilo: **Cozy Dark Fantasy Cartoon**
- Referências de mood: Potion Craft + Overcooked
- Concept art **aprovado** — usar como referência visual absoluta para todos os assets
- Sprites: **placeholder por enquanto**
- Placeholders usam retângulos coloridos via `scene.add.graphics()` — sem arquivos externos
- **Fundo/chão** com floor tile `floor.png` (FLOOR_TILE_SCALE em constants.js)

### Cor dominante por entidade (placeholders)
| Entidade | Hex |
|---|---|
| Player | `#c8621a` |
| Customer Goblin | `#4a7c3f` |
| Customer Hooded | `#2a2a2a` |
| Worker NPC | `#cc4e1a` |
| IngredientSpot Ervas | `#44cc44` |
| IngredientSpot Cristais | `#4fc3f7` |
| IngredientSpot Cogumelos | `#cc6622` |
| Cauldron | `#3a3a3a` |
| Shelf | `#8b5e3c` |
| Counter/Balcão | `#6b4226` |

- Quando sprites reais chegarem: substituir apenas no `BootScene.js`

### Paleta oficial
| Papel | Hex |
|---|---|
| Fundo / Chão | `#1a1030` |
| Paredes / Estrutura | `#2d2b44` |
| Detalhe arquitetura | `#c8963e` |
| Player / NPCs | `#f4a261` |
| Poção Cura (verde) | `#39ff14` |
| Poção Força (azul) | `#4fc3f7` |
| Poção Fogo (laranja) | `#ff6b35` |
| UI / HUD | `#ffd700` |
| Alerta / Urgência | `#ff4081` |

### Referência Visual do Player
- Concept aprovado: alquimista chibi, chapéu laranja, roupa marrom
- Character Design Reference Sheet salvo em `assets/reference/player_reference.png`
- Sprite final ainda a ser produzido — usar placeholder até lá

### Assets necessários
| Asset | Arquivo esperado | Status |
|---|---|---|
| Player spritesheet | `player.png` | 🎨 concept aprovado |
| Customer: Goblin | `customer_goblin.png` | ⏳ pendente |
| Customer: Hooded Figure | `customer_hood.png` | ⏳ pendente |
| Cauldron (4 frames) | `cauldron.png` | ⏳ pendente |
| IngredientSpot: Ervas | `spot_herbs.png` | ⏳ pendente |
| IngredientSpot: Cristais | `spot_crystals.png` | ⏳ pendente |
| IngredientSpot: Cogumelos | `spot_mushrooms.png` | ⏳ pendente |
| Poções (6 cores) | `potions.png` | ⏳ pendente |
| Shelf (vazia) | `shelf.png` | ⏳ pendente |
| Counter/balcão | `counter.png` | ⏳ pendente |
| Floor tile (seamless) | `floor.png` | ✅ pronto |

> Todos os assets: PNG transparente, bold outlines, cartoon flat, mesma style do concept aprovado.

---

## Decisões de Design
- [x] Gênero: Idle / Gestão (top-down, estilo Monkey Mart)
- [x] Tema: **Laboratório de Poções** (fantasy, dark + cores neon)
- [x] Mecânica principal: Colher ingredientes → Caldeirão → Poção → Prateleira → Cliente compra
- [ ] Progressão: a definir

## Game Loop (MVP)
```
Ingrediente (colher) → Caldeirão (brew com timer) → Poção pronta → Prateleira → Cliente compra → 💰
```

### Entidades principais
| Entidade | Descrição |
|---|---|
| Jogador | Personagem controlável, carrega itens |
| Ingrediente | Coletável no mapa (ervas, cristais, cogumelos) |
| Caldeirão | Recebe ingredientes, produz poção com timer |
| Prateleira | Estoca poções para venda |
| Cliente | NPC que chega, pede poção específica, paga e vai embora |
| Moeda | Recurso principal para upgrades |

---

## Workflow de Desenvolvimento

> ⚠️ Regra principal: **um milestone por vez**. Não iniciar o próximo sem o anterior estar rodando no browser.

- **M1 — Fundação** ✅
  - [x] `index.html` + Phaser carregando
  - [x] `BootScene` → `GameScene` funcionando
  - [x] Floor tile aplicado no mapa
  - [x] Player se movendo (WASD / setas) com animação

- **M2 — Mapa e Colisão**
  - [ ] Todas as zonas posicionadas conforme blueprint
  - [ ] Colisão com bordas do mundo e objetos estáticos
  - [ ] Zonas locked com colisão total e visual escurecido
  - [ ] Sistema de proximidade (chegar perto = poder interagir)
  - [ ] Tecla de interação (`E` ou `Space`)

- **M3 — IngredientSpot**
  - [ ] Player coleta ingrediente ao interagir
  - [ ] Player "carrega" item (visual acima da cabeça)
  - [ ] Spot reseta após cooldown

- **M4 — Cauldron**
  - [ ] Recebe ingrediente do player
  - [ ] Timer de brew visível
  - [ ] Poção fica pronta após timer

- **M5 — Shelf**
  - [ ] Player pega poção do caldeirão
  - [ ] Deposita na prateleira correta
  - [ ] Prateleira tem capacidade máxima

- **M6 — Customer**
  - [ ] NPC aparece na loja
  - [ ] Vai até prateleira com sua poção
  - [ ] Compra, paga em moedas, vai embora
  - [ ] Fila simples se prateleira vazia (espera ou desiste)

- **M7 — HUD**
  - [ ] Contador de moedas na tela
  - [ ] Indicador de item carregado
  - [ ] Timer do caldeirão visível na UI

- **M8 — Polimento**
  - [ ] Feedbacks visuais (flash, escala, partículas simples)
  - [ ] Sons básicos
  - [ ] Substituição dos placeholders por sprites reais

---

## Estrutura de Pastas
```
/
├── index.html              ← entry point, carrega Phaser e src/main.js
├── CLAUDE.md               ← este arquivo
├── src/
│   ├── main.js             ← config do Phaser, inicia jogo
│   ├── config/
│   │   ├── constants.js    ← TILE_SIZE, SPEEDS, WORLD_WIDTH/HEIGHT, CAMERA_*, FLOOR_TILE_SCALE, Z-indexes
│   │   ├── items.js        ← dados dos ingredientes
│   │   └── potions.js      ← dados das poções e receitas
│   ├── scenes/
│   │   ├── BootScene.js    ← carrega assets
│   │   ├── GameScene.js    ← cena principal
│   │   └── UIScene.js      ← HUD separado (roda em paralelo)
│   ├── entities/
│   │   ├── Entity.js       ← classe base (x, y, update, destroy)
│   │   ├── Player.js       ← input, movimento, carregar item
│   │   ├── Customer.js     ← NPC com estado (arriving/waiting/leaving)
│   │   └── interactables/
│   │       ├── Interactable.js   ← base para objetos interagíveis
│   │       ├── IngredientSpot.js ← ponto de coleta de ingrediente
│   │       ├── Cauldron.js       ← recebe ingrediente, produz poção
│   │       └── Shelf.js          ← estoca poção, vende pro cliente
│   ├── systems/
│   │   ├── PokiService.js      ← wrapper do Poki SDK
│   │   ├── CameraSystem.js     ← follow suave, zoom, shake, bounds
│   │   ├── BrewSystem.js       ← gerencia timers de produção
│   │   └── CustomerSystem.js   ← spawn, fila e pagamento de clientes
│   └── ui/
│       ├── DebugConsole.js     ← console de debug (devmode only)
│       └── HUD.js              ← moedas, indicadores
└── assets/
    ├── sprites/
    │   └── floor.png           ← ✅ pronto
    ├── reference/
    │   └── player_reference.png
    └── audio/
```

---

## Convenções de Código

- **ES6+ classes** — sem funções soltas fora de classe
- **Um arquivo por classe** — sempre
- **Dados em `/config`** — nunca hardcodar número mágico no código
- **Comentário obrigatório** no topo de cada arquivo:
```js
/**
 * NomeDoArquivo.js
 * Responsabilidade: (uma linha descrevendo o que faz)
 * Depende de: (lista de imports relevantes)
 */
```
- **Nomes em inglês** — classes, variáveis, métodos
- **Constantes em UPPER_SNAKE_CASE** — ex: `TILE_SIZE`, `BREW_TIME`
- **Métodos privados prefixados com `_`** — ex: `_spawnCustomer()`

---

## Princípios aplicados

| Princípio | Aplicado? | Onde |
|---|---|---|
| DRY | ✅ Sempre | Config centralizada, herança de Entity |
| S — Single Responsibility | ✅ | Cada classe tem uma responsabilidade |
| O — Open/Closed | ✅ | Interactable é extensível sem modificar |
| L — Liskov | ⚠️ Apenas quando natural | Não forçar |
| I — Interface Segregation | ❌ JS não tem interfaces, ignorar | — |
| D — Dependency Inversion | ✅ | Dados vêm de /config, não hardcoded |

---

## Debug Console

- Arquivo: `src/ui/DebugConsole.js`
- **Só aparece** se `localStorage.getItem('devmode') === 'true'`
- Para ativar: `localStorage.setItem('devmode', 'true')` + recarregar
- Para desativar: `localStorage.removeItem('devmode')`
- É **collapsable** — botão de toggle no canto da tela

```js
DebugConsole.log('Player coletou ingrediente', { item: 'herb' })
DebugConsole.warn('Prateleira cheia!')
DebugConsole.error('CustomerSystem: cliente sem alvo')
DebugConsole.system('CustomerSystem: spawn', { x: 100, y: 200 })
```

| Método | Cor | Uso |
|---|---|---|
| `.log()` | ⚪ Branco | Info geral |
| `.warn()` | 🟡 Amarelo | Situações inesperadas |
| `.error()` | 🔴 Vermelho | Erros de lógica |
| `.system()` | 🔵 Azul | Eventos de sistema |

- Máximo **50 linhas** visíveis (scroll interno)
- Zero impacto em produção — sem devmode não renderiza nada

---

## Integração Poki SDK

- SDK carregado no `index.html` **antes** do Phaser: `//game-cdn.poki.com/scripts/v2/poki-sdk.js`
- Todas as chamadas ao SDK passam pelo **`PokiService.js`** — nunca chamar `PokiSDK.*` diretamente
- `PokiService` degrada silenciosamente quando SDK não está disponível (dev local, adblock)

### Fluxo obrigatório
```
PokiService.init()                  ← BootScene.init()
  → preload de assets
  → PokiService.loadingFinished()   ← BootScene.create()
  → PokiService.commercialBreak()   ← opcional
  → GameScene inicia
  → PokiService.gameplayStart()     ← GameScene.create()
```

### Eventos de pausa / retomada
```
PokiService.gameplayStop()
  → PokiService.commercialBreak()   ← opcional
  → PokiService.gameplayStart()     ← ao retomar
```

### API do PokiService
| Método | Retorno | Quando chamar |
|---|---|---|
| `init()` | `Promise` | BootScene.init() — obrigatório |
| `loadingFinished()` | void | Após preload completo |
| `gameplayStart()` | void | Gameplay começa ou retoma |
| `gameplayStop()` | void | Pausa, morte, menu |
| `commercialBreak()` | `Promise` | Entre fases, após morte |
| `rewardedBreak()` | `Promise<{success}>` | Player pede recompensa |

### Regras de conformidade Poki
- `gameplayStart` e `gameplayStop` **sempre em par**
- `commercialBreak` só após `gameplayStop`
- Remover `PokiSDK.setDebug(true)` antes de publicar
- Validar com o **Poki Inspector** antes de submeter

---

## Regras para o Claude Code

- **Nunca usar `console.log`** — sempre `DebugConsole.log()`
- **Nunca criar lógica de jogo dentro de cenas** — delegar para Systems ou Entities
- **Sempre checar se já existe classe base** antes de criar novo arquivo
- **Phaser Arcade Physics** — nunca instalar Matter.js
- **Sem bundler** — rodar com `<script type="module">` direto no browser
- **Câmera sempre via CameraSystem** — nunca configurar na cena diretamente
- **Poki SDK sempre via PokiService** — nunca chamar `PokiSDK.*` diretamente
- Novo interactable → herdar de `Interactable.js`
- Clientes → sempre gerenciados pelo `CustomerSystem`
- Valores do mapa → sempre de `constants.js`, nunca hardcoded

---

> Este arquivo é atualizado progressivamente durante o desenvolvimento.
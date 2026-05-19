# JHSF Aviation Show 2026 — Briefing Técnico

Interface interativa de totem para o Aviation Show 2026 (NSI / JHSF). Mostra o portfólio JHSF (Estates, Santa Helena, Reserva, Surf Club Residences, Las Piedras, JHSF Clubs) com navegação touch e reprodução local de imagens e vídeos.

Storyboard de referência: `JHSF___Aviation_Show___Storyboard___04-05.pdf` (43 slides).
Projeto-irmão para reaproveitamento de padrões: **SP Surf Club Residences touchscreen** (Galaxy Tab S10 + Resolume REST). Mesma filosofia de UI: navegação data-driven baseada em assets, ícones-categoria como linguagem visual.

---

## Atualização de hardware — 2026-05-19

Visita ao local revelou:

- **Sem Resolume na cadeia.** A interface no Chrome kiosk passa a ser o único player; toca imagens e vídeos direto do disco do notebook. Toda a camada de disparo REST (`js/resolume.js`, blocos `resolume:{}` no `config.json`, comentários no `screens.js`) foi removida.
- **Notebook com tampa fechada** dirige o totem touch único via HDMI/USB-C. A configuração de tampa fechada do Windows deve ser **"Do nothing"** (ver `docs/KIOSK.md`).
- **Servidor estático local** (`bin/miniserve.exe` em loopback :8765) substitui o webserver embutido do Resolume. Subido pelo `scripts/kiosk-launch.bat`.

As seções abaixo deste bloco descrevem o briefing original (Sprint 1–6), em que o Resolume ainda fazia parte do plano. Tratar como contexto histórico — onde houver conflito, vale esta atualização.

---

## 1. Decisões já fechadas

| Item | Definição |
|---|---|
| Hardware | Totem com tela **Full HD 16:9 (1920×1080)** landscape |
| Stack | **Vanilla HTML + CSS + JS** (sem build step, sem framework) |
| Motor de vídeo | **Resolume Arena** disparado via REST API (mesma lógica do Surf Club) |
| Modo de execução | Chrome em modo kiosk, fullscreen, autostart |
| Configuração | **Data-driven** via `config.json` único na raiz |
| Idioma | Português (PT-BR) |

---

## 2. Arquitetura de pastas

```
jhsf-aviation-show/
├── index.html
├── config.json                  # toda a hierarquia marca→categoria→asset
├── css/
│   └── styles.css
├── js/
│   ├── app.js                   # bootstrap + estado global
│   ├── router.js                # navegação entre telas (history stack)
│   ├── screens.js               # render de cada tipo de tela
│   ├── resolume.js              # cliente REST do Resolume
│   └── utils.js
├── assets/
│   ├── brands/                  # logos vetoriais das marcas (SVG)
│   │   ├── jhsf.svg
│   │   ├── estates.svg
│   │   ├── santa-helena.svg
│   │   ├── reserva.svg
│   │   ├── surf-club.svg
│   │   ├── las-piedras.svg
│   │   ├── clubs.svg
│   │   ├── sp-surf.svg
│   │   ├── fasano-tennis.svg
│   │   ├── village-surf.svg
│   │   ├── faria-lima.svg
│   │   ├── internacional.svg
│   │   └── village-golf.svg
│   ├── icons/                   # ícones de categoria (SVG)
│   │   ├── pin.svg              # localização
│   │   ├── chart.svg            # master plan
│   │   ├── cube.svg             # perspectivas
│   │   ├── plan.svg             # plantas
│   │   ├── play.svg             # vídeo
│   │   ├── camera.svg           # fotos
│   │   └── glass.svg            # amenities
│   └── content/                 # mídia das galerias
│       ├── estates/
│       │   ├── localizacao/01.jpg, 02.jpg, ...
│       │   ├── masterplan/
│       │   ├── perspectivas/
│       │   └── video/01.mp4
│       ├── santa-helena/
│       ├── reserva/
│       ├── surf-club/
│       ├── las-piedras/
│       └── clubs/
│           ├── sp-surf/
│           ├── fasano-tennis/
│           │   ├── amenities/
│           │   └── perspectivas/
│           │       ├── internas/
│           │       └── externas/
│           ├── village-surf/
│           ├── faria-lima/
│           ├── internacional/
│           │   ├── fifth-avenue/
│           │   ├── sardenha/
│           │   ├── london/
│           │   ├── miami/
│           │   └── cascais/
│           └── village-golf/
└── videos/                      # vídeos locais que NÃO passam por Resolume (fallback)
```

---

## 3. Modelo de dados (`config.json`)

A hierarquia inteira fica nesse arquivo. Trocar de ordem, adicionar marca, esconder categoria — tudo é edição de JSON, sem mexer no código.

```json
{
  "resolume": {
    "host": "127.0.0.1",
    "port": 8080,
    "enabled": true
  },
  "idleTimeoutMs": 120000,
  "brands": [
    {
      "id": "estates",
      "name": "Boa Vista Estates",
      "logo": "assets/brands/estates.svg",
      "categories": [
        {
          "id": "localizacao",
          "label": "Localização",
          "icon": "pin",
          "type": "gallery",
          "assets": [
            "assets/content/estates/localizacao/01.jpg",
            "assets/content/estates/localizacao/02.jpg"
          ],
          "resolume": { "layer": 3, "column": 1 }
        },
        {
          "id": "masterplan",
          "label": "Master Plan",
          "icon": "chart",
          "type": "gallery",
          "assets": ["assets/content/estates/masterplan/01.jpg"],
          "resolume": { "layer": 3, "column": 2 }
        },
        {
          "id": "perspectivas",
          "label": "Perspectivas",
          "icon": "cube",
          "type": "gallery",
          "assets": ["..."],
          "resolume": { "layer": 3, "column": 3 }
        },
        {
          "id": "video",
          "label": "Vídeo",
          "icon": "play",
          "type": "video",
          "resolume": { "layer": 4, "column": 1 }
        }
      ]
    },
    {
      "id": "santa-helena",
      "name": "Fazenda Santa Helena",
      "logo": "assets/brands/santa-helena.svg",
      "categories": [
        { "id": "masterplan", "label": "Master Plan", "icon": "chart", "type": "gallery", "assets": ["..."] },
        {
          "id": "perspectivas",
          "label": "Perspectivas",
          "icon": "cube",
          "type": "submenu",
          "items": [
            { "id": "centro-equestre", "label": "Centro Equestre", "type": "gallery", "assets": ["..."] },
            { "id": "fazendinha", "label": "Fazendinha", "type": "gallery", "assets": ["..."] },
            { "id": "country-club", "label": "Santa Helena Country Club", "type": "gallery", "assets": ["..."] },
            { "id": "villa", "label": "Villa Santa Helena", "type": "gallery", "assets": ["..."] }
          ]
        },
        { "id": "plantas", "label": "Plantas", "icon": "plan", "type": "gallery", "assets": ["..."] }
      ]
    },
    {
      "id": "clubs",
      "name": "JHSF Clubs",
      "logo": "assets/brands/clubs.svg",
      "type": "hub",
      "subBrands": [
        { "id": "sp-surf", "name": "SP Surf Club", "logo": "assets/brands/sp-surf.svg", "categories": [/* ... */] },
        { "id": "fasano-tennis", "name": "Fasano Tennis Club", "logo": "assets/brands/fasano-tennis.svg", "categories": [/* ... */] },
        { "id": "village-surf", "name": "Village Surf Club", "logo": "assets/brands/village-surf.svg", "categories": [/* ... */] },
        { "id": "faria-lima", "name": "Faria Lima Club", "logo": "assets/brands/faria-lima.svg", "categories": [/* ... */] },
        { "id": "internacional", "name": "Internacional", "logo": "assets/brands/internacional.svg", "categories": [/* ... */] },
        { "id": "village-golf", "name": "Village Golf Club", "logo": "assets/brands/village-golf.svg", "categories": [/* ... */] }
      ]
    }
  ]
}
```

**Tipos de categoria:**
- `gallery` — array de imagens com prev/next
- `video` — player fullscreen (HTML5 + trigger Resolume)
- `submenu` — lista de subcategorias (ex: STH Perspectivas, Fasano Perspectivas, Internacional)
- `hub` — sub-marca com seu próprio menu de categorias (só Clubs)

---

## 4. Tipos de tela (screens)

| Screen | Quando | Layout |
|---|---|---|
| `splash` | Boot do app | Logo JHSF centralizado + botão "INICIO" |
| `main-menu` | Após splash | Grid 3×2 de 6 marcas (Estates, Santa Helena, Reserva, Surf Club Res., Las Piedras, Clubs) |
| `clubs-menu` | Tap em "JHSF Clubs" | Grid 3×2 de 6 clubes + logo "JHSF Founders Club" no topo |
| `brand-home` | Tap em marca | Split 50/50 — logo grande mocha à esquerda, ícones-categoria em linha à direita sobre cream |
| `gallery` | Tap em categoria-galeria | Logo pequeno à esquerda, mídia central com chevrons prev/next, breadcrumb topo, "VOLTAR" rodapé |
| `submenu` | Tap em categoria-submenu | Logo pequeno à esquerda, lista de subcategorias em pílulas à direita |
| `video` | Tap em categoria-vídeo | Fullscreen vídeo, dispara clip Resolume associado, tap pra sair |

---

## 5. Sistema de navegação

History stack simples — array de objetos `{screen, params}`. "VOLTAR" faz `pop`. "STORYBOARD" (canto superior esquerdo) sempre volta pro `main-menu`. Idle de 2min (`idleTimeoutMs`) volta pro `splash`.

```js
// Exemplo de stack após o usuário ir Splash → Main → Estates → Perspectivas:
[
  { screen: 'splash' },
  { screen: 'main-menu' },
  { screen: 'brand-home', params: { brandId: 'estates' } },
  { screen: 'gallery', params: { brandId: 'estates', categoryId: 'perspectivas', index: 0 } }
]
```

Transições: fade cross-dissolve 300ms entre telas, sem slide direcional (evita criar expectativa de gesto swipe — totem é tap-only).

---

## 6. Integração Resolume

Cliente REST simples, igual fizemos no Surf Club. Cada categoria opcionalmente carrega um par `{layer, column}` em `config.json`.

```js
// resolume.js
async function triggerClip(layer, column) {
  if (!config.resolume.enabled) return;
  const url = `http://${config.resolume.host}:${config.resolume.port}/api/v1/composition/layers/${layer}/clips/${column}/connect`;
  try {
    await fetch(url, { method: 'POST', signal: AbortSignal.timeout(2000) });
  } catch (e) {
    console.warn('[resolume] trigger failed, continuing without it', e);
    // fallback: usa mídia local
  }
}
```

**Comportamento:**
- Ao entrar numa categoria/galeria: dispara o clip associado (se houver) na composição Resolume — o totem mostra o asset local, e os projetores/telas do espaço imersivo entram em sincronia.
- Vídeo (`type: 'video'`): toca local no totem **e** dispara Resolume em paralelo.
- Falha silenciosa — se Resolume estiver offline, a UI continua funcionando.

Definir mapeamento layer/column da composição é tarefa de produção (preencher no `config.json` quando a comp do show estiver montada).

---

## 7. Design tokens

**Cores** (preliminares — confirmar com arte da NSI/JHSF):
```css
--bg-mocha:        #8A7547;   /* fundo principal */
--bg-cream:        #E8E0CC;   /* painéis de conteúdo */
--bg-black:        #000000;   /* placeholders de mídia */
--accent-cream:    #F4ECD8;   /* texto/outline sobre mocha */
--accent-mocha:    #8A7547;   /* texto/outline sobre cream */
--ui-line:         rgba(232, 224, 204, 0.6);   /* linhas separadoras */
```

**Tipografia** — JHSF usa uma thin sans-serif característica nas marcas. **Confirmar com arte qual a fonte oficial** (suspeita: family tipo Avenir/Helvetica Neue UltraLight ou uma custom). Fallback enquanto não chega: `'Helvetica Neue', system-ui, sans-serif` com `font-weight: 200`.

**Header global** (sempre presente exceto em fullscreen video):
```
┌──────────────────────────────────────────────────────────┐
│ JHSF              NOT SO IMPOSSIBLE MEDIA           2026 │
└──────────────────────────────────────────────────────────┘
```
Texto cream sobre fundo preto, tracking aumentado, ~12px, top/left/right padding ~32px.

**Botões/pílulas:**
- Outline 1px cream com texto cream centralizado
- Border-radius pequeno (~2px)
- Padding horizontal generoso, vertical ~12px
- Hover/active: leve fundo cream com texto mocha

**Ícones de categoria:**
- 80×80px aprox.
- Stroke mocha sobre cream, ~1.5px de espessura
- Label embaixo em cream/mocha conforme contexto, ~14px tracking solto

---

## 8. Convenções

- **IDs no config.json:** kebab-case (`santa-helena`, `fasano-tennis`, `centro-equestre`)
- **Nomes de assets:** numeração zero-padded de dois dígitos (`01.jpg`, `02.jpg`)
- **Imagens:** JPG progressivo, ≤300KB cada, dimensão máxima 1920px no lado maior
- **Logos:** SVG sempre, com `currentColor` no stroke/fill quando possível
- **Vídeos:** MP4 H.264, 1920×1080, ≤30Mbps
- **Sem dependências externas em runtime** — tudo offline-first (totem pode ficar sem rede)

---

## 9. Plano de execução incremental

Cada sprint é um commit funcional. Não pula etapa.

**Sprint 1 — Esqueleto**
- Estrutura de pastas, `index.html`, `config.json` mínimo (só Estates)
- Sistema de telas + router + history stack
- Tela `splash` e `main-menu` funcionando
- Header global

**Sprint 2 — Marca completa (Estates como referência)**
- Tela `brand-home`
- Tela `gallery` com prev/next e breadcrumb
- Tela `video` (HTML5 local, sem Resolume ainda)
- Botão "VOLTAR" e "STORYBOARD"

**Sprint 3 — Submenus e Hub**
- Tela `submenu` (resolve STH Perspectivas, Fasano Perspectivas, Internacional)
- Tela `clubs-menu` (hub) com sub-marcas
- Completar `config.json` com todas as marcas/clubes

**Sprint 4 — Resolume**
- `resolume.js` com triggerClip
- Integração com galleries (dispara ao entrar)
- Integração com videos (dispara em paralelo ao HTML5)
- Fallback silencioso

**Sprint 5 — Polish**
- Fontes oficiais JHSF
- Transições cross-dissolve
- Idle timeout
- Estados visuais (active/disabled)
- Micro-animações em ícones

**Sprint 6 — Produção**
- Modo kiosk Chrome (`--kiosk --noerrdialogs --disable-pinch`)
- Autostart Windows (Task Scheduler ou shortcut em `shell:startup`)
- Watchdog opcional (relaunch se Chrome travar)
- Teste em hardware final

---

## 10. Decisões pendentes (precisam de input antes de fechar)

1. **Fonte oficial JHSF** — qual family/peso usar nas marcas. Sem isso ficamos com fallback que vai parecer "quase certo".
2. **Mapa Resolume → categorias** — precisamos da estrutura da composição (layers e clips) pra preencher os `{layer, column}` no config. Pode ficar pra depois que a comp do show estiver montada.
3. **Cores exatas** — confirmar mocha e cream com paleta oficial da NSI/JHSF (estou no chute pelo PDF).
4. **Hardware/SO do totem** — Windows ou Linux? Muda a estratégia de autostart e kiosk. (Aposto Windows pela compatibilidade com Resolume, mas confirma.)
5. **Las Piedras e Faria Lima** — assets vão chegar quando? Codificar com placeholders ou esperar?
6. **Áudio** — vídeos no totem com áudio próprio ou só Resolume no PA do espaço?

---

## 11. Como rodar localmente (referência pro Claude Code)

```bash
# Servidor estático qualquer
cd jhsf-aviation-show
python -m http.server 8000
# ou
npx serve .
```

Abre `http://localhost:8000` no Chrome. Pra simular o totem:
```bash
chrome --kiosk --start-fullscreen --window-size=1920,1080 http://localhost:8000
```

Pra testar sem Resolume rodando, setar `"enabled": false` em `config.json`.

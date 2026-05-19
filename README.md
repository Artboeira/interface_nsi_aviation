# JHSF Aviation Show 2026 — totem interface

Interface de totem (touch, Full HD 16:9, Chrome kiosk) para o Aviation Show 2026
da NSI / JHSF. Vanilla HTML + CSS + JS, sem build step. Toda a hierarquia
marca → categoria → asset vive em `config.json`. A própria interface toca todo
o conteúdo — imagens, vídeos, etc. — direto do disco do notebook que dirige o
totem; **não há mais Resolume na cadeia** (decisão tomada 2026-05-19 após visita
ao local).

**Modelo de deploy:** notebook Windows com tampa fechada dirige um totem touch
único via HDMI/USB-C. O launcher
[`scripts/kiosk-launch.bat`](scripts/kiosk-launch.bat) sobe um servidor estático
local mínimo (`bin/miniserve.exe`, ~4 MB, single .exe) na porta **8765**
escutando só loopback, então abre Chrome em `--kiosk` apontando para
`http://localhost:8765/?kiosk=1`. Setup completo em
[`docs/KIOSK.md`](docs/KIOSK.md).

Briefing técnico completo: [`BRIEFING_JHSF_AVIATION_SHOW.md`](BRIEFING_JHSF_AVIATION_SHOW.md).

## Status — Sprint 6 (kiosk-ready)

Implementado:

- **Sprint 1** — estrutura de pastas + `config.json`; router com history stack
  (`{ screen, params }[]`); telas `splash` e `main-menu` (grid 3×2 de marcas);
  header global + hairline rule no rodapé; cross-dissolve 300 ms; idle timeout
  (`idleTimeoutMs`) → splash.
- **Sprint 2** — telas reais:
  - `brand-home`: split 50/50 — herói mocha com logo + nome à esquerda, painel
    cream com os ícones-categoria (botões 176×176) à direita. Botão "Voltar"
    e "Storyboard → main-menu" (slot esquerdo do header).
  - `gallery`: marca pequena + breadcrumb sobre cream, moldura de mídia preta
    com chevrons prev/next (wrap-around, sem push no router), contador `NN / NN`,
    "Voltar" no rodapé. Imagem ausente → placeholder gracioso ("Imagem indisponível").
  - `video`: player HTML5 fullscreen (modo imersivo — header/rule escondidos),
    toque em qualquer lugar volta, fim do vídeo volta sozinho; sem `src` ou erro
    → placeholder "Vídeo indisponível".
- **Sprint 3** — submenus, hub e dados completos:
  - `submenu`: marca pequena + breadcrumb sobre cream, título grande da categoria,
    lista vertical de pílulas (uma por subcategoria, com chevron) → cada pílula
    abre `gallery` (ou `video`) do sub-item. Resolve STH Perspectivas, Fasano
    Perspectivas (Áreas Internas/Externas) e Internacional (Fifth Avenue, Sardenha,
    London, Miami, Cascais).
  - `clubs-menu`: o hub JHSF Clubs — heading "JHSF Founders Club" + grid 3×2 dos
    6 clubes (mesmo tile da `main-menu`), "Voltar" → `main-menu`. `open-brand` de
    uma marca `type:"hub"` rota direto para cá; tap num clube vai para o `brand-home`
    dele.
  - `gallery`/`video` agora aceitam um `subId` nos params → resolvem o conteúdo
    dentro de `category.items` e exibem o breadcrumb de 3 níveis.
  - `config.json` **completo**: Estates, Santa Helena, Reserva e Surf Club
    Residences explorável (estrutura `localizacao/perspectivas/amenities/video`
    onde não havia spec — só edição de JSON quando os assets chegarem); Las Piedras
    e Faria Lima ficam `available:false` ("Em breve") — aguardam assets (briefing §10.5).
  - 6 SVGs placeholder de logo dos clubes em `assets/brands/` (mesmo padrão dos
    existentes — caixa + texto), pra `clubs-menu` não ter slots vazios.

- **Sprint 5** — polish:
  - **Gallery crossfade**: cada imagem vive em `.gallery__slot` empilhado; trocar
    de imagem é um cross-dissolve de 200 ms em vez do hard-cut anterior.
  - **Press feedback tátil**: `:active` em `.brand-tile`/`.cat-tile` agora também
    aplica `transform: scale(0.985)`; o ícone da categoria desliza −2px ao toque;
    a setinha das pílulas do submenu translada 4px à direita.
  - **A11y de dev**: `:focus-visible` (só teclado, nunca tap) com outline 2px
    `currentColor`. `←/→` no teclado avança/volta uma galeria.
  - **Kiosk mode**: `?kiosk=1` na URL (ou `"kiosk": true` em `config.json`) seta
    `body[data-kiosk]` → `cursor: none` em tudo (impede o ponteiro de ficar
    visível se um mouse for plugado por engano).
- **Sprint 6** — empacotamento pra produção:
  - [`scripts/kiosk-launch.bat`](scripts/kiosk-launch.bat) — launcher Windows
    que sobe `bin/miniserve.exe` em loopback :8765 e abre Chrome com `--kiosk` +
    flags de silêncio (sem barras, sem prompt de translate, sem session-restore,
    perfil isolado em `%TEMP%`).
  - [`scripts/watchdog.ps1`](scripts/watchdog.ps1) — loop Powershell que mantém
    miniserve **e** Chrome rodando, relança o par com back-off de 2 s.
  - [`scripts/kiosk-launch.sh`](scripts/kiosk-launch.sh) — equivalente macOS/Linux
    pra dev (sobe `python3 -m http.server :8765` + Chrome kiosk).
  - [`docs/KIOSK.md`](docs/KIOSK.md) — setup completo: topologia (notebook
    fechado dirige totem único), servidor estático local, autostart no
    `shell:startup`, login automático, watchdog, checklist pré-show.
- **Atualização 2026-05-19** — visita ao local: Resolume removido por completo
  da arquitetura. Interface vira o único player.

Conteúdo de mídia ainda **não entregue** — galerias caem no placeholder "Imagem
indisponível" e vídeos no "Vídeo indisponível" até `assets/content/` e `videos/`
serem populados (caminhos já cabeados no `config.json`).

Pendente até a entrega final (depende de input do cliente):

- Fonte oficial da JHSF (NHGD Thin é stand-in interino — licenciar antes de produção).
- Hex exato de mocha / cream (lendo do storyboard PDF).
- Assets de mídia (Estates / STH / Reserva / Surf Club / Las Piedras / clubes).
- Decisão final de áudio (totem com som próprio — hoje os `<video>` rodam com áudio).
- Logo SVG oficial da JHSF + dos sub-clubes (placeholders no projeto).
- Mudanças de layout recebidas em 2026-05-19 (a aplicar sobre essa base já limpa).
- `bin/miniserve.exe` baixado e versionado (ver [`bin/README.md`](bin/README.md)).

## Rodar

**Em produção (Windows)** — duplo-clique em
[`scripts/kiosk-launch.bat`](scripts/kiosk-launch.bat). Ele sobe o miniserve
em loopback :8765 e abre Chrome em `--kiosk` apontando para
`http://localhost:8765/?kiosk=1`. Setup completo em
[`docs/KIOSK.md`](docs/KIOSK.md).

**Localmente (Mac/Linux)** — usa o `http.server` do Python:

```bash
cd interface_aviation
python3 -m http.server 8765 --bind 127.0.0.1
# http://localhost:8765
```

Ou o launcher pronto para dev: `./scripts/kiosk-launch.sh`.

O stage é um canvas fixo de 1920×1080; em telas menores ele é reduzido
proporcionalmente (letterbox) — em hardware 1080p fica 1:1.
Atalhos de dev: `Esc` / `Backspace` = voltar; `←` / `→` em galeria.

## Estrutura

```
index.html
config.json              ← hierarquia marca → categoria → asset
css/
  colors_and_type.css    ← tokens do design system Estúdio AB (copiados)
  theme-jhsf.css         ← camada de tema: paleta mocha / cream da JHSF
  styles.css             ← layout + componentes
  fonts/                 ← Neue Haas Grotesk Display + Calling Code (locais)
js/
  utils.js               ← namespace global JHSF + helpers (el, fetchJSON, mountSVG…)
  screens.js             ← um renderer por tela
  router.js              ← history stack + cross-dissolve
  app.js                 ← bootstrap, stage scaling, tap delegation, idle
assets/
  brands/                ← logos das marcas (SVG, currentColor) — PLACEHOLDERS
  icons/                 ← ícones de categoria (SVG, stroke 1.5, currentColor)
  content/               ← mídia das galerias (por marca/categoria)
videos/                  ← vídeos locais (todo o conteúdo de vídeo)
bin/
  miniserve.exe          ← servidor estático Windows (ver bin/README.md)
scripts/
  kiosk-launch.bat       ← launcher Windows: sobe miniserve + Chrome kiosk
  watchdog.ps1           ← versão Powershell com auto-relaunch
  kiosk-launch.sh        ← dev local Mac/Linux (python http.server + Chrome)
docs/
  KIOSK.md               ← setup completo do totem
```

## Decisão de design

Este é um entregável de cliente (JHSF / NSI), então as **superfícies usam a paleta
mocha / cream da JHSF** (lida do storyboard — confirmar com a arte oficial). A
disciplina do design system do Estúdio AB é mantida na *forma*: tipografia
Neue Haas Grotesk Display Thin para display, Calling Code para labels mono, cantos
retos, fills sólidos sem sombra, hairline rules com labels mono nos cantos, motion
mecânico e contido, zero emoji / frosted glass.

⚠ A fonte oficial da JHSF ainda não foi entregue — Neue Haas Grotesk Display
X-Thin / Thin (OTF trial Linotype, via o design system) está como stand-in.
Trocar quando chegar a family oficial e licenciar antes de produção.

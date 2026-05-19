# Setup do totem — Chrome kiosk em Windows

Este documento cobre o que falta para o totem ser ligado e "ir ao ar"
sozinho. Pré-requisitos:

- Windows 10/11 no notebook que dirige o totem.
- Google Chrome instalado (`C:\Program Files\Google\Chrome\Application\chrome.exe`).
- Esta pasta `interface_aviation/` copiada para o disco do notebook
  (caminho sugerido: `C:\jhsf-aviation\interface_aviation\`).
- `bin\miniserve.exe` já versionado dentro de `bin/` (ver
  [`bin/README.md`](../bin/README.md) para baixar).

## 1. Topologia do hardware (atualizada 2026-05-19)

A configuração definitiva no local é:

- **Totem touch** (tela única visível, ~1920×1080) ligado ao notebook
  por HDMI / USB-C.
- **Notebook com a tampa fechada** — o totem é a única saída de vídeo
  ativa. Para isso funcionar no Windows é obrigatório:
  - `Control Panel → Power Options → Choose what closing the lid does`
    → ambos os campos (`On battery` e `Plugged in`) em **"Do nothing"**.
  - Configuração de display (`Win+P`) em **"Second screen only"**
    (recomendado — evita gambiarra de espelhamento e o totem vira o
    display primário do Windows).
- **Áudio:** sai pela placa do notebook → cabo até o totem (ou PA do
  espaço). Hoje o `<video>` HTML5 toca **com áudio** (`video.muted = false`
  em [`js/screens.js`](../js/screens.js)). Validar no pré-show.

Não há mais Resolume na cadeia: a própria interface é o player. Toda
imagem e vídeo sai do disco do notebook, servida pelo miniserve local.

## 2. Servidor estático local (substitui o webserver do Resolume)

O launcher [`scripts/kiosk-launch.bat`](../scripts/kiosk-launch.bat) sobe
`bin\miniserve.exe` na porta **8765**, escutando **só em loopback**
(`--interfaces 127.0.0.1`), e abre Chrome em `http://localhost:8765/?kiosk=1`.

Razões para essa rota:

- **Single .exe sem dependências:** o notebook não precisa de Python
  nem de Node instalado.
- **Loopback only:** o totem fica offline na rede do show; nada exposto.
- **Mantém a arquitetura atual:** o app continua usando `fetch` para o
  `config.json` e caminhos relativos para SVGs e mídia.

Teste manual do servidor (sem Chrome): em qualquer browser, abrir
`http://localhost:8765/` depois de rodar o `.bat`. Deve carregar a splash.

## 3. Chrome em modo kiosk

O `.bat` espera o miniserve responder antes de abrir Chrome. As flags
aplicadas:

```
--kiosk --start-fullscreen --window-size=1920,1080 --window-position=0,0
--noerrdialogs --disable-pinch --overscroll-history-navigation=0
--disable-features=TranslateUI --disable-translate --disable-infobars
--no-first-run --no-default-browser-check
--disable-session-crashed-bubble --disable-restore-session-state
--autoplay-policy=no-user-gesture-required
--user-data-dir=%TEMP%\jhsf-kiosk-profile
```

`?kiosk=1` na URL ativa `cursor: none` na interface (`body[data-kiosk]`
em `css/styles.css`) — sem ponteiro visível se um mouse for plugado
por engano.

Teste manual: dois cliques em `kiosk-launch.bat`. O totem deve subir em
fullscreen com a splash, sem bordas / cursor / abas.

## 4. Autostart no boot

Para o totem virar ele mesmo depois de qualquer reboot:

1. Win+R → `shell:startup` → abre a pasta de inicialização do usuário.
2. Crie um atalho (`Send to → Desktop (create shortcut)`) para
   `scripts/kiosk-launch.bat` e mova esse atalho para a pasta de Startup.
3. Faça login automático no Windows (Settings → Accounts → Sign-in options →
   "Sign in automatically"; em domínios corporativos, usar `netplwiz`).
4. Desligue Sleep / Screensaver (`Settings → Power & sleep` → tudo em "Never";
   `Personalization → Lock screen → Screen saver settings` → None).
5. Confirme novamente as configs de tampa fechada (item 1).
6. Reinicie e confirme que o totem volta ao ar sem intervenção.

## 5. Watchdog (opcional, recomendado)

Para relançar Chrome **e** miniserve se qualquer um cair (raro, mas
acontece em mostras longas), use o watchdog Powershell
[`scripts/watchdog.ps1`](../scripts/watchdog.ps1) em vez do `.bat`. Ele
monitora os dois processos e relança o par com back-off de 2 s.

Crie um `.bat` simples na Startup com:

```bat
@echo off
powershell.exe -WindowStyle Hidden -ExecutionPolicy Bypass -File "C:\jhsf-aviation\interface_aviation\scripts\watchdog.ps1"
```

> Se o totem usa um perfil corporativo com `ExecutionPolicy` restrito, pode ser
> necessário rodar `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` uma
> vez como admin — o `-ExecutionPolicy Bypass` no `.bat` cobre execução, mas
> políticas de grupo podem sobrepor.

## 6. Sanidade pré-show — checklist

- [ ] `bin\miniserve.exe` presente na pasta.
- [ ] `kiosk-launch.bat` sobe sem erro; `http://localhost:8765/` responde.
- [ ] Chrome abre fullscreen no totem, sem cursor, sem barras.
- [ ] Tampa do notebook fecha sem dormir / desligar a saída externa
      ("Do nothing" no Power Options).
- [ ] Touch responde em tile do main-menu, chevrons da gallery, overlay
      de volta do vídeo.
- [ ] Pelo menos um vídeo (`videos/*.mp4`) está presente e toca com
      áudio audível pela saída do totem.
- [ ] Galerias com assets ausentes caem no placeholder gracioso
      (esperado enquanto o cliente não entrega a mídia final).
- [ ] Idle 2 min volta para a splash (ajustável em
      `config.json → idleTimeoutMs`).
- [ ] `kiosk-launch.bat` (ou watchdog) na pasta de Startup.
- [ ] Login automático + sleep/screensaver desativados.
- [ ] Reboot → totem volta sozinho sem intervenção.

## 7. Atalhos de dev (Esc-hatches)

No totem em produção não há teclado — mas durante o setup, com teclado conectado:

- `Esc` ou `Backspace` → voltar uma tela
- `←` / `→` numa `gallery` → imagem anterior / próxima
- `Alt + F4` → fecha o Chrome (watchdog relança em 2 s)
- `Ctrl + Shift + I` → DevTools (Chrome kiosk ainda libera com teclado físico)

# StreamDesck

Convierte tu **celular o tablet (Android + iOS)** en un **Stream Deck** que controla
tu **PC con Windows** por **WiFi** (red local). Tocas un botón en el móvil y la
acción se ejecuta en la PC: atajos de teclado, abrir apps/URLs, controlar OBS y
multimedia/volumen. Bluetooth (BLE) está planificado como Fase 2.

## Cómo funciona

```
App móvil (Expo/React Native)  ──WebSocket (WiFi/LAN)──►  Servidor de escritorio (Electron/Windows)  ──►  ejecuta la acción en el SO
```

- La **PC** corre un servidor con icono en la bandeja, expone un WebSocket en la red
  local y ejecuta las acciones.
- El **móvil** descubre la PC (mDNS) o escanea un **QR** para emparejarse, muestra una
  rejilla de botones personalizables y envía las órdenes.

## Estructura del monorepo

```
StreamDesck/
├─ docs/            # PRD, checklist, arquitectura, prompt de UX, ADRs, personas, diseño
│  ├─ adr/          # decisiones de arquitectura (ADR-001..005)
│  └─ design/       # handoff de Claude Design (tokens, mockups, prototipo)
├─ packages/
│  ├─ protocol/     # tipos y esquema de mensajes (compartido)
│  └─ transport/    # interfaz ITransport + WifiTransport (WebSocket; BLE en Fase 2)
└─ apps/
   ├─ desktop/         # servidor Electron + WebSocket (Windows)
   │  ├─ src/server.ts # handshake, auth por token, layout:sync, heartbeat
   │  ├─ src/{store,profileStore,qr,discovery,trayIcon}.ts  # sesiones, layout+rev, QR, mDNS, bandeja
   │  ├─ src/actions/  # ejecutores: hotkey · launch · obs · media (+ state)
   │  └─ test/*.test.cjs  # suite node --test (protocolo · acciones · server · edición)
   └─ mobile/          # app React Native (Expo + expo-router)
      ├─ app/          # gate · deck · pair/{scan,manual} · edit/button
      └─ src/connection/  # store + wifiTransport + bleTransport (BLE beta) + discovery
```

## Cómo correr (desarrollo)

```bash
npm install                 # instala todo el monorepo (workspaces)
npm run build:shared        # compila packages/protocol y packages/transport

# App móvil (Expo) — escanea el QR con Expo Go o usa un emulador
npm --workspace @streamdesck/mobile run start

# Servidor de escritorio (Electron) — ventana con QR + WebSocket :8231
npm --workspace @streamdesck/desktop run dev
```

**Emparejar:** abre el servidor en la PC (muestra un QR + código), abre la app en el
celular y escanea el QR (o usa "Conexión manual" con la IP, el puerto y el código). El
token de sesión queda guardado y la app reconecta sola.

Verificación del repo:

```bash
npm run typecheck && npm run lint && npm run format:check
npm --workspace @streamdesck/desktop run test    # suite headless (node --test): 29/29
```

## Distribución (build e instalación)

### Servidor de escritorio (Windows · instalador)

```bash
npm --workspace @streamdesck/desktop run dist     # instalador NSIS → apps/desktop/release/StreamDesck-Setup-<ver>.exe
npm --workspace @streamdesck/desktop run dist:dir # versión sin instalador (carpeta), más rápida
```
> `npmRebuild: false` evita recompilar el addon nativo de nut.js para Electron. **No hace
> falta:** los ejecutores de **hotkey** y **media** usan un fallback Win32 (`keybd_event` vía
> PowerShell, sin dependencias nativas), así que volumen/multimedia y atajos funcionan tal cual.
> nut.js es opcional (mayor fidelidad si se recompila con `npx @electron/rebuild`).

### App móvil (Android · APK)

La app usa módulos nativos (cámara, secure-store), así que **no corre en Expo Go**: hay que
generar un APK con un build propio.

**Opción A — EAS Build (en la nube, recomendado):**
```bash
cd apps/mobile
npx eas-cli login            # tu cuenta Expo (una vez)
npx eas-cli build -p android --profile preview   # genera el APK y da una URL de descarga
```

**Opción B — Build local (requiere Android SDK + JDK 17):**
```bash
cd apps/mobile
npx expo prebuild -p android
cd android && ./gradlew assembleRelease   # APK autónomo en app/build/outputs/apk/release/app-release.apk
```
> Usa **`assembleRelease`** (no `assembleDebug`): el release **embebe el JS** y funciona sin
> Metro. El APK debug muestra "Could not connect to development server" porque espera un
> servidor de desarrollo (Metro) corriendo. El release de la plantilla Expo se firma con la
> debug key, así que es instalable por sideload.

**Instalar en una tablet/teléfono Android** (con depuración USB activa y **autorizada**):
```bash
adb devices                  # debe listar el dispositivo como "device" (no "unauthorized")
adb install -r <ruta-al-apk>
```

### Primera conexión (importante)

- **App:** el APK ya trae `usesCleartextTraffic` habilitado (vía `expo-build-properties`), así que
  puede abrir `ws://` a la PC en la LAN. Sin esto, un build release muestra "no se puede conectar".
- **PC (firewall):** la primera vez hay que permitir el puerto **8231** en el firewall de Windows.
  Ejecuta **`scripts\allow-firewall.bat` como administrador** (o acepta el aviso de Windows al
  abrir el servidor, marcando también redes "Públicas"). Sin esto, la red bloquea la conexión.
- Luego: abre el servidor en la PC → en el móvil **escanea el QR** (o manual `IP:8231` + el
  **código de 6 dígitos**). El token de sesión queda guardado y la app **reconecta sola**.

## Documentación

- [PRD](docs/PRD.md) — visión, objetivos, alcance, requisitos.
- [Checklist maestro](docs/CHECKLIST.md) — fases con casillas para marcar ✅.
- [Arquitectura](docs/ARCHITECTURE.md) — stack, protocolo, transporte, seguridad.
- [Plan de pruebas](docs/TEST-PLAN.md) — casos por flujo, guion E2E (Android/iOS), métricas y DoD de QA.
- [Agentes](docs/AGENTS.md) — roles (arquitecto, desarrollador, QA, UX) y sus briefs.
- [Prompt de UX para Claude Designer](docs/UX-PROMPT-CLAUDE-DESIGNER.md) — detallado: estilos, pantallas, rutas y dashboard amigable.
- Personas-agente: [Streamer profesional](docs/personas/streamer-pro.md) · [Usuario de trabajo/día a día](docs/personas/everyday-user.md).

## Estado

**Fases 0–8 completas** ✅ — MVP listo, APK instalado en dispositivo real.

- **Fase 0/1:** monorepo, paquetes compartidos (`protocol`, `transport`), 4 ADRs, prompt de
  UX, personas y handoff de diseño integrado (tokens + mockups).
- **Fase 2 — Transporte WiFi + emparejamiento:** servidor WebSocket con auth por token,
  mDNS, QR; app móvil con QR / conexión manual, token en `expo-secure-store`, heartbeat
  y reconexión con re-auth.
- **Fase 3 — Acciones del MVP:** ejecutores de **hotkey** (nut.js), **launch**, **OBS**
  (obs-websocket-js) y **media**, con `state:update` que pinta REC/LIVE/activo en el botón.
- **Fase 4 — Rejilla y editor:** modo edición en el móvil (crear/editar/eliminar/reordenar
  botones, añadir páginas) con persistencia del layout en la PC (`ProfileStore` + `rev`).
- **Fase 5 — Robustez y seguridad:** reconexión automática (backoff + re-auth) y banner manual,
  manejo de errores de acción con toast en el móvil, **revocación** de dispositivos, y un
  **icono de bandeja** con estado + panel para olvidar dispositivos.
- **Fase 6 — QA y pruebas:** [plan de pruebas](docs/TEST-PLAN.md) completo (casos por flujo,
  guion E2E Android/iOS, métricas del PRD) y **suite de 29 pruebas** (unitarias + integración)
  con `node --test` — protocolo, ejecutores (SO mockeado), edición/persistencia, seguridad y
  latencia. Verificado: `npm --workspace @streamdesck/desktop run test` → 29/29.

- **Fase 7 — Bluetooth (BLE):** spike de viabilidad ([ADR-005](docs/adr/ADR-005-bluetooth-ble-spike.md))
  → **diferido** (Windows como periférico GATT no es viable hoy); WiFi sigue primario. Andamiaje
  listo: `BleTransport` (rol central, carga perezosa) implementa `ITransport` + selector de
  transporte (WiFi / Bluetooth beta) en la app.
- **Fase 8 — Empaquetado:** **APK de Android compilado** (`dist/StreamDesck-debug.apk`) y
  **app portable de Windows** (`dist/StreamDesck-windows-portable.zip`). El instalador NSIS
  requiere Modo Desarrollador de Windows; el APK se instala con `adb install` (o el vigilante
  automático) una vez la tablet está autorizada. Guía completa en "Distribución" arriba.

- **Pulido de UI + features (post-MVP):** diseño del handoff implementado — **iconos SVG**
  (geometría lucide, `src/ui/Icon.tsx`), **coach marks de primeros pasos** (`src/ui/CoachMarks.tsx`),
  barra de acento de categoría por botón (treatment "flat"). Además: **lanzar apps instaladas de
  la PC** (el servidor enumera los accesos directos del Menú Inicio; el editor las lista) y
  **iconos personalizados desde la galería** del dispositivo (expo-image-picker + resize a 128px).

- **Reordenar con arrastrar-y-soltar + animaciones del diseño (100%):** en modo edición se
  **mantiene pulsado** un botón para "levantarlo" y luego se arrastra (`src/ui/DraggableDeckGrid.tsx`,
  `PanResponder` + `Animated`, sin dependencias nativas): el tile se eleva (escala 1.05 + sombra),
  los demás se reacomodan con spring y el orden se persiste en la PC (`layout:moveButton`). La
  rejilla **se desplaza normalmente** (deslizar) y hace **auto-scroll** cuando arrastras un botón
  cerca del borde superior/inferior, para alcanzar filas fuera de pantalla. Todos los keyframes
  del handoff (`styles.css`) están portados a `src/ui/motion.tsx`: **jiggle** en edición,
  **shake** en acción fallida, **flash** verde en acción exitosa, **pulso/punto REC-LIVE**,
  **spinner** al reconectar, **radar** de descubrimiento en el emparejamiento, press-scale,
  toast con pop-in/fade-up y el editor entrando como hoja desde abajo (sheet-up).

- **Renombrar páginas en edición:** en modo edición, tocar la pestaña de la página **activa** la
  convierte en un campo editable (con icono de lápiz como pista); el nombre se confirma con Enter,
  el check, al salir de edición o al cambiar de pestaña, y se persiste en la PC (`layout:renamePage`).

- **Editor de atajos con tags:** el campo de combinación de teclas (acción "Atajo") usa **chips de
  modificadores** (Ctrl, Alt, Shift, Win) que se activan/desactivan al tocarlos, más un input donde
  los tags se **concatenan con `+` automático** (se inserta solo al añadir un tag o escribir una
  tecla, p. ej. `Ctrl + Shift + C`). Cada tag se quita tocándolo; al reabrir, la combinación
  guardada se muestra como tags. Las teclas se normalizan a nombres canónicos (`control`, `alt`,
  `shift`, `meta`, letras, F1–F24…) que el ejecutor Win32 traduce a códigos VK.

⚠️ **Bluetooth** queda diferido por un bloqueador de plataforma (no hay servidor GATT viable en
Windows/Node); ver ADR-005 para los caminos de habilitación futuros.

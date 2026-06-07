# Checklist maestro — StreamDesck ✅

> Marca cada casilla al completar. Cada fase tiene un *Definition of Done* (DoD).
> Editá este archivo cambiando `[ ]` por `[x]` para marcar progreso.

## Fase 0 — Setup y fundamentos
- [x] Crear monorepo con workspaces (`apps/`, `packages/`, `docs/`)
- [x] Configurar TypeScript y scripts base
- [x] Crear `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/AGENTS.md`, prompt de UX
- [x] Inicializar `apps/desktop` (Electron) y `apps/mobile` (Expo + expo-router)
- [x] Configurar ESLint/Prettier
- **DoD:** ✅ ambos apps arrancan en vacío ("hola mundo") y el repo compila (mobile
  empaqueta con Metro · desktop emite `dist/main.js` · typecheck/lint/format verdes).

## Fase 1 — Arquitectura y diseño  *(Arquitecto + UX)*
- [x] `packages/protocol`: esquema de mensajes JSON en TS
- [x] `packages/transport`: interfaz `ITransport`
- [x] ADRs: Electron, nut.js, discovery (mDNS+QR), seguridad por token (ver `docs/adr/`)
- [x] Prompt de UX detallado para Claude Designer (estilos + pantallas + rutas + dashboard amigable)
- [x] Personas-agente: streamer profesional y usuario de trabajo/día a día
- [x] **Claude Designer:** handoff recibido e integrado → mockups (`docs/design/.../screens/`),
  sistema de diseño y design tokens (`apps/mobile/src/theme/tokens.ts`)
- **DoD:** ✅ arquitectura aprobada (4 ADRs) y tokens de diseño implementados en el tema del móvil.

## Fase 2 — Transporte WiFi + emparejamiento  *(Dev)*
- [x] Servidor: WebSocket (`ws`) con auth por token (handshake hello/pair/auth) — `apps/desktop/src/server.ts`
- [x] Servidor: descubrimiento mDNS (`bonjour-service`) — `apps/desktop/src/discovery.ts`
- [x] Servidor: generar QR de emparejamiento (`host:puerto` + token) — `apps/desktop/src/qr.ts` + ventana
- [x] Móvil: descubrir servidor (`react-native-zeroconf`, dev build) y escanear QR (`expo-camera`)
- [x] Móvil: guardar token en `expo-secure-store`; conexión estable + heartbeat + re-auth al reconectar
- **DoD:** ✅ verificado — test E2E headless del servidor (`npm --workspace @streamdesck/desktop run smoke`)
  pasa los 7 casos (pair→paired+layout, ping→pong, button→result, auth con token, rechazos); el móvil
  empaqueta con Metro y typechea.

## Fase 3 — Acciones del MVP  *(Dev)*
- [x] Atajos de teclado / hotkeys (nut.js) — `apps/desktop/src/actions/{hotkey,keymap,nut}.ts`
- [x] Lanzar apps / URLs / archivos (`child_process`) — `apps/desktop/src/actions/launch.ts`
- [x] Control de OBS: escenas, grabación y streaming (`obs-websocket-js`) — `apps/desktop/src/actions/obs.ts`
- [x] Multimedia (play/pausa/sig/ant) y volumen (subir/bajar/mute) — `apps/desktop/src/actions/media.ts`
- [x] `state:update`: reflejar estado real (grabando/en vivo/escena/mute) en el botón
  — `actions/state.ts` (servidor difunde) + `app/deck.tsx` (badge REC/LIVE)
- **DoD:** ✅ verificado — `ActionDispatcher` enruta los 4 tipos al ejecutor correcto y
  `computeButtonStates` refleja el estado; test headless `run test` (smoke 7/7 + actions 17/17).
  La ejecución real en el SO (nut.js/OBS) se dispara desde el móvil vía `onButtonPress`.

## Fase 4 — Rejilla y editor de botones  *(Dev + UX)*
- [x] Renderizar rejilla según `layout:sync` (con design tokens) — `app/deck.tsx`
- [x] Páginas/perfiles (pestañas) + añadir página en modo edición
- [x] Editor: crear/editar/eliminar botón (tipo, acción, etiqueta, color, ícono) — `app/edit/button.tsx`
- [x] Reordenar (‹ › en modo edición) y **persistir layout** (PC = fuente de verdad,
  `apps/desktop/src/profileStore.ts` con `rev`) — *drag-and-drop queda como pulido*
- **DoD:** ✅ verificado — test headless `test/layout.cjs` (11/11): upsert/move/delete botón,
  rename/add página, `rev` creciente y **persistencia tras reinicio**. El móvil empaqueta con Metro.

## Fase 5 — Robustez y seguridad  *(Dev + QA)*
- [x] Reconexión automática al recuperar WiFi (backoff + re-auth) + banner manual "Reconectar"
- [x] Rechazo de clientes sin token / token inválido + **revocación** al olvidar dispositivo
  (`server.disconnectDevice` + token de sesión eliminado)
- [x] Manejo de errores de acción (app/archivo inexistente, OBS desconectado) con **toast** en el móvil
- [x] Panel de bandeja (tray): estado de conexión, lista de dispositivos y **olvidar** (ventana + menú)
- **DoD:** ✅ verificado — la conexión sobrevive cortes (auto-reconnect + re-auth), y el test
  headless cubre el bloqueo de no-emparejados y la revocación (`smoke` 8/8, incl. "token revocado →
  unauthorized"). App residente en bandeja.

## Fase 6 — QA y pruebas  *(QA)*
- [x] `docs/TEST-PLAN.md` con casos por flujo (IDs EM/AC/ED/RB), entornos y matrices
- [x] Pruebas unitarias + integración de protocolo y ejecutores (SO mockeado) — **27 tests**,
  runner `node --test` (`apps/desktop/test/*.test.cjs`)
- [x] Guion E2E manual reproducible para celular real (Android **e** iOS) + matriz de dispositivos
  — *documentado en TEST-PLAN §5; la ejecución requiere tu hardware*
- [x] Latencia < 150 ms verificada headless (RTT ping/pong) + método de medición en dispositivo real (§6)
- **DoD:** ✅ suite verde (27/27) y guion E2E reproducible documentado. La corrida manual en
  dispositivos físicos queda a cargo del usuario con su hardware.

## Fase 7 — Bluetooth (BLE)  *(Fase 2 del producto)* ⚠️
- [x] **Spike de viabilidad** BLE → `docs/adr/ADR-005-bluetooth-ble-spike.md`
  (**conclusión: diferido** — Windows como periférico GATT no es viable hoy en Node; WiFi sigue primario)
- [x] `BleTransport` implementando `ITransport` (rol central, carga perezosa de `react-native-ble-plx`)
  — `apps/mobile/src/connection/bleTransport.ts`
- [x] Selector de transporte en la app (WiFi / Bluetooth beta) + fallback con mensaje claro
- [ ] QA de BLE (emparejado, throughput, reconexión, iOS vs Android) — **bloqueado**: requiere un
  peripheral compatible en la PC + **hardware real** (ver caminos en ADR-005)
- **DoD (parcial):** la arquitectura soporta BLE sin tocar protocolo/acciones; el control real por
  Bluetooth queda **diferido** tras el spike (bloqueador: peripheral GATT en Windows).

## Fase 8 — Empaquetado y distribución
- [x] Servidor Windows empaquetado con electron-builder → **app portable**
  (`dist/StreamDesck-windows-portable.zip`, 112 MB). El instalador NSIS de un archivo
  (`run dist`) requiere **Modo Desarrollador de Windows** (extracción de symlinks de
  `winCodeSign`); documentado. *Autoarranque: pendiente (toggle futuro).*
- [x] **APK de Android compilado** localmente (`dist/StreamDesck-debug.apk`, 159 MB) — cadena
  montada desde cero (JDK 17 + Android SDK + `expo prebuild` + Gradle). `eas.json` listo para
  build en la nube. *iOS: requiere Mac o EAS (documentado).*
- [x] README de instalación y guía de primer uso (sección "Distribución")
- **DoD:** ✅ APK **instalado y lanzado** en la tablet real (Xiaomi `22081283G`, Android 14) vía
  `adb install` — `Success`, paquete `com.streamdesck.app`. App de escritorio empaquetada
  (portable). iOS pendiente de Mac/EAS.

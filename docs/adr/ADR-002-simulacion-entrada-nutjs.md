# ADR-002: Libreria para simulacion de teclado, atajos y multimedia en Windows
- Estado: Aceptada (2026-06)

## Contexto
El servidor de escritorio de StreamDesck (Windows, TypeScript/Node.js) debe traducir las acciones recibidas desde el movil en eventos reales de entrada del sistema operativo. Concretamente, el tipo de accion `hotkey` requiere sintetizar pulsaciones de teclas individuales y combinaciones (por ejemplo `Ctrl+Shift+M`, `Alt+F4`, `Win+D`), y varias acciones de tipo `media` requieren emitir teclas multimedia (Play/Pause, Next, Previous, Mute, Volume Up/Down).

Necesitamos una libreria de automatizacion de entrada que:
- Sea invocable desde Node.js (el servidor corre sobre Node, no sobre el navegador).
- Soporte pulsacion de teclas modificadoras combinadas y secuencias (key down/up controlados).
- Cubra, idealmente, las teclas de medios del teclado.
- Tenga mantenimiento activo, binarios precompilados (prebuilds) para las versiones de Node/Electron que usemos, y compatibilidad con Windows 10/11 x64 (y preferiblemente ARM64).
- Tenga un coste de integracion bajo en un monorepo TypeScript.

Limitaciones conocidas del entorno Windows que condicionan la decision:
- La inyeccion de entrada mediante `SendInput` (la API que usan estas librerias por debajo) **no puede enviar eventos a ventanas de procesos con mayor nivel de integridad (UAC/elevacion)** salvo que el proceso emisor tambien este elevado. Es decir, para controlar apps ejecutadas como administrador, el servidor de StreamDesck debe ejecutarse como administrador.
- El control de **volumen maestro** del sistema no se hace de forma fiable solo con teclas de media; conviene una via dedicada (API de audio o utilidad externa).

## Decision
Se adopta **`@nut-tree-fork/nut-js`** (fork mantenido por la comunidad del antiguo `nut-js`/`nut.js`) como **libreria principal** para la simulacion de teclado, atajos y teclas multimedia en el servidor de Windows.

Como **mecanismo de respaldo (fallback)** se utilizara **PowerShell con `SendKeys`** (via `System.Windows.Forms.SendKeys` lanzado con `child_process`), empleado cuando `@nut-tree-fork/nut-js` no este disponible (p. ej. fallo al cargar el binario nativo en una plataforma concreta) o para casos puntuales de envio de texto/atajos sencillos.

Para el **control de volumen maestro** se usara una via dedicada: el paquete **`loudness`** (que internamente usa APIs de audio del sistema) como opcion principal, con **`nircmd`** como utilidad externa alternativa. Las teclas multimedia de mute/volumen via `@nut-tree-fork/nut-js` se mantienen como opcion adicional, pero no como fuente de verdad del nivel de volumen.

Decision de despliegue: el servidor se documentara/distribuira de forma que el usuario pueda **ejecutarlo como administrador** cuando necesite controlar aplicaciones elevadas; en modo normal (no elevado) funcionara para la gran mayoria de apps de usuario.

## Consecuencias (positivas y negativas/trade-offs)

Positivas:
- `@nut-tree-fork/nut-js` esta **mantenido activamente**, a diferencia de `robotjs`, lo que reduce el riesgo de quedar bloqueados en versiones antiguas de Node/Electron.
- API en TypeScript con tipados incluidos, ergonomica para el monorepo (`keyboard.type(Key.LeftControl, Key.C)`, `keyboard.pressKey` / `releaseKey`).
- Cobertura de teclas modificadoras, secuencias y teclas de medios desde una sola dependencia.
- El fallback con PowerShell `SendKeys` no requiere binarios nativos, por lo que aporta resiliencia si falla la carga del addon nativo.
- El control de volumen via `loudness`/`nircmd` es fiable y desacopla el nivel de volumen de la emision de teclas de media.

Negativas / trade-offs:
- `@nut-tree-fork/nut-js` incluye un **addon nativo (N-API)**, lo que añade complejidad de empaquetado: hay que garantizar prebuilds para la version de Node/Electron objetivo y para la arquitectura (x64/ARM64). En ARM64 la cobertura de prebuilds puede ser menor y requerir toolchain de compilacion.
- Dependencia de **nivel de integridad/UAC**: sin elevacion no se podran controlar apps ejecutadas como administrador; esto debe comunicarse claramente al usuario.
- El fallback `SendKeys` es **limitado**: no maneja bien todas las combinaciones (modificadores complejos), no cubre de forma fiable las teclas de medios y tiene una sintaxis de escape propia; sirve como red de seguridad, no como equivalente funcional completo.
- Mantener dos rutas (nativa + fallback) y una via separada para volumen incrementa la superficie de pruebas.
- `nircmd` es una utilidad externa de terceros que habria que empaquetar/descargar, con sus implicaciones de distribucion y antivirus.

## Alternativas consideradas (con por que se descartaron)

- **`robotjs`**: API simple y conocida, pero **sin mantenimiento activo** (sin releases recientes ni prebuilds para versiones modernas de Node/Electron), lo que obliga a compilar de forma nativa y bloquea actualizaciones del runtime. Cobertura pobre/inexistente de teclas de medios. Se descarta por riesgo de obsolescencia.
- **PowerShell `SendKeys` como solucion principal**: no requiere binarios nativos y esta disponible en cualquier Windows, pero su modelo (`System.Windows.Forms.SendKeys`) **no cubre de forma fiable teclas de medios ni combinaciones con `Win`/modificadores avanzados**, depende del foco de ventana, tiene latencia por arranque de proceso y una sintaxis de escape fragil. Se relega a **fallback**.
- **Addon nativo propio con `SendInput` (C++/N-API o `koffi`/`ffi-napi`)**: control total sobre `SendInput` y `keybd_event`, incluyendo `VK_MEDIA_*` y `APPCOMMAND`. Se descarta como opcion inicial por el **alto coste de desarrollo y mantenimiento** (compilacion por plataforma, manejo de scancodes/layouts) frente a reutilizar `@nut-tree-fork/nut-js`, que ya resuelve esto. Queda como posible evolucion futura si necesitamos casos no cubiertos (p. ej. `APPCOMMAND` para medios mas robusto).
- **`nut-js`/`nut.js` original (no fork)**: cambio de modelo de distribucion/licenciamiento y menor cadencia de mantenimiento en el paquete original motivaron preferir el **fork comunitario** `@nut-tree-fork/nut-js`, alineado con las necesidades del proyecto.

## Notas de implementacion (paquetes/APIs concretas)

- **Dependencia principal**: `@nut-tree-fork/nut-js`.
  - Teclado/atajos: `keyboard.type(Key.LeftControl, Key.LeftShift, Key.M)` para combinaciones; control fino con `keyboard.pressKey(Key.LeftAlt)` + `keyboard.releaseKey(Key.LeftAlt)` para secuencias down/up.
  - Configuracion de ritmo: `keyboard.config.autoDelayMs` para ajustar la latencia entre pulsaciones.
  - Teclas de medios: usar las entradas del enum `Key` correspondientes (`Key.AudioPlay`, `Key.AudioNext`, `Key.AudioPrev`, `Key.AudioMute`, `Key.AudioVolUp`, `Key.AudioVolDown`), validando su disponibilidad en Windows.
- **Fallback**: PowerShell `SendKeys` invocado con `child_process.spawn`/`execFile`, p. ej. `[System.Windows.Forms.SendKeys]::SendWait("^%{F4}")`, reservado para atajos sencillos y envio de texto; documentar el escape de caracteres especiales (`+ ^ % ~ ( ) { }`).
- **Volumen maestro**:
  - Principal: `loudness` (`loudness.setVolume(n)`, `loudness.getVolume()`, `loudness.setMuted(true)`), que usa APIs de audio del sistema.
  - Alternativa/utilidad externa: `nircmd` (`nircmd.exe setsysvolume <0-65535>`, `nircmd.exe mutesysvolume 1`), empaquetada o descargada bajo demanda.
- **Elevacion/UAC**: ofrecer un modo "Ejecutar como administrador" (manifest/atajo) para poder enviar entrada a aplicaciones elevadas; cuando el servidor no este elevado, registrar/avisar que ciertas apps (ejecutadas como admin) no recibiran las pulsaciones.
- **Empaquetado nativo**: fijar la version de Node/Electron del servidor y verificar la existencia de **prebuilds** de `@nut-tree-fork/nut-js` para esa version y arquitectura (x64 y, si aplica, ARM64); en ausencia de prebuild, prever toolchain de compilacion (MSVC Build Tools) o degradar al fallback.
# ADR-001: Servidor de escritorio con Electron + Node.js + TypeScript
- Estado: Aceptada (2026-06)

## Contexto

StreamDesck necesita un componente de servidor que se ejecute en la PC con Windows y cumpla varias funciones: exponer un servidor WebSocket en la LAN para recibir comandos del movil, ejecutar acciones en el sistema operativo (hotkeys, lanzar aplicaciones, control de OBS, control de media), mantener el layout como fuente de verdad, anunciarse por mDNS y/o generar un QR para el emparejamiento, gestionar el token de sesion, y ofrecer una experiencia residente con icono en la bandeja del sistema (system tray) mas una UI minima de configuracion (ver estado de conexion, regenerar token, editar layout).

El proyecto es un monorepo TypeScript con `packages/protocol` (definicion de mensajes) y `packages/transport` (interfaz `ITransport`, `WifiTransport`). Una decision clave es como construir este servidor de escritorio, equilibrando tres ejes: reutilizacion del codigo TypeScript ya existente en el monorepo, capacidad de mostrar UI nativa (tray + ventana de configuracion), y costo de mantenimiento/distribucion en Windows.

Las opciones evaluadas son: (a) Electron + Node.js + TypeScript con ventana de bandeja y UI de configuracion; (b) un servicio Node puro sin UI (solo proceso en background o consola); (c) una aplicacion nativa .NET/C# (WPF/WinForms con bandeja).

## Decision

Se adopta **Electron + Node.js + TypeScript** como tecnologia del servidor de escritorio.

El servidor correra como aplicacion Electron con un proceso principal (main process) que aloja el servidor WebSocket (libreria `ws`), el descubrimiento mDNS y la logica de ejecucion de acciones en el SO. El icono de bandeja se gestiona con la API `Tray` de Electron, y la UI de configuracion se implementa como una `BrowserWindow` ocultable que se abre desde el menu contextual de la bandeja. El empaquetado y la generacion del instalador para Windows se realizan con `electron-builder`.

Esta eleccion permite reutilizar directamente los paquetes `packages/protocol` y `packages/transport` del monorepo (mismo lenguaje, mismos tipos), unificar el tooling (TypeScript, ESLint, pnpm/workspaces) entre movil y escritorio, y obtener tanto el tray como una UI de configuracion con tecnologias web ya conocidas por el equipo.

## Consecuencias (positivas y negativas/trade-offs)

Positivas:
- **Reutilizacion total de TypeScript**: los tipos de mensajes de `packages/protocol` y la interfaz `ITransport`/`WifiTransport` de `packages/transport` se consumen sin reescritura ni puentes entre lenguajes.
- **Tray + UI con una sola tecnologia**: la API `Tray` y `BrowserWindow` de Electron cubren el icono de bandeja y la ventana de configuracion sin dependencias adicionales de UI nativa.
- **WebSocket con `ws`**: Electron incluye Node.js completo en el proceso principal, por lo que `ws` (la libreria WebSocket estandar de Node) funciona sin adaptaciones, igual que en cualquier servidor Node.
- **Tooling unificado**: un solo ecosistema (Node/TS/pnpm) para movil y escritorio reduce la carga cognitiva y facilita CI compartido.
- **Distribucion conocida**: `electron-builder` produce instaladores NSIS y ejecutables firmados para Windows de forma estandar.

Negativas / trade-offs (y por que se aceptan):
- **Tamano del binario**: un instalador Electron pesa tipicamente 60-100 MB porque empaqueta Chromium + Node. Se acepta porque la app es de escritorio (no se distribuye por una tienda con limites estrictos) y se descarga una sola vez; el peso no afecta la experiencia de uso recurrente.
- **Consumo de RAM**: Electron arranca uno o varios procesos (main + renderer) que consumen mas memoria (aprox. 80-150 MB) que un servicio Node puro. Se mitiga manteniendo la `BrowserWindow` de configuracion cerrada/destruida cuando no se usa, dejando residente principalmente el proceso main; el impacto en una PC de escritorio moderna es asumible.
- **Superficie de actualizacion/seguridad**: arrastrar Chromium implica mantener Electron al dia ante CVEs. Se acepta con una politica de actualizacion periodica de la dependencia de Electron y `contextIsolation` activado en la ventana de configuracion.

## Alternativas consideradas (con por que se descartaron)

- **Servicio Node puro sin UI**: seria el mas ligero en RAM y binario, y reutilizaria igual de bien el TypeScript del monorepo. Se descarta porque no ofrece, por si mismo, icono de bandeja ni una UI de configuracion nativa; habria que anadir dependencias externas heterogeneas (p. ej. modulos nativos para tray) o exponer la configuracion solo por consola/navegador, degradando la experiencia residente que el producto requiere (estado de conexion visible, regenerar token, editar layout con un par de clics).

- **App nativa .NET/C# (WPF/WinForms)**: ofreceria el menor consumo de RAM, integracion de bandeja de primera clase en Windows y binarios pequenos. Se descarta porque rompe la reutilizacion del monorepo TypeScript: obligaria a reimplementar o portar `packages/protocol` y `packages/transport` (o mantener un puente entre C# y TS), duplicando el modelo de mensajes y la logica de transporte. Ademas ata el servidor a Windows desde el lenguaje, complicando un eventual soporte multiplataforma, y fragmenta el tooling y las competencias del equipo en dos stacks distintos.

## Notas de implementacion (paquetes/APIs concretas)

- **WebSocket**: libreria `ws` instanciada en el proceso principal de Electron (`new WebSocketServer({ port })`), escuchando en la interfaz LAN. Reutiliza `WifiTransport` de `packages/transport` y los tipos de `packages/protocol`.
- **Bandeja**: API `Tray` de Electron con un `Menu` contextual (`Menu.buildFromTemplate`) que incluye acciones como "Abrir configuracion", "Regenerar token" y "Salir". Icono `.ico` para Windows.
- **UI de configuracion**: `BrowserWindow` con `webPreferences: { contextIsolation: true, nodeIntegration: false }` y comunicacion via `ipcMain`/`ipcRenderer` (preload script). Se crea bajo demanda y se oculta/destruye al cerrar para reducir RAM.
- **mDNS**: descubrimiento/anuncio con un paquete como `bonjour-service` o `mdns` ejecutado en el proceso main.
- **QR de emparejamiento**: generacion del codigo con `qrcode` para mostrar en la UI de configuracion.
- **Empaquetado**: `electron-builder` con target NSIS para Windows, configuracion de `appId`, icono de bandeja/instalador, y firma de codigo cuando haya certificado.
- **Ciclo de vida**: `app.whenReady()` para inicializar tray y servidor; `app.on('window-all-closed')` se sobreescribe para NO cerrar la app (debe permanecer residente en bandeja).
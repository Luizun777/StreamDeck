# Arquitectura — StreamDesck

## Visión general

```
┌─────────────────────────┐         WiFi (LAN)          ┌──────────────────────────────┐
│   App Móvil (Expo/RN)    │   WebSocket  (JSON msgs)    │  Servidor Escritorio (Win)   │
│  Android + iOS           │ ◀ ─────────────────────────▶ │  Electron (tray) + Node      │
│                          │                              │                              │
│  • Rejilla de botones    │   mDNS (descubrimiento)      │  • WebSocket server          │
│  • Editor de botones     │   QR (emparejamiento)        │  • Ejecutor de acciones      │
│  • Capa ITransport ──────┼──────────────┐               │  • Capa ITransport            │
└─────────────────────────┘              │               └───────────┬──────────────────┘
                                          │                            │ ejecuta en el SO
              (Fase 2: BLE) ◀─────────────┘            ┌───────────────┼───────────────┐
                                                       │ Teclado/Hotkeys (nut.js)       │
                                                       │ Lanzar apps/URLs (child_proc)  │
                                                       │ OBS (obs-websocket-js)         │
                                                       │ Multimedia/Volumen             │
                                                       └───────────────────────────────┘
```

## Stack técnico

### Servidor escritorio (`apps/desktop`)
Electron + Node.js + **TypeScript**.
- WebSocket: `ws`
- Hotkeys/teclado: **nut.js** (`@nut-tree-fork/nut-js`, fork mantenido)
- Lanzar apps/URLs/archivos: `child_process` / `shell.openExternal`
- OBS: `obs-websocket-js` (v5, OBS 28+)
- Multimedia/volumen: teclas de media (nut.js) + `loudness`/`nircmd` para volumen
- Descubrimiento: `bonjour-service` (mDNS)
- QR de emparejamiento: `qrcode`
- UI: ventana Electron de configuración + perfiles, icono de bandeja

### App móvil (`apps/mobile`)
React Native con **Expo** + TypeScript.
- WebSocket nativo del runtime
- Descubrimiento: `react-native-zeroconf` (mDNS)
- Escanear QR: `expo-camera`
- Estado/almacenamiento: `zustand` + `expo-secure-store` (token) + `AsyncStorage` (layout)
- Navegación/UI: `expo-router`, `react-native-gesture-handler`

### Paquetes compartidos
- `packages/protocol`: tipos y esquema de mensajes (TS).
- `packages/transport`: interfaz `ITransport` + `WifiTransport` (+ `BleTransport` Fase 2).

## Protocolo (mensajes JSON, transporte-agnóstico)

Definidos en `packages/protocol/src/index.ts`:

| Mensaje          | Dirección       | Propósito                                            |
|------------------|-----------------|------------------------------------------------------|
| `hello`          | móvil → PC      | presentación inicial del cliente                     |
| `pair`           | móvil → PC      | emparejar con token de emparejamiento (del QR)       |
| `auth`           | móvil → PC      | autenticar con token de sesión guardado              |
| `paired`/`authed`| PC → móvil      | confirma emparejamiento/sesión + entrega token       |
| `layout:sync`    | PC → móvil      | perfiles/páginas/botones (la PC es fuente de verdad) |
| `button:press`   | móvil → PC      | `{ buttonId }` — el usuario tocó un botón            |
| `action:result`  | PC → móvil      | ack/resultado de la acción                           |
| `state:update`   | PC → móvil      | estado de botones (ej. OBS grabando, volumen)        |
| `ping`/`pong`    | ambos           | heartbeat + medición de latencia                     |
| `error`          | PC → móvil      | error de protocolo/auth/acción                       |

## Capa de transporte (clave para Bluetooth futuro)

Interfaz única `ITransport` (en `packages/transport`):
`connect()`, `send(msg)`, `onMessage(cb)`, `onStatus(cb)`, `disconnect()`, `status`.

- `WifiTransport` (WebSocket) → MVP.
- `BleTransport` (BLE) → Fase 2, sin tocar la lógica de acciones ni el protocolo.

## Seguridad

- Emparejamiento por **QR** que contiene `host:puerto` + **token de emparejamiento**
  (de un solo uso / corta vida).
- El servidor emite un **token de sesión** por dispositivo; guardado en
  `expo-secure-store`.
- Rechazar cualquier mensaje sin token de sesión válido.
- Opcional (hardening): `wss` con certificado autofirmado o cifrado a nivel de app.

## Decisiones abiertas / ADRs pendientes
- ADR-001: Electron vs servicio Node puro (elegido: Electron, por bandeja + UI).
- ADR-002: nut.js fork vs addon nativo para input.
- ADR-003: esquema de discovery (mDNS) + fallback manual por IP.
- ADR-004: modelo de seguridad de tokens.
- ADR-005 (Fase 2): viabilidad BLE (Windows periférico + iOS).

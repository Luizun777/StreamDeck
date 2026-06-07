# PRD — StreamDesck

> Documento de requisitos del producto. Versión viva (actualizar a medida que avanza).

## Contexto

Un Stream Deck físico (Elgato) cuesta dinero y ocupa espacio. Un celular o tablet con
pantalla táctil puede cumplir la misma función: una **botonera personalizable** que
dispara acciones en la PC (atajos de teclado, abrir apps, controlar OBS,
multimedia/volumen).

**Qué construimos:** una app móvil (Android + iOS, React Native/Expo) que se conecta a
un **servidor de escritorio en Windows** por la **red WiFi local** (WebSocket). El
celular muestra una rejilla de botones; al tocar uno, envía la orden al servidor, que
ejecuta la acción en la PC. Bluetooth (BLE) queda como **Fase 2**, detrás de una capa
de transporte intercambiable para no rehacer el MVP.

### Decisiones confirmadas
- Plataformas móviles: **Android + iOS**
- Stack móvil: **React Native (Expo)**
- Acciones del MVP: **todas** (atajos, apps/URLs, OBS, multimedia/volumen)
- Conexión: **WiFi primero, Bluetooth después**
- Escritorio: **Windows** (Mac como posible futuro)

## 1. Visión
Convertir cualquier celular o tablet en un Stream Deck personalizable que controle la PC
por WiFi (y luego Bluetooth), sin hardware adicional.

## 2. Objetivos
- **O1:** Tocar un botón en el móvil y que la acción ocurra en la PC en < 150 ms (LAN).
- **O2:** Emparejar móvil ↔ PC en < 30 s (descubrimiento automático o escaneo de QR).
- **O3:** Botones personalizables (ícono, etiqueta, color, acción) desde el móvil.
- **O4:** 4 tipos de acción en el MVP: atajos de teclado, lanzar apps/URLs, control de
  OBS y multimedia/volumen.
- **O5:** Reconexión automática al perder y recuperar la red.

## 3. Usuarios / personas
- **Streamer / creador:** cambia escenas de OBS, mute, marcadores, sin alt-tab.
- **Productividad:** atajos, macros, lanzar apps y URLs frecuentes.
- **Uso casual:** control multimedia y volumen como "control remoto" de la PC.

## 4. Alcance del MVP (incluido)
- Servidor de escritorio Windows con icono en la bandeja (system tray).
- App móvil con rejilla de botones, páginas/perfiles y modo edición.
- Transporte WiFi (WebSocket en LAN) con descubrimiento (mDNS) + emparejamiento por QR.
- Acciones: **atajos de teclado**, **lanzar app/URL/archivo**, **control de OBS**
  (escenas, iniciar/parar grabación y streaming), **multimedia y volumen**.
- Sincronización de layout (la PC es la fuente de verdad) y estado de botones
  (ej. "grabando" en OBS se refleja en el botón).
- Seguridad básica: token de emparejamiento + token de sesión.

## 5. Fuera de alcance del MVP (futuro)
- **Bluetooth (BLE)** → Fase 2.
- Soporte Mac/Linux del servidor.
- Tienda/marketplace de íconos y plugins de terceros.
- Multi-PC desde un mismo móvil; cuentas en la nube.

## 6. Requisitos no funcionales
- Latencia toque→acción < 150 ms en LAN.
- Reconexión automática y heartbeat (ping/pong) cada 5–10 s.
- Funciona sin internet (todo es red local).
- Auth con token; rechazar clientes no emparejados.

## 7. Métricas de éxito
- 95% de toques ejecutan la acción correcta sin reintento.
- Emparejamiento exitoso al primer intento en > 90% de los casos.
- 0 acciones ejecutadas por un dispositivo no emparejado.

## 8. Riesgos
- **⚠️ Bluetooth (Fase 2) es difícil:** iOS solo soporta **BLE** (no SPP clásico), y
  **Windows como periférico BLE** tiene soporte limitado. Por eso el MVP es WiFi y BLE
  va tras un **spike de viabilidad**. La capa `ITransport` protege la inversión del MVP.
- **nut.js:** el paquete original pasó a licencia de pago; se usa el **fork** de la
  comunidad (`@nut-tree-fork/nut-js`). Respaldo: addon nativo / PowerShell SendKeys.
- **Permisos:** simular teclado/volumen puede requerir UAC en Windows; cámara para QR y
  permiso de "red local" en móvil (sobre todo iOS).
- **Latencia:** medir temprano; optimizar payloads si hace falta.

Ver también: [Arquitectura](ARCHITECTURE.md) · [Checklist](CHECKLIST.md) · [Agentes](AGENTS.md).

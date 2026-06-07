# ADR-005: Bluetooth (BLE) — spike de viabilidad y estrategia

- Estado: Aceptada (2026-06) — **BLE diferido; WiFi sigue siendo el transporte primario**

## Contexto

El PRD contempla Bluetooth como segundo transporte (Fase 7) detrás de la capa
`ITransport`, para usar StreamDesck cuando el celular y la PC no comparten una WiFi.
Antes de comprometer el alcance se realiza este spike para decidir si BLE es viable
con el stack actual (móvil React Native/Expo, servidor Node/Electron en Windows).

Bluetooth "clásico" (RFCOMM/SPP) queda descartado de entrada porque **iOS no expone
SPP** a apps de terceros (solo MFi o BLE). Por tanto el único camino multiplataforma
(Android + iOS) es **BLE (GATT)**. En BLE hay que decidir roles:

- **Central** = el que escanea y se conecta (cliente).
- **Peripheral** = el que anuncia un servicio GATT y acepta conexiones (servidor).

## Hallazgos del spike

1. **PC (Windows) como Peripheral/GATT server en Node: no viable hoy.**
   No existe una librería de Node mantenida que exponga un servidor GATT en Windows.
   `bleno` (la opción histórica) está sin mantenimiento y su soporte en Windows es
   esencialmente inexistente (requiere reemplazar el driver BLE con WinUSB/Zadig, lo
   que rompe el Bluetooth normal del equipo). **Este es el bloqueador principal.**

2. **PC (Windows) como Central en Node: parcialmente viable.**
   `noble` (vía backend WinRT) puede escanear y conectarse como central en Windows.
   Pero entonces el **móvil tendría que ser Peripheral**, y ahí aparece el segundo
   problema: `react-native-ble-plx` (la librería BLE de referencia en RN) es
   **solo central**, no hace de peripheral. Las librerías de peripheral en RN son
   inmaduras, y en **iOS el modo peripheral en segundo plano está muy restringido**
   (no anuncia el nombre del servicio en background, throughput bajo). No fiable.

3. **Throughput y latencia.** Aun resolviendo los roles, BLE da ~1–20 KB/s útiles y
   más latencia/variabilidad que WebSocket en LAN. Sirve para `button:press` (payloads
   diminutos) pero el `layout:sync` inicial (perfil completo) habría que fragmentarlo.

## Decisión

- **Diferir BLE.** El MVP y las fases 1–6 usan **WiFi (WebSocket en LAN)** como
  transporte primario, que ya cumple el PRD.
- **Conservar la inversión con la capa `ITransport`** (`packages/transport`): el
  protocolo y la lógica de acciones son agnósticos del medio, así que añadir BLE en el
  futuro no toca el servidor ni las acciones.
- **Dejar el andamiaje del lado móvil**: `BleTransport` (rol **central**, el estándar
  de RN) implementa `ITransport` y se carga de forma perezosa
  (`react-native-ble-plx` como dependencia opcional, solo en dev/EAS build). Si la
  librería no está disponible, falla con un mensaje claro. Esto permite probar BLE en
  el futuro **contra un peripheral compatible** sin reescribir la app.
- **Caminos viables para habilitar BLE más adelante (cualquiera de estos):**
  1. Un **componente nativo de Windows** (WinRT/C#/Rust) que actúe como Peripheral
     GATT, empaquetado junto al servidor Electron (vía addon nativo o proceso aparte).
  2. Un **puente de hardware** (un dongle/ESP32 que haga de peripheral y reenvíe por
     USB/serial al servidor).
  3. Esperar/usar una librería de GATT server mantenida para Windows en Node.

## Consecuencias

Positivas:
- El producto avanza sin bloquearse en un problema de plataforma genuinamente difícil.
- La arquitectura (`ITransport`) ya soporta múltiples transportes; el día que exista un
  peripheral viable, se conecta `BleTransport` y listo.

Negativas / trade-offs (aceptados):
- No hay control sin WiFi compartida todavía. Mitigación: la **conexión manual por IP**
  cubre redes donde mDNS falla; un **hotspot** del teléfono o de la PC también crea una
  LAN sin internet.
- El `BleTransport` queda como código no ejercitado en runtime hasta que exista un
  peripheral; se marca claramente como experimental en la UI.

## Notas de implementación

- Móvil: `apps/mobile/src/connection/bleTransport.ts` — implementa `ITransport`
  (connect/send/onMessage/onStatus/disconnect) sobre GATT central:
  escribe mensajes en una característica *write* y recibe por *notify*. UUIDs de
  servicio/característica definidos como constantes. Carga perezosa de
  `react-native-ble-plx`; si falta → `status = "error"`.
- Selector de transporte: `transportMode` en el store de conexión (`wifi` por defecto;
  `ble` experimental). La UI de emparejamiento muestra Bluetooth como "experimental /
  requiere dev build" mientras el peripheral de la PC no exista.
- Para habilitar BLE en un build real: añadir `react-native-ble-plx` + su config plugin
  y los permisos (`NSBluetoothAlwaysUsageDescription` en iOS; `BLUETOOTH_SCAN`/
  `BLUETOOTH_CONNECT` en Android 12+).
- QA: ver TEST-PLAN; las pruebas de BLE (emparejado/throughput/reconexión, iOS vs
  Android) quedan pendientes de un peripheral compatible y **requieren hardware real**.

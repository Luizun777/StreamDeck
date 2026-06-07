# ADR-003: Descubrimiento y emparejamiento (mDNS + QR + IP manual)
- Estado: Aceptada (2026-06)

## Contexto

El movil (Android/iOS) necesita localizar al servidor de StreamDesck en la PC con Windows dentro de la LAN y establecer una sesion autenticada (token) sobre WebSocket. Este proceso debe ser rapido en el caso comun (misma red WiFi, sin configuracion) pero tambien robusto frente a entornos hostiles:

- Muchas redes corporativas, de invitados o con "AP/client isolation" bloquean el trafico multicast/mDNS, lo que impide el descubrimiento automatico.
- En iOS, el acceso a la red local exige el permiso `NSLocalNetworkUsageDescription` y dispara un dialogo del sistema; si el usuario lo rechaza, mDNS deja de funcionar.
- El usuario debe poder emparejar incluso en redes donde el multicast no llega, sin depender de conocimiento tecnico avanzado.
- La PC es la fuente de verdad del layout y del token de sesion; el emparejamiento debe transportar de forma fiable el host, el puerto y el token.

Necesitamos un mecanismo que cubra el camino feliz y degrade con gracia cuando el descubrimiento automatico no es posible.

## Decision

Adoptar **tres mecanismos complementarios**, ofrecidos en este orden de preferencia en la UI:

1. **mDNS/Bonjour (camino feliz):** el servidor anuncia un servicio `_streamdesck._tcp` y el movil lo descubre automaticamente. Sin que el usuario teclee nada.
2. **Codigo QR (respaldo principal):** el servidor genera y muestra (en su ventana/bandeja) un QR que codifica host, puerto y token; el movil lo escanea con la camara. Funciona aunque el multicast este bloqueado.
3. **Entrada manual `IP:puerto` (fallback final):** el usuario teclea la direccion y el puerto; tras conectar, el servidor entrega el token por el handshake WebSocket.

mDNS es el predeterminado; QR y manual son el respaldo para redes que bloquean multicast y para el caso en que el usuario rechace el permiso de red local en iOS.

**Servicio mDNS:** tipo `_streamdesck._tcp`, nombre de instancia derivado del hostname de la PC, puerto por defecto (p. ej. `8787`). Registros TXT con `v` (version de protocolo) y `name` (nombre legible del host). El token **no** viaja por mDNS.

**Payload del QR (JSON compacto):**
```json
{ "v": 1, "host": "192.168.1.50", "port": 8787, "token": "<token-de-sesion>" }
```
El movil parsea el JSON, valida `v`, conecta al `host:port` y presenta el `token` en el handshake. En entrada manual, el QR se omite y el token se negocia/entrega en el handshake (el servidor puede mostrar un PIN corto de confirmacion en pantalla).

## Consecuencias (positivas y negativas/trade-offs)

Positivas:
- **Camino feliz sin friccion:** en la mayoria de redes domesticas el usuario abre la app y ve la PC automaticamente.
- **Robustez:** QR y manual garantizan el emparejamiento aun con multicast bloqueado o permiso de red local denegado en iOS.
- **Seguridad del token via QR:** el QR transporta el token por un canal visual fuera de la red, reduciendo la exposicion del secreto en el aire antes del handshake.
- **Multiplataforma:** las tres rutas funcionan en Android e iOS con las librerias elegidas.

Negativas / trade-offs:
- **Mayor superficie de codigo y de UX:** hay que implementar, probar y mantener tres caminos en lugar de uno.
- **mDNS poco fiable fuera de redes domesticas:** no se puede depender de el; obliga a tener siempre el respaldo listo.
- **Permiso de red local en iOS:** el dialogo del sistema puede confundir o ser rechazado; requiere texto explicativo y manejo del caso "denegado".
- **El QR caduca con el token:** si el token rota, el QR anterior deja de servir; hay que regenerarlo.
- **Entrada manual propensa a errores:** teclear IP/puerto es fragil; conviene un PIN de confirmacion para evitar conectarse a un host equivocado.

## Alternativas consideradas (con por que se descartaron)

- **Solo mDNS:** mas simple, pero se rompe en redes que bloquean multicast y si el usuario niega el permiso de red local en iOS; deja al usuario sin salida. Descartada por falta de robustez.
- **Solo QR:** robusto y simple de razonar, pero pierde el "abrir y conectar" automatico; obliga a tener el servidor visible en pantalla cada vez. Descartada como unica opcion por peor UX en el caso comun.
- **Solo entrada manual IP:puerto:** funciona en cualquier red, pero es la peor experiencia y la mas propensa a errores; inviable como mecanismo principal. Se conserva solo como ultimo recurso.
- **Servidor de descubrimiento en la nube / cuentas:** permitiria emparejar entre redes, pero contradice el diseno LAN-first, anade dependencia de backend, latencia y preocupaciones de privacidad. Descartada por alcance y filosofia del producto.
- **Broadcast UDP propio en la subred:** evitaria depender de mDNS, pero reimplementa descubrimiento, sufre los mismos bloqueos de red y pierde la interoperabilidad de Bonjour/Avahi. Descartada por reinventar la rueda sin ganancia neta.
- **Bluetooth/BLE para emparejamiento:** util como canal de proximidad, pero pertenece a la Fase 2 y no resuelve el control por WiFi; fuera de alcance para este ADR.

## Notas de implementacion (paquetes/APIs concretas)

- **Servidor (Windows, Node/TypeScript):**
  - mDNS: `bonjour-service` para publicar `bonjour.publish({ name, type: 'streamdesck', port: 8787, txt: { v: '1', name } })`.
  - QR: `qrcode` (p. ej. `QRCode.toString(payload, { type: 'terminal' })` para la bandeja, o `toDataURL` para una ventana) con el JSON `{ v, host, port, token }`.
  - El servidor expone el puerto por defecto `8787` y mantiene el token de sesion como fuente de verdad.
- **Movil (React Native/Expo):**
  - mDNS: `react-native-zeroconf` (`scan('streamdesck', 'tcp')`, eventos `resolved`) para listar servidores; en iOS, configurar `NSLocalNetworkUsageDescription` y `NSBonjourServices` (`_streamdesck._tcp`) en `Info.plist`/`app.json`.
  - QR: `expo-camera` (`CameraView` con `barcodeScannerSettings={{ barcodeTypes: ['qr'] }}` y `onBarcodeScanned`) para leer y parsear el JSON del payload.
  - Manual: formulario `IP:puerto` que alimenta directamente a `WifiTransport`.
- **Transporte/Protocolo (packages):**
  - `packages/transport` (`WifiTransport`): recibe `host`, `port` y `token` provenientes de cualquiera de los tres caminos y abre el WebSocket; el token se envia en el handshake (cabecera o primer mensaje del `packages/protocol`).
  - `packages/protocol`: define el mensaje de handshake/autenticacion que valida el token y la version `v`.
- **Consideraciones iOS:** manejar el caso de permiso de red local denegado mostrando directamente QR/manual; declarar `NSBonjourServices` para que el escaneo de Bonjour funcione.
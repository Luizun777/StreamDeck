# ADR-004: Modelo de seguridad — doble token (emparejamiento de un solo uso + sesion por dispositivo)
- Estado: Aceptada (2026-06)

## Contexto

StreamDesck permite que un movil controle una PC con Windows ejecutando acciones potencialmente sensibles (hotkeys arbitrarias, lanzar procesos, controlar OBS y media). El canal es un WebSocket en la LAN (`ws://`), descubierto por mDNS o iniciado por QR. La PC es la fuente de verdad del layout y del estado.

El alcance del MVP es explicitamente **local (LAN)**: el servidor no se expone a Internet, no hay cuentas en la nube ni autenticacion federada. Aun asi, una LAN no es un entorno de confianza total. Debemos protegernos de:

- **Otro dispositivo en la misma red** (companeros de piso, invitados al WiFi, dispositivos IoT comprometidos, un atacante en una red publica/compartida) que descubra el servidor por mDNS o escaneo de puertos e intente conectarse y ejecutar acciones.
- **Conexiones no autorizadas**: cualquiera que conozca IP+puerto no debe poder mandar comandos.
- **Replay**: reenvio de un mensaje legitimo capturado para repetir una accion.
- **Persistencia de credenciales en el movil**: un token guardado no debe quedar en almacenamiento en claro accesible a otras apps o a un backup.

Quedan **fuera de alcance** para el MVP: un atacante con MITM activo en la L2 (ARP spoofing) capaz de interceptar el `ws://` en claro, y la confidencialidad total del trafico. Esos casos se abordan en el hardening futuro (`wss` + cifrado).

Necesitamos un esquema de autenticacion que sea seguro "lo suficiente" para uso domestico local, con friccion minima de emparejamiento y sin infraestructura.

## Decision

Adoptamos un **esquema de doble token**:

1. **Token de emparejamiento de un solo uso (pairing token)**
   - Generado por la PC (servidor) al iniciar el modo de emparejamiento.
   - Aleatorio, alta entropia (>= 128 bits, p. ej. 32 hex / 22 base64url), **efimero** (TTL corto, p. ej. 2-5 min) y de **un solo uso**.
   - Se transmite **fuera de banda** respecto al ataque de red: codificado en el **QR** que se muestra en la PC, o mostrado como codigo corto para tecleo manual. El QR contiene `{ host, port, pairingToken, serverId }`.
   - No otorga permiso para ejecutar acciones; solo sirve para **canjearlo** por un token de sesion.

2. **Token de sesion persistente por dispositivo (session token)**
   - El movil canjea el pairing token mediante un mensaje `pair.request`. La PC valida el pairing token (no expirado, no usado), lo invalida, registra el dispositivo (con un `deviceId` y nombre legible) y responde con un `session token` unico **por dispositivo**.
   - Aleatorio, alta entropia (>= 256 bits), **sin expiracion** por defecto (revocable manualmente).
   - El movil lo guarda en **`expo-secure-store`** (Keychain en iOS / Keystore+EncryptedSharedPreferences en Android), nunca en `AsyncStorage` ni en claro.
   - **Cada mensaje** posterior (toda accion) incluye el session token y se valida en el servidor antes de ejecutar. Mensajes sin token o con token desconocido/revocado se **rechazan** (sin ejecutar) y se contabilizan.

**Validacion y gestion en el servidor:**
- El servidor mantiene un registro de dispositivos emparejados: `{ deviceId, name, sessionTokenHash, pairedAt, lastSeen }`. Se almacena el **hash** del token (p. ej. SHA-256), no el token en claro.
- Toda accion entrante se valida: token presente -> hash -> existe y no revocado -> ejecutar; en caso contrario rechazar.
- **Revocar / olvidar dispositivo** desde el menu de la bandeja (tray): elimina el registro; el session token deja de ser valido de inmediato y el movil tendra que re-emparejarse.

**Mitigacion anti-replay (ligera, para MVP):** cada comando incluye un `nonce` aleatorio y un `timestamp`; el servidor rechaza mensajes con timestamp fuera de una ventana (p. ej. +-30 s) y `nonce` ya visto recientemente (cache LRU de nonces por dispositivo). Esto encarece el replay trivial sin requerir cifrado.

**Hardening futuro (no MVP):** migrar el transporte a **`wss`** con certificado autofirmado (fijado/pinned en el cliente tras el emparejamiento, transmitiendo el fingerprint en el QR), o cifrado a nivel de aplicacion (p. ej. clave derivada del pairing por un handshake tipo Noise/ECDH). Esto cierra el MITM activo y aporta confidencialidad del trafico.

## Consecuencias (positivas y negativas/trade-offs)

**Positivas:**
- **Friccion minima**: emparejar es escanear un QR una vez; despues el dispositivo queda recordado sin re-introducir codigos.
- **Sin infraestructura**: no requiere nube, cuentas ni PKI; todo vive en la LAN.
- **Defensa adecuada al modelo de amenazas local**: un dispositivo cualquiera de la LAN no puede ejecutar acciones sin haber canjeado un pairing token fuera de banda.
- **Secreto de larga vida bien protegido en el movil** via almacenamiento respaldado por hardware (`expo-secure-store`).
- **Superficie de daño acotada**: el pairing token es efimero y de un solo uso; aunque se filtrara, caduca pronto y no se puede reutilizar.
- **Revocacion simple e inmediata** desde la bandeja; el hash almacenado evita exponer el secreto si se filtra el registro.
- **Anti-replay** basico sin coste de cifrado.

**Negativas / trade-offs:**
- **Sin cifrado en el MVP (`ws://`)**: el trafico viaja en claro; un atacante con MITM activo (ARP spoofing) podria interceptar el session token y los comandos. Aceptado como riesgo residual para uso domestico; se mitiga con el hardening `wss`.
- **Session token sin expiracion**: comodo, pero un token filtrado vale hasta revocarse manualmente. Mitigado por almacenamiento seguro + revocacion desde bandeja.
- **El pairing por QR/codigo** depende de que la pantalla de la PC no sea observada por un tercero durante la ventana de emparejamiento (shoulder surfing); mitigado por el TTL corto y el uso unico.
- **Estado de nonces** consume memoria (acotada por LRU) y la ventana de timestamp exige relojes razonablemente sincronizados.
- **Gestion manual de dispositivos**: recae en el usuario recordar revocar dispositivos perdidos.

## Alternativas consideradas (con por que se descartaron)

- **Sin autenticacion (solo IP+puerto / "confiar en la LAN")**: descartada. Cualquier dispositivo de la red podria descubrir el servidor por mDNS y ejecutar acciones arbitrarias (lanzar procesos, hotkeys); riesgo inaceptable incluso en uso domestico.
- **Unico token estatico compartido (mismo secreto para todos los dispositivos)**: descartada. No permite revocar un dispositivo concreto sin invalidar a todos; si se filtra, compromete todo; no distingue dispositivos para auditoria (`lastSeen`).
- **Usuario/contrasena tecleados en el movil**: descartada por friccion alta, malas practicas (reutilizacion de contrasenas) y porque no aporta sobre un token de alta entropia en un contexto LAN.
- **OAuth / cuentas en la nube / identidad federada**: descartada para el MVP. Introduce dependencia de Internet e infraestructura, contradice el alcance "local" y anade complejidad y privacidad innecesarias.
- **mTLS (certificados de cliente) desde el MVP**: descartada por ahora. Aporta autenticacion y cifrado fuertes, pero la emision/gestion de certificados en el movil y el pinning anaden complejidad considerable; se reserva como parte del hardening (`wss` + cert autofirmado).
- **Solo `wss` con certificado autofirmado desde el MVP**: aplazada (no descartada). Resuelve confidencialidad y MITM, pero en RN/Expo el manejo de certificados autofirmados y el pinning fiable anade trabajo de plataforma; se prioriza primero el modelo de identidad/token y se deja `wss` para el hardening.
- **JWT firmados (HMAC) como session token**: descartada como sobre-ingenieria para el MVP. Un token opaco aleatorio + registro en el servidor cubre los requisitos (revocacion, por dispositivo) sin gestionar claims, expiracion ni rotacion de claves; el servidor ya es la fuente de verdad y consulta su registro en cada mensaje.

## Notas de implementacion (paquetes/APIs concretas)

- **Generacion de tokens (servidor Windows, Node.js)**: `crypto.randomBytes(16)` para el pairing token (128 bits) y `crypto.randomBytes(32)` para el session token (256 bits), codificados en `base64url` o hex. Hash de almacenamiento con `crypto.createHash('sha256')`. Comparaciones en tiempo constante con `crypto.timingSafeEqual`.
- **QR**: el servidor genera el contenido (JSON o URI `streamdesck://pair?host=...&port=...&t=<pairingToken>&sid=<serverId>`); el movil lo escanea con `expo-camera` / `expo-barcode-scanner`.
- **Descubrimiento**: mDNS via `bonjour-service` (Node) en el servidor; en el movil, resolucion mDNS o, alternativamente, el host del QR (evita dependencias mDNS nativas en RN).
- **Almacenamiento seguro en el movil**: `expo-secure-store` (`setItemAsync` / `getItemAsync`) para `sessionToken`, `deviceId` y `serverId`. Nunca `AsyncStorage` para el secreto.
- **Protocolo (`packages/protocol`)**: definir mensajes `pair.request { pairingToken, deviceName, deviceId }`, `pair.response { sessionToken, deviceId } | pair.error`, y envoltura comun de accion `{ type, sessionToken, nonce, ts, payload }`. Tipar con discriminated unions y validar con `zod` en ambos extremos.
- **Transporte (`packages/transport`)**: `ITransport`/`WifiTransport` adjunta el `sessionToken`, `nonce` y `ts` a cada mensaje saliente; el servidor valida antes de despachar a los handlers de acciones.
- **Servidor WebSocket**: `ws` (npm). Middleware de autenticacion que rechaza (cierra con codigo 4001/4003 o responde `auth.error`) cualquier mensaje sin token valido antes de procesar la accion.
- **Anti-replay**: cache LRU de nonces por `deviceId` (p. ej. `lru-cache`) con TTL alineado a la ventana de timestamp (~60 s); validacion de `ts` contra `Date.now()` con tolerancia +-30 s.
- **Bandeja (tray)**: lista de dispositivos emparejados con accion "Olvidar/Revocar" que elimina el registro y fuerza re-emparejamiento; persistir el registro de dispositivos (con `sessionTokenHash`) en disco (p. ej. JSON cifrado o protegido por DPAPI de Windows via `keytar`/`dpapi`).
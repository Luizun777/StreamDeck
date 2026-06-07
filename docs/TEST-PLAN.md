# Plan de Pruebas — StreamDesck

> Documento de QA. Versión viva (actualizar a medida que avanza el producto).
> Referencias: [PRD](PRD.md) · [Arquitectura](ARCHITECTURE.md) · [Checklist](CHECKLIST.md).

## 1. Objetivo y alcance

**Objetivo.** Garantizar que StreamDesck cumple su promesa: convertir un celular o tablet (Android + iOS, React Native/Expo) en una botonera personalizable que dispara acciones en una PC Windows por WiFi (WebSocket en LAN), con baja latencia, reconexión robusta y seguridad básica por token. Este plan define los entornos, la cobertura automatizada, los casos por flujo, el guión E2E en dispositivo real, las métricas de éxito del PRD con su método de medición, la plantilla de reporte de bug y la Definición de Hecho (DoD) de QA.

**Alcance (qué se prueba).**
- Emparejamiento y conexión: QR (cámara), conexión manual (IP:puerto + token), descubrimiento mDNS, reconexión automática/banner, y revocación ("olvidar dispositivo").
- Tipos de acción del MVP: `hotkey` (atajos), `launch` (apps/URLs/archivos), `obs` (escenas, grabación, streaming, mute) y `media` (multimedia/volumen).
- Edición de layout y persistencia: crear/editar/eliminar/reordenar botones, gestión de páginas, validaciones, `rev`/sincronización y persistencia en `profile.json`.
- Robustez (cortes de WiFi, caída del servidor), seguridad (rechazo de clientes no emparejados/revocados) y rendimiento/latencia (toque→acción < 150 ms en LAN).

**Fuera de alcance (según PRD).** Bluetooth/BLE (Fase 2), servidor en Mac/Linux, marketplace de íconos/plugins, multi-PC desde un mismo móvil y cuentas en la nube.

**Fuente de verdad.** La PC (servidor Electron) es la fuente de verdad del layout y del estado; el móvil envía mensajes autenticados y refleja `layout:sync` / `state:update`.

> **Nota sobre métricas vs. objetivos del PRD.** El PRD define **tres métricas de éxito** (95 % de toques correctos sin reintento, > 90 % de emparejamiento al primer intento, 0 acciones por dispositivo no emparejado) y, por separado, **objetivos/requisitos no funcionales** como **O1: latencia toque→acción < 150 ms en LAN**, O2 (emparejar < 30 s) y O5 (reconexión automática). A lo largo de este plan, la latencia se trata como **objetivo O1 / RNF**, no como una cuarta "métrica de éxito"; ver Sección 6.

---

## 2. Entornos de prueba

| Componente | Requisito | Notas |
|------------|-----------|-------|
| PC + servidor | Windows 10/11 con la app de escritorio Electron en ejecución; bandeja (tray) visible con estado "Esperando conexiones". | Es la fuente de verdad. Expone el servidor WebSocket en LAN y muestra el QR (token de emparejamiento + IP:puerto). |
| Red | PC y celular en la **misma** WiFi/LAN, sin aislamiento de cliente (AP isolation); idealmente misma subred (p. ej. 192.168.1.x). | mDNS requiere que la red no bloquee multicast. Recomendado desactivar datos móviles en el celular para forzar tráfico por WiFi. |
| Firewall | Permitir la app/puerto del WebSocket en redes privadas de Windows. | Si falla la conexión, primera sospecha. La instalación debería pedir/crear la excepción de firewall. |
| Móvil Android | Teléfono y/o tablet Android con cámara (QR) y WiFi. | Expo Go o dev build (ver matriz de capacidades). En Android 13+ el descubrimiento por zeroconf/mDNS en dev build puede requerir el permiso `NEARBY_WIFI_DEVICES` (o ubicación en versiones anteriores). |
| Móvil iOS | iPhone y/o iPad. iOS pedirá permiso de **"Red local"** en el primer intento de conexión LAN/mDNS. | Si se deniega Red Local, la conexión LAN falla. iOS suspende los sockets en segundo plano de forma más agresiva que Android. |
| Modo de instalación | **Expo Go** (QR + manual) o **dev build** (obligatorio para descubrimiento mDNS). | Ver matriz de capacidades por modo. |
| OBS (opcional) | OBS abierto con obs-websocket habilitado; al menos 2 escenas y una fuente de audio para probar mute. | Necesario solo para los casos de acción `obs`. |

### Matriz de capacidades por modo de instalación

| Capacidad | Expo Go | Dev build |
|-----------|---------|-----------|
| Emparejar por QR (expo-camera) | Sí | Sí |
| Conexión manual IP:puerto + token | Sí | Sí |
| Descubrimiento mDNS | No | Sí |
| Permiso de Red Local en iOS | Aplica | Aplica |
| Permiso de red cercana en Android (`NEARBY_WIFI_DEVICES`/ubicación) para zeroconf | No aplica (sin mDNS) | Aplica (Android 13+) |

---

## 3. Cobertura automatizada (resumen)

La suite headless se ejecuta con:

```
npm --workspace @streamdesck/desktop run test
```

Es un arnés Node sobre `StreamDeckServer` con un cliente `ws` real (`apps/desktop/test/*.test.cjs`, con el helper `apps/desktop/test/helpers/wsClient.cjs`, patrón `client()/waitFor`). Valida la **lógica de protocolo y de negocio del servidor** sin red real ni UI móvil:

- **Protocolo / handshake:** `hello → pair → paired`, `hello → auth → authed`, `pong` que preserva `ts`, rechazo de `bad_protocol` (versión incompatible) y de payloads malformados/sin discriminador `t`.
- **Auth y revocación:** validación del `sessionToken` por mensaje; `auth` con token inválido/revocado → `error unauthorized` + cierre; `pair` inválido/vencido → `error pairing_failed` + cierre; `disconnectDevice` al olvidar; `connectedCount` y broadcast multidispositivo.
- **Ejecutores (con dobles/falsos):** enrutado de acciones `hotkey`/`launch`/`obs`/`media` por la rama ok/error; los ejecutores falsos pueden simular "no encontrado", "OBS desconectado" y "nut.js no disponible". Verifican además la métrica "0 acciones por dispositivo no emparejado" (el ejecutor **nunca** se invoca sin `authed`).
- **`computeButtonStates`:** cálculo del estado visual de los botones (REC, LIVE, escena activa, mute) a partir de `state:update`.
- **keymap:** mapeo de combos/teclas multimedia; combos válidos se traducen, los inválidos se rechazan sin emitir eventos.
- **Edición + persistencia:** mensajes `layout:*` (upsert/delete/move/páginas), incremento monótono de `rev` (+1 por edición válida, sin cambio en inválidas), `error invalid_edit`, reenvío de `layout:sync` a todos los clientes, persistencia en `profile.json`, recuperación de perfil corrupto/ausente y `rev` que no retrocede tras reinicio.

**Latencia (headless).** Mide RTT loopback (`ping/pong` y `button:press → action:result`) como regresión de la fórmula del chip y del overhead del servidor, aislado de la red real.

**Qué NO cubre la suite.** UI móvil, cámara/QR físico, mDNS, WiFi/firewall reales, el toast en el móvil y el chip de latencia con red real: esos se verifican **manualmente** (ver secciones 4 y 5).

**Archivos de test reales (cobertura por archivo).** El script `"test"` de `apps/desktop/package.json` ejecuta exactamente estos archivos:

| Archivo (`apps/desktop/test/`) | Cobertura |
|--------------------------------|-----------|
| `protocol.test.cjs` | Handshake `hello/pair/auth`, códigos de error (`unauthorized`/`pairing_failed`/`bad_protocol`), `pong` preserva `ts`, payload malformado. |
| `keymap.test.cjs` | Mapeo de combos y teclas multimedia; rechazo de combos inválidos. |
| `state.test.cjs` | `computeButtonStates` (REC/LIVE/escena activa/mute). |
| `dispatcher.test.cjs` | Enrutado de acciones a ejecutores `hotkey`/`launch`/`obs`/`media` por rama ok/error. |
| `launch.test.cjs` | Ejecutor `launch` (incl. "no encontrado"). |
| `profileStore.test.cjs` | Edición de layout + persistencia, `rev` monótono, recuperación de perfil corrupto/ausente. |
| `server.test.cjs` | Servidor integral con cliente `ws` real (`connectedCount`, `disconnectDevice`, broadcast, revocación). También accesible vía `npm --workspace @streamdesck/desktop run smoke`. |
| `layout.test.cjs` | Mensajes `layout:*`, `invalid_edit`, reenvío de `layout:sync`. |

> El helper de cliente WebSocket está en `apps/desktop/test/helpers/wsClient.cjs`. **No existen** `smoke.cjs`, `actions.cjs` ni `layout.cjs` sueltos: la trazabilidad usa los nombres `*.test.cjs` de la tabla anterior.

**Trazabilidad (rutas absolutas).**
- Arnés de pruebas auto: `D:\Dev\StreamDesck\apps\desktop\test\protocol.test.cjs`, `keymap.test.cjs`, `state.test.cjs`, `dispatcher.test.cjs`, `launch.test.cjs`, `profileStore.test.cjs`, `server.test.cjs`, `layout.test.cjs` (+ helper `helpers\wsClient.cjs`).
- Handshake, códigos de error, `connectedCount`, `disconnectDevice`, `broadcast`/`broadcastState`, `pong`, rama `action:result {ok:false, error:"Botón desconocido."}`: `D:\Dev\StreamDesck\apps\desktop\src\server.ts`.
- Revocación de token, persistencia de sesiones y `regeneratePairingToken` (se regenera al arrancar el servidor): `D:\Dev\StreamDesck\apps\desktop\src\store.ts`.
- Persistencia del layout (`profile.json`, `rev`, recuperación): `D:\Dev\StreamDesck\apps\desktop\src\profileStore.ts`.
- Reconexión/backoff y estados: `D:\Dev\StreamDesck\packages\transport\src\index.ts`.
- Re-auth y heartbeat (ping 5 s, `latencyMs`), timeout de handshake (**8000 ms hardcodeado**): `D:\Dev\StreamDesck\apps\mobile\src\connection\store.ts`.
- Chip de latencia y banner; umbrales: `D:\Dev\StreamDesck\apps\mobile\app\deck.tsx`, `D:\Dev\StreamDesck\apps\mobile\src\theme\tokens.ts` (`classifyLatency`, `thresholds.latency = { goodMaxMs: 60, okMaxMs: 150 }`).

> **Inconsistencia conocida a vigilar (no bloqueante de testeo).** `tokens.ts` define `thresholds.handshakeTimeoutMs = 5000` y `thresholds.actionTimeoutMs = 10000`, pero **ninguno se usa** en el código: el timeout de handshake efectivo es **8000 ms hardcodeado** en `connection/store.ts` (`waitForHandshake`), y no hay timeout de acción implementado en el móvil. Donde este plan ancla un valor de timeout (p. ej. RB-10), el valor efectivo a usar es **8000 ms**. Estos tokens muertos/contradictorios deberían reconciliarse en código (ver huecos pendientes en notas de Sección 4.4).

---

## 4. Casos por flujo

### 4.1 Emparejamiento y conexión (EM)

#### Notas de cobertura automatizada
- Las pruebas headless existentes (`npm --workspace @streamdesck/desktop run test`) cubren la **lógica de protocolo** del servidor: handshake `hello -> pair -> paired`, `auth -> authed`, validación de token por mensaje y revocación. Estas validan la capa del servidor, **no** la UI móvil ni la red real (cámara, mDNS, WiFi, firewall).
- Por eso, los casos centrados en token/handshake/revocación se marcan como **auto (parcial)**: la regla de negocio está cubierta headless, pero el flujo extremo a extremo (QR real, reconexión por WiFi) requiere prueba **manual**.

#### QR (emparejamiento por cámara)

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| EM-01 | Emparejar por QR — éxito | 1. Abrir servidor Electron y mostrar QR con token de emparejamiento. 2. En la app (Expo Go o dev build) elegir "Escanear QR". 3. Conceder permiso de cámara. 4. Enfocar el QR. | App envía `hello` -> `pair{token}` y recibe `paired{sessionToken}`. Token de sesión guardado en `expo-secure-store`. Llega `layout:sync` con `rev`. Dispositivo aparece en la bandeja. Chip de latencia visible. | manual |
| EM-02 | QR inválido / ilegible (no es de StreamDesck) | 1. Escanear un QR cualquiera (URL, texto). | App no intenta emparejar o muestra error "QR no válido". No se envía `pair`. No se crea sesión. La cámara sigue activa para reintentar. | manual |
| EM-03 | QR caducado / token incorrecto | 1. Mostrar QR. 2. Regenerar/rotar el token en el servidor (invalida el del QR; en la práctica esto ocurre al **reiniciar** el servidor, ver EM-29b). 3. Escanear el QR viejo. | Servidor rechaza `pair` con `error pairing_failed` (token de emparejamiento inválido/caducado). App muestra fallo de emparejamiento y permite reescanear. No se entrega `sessionToken`. | auto (parcial) |
| EM-04 | Permiso de cámara denegado | 1. Elegir "Escanear QR". 2. Denegar permiso de cámara. | App muestra mensaje claro pidiendo habilitar la cámara y ofrece alternativa (conexión manual). No se bloquea ni crashea. | manual |
| EM-05 | Reescaneo tras fallo | 1. Provocar EM-02 o EM-03. 2. Escanear inmediatamente un QR válido. | El segundo escaneo emparejada correctamente (`paired`), sin reiniciar la app. | manual |

#### Conexión manual (IP:puerto + token)

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| EM-06 | Manual — IP/puerto/token válidos | 1. En la app, elegir "Conexión manual". 2. Ingresar IP del PC, puerto del servidor y token correcto. 3. Conectar. | Conexión WebSocket establecida, `auth{token}` -> `authed` (o `pair` -> `paired` si es el primer emparejamiento manual). Llega `layout:sync`. Token de sesión persistido. Dispositivo en bandeja. | auto (parcial) |
| EM-07 | Manual — token inválido | 1. Ingresar IP/puerto correctos y token erróneo. 2. Conectar. | Servidor responde `error pairing_failed`/`unauthorized` y cierra/rechaza la sesión. App muestra "token inválido". 0 acciones permitidas. | auto (parcial) |
| EM-08 | Manual — IP mal formada | 1. Ingresar IP con formato inválido (p. ej. `999.1.1`). 2. Conectar. | **Comportamiento actual (verificado en código):** la app **no valida el formato de IP**; el campo `host` solo se exige no-vacío. Una IP como `999.1.1` **pasa** la validación de formulario e **intenta conectar**, terminando en **timeout/"servidor inalcanzable"** (igual que EM-10), no en "campo IP inválido". *(Bug abierto: falta validación de formato de IP; ver nota al pie de 4.1.)* | manual |
| EM-09 | Manual — puerto incorrecto / sin servicio | 1. Ingresar IP correcta pero puerto donde no escucha el servidor. 2. Conectar. | Conexión rechazada (connection refused). App muestra "no se pudo conectar" tras timeout (8 s), sin crashear. | manual |
| EM-10 | Servidor inalcanzable (PC apagada / IP inexistente) | 1. Ingresar IP de un host que no responde. 2. Conectar. | Tras timeout (8 s), error "servidor inalcanzable". App permite reintentar. No queda colgada. | manual |
| EM-11 | Firewall de Windows bloquea el puerto | 1. Con regla de firewall bloqueando el puerto del servidor, intentar conectar (manual o QR). | La conexión no se establece (timeout/refused). App muestra error de conexión. Sugerencia: caso de prueba de instalación valida que el server pida/cree la excepción de firewall. | manual |
| EM-12 | Red distinta (móvil y PC en LAN/subred diferentes) | 1. PC en una WiFi/subred; teléfono en otra red (otra WiFi o datos móviles). 2. Intentar conectar por IP de LAN. | No hay ruta al host -> error de conexión. App indica revisar que ambos estén en la misma red. mDNS tampoco descubre el equipo. | manual |
| EM-13 | Manual — puerto fuera de rango / no numérico | 1. Ingresar puerto vacío, `0`, `70000` o texto. 2. Conectar. | Validación de campo (verificada: `Number.isInteger && >0 && <65536`): no se intenta conectar; el botón "Conectar" queda deshabilitado por puerto inválido. | manual |

#### Descubrimiento mDNS

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| EM-14 | mDNS — servidor encontrado (dev build) | 1. Usar **dev build** (no Expo Go). 2. PC y teléfono en misma LAN, servidor anunciando por mDNS. 3. Abrir descubrimiento. | El equipo aparece en la lista de descubiertos con nombre/IP. Al seleccionarlo, continúa al emparejamiento (QR/token según flujo). | manual |
| EM-15 | mDNS — servidor no encontrado | 1. Dev build, abrir descubrimiento. 2. Servidor apagado o mDNS bloqueado en la red. | Lista vacía tras el tiempo de sondeo. App ofrece alternativas (QR o manual) y no se bloquea. | manual |
| EM-16 | mDNS — Expo Go sin soporte | 1. Ejecutar la app en **Expo Go**. 2. Intentar usar descubrimiento mDNS. | La función indica que mDNS requiere dev build (no disponible en Expo Go). Se ofrecen QR y conexión manual como alternativas. No crashea. | manual |
| EM-17 | mDNS — múltiples servidores en la LAN | 1. Dev build, dos PCs con servidor en la misma red. 2. Abrir descubrimiento. | Ambos equipos se listan diferenciados (nombre/IP). El usuario elige uno y empareja con el correcto. | manual |
| EM-17b | mDNS Android — permiso de red cercana (dev build) | 1. Dev build en Android 13+. 2. Primer uso del descubrimiento mDNS/zeroconf. 3. Conceder/denegar `NEARBY_WIFI_DEVICES` (o ubicación en versiones anteriores). | Concedido: aparece la PC por mDNS. Denegado: el descubrimiento queda vacío con aviso; se ofrecen QR/manual; no crashea. (Equivalente Android de A3/A4 en iOS.) | manual |

#### Reconexión automática y banner "Reconectar"

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| EM-18 | Reconexión automática tras corte de WiFi (con re-auth) | 1. Estar emparejado y conectado. 2. Cortar WiFi del teléfono (modo avión breve) y restaurarlo. | App detecta desconexión, reintenta con backoff, reconecta y re-autentica con `auth{sessionToken}` -> `authed`. Vuelve `layout:sync`; estado y chip de latencia se restauran. No se exige re-emparejar. | manual |
| EM-19 | Backoff de reconexión (servidor caído temporalmente) | 1. Con sesión activa, cerrar el servidor. 2. Observar reintentos. 3. Reabrir el servidor. | Reintentos con backoff creciente (`500·2^n` ms, tope 10 000 ms; no en bucle agresivo). Al volver el servidor, reconecta y re-autentica automáticamente. | manual |
| EM-20 | Banner "Reconectar" manual | 1. Tras desconexión persistente (`status ∈ {disconnected, error, idle}`), aparece banner "Sin conexión con la PC." + botón "Reconectar". 2. Pulsar el botón. | Se fuerza un intento inmediato de reconexión + re-auth. Si tiene éxito, banner desaparece y vuelve `layout:sync`. | manual |
| EM-21 | Re-auth con token de sesión aún válido | 1. Reconectar (auto o manual) usando el `sessionToken` guardado en secure-store. | Servidor acepta `auth` -> `authed` sin pasar por `pair`. No se pide QR. | auto (parcial) |
| EM-22 | App en segundo plano y vuelta a primer plano | 1. Conectado, enviar la app a background un tiempo. 2. Volver a primer plano. | La app restablece el WebSocket (re-auth) y refleja el estado actual (`state:update`, `layout:sync` si cambió `rev`). **Nota de plataforma:** iOS suele suspender el socket en background más rápido que Android; verificar el comportamiento en ambos. | manual |
| EM-23 | Estabilidad de latencia tras reconectar | 1. Tras EM-18, ejecutar varias acciones. 2. Observar chip de latencia. | Heartbeat ping/pong reanuda; latencia mostrada coherente (Excelente <60, Aceptable 60-150, Lenta >150). Acciones se ejecutan correctamente. | manual |

#### Revocación (Olvidar dispositivo)

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| EM-24 | Olvidar dispositivo desde la bandeja | 1. Con un dispositivo emparejado y conectado, en la bandeja del PC elegir "Olvidar" para ese dispositivo. | El servidor revoca el `sessionToken` (`removeDevice`) y cierra su conexión WebSocket (`disconnectDevice`). El dispositivo desaparece de la lista de la bandeja. | auto (parcial) |
| EM-25 | Token revocado deja de servir (re-auth rechazada) | 1. Tras EM-24, el teléfono intenta reconectar usando el `sessionToken` revocado. | Servidor rechaza `auth` con `error unauthorized` (token inválido/revocado). No se concede `authed`. **0 acciones** ejecutadas por el dispositivo no emparejado. | auto (parcial) |
| EM-26 | Acción con token revocado durante sesión activa | 1. Dispositivo conectado. 2. Pulsar "Olvidar" en la bandeja. 3. Inmediatamente, el teléfono envía una acción (`hotkey`/`launch`/etc.). | El mensaje es rechazado por validación de token (cada mensaje se valida); ninguna acción se ejecuta en el SO. La conexión queda cerrada. | auto (parcial) |
| EM-27 | App muestra estado tras revocación | 1. Tras "Olvidar", observar la app móvil. | App detecta cierre de conexión y rechazo de auth; muestra estado desconectado / "dispositivo no autorizado" y ofrece re-emparejar por QR (no reconexión silenciosa). | manual |
| EM-28 | Re-emparejar tras olvidar | 1. Tras EM-24, escanear de nuevo el QR (token de emparejamiento vigente). | Nuevo `pair` -> `paired` con un `sessionToken` nuevo. Dispositivo vuelve a aparecer en la bandeja y opera normalmente. | manual |
| EM-29 | Olvidar no afecta a otros dispositivos | 1. Dos dispositivos emparejados. 2. "Olvidar" solo uno. | Solo se revoca/cierra el dispositivo seleccionado. El otro sigue `authed`, conectado y operativo. | auto (parcial) |
| EM-29b | Pairing token se regenera al reiniciar el servidor | 1. Mostrar el QR/token de emparejamiento actual. 2. Reiniciar el servidor Electron (el constructor de `SessionStore` genera un nuevo token de emparejamiento al arrancar). 3. Escanear/usar el QR/token **anterior** al reinicio. | El servidor rechaza `pair` con `error pairing_failed` (el token de emparejamiento previo ya no es válido). El móvil ya emparejado **no** se ve afectado: su `sessionToken` persistente sigue siendo válido y re-autentica con `auth`. | auto (parcial) |

#### Resumen de cobertura (Emparejamiento)

| Cobertura | IDs |
|-----------|-----|
| Validada por pruebas automatizadas (headless, regla de negocio) — **auto (parcial)** | EM-03, EM-06, EM-07, EM-21, EM-24, EM-25, EM-26, EM-29, EM-29b |
| Solo manual (cámara, red real, mDNS, WiFi, UI) | EM-01, EM-02, EM-04, EM-05, EM-08, EM-09, EM-10, EM-11, EM-12, EM-13, EM-14, EM-15, EM-16, EM-17, EM-17b, EM-18, EM-19, EM-20, EM-22, EM-23, EM-27, EM-28 |

> **Notas de seguridad/diseño relevantes para EM (verificadas en código).**
> - **El `sessionToken` no expira por tiempo.** `verifySession` (`store.ts`) es una comparación de igualdad de string sin TTL ni `expiresAt`. Un token de sesión solo se invalida por `removeDevice` ("Olvidar"). Por tanto, donde el plan habla de "token vencido", se refiere al **token de emparejamiento efímero** (que sí caduca al reiniciar el servidor, EM-29b), **no** al de sesión.
> - **Validación de IP ausente (EM-08).** `pair/manual.tsx` solo exige `host.trim().length > 0`; no hay validación de formato de IP. Tratar como bug de UX a corregir; mientras tanto el resultado esperado documentado para EM-08 es timeout, no rechazo de campo.
> - **"auto (parcial)"** indica que el handshake/auth/revocación a nivel de protocolo del servidor está cubierto por las pruebas headless con ejecutores falsos; el recorrido extremo a extremo (QR físico, firewall, reconexión por WiFi real) debe verificarse manualmente.

---

### 4.2 Tipos de acción (AC)

Convenciones de verificación de feedback aplicables a todos los casos:
- `action:result {ok:true}` o `{ok:false,error}` recibido por el móvil.
- En error: toast/aviso en el móvil con el mensaje correspondiente; el botón no queda en estado erróneo.
- `state:update` actualiza el indicador visual del botón (REC, LIVE, escena activa, mute) cuando aplica.
- Latencia toque->accion < 150 ms en LAN (chip: Excelente <60, Aceptable 60-150, Lenta >150).

#### Acción HOTKEY

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| AC-01 | Combo válido ejecuta atajo | 1. Móvil emparejado y autenticado. 2. Botón hotkey con combo `Ctrl+C` sobre una app de texto enfocada en la PC. 3. Tocar el botón. | nut.js emite el combo; la app destino recibe `Ctrl+C` (copia). `action:result {ok:true}`. Sin toast de error. Chip de latencia <150 ms. | auto (enrutado/keymap con ejecutor falso) + manual (efecto real en SO) |
| AC-02 | Combo con teclas modificadoras múltiples | 1. Botón hotkey con combo `Ctrl+Shift+Esc`. 2. Tocar el botón. | Se ejecuta el combo completo en orden correcto (modificadores presionados antes de la tecla final y liberados al final). `action:result {ok:true}`. | auto (keymap) + manual |
| AC-03 | Combo inválido -> error | 1. Botón hotkey con combo malformado o tecla no reconocida (p. ej. `Ctrl+Foo`, vacío, o cadena no mapeable). 2. Tocar el botón. | No se emite ningún evento de teclado. `action:result {ok:false, error}` con causa de combo/keymap inválido. Toast de error en el móvil. Botón vuelve a estado inactivo. | auto (keymap rechaza) + manual (toast) |
| AC-04 | nut.js no disponible -> error claro | 1. Entorno donde nut.js no está instalado/cargable o falla al inicializar. 2. Tocar un botón hotkey con combo válido. | No se ejecuta el atajo. `action:result {ok:false, error}` con mensaje claro indicando que la simulación de teclado no está disponible. Toast en el móvil. | auto (ejecutor falso que simula nut.js ausente) + manual |
| AC-05 | Hotkey de dispositivo no emparejado se rechaza | 1. Cliente sin token válido / token revocado envía mensaje hotkey. 2. Servidor procesa. | 0 acciones ejecutadas; mensaje rechazado por validación de token (no llega al ejecutor). `error unauthorized` + cierre de conexión. | auto (auth/revocación) |
| AC-06 | Latencia del hotkey dentro de umbral | 1. Emparejado en LAN. 2. Tocar botón hotkey y observar chip de latencia. | Latencia toque->`action:result` < 150 ms; chip muestra categoría correcta (Excelente/Aceptable/Lenta) según el valor medido. | manual |

#### Acción LAUNCH

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| AC-07 | Abrir aplicación instalada | 1. Botón launch apuntando a una app válida (p. ej. `notepad.exe`). 2. Tocar el botón. | La app se abre en la PC. `action:result {ok:true}`. Sin toast de error. Latencia <150 ms (apertura del proceso puede ser asíncrona). | auto (enrutado con ejecutor falso) + manual (proceso real) |
| AC-08 | Abrir URL en navegador | 1. Botón launch con `https://example.com`. 2. Tocar el botón. | El navegador por defecto abre la URL. `action:result {ok:true}`. Sin error. | auto (enrutado) + manual |
| AC-09 | Abrir archivo existente | 1. Botón launch con ruta a un archivo existente (p. ej. un `.txt`). 2. Tocar el botón. | El archivo se abre con su app asociada. `action:result {ok:true}`. | auto (enrutado) + manual |
| AC-10 | Archivo/app inexistente -> error | 1. Botón launch con ruta inexistente (p. ej. `C:\noexiste\foo.exe`). 2. Tocar el botón. | No se abre nada. `action:result {ok:false, error}` con causa de no-encontrado. Toast con ese mensaje en el móvil. Botón vuelve a inactivo. | auto (ejecutor falso devuelve no-encontrado) + manual (toast) |
| AC-11 | URL malformada -> error | 1. Botón launch con URL inválida (p. ej. `htp:/foo`). 2. Tocar el botón. | No se abre navegador, o el SO falla con error controlado. `action:result {ok:false, error}`. Toast de error en el móvil. | auto + manual |
| AC-12 | Launch desde dispositivo no emparejado se rechaza | 1. Cliente sin token válido envía mensaje launch. 2. Servidor procesa. | 0 acciones ejecutadas; rechazado por validación de token. Ninguna app/archivo se abre. | auto (auth) |

#### Acción OBS

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| AC-13 | Cambiar de escena | 1. OBS abierto con obs-websocket conectado. 2. Botón obs tipo escena (`setScene`) -> "Escena 2". 3. Tocar el botón. | OBS cambia a "Escena 2". `action:result {ok:true}`. `state:update` marca el botón de la escena activa; las demás escenas quedan inactivas. | auto (enrutado con ejecutor OBS falso) + manual (OBS real) |
| AC-14 | Iniciar grabación (REC) | 1. OBS conectado, no grabando. 2. Botón obs "Grabar". 3. Tocar el botón. | OBS inicia grabación. `action:result {ok:true}`. `state:update` con grabando=true; el botón refleja indicador REC activo. | auto (computeButtonStates/estado) + manual |
| AC-15 | Detener grabación | 1. OBS grabando. 2. Tocar de nuevo el botón "Grabar"/"Parar". | OBS detiene grabación. `action:result {ok:true}`. `state:update` con grabando=false; indicador REC apagado. | auto + manual |
| AC-16 | Iniciar transmisión (LIVE) | 1. OBS conectado, no en vivo. 2. Botón obs "Stream/En vivo". 3. Tocar el botón. | OBS inicia streaming. `action:result {ok:true}`. `state:update` con enVivo=true; botón muestra LIVE activo. | auto + manual |
| AC-17 | Detener transmisión | 1. OBS en vivo. 2. Tocar de nuevo el botón de stream. | OBS detiene streaming. `action:result {ok:true}`. `state:update` con enVivo=false; LIVE apagado. | auto + manual |
| AC-18 | Mute/unmute de fuente de audio | 1. OBS conectado con fuente de audio. 2. Botón obs "Mute Mic" (`muteSource`). 3. Tocar para silenciar y de nuevo para reactivar. | La fuente se silencia/reactiva en OBS. `action:result {ok:true}` en cada toque. `state:update` con mute=true/false; botón refleja el estado activo del mute. | auto + manual |
| AC-19 | OBS cerrado/desconectado -> error | 1. OBS no está abierto o obs-websocket desconectado. 2. Tocar cualquier botón obs (escena/grabar/stream/mute). | No se ejecuta la acción. `action:result {ok:false, error:"OBS no está conectado"}`. Toast con ese mensaje en el móvil. El botón no cambia de estado. | auto (ejecutor OBS falso desconectado) + manual (toast) |
| AC-20 | Escena inexistente -> error | 1. OBS conectado. 2. Botón obs apunta a una escena que ya no existe en OBS. 3. Tocar el botón. | No cambia la escena. `action:result {ok:false, error}` con causa (escena no encontrada). Toast de error. Botón de escena activa sin cambios. | auto + manual |
| AC-21 | Reflejo de estado por cambio externo | 1. App móvil conectada y mostrando estado. 2. En la PC, iniciar grabación/cambiar escena directamente desde OBS. | El servidor emite `state:update`; el botón correspondiente del móvil refleja el nuevo estado (REC/escena activa) sin haber tocado el botón. | auto (state:update) + manual |
| AC-22 | OBS desde dispositivo no emparejado se rechaza | 1. Cliente sin token válido envía mensaje obs. 2. Servidor procesa. | 0 acciones ejecutadas; rechazado por validación de token. OBS no recibe comando. | auto (auth) |

#### Acción MEDIA

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| AC-23 | Play/Pausa | 1. Reproductor multimedia activo en la PC. 2. Botón media "Play/Pausa". 3. Tocar el botón. | Se envía la tecla multimedia play/pause; el reproductor alterna. `action:result {ok:true}`. Sin toast de error. | auto (enrutado/keymap) + manual |
| AC-24 | Siguiente pista | 1. Reproductor reproduciendo. 2. Botón media "Siguiente". 3. Tocar el botón. | Avanza a la pista siguiente. `action:result {ok:true}`. | auto + manual |
| AC-25 | Pista anterior | 1. Reproductor reproduciendo. 2. Botón media "Anterior". 3. Tocar el botón. | Retrocede a la pista anterior. `action:result {ok:true}`. | auto + manual |
| AC-26 | Subir volumen | 1. Botón media "Vol+". 2. Tocar el botón (una o varias veces). | El volumen del sistema sube por cada toque. `action:result {ok:true}`. | auto + manual |
| AC-27 | Bajar volumen | 1. Botón media "Vol-". 2. Tocar el botón. | El volumen del sistema baja por cada toque. `action:result {ok:true}`. | auto + manual |
| AC-28 | Mute/unmute de volumen del sistema | 1. Botón media "Mute". 2. Tocar para silenciar y de nuevo para reactivar. | El audio del sistema se silencia/reactiva. `action:result {ok:true}` en cada toque. Si aplica, `state:update` refleja el mute en el botón. | auto + manual |
| AC-29 | Tecla media no soportada / keymap inválido -> error | 1. Botón media con código multimedia no mapeable. 2. Tocar el botón. | No se emite la tecla. `action:result {ok:false, error}`. Toast de error en el móvil. | auto (keymap) + manual |
| AC-30 | nut.js no disponible afecta a media -> error claro | 1. Entorno con nut.js ausente/fallido. 2. Tocar un botón media válido. | No se ejecuta. `action:result {ok:false, error}` con mensaje claro de simulación de teclado no disponible. Toast en el móvil. | auto (ejecutor falso) + manual |
| AC-31 | Media desde dispositivo no emparejado se rechaza | 1. Cliente sin token válido envía mensaje media. 2. Servidor procesa. | 0 acciones ejecutadas; rechazado por validación de token. | auto (auth) |

#### Casos de borde del despacho de acciones

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| AC-32 | Botón desconocido / layout desfasado | 1. Cliente autenticado con `rev` desfasado (p. ej. pulsa un botón ya borrado en otro dispositivo). 2. Envía `button:press {buttonId}` con un `id` que ya no existe en el índice del servidor. | El servidor responde `action:result {ok:false, error:"Botón desconocido."}` (rama verificada en `server.ts runButton`). El ejecutor **no** se invoca. La app muestra toast de error y se re-sincroniza con el siguiente `layout:sync`. | auto |
| AC-33 | Acción sin respuesta (sin timeout en el móvil) | 1. Forzar/instrumentar un ejecutor del servidor que cuelga y nunca emite `action:result` para un `button:press`. 2. Tocar el botón. | **Hallazgo de diseño:** el móvil **no** implementa timeout de acción (`thresholds.actionTimeoutMs = 10000` está definido pero sin uso). El botón quedaría sin feedback (ni `ok` ni toast) indefinidamente. Resultado esperado a futuro: el móvil debería mostrar un estado de "sin respuesta" tras `actionTimeoutMs`. *(Bug abierto: falta timeout de acción en el cliente.)* | manual |

Notas:
- Los casos marcados auto se cubren con las pruebas headless existentes (handshake/auth/revocación, enrutado con ejecutores falsos, `computeButtonStates`, keymap) extendiéndolas por tipo de acción y por rama ok/error; los ejecutores falsos deben poder simular "no encontrado", "OBS desconectado" y "nut.js no disponible".
- Los casos manual validan el efecto real en el SO/OBS, el toast en el móvil y el chip de latencia, que no son observables en las pruebas headless.

---

### 4.3 Edición de layout y persistencia (ED)

Convenciones: el móvil envía mensajes `layout:*` autenticados; la PC es la fuente de verdad, valida la edición, aplica el cambio, incrementa `rev`, persiste en `profile.json` y reenvía `layout:sync` (con el nuevo `rev`) a **todos** los clientes conectados. Edición inválida -> `error invalid_edit` sin alterar `rev` ni el estado.

> **Modelo de UI real (verificado en `deck.tsx` + `edit/button.tsx`).** La edición de un botón abre la pantalla `/edit/button` (formulario de pantalla única con "Guardar"/"Cancelar"/"Eliminar"). El **reordenamiento NO es drag-and-drop**: se hace con los **chevrons `‹ ›`** del modo edición, que mueven el botón **±1 posición** enviando `layout:moveButton` con `toIndex = i±1`. No existe posicionamiento libre en cuadrícula ni gesto de arrastre en el MVP.

#### 1. Crear botón (por cada tipo de acción)

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| ED-01 | Crear botón tipo `hotkey` | 1. Móvil autenticado, pulsar "Editar". 2. Tocar la celda "+" (Nuevo botón). 3. Tipo=hotkey, etiqueta="Mute", combo=`control + shift + m`. 4. Guardar. | `layout:upsertButton` enviado; servidor crea botón, `rev` +1, persiste, reenvía `layout:sync`. El botón aparece en la cuadrícula con etiqueta "Mute". Al tocarlo (fuera de edición) ejecuta el combo. | manual |
| ED-02 | Crear botón tipo `launch` | 1. "+" Nuevo botón. 2. Tipo=launch, etiqueta="Notepad", destino=ruta/URL válida. 3. Guardar. | Botón creado, `rev` +1, persistido y sincronizado. Al tocarlo lanza la app/archivo/URL. | manual |
| ED-03 | Crear botón tipo `obs` | 1. "+" Nuevo botón. 2. Tipo=obs, operación=`setScene`, escena="Gameplay". 3. Guardar. | Botón creado, `rev` +1, sincronizado. Refleja `state:update` (escena activa). | manual |
| ED-04 | Crear botón tipo `media` | 1. "+" Nuevo botón. 2. Tipo=media, operación=play/pausa (o volumen+/-). 3. Guardar. | Botón creado, `rev` +1, sincronizado. Al tocarlo envía la tecla multimedia/volumen. | manual |
| ED-05 | Inserción de botón nuevo (sin colisión de posición) | 1. Crear un botón en una página con botones existentes. | El nuevo botón se **inserta** en el índice indicado (o al final si el índice es nulo/fuera de rango), desplazando a los siguientes; no sobrescribe a otro botón. La UI añade siempre vía la celda "+". | manual |
| ED-06 | `upsertButton` crea con `id` nuevo (auto) | 1. Crear botón sin `id` previo (creación) en la página actual. | El cliente asigna un `id` único (`btn-…`); el servidor lo incluye en `layout:sync`. No colisiona con ids existentes. | auto |

#### 2. Editar botón existente

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| ED-07 | Editar etiqueta/icono/color | 1. Tocar un botón existente en modo edición. 2. Cambiar etiqueta y/o icono/color. 3. Guardar. | `upsertButton` con el `id` existente; servidor actualiza en sitio (mismo índice), `rev` +1, persiste, reenvía `sync`. La celda muestra el nuevo texto/icono. | manual |
| ED-08 | Cambiar tipo de acción de un botón | 1. Editar botón hotkey -> cambiar a launch con destino válido. 2. Guardar. | Botón actualizado conserva su `id` y posición; el payload de acción se reemplaza por el del nuevo tipo; `rev` +1; sincronizado. | manual |
| ED-09 | Editar parámetros de acción `obs` | 1. Editar botón obs, cambiar escena destino. 2. Guardar. | Actualizado, `rev` +1, sincronizado; el botón ejecuta la nueva escena. | auto |
| ED-10 | `upsertButton` con `id` inexistente | 1. Enviar upsert con `id` que no existe en la página/perfil. | Comportamiento upsert: como no hay match por `id`, **crea** el botón si la página existe y los datos son válidos; si la página no existe -> `invalid_edit`. | auto |
| ED-11 | Edición concurrente (dos móviles) | 1. Dos clientes editan botones distintos casi a la vez. | Ambas ediciones se aplican secuencialmente; `rev` se incrementa por cada una; ambos clientes reciben los `layout:sync` con el `rev` final coherente. | manual |

#### 3. Eliminar botón

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| ED-12 | Eliminar botón existente | 1. Editar botón -> "Eliminar botón". | `layout:deleteButton` con `id`; servidor elimina, `rev` +1, persiste, reenvía `sync`. El botón desaparece en todos los clientes. | manual |
| ED-13 | Eliminar botón inexistente | 1. Enviar `deleteButton` con `id` que no existe. | `error invalid_edit`; `rev` sin cambios; no se reenvía `sync`. | auto |
| ED-14 | Eliminar compacta los siguientes | 1. Eliminar un botón intermedio de una página con varios. | El array de botones se compacta: los posteriores avanzan un índice (no quedan "huecos" de posición, dado que el modelo es una lista ordenada, no una rejilla con celdas fijas). | manual |

#### 4. Reordenar (chevrons ‹ ›)

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| ED-15 | Mover botón una posición (‹ / ›) | 1. En modo edición, pulsar `›` (o `‹`) en un botón. | `layout:moveButton {id, toIndex = i±1}`; servidor reordena la lista, `rev` +1, persiste, reenvía `sync`. El botón intercambia su orden con el vecino en todos los clientes. | manual |
| ED-16 | Límites del reordenamiento | 1. Botón en el primer índice: `‹` deshabilitado. Botón en el último: `›` deshabilitado. | Los chevrons de borde están deshabilitados (`canMoveLeft = i>0`, `canMoveRight = i<n-1`), así que no se envía `moveButton` fuera de rango desde la UI. | manual |
| ED-17 | `moveButton` con índice fuera de rango (servidor) | 1. Enviar `moveButton` con `toIndex` arbitrario (negativo o > longitud). | El servidor **acota** el índice a `[0, longitud]` (`Math.max/Math.min`) y aplica el movimiento; `rev` +1. *(No produce `invalid_edit` por índice; solo falla con `invalid_edit` si el `buttonId` o la página no existen.)* | auto |
| ED-18 | Mover botón a otra página | 1. Mover botón a otra página (si la UI lo soporta). | **Estado actual:** la UI de deck solo reordena dentro de la página activa; mover entre páginas no está expuesto en el MVP. Si se enviara, el contrato es retirar de origen y colocar en destino con `rev` +1; destino inexistente -> `invalid_edit`. Marcar como funcionalidad futura si la UI no lo ofrece. | manual |

#### 5. Páginas (añadir / renombrar / eliminar)

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| ED-19 | Añadir página | 1. En modo edición, pulsar "+ Página". | `layout:addPage`; servidor crea página vacía, `rev` +1, persiste, reenvía `sync`. Nueva página seleccionable en todos los clientes. **Nota:** la UI envía `name: ""`, y el servidor **auto-rellena** con `Página N` (`name.trim() || "Página N"`); `addPage` **nunca** falla por nombre vacío (siempre retorna ok). | manual |
| ED-20 | Renombrar página | 1. Editar título de página -> "OBS". 2. Confirmar. | `layout:renamePage` (id, nuevo nombre); servidor actualiza, `rev` +1, sincronizado. Nombre actualizado. | manual |
| ED-21 | Renombrar con nombre vacío | 1. Enviar `renamePage` con nombre vacío/solo espacios. | `renamePage` con nombre vacío retorna `false` -> `error invalid_edit`; `rev` sin cambios. *(Esto aplica solo a **renombrar**; `addPage` con nombre vacío NO falla — ver ED-19.)* | auto |
| ED-22 | Eliminar página con botones | 1. Eliminar una página que contiene botones. 2. Confirmar. | `layout:deletePage`; servidor elimina la página y sus botones, `rev` +1, persiste, reenvía `sync`. Selección pasa a otra página válida. | manual |
| ED-23 | Eliminar última página restante | 1. Intentar eliminar cuando solo queda una página. | Bloqueado: el perfil debe conservar al menos una página (`pages.length <= 1` -> `false`) -> `error invalid_edit`; `rev` sin cambios. | auto |
| ED-24 | Eliminar página inexistente | 1. Enviar `deletePage` con id inexistente. | `error invalid_edit`; `rev` sin cambios. | auto |

#### 6. Vista previa estática del editor

> **Aclaración respecto al borrador.** No existe un panel de **previsualización en vivo con estado dinámico**. `edit/button.tsx` muestra solo una **vista previa estática** del botón (un tile que refleja **etiqueta, color e ícono** mientras se editan), sin binding a `state:update` y sin disparar la acción. El editor **no** recibe `state:update`, por lo que **no** puede previsualizar REC/LIVE/mute. Los casos siguientes se ajustan a esa realidad.

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| ED-25 | Vista previa estática refleja etiqueta/color/ícono | 1. En el editor, cambiar etiqueta, color e ícono y observar el tile de previsualización (cabecera del formulario). | El tile muestra en vivo el texto, el color (dot) y refleja la selección, **sin** disparar la acción ni enviar mensajes al servidor. | manual |
| ED-26 | Cancelar edición descarta cambios | 1. Modificar el formulario. 2. Pulsar "Cancelar" (router.back). | No se envía ningún `layout:*`; la cuadrícula y el `rev` permanecen sin cambios; la pantalla se cierra descartando lo editado. | manual |
| ED-27 | (No implementado) Previsualización de estado dinámico | — | **Funcionalidad futura.** La previsualización de estado en vivo (grabando/en vivo/mute según `state:update`) **no está implementada**: el editor es un formulario sin suscripción de estado. Mantener como pendiente; no testear contra el MVP. | n/a |

#### 7. Validación de formularios

> Validaciones locales verificadas en `edit/button.tsx` (`valid`): etiqueta no vacía; hotkey con ≥1 tecla (`parseKeys`); launch con destino no vacío; obs con destino no vacío **solo cuando** `needsObsTarget(op)` es true, es decir para `setScene` y `muteSource`. El botón "Guardar" queda deshabilitado si `valid` es false.

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| ED-28 | Etiqueta vacía | 1. Crear/editar botón dejando etiqueta vacía. | "Guardar" deshabilitado (validación local). Si el mensaje llegara al servidor con datos inválidos para la página -> `error invalid_edit`; `rev` sin cambios. | manual |
| ED-29 | Combo (hotkey) vacío | 1. Tipo=hotkey sin teclas asignadas. | "Guardar" deshabilitado (`parseKeys(keysText).length === 0`). | manual |
| ED-30 | OBS `setScene` sin escena | 1. Tipo=obs, op=`setScene`, sin nombre de escena. | "Guardar" deshabilitado (`needsObsTarget` exige destino). | manual |
| ED-31 | OBS `muteSource` sin fuente | 1. Tipo=obs, op=`muteSource`, sin nombre de fuente. | "Guardar" deshabilitado (`needsObsTarget` cubre `muteSource`, verificado). | manual |
| ED-32 | Launch sin destino | 1. Tipo=launch sin ruta/URL. | "Guardar" deshabilitado (destino requerido). | manual |
| ED-33 | Payload malformado (tipo desconocido en servidor) | 1. Enviar `upsertButton` con `type` no soportado (cliente manipulado). | El servidor no reconoce la acción; el caso recae en `invalid_edit` si la página/datos no permiten aplicarlo; `rev` sin cambios. | auto |
| ED-34 | Edición sin autenticar | 1. Cliente sin `authed` envía un `layout:*`. | Rechazado por validación de token (`error unauthorized` + cierre); no se procesa la edición; `rev` y perfil intactos. 0 ediciones por dispositivo no emparejado. | auto |

#### 8. Servidor: rev, sincronización e invalidación

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| ED-35 | `rev` se incrementa una vez por edición válida | 1. Aplicar N ediciones válidas. | `rev` aumenta exactamente +1 por cada edición aplicada (`commit()` hace `rev += 1`; monótono, sin saltos ni duplicados). | auto |
| ED-36 | `rev` no cambia en edición inválida | 1. Enviar una edición inválida. | Respuesta `error invalid_edit`; `rev` permanece igual; perfil intacto; sin `layout:sync`. | auto |
| ED-37 | `layout:sync` se reenvía a TODOS los clientes | 1. Dos+ móviles conectados y autenticados. 2. Uno realiza una edición válida. | Todos los clientes autenticados (incluido el emisor) reciben `layout:sync` (`broadcastLayout`) con el mismo `rev` y layout consistente. | manual |
| ED-38 | Cliente con `rev` desfasado se sincroniza | 1. Cliente reconecta tras perder eventos. 2. Servidor envía `layout:sync` tras `authed`. | El cliente adopta el `rev` y layout actuales del servidor (la PC es fuente de verdad), sin estados divergentes. | manual |
| ED-39 | Orden de aplicación coherente | 1. Ráfaga rápida de ediciones desde un cliente. | El servidor las aplica en orden de llegada; cada `layout:sync` refleja un estado acumulado consistente; `rev` final = inicial + nº ediciones válidas. | auto |

#### 9. Persistencia (sobrevive al reinicio del servidor)

> **Hallazgo de implementación (no atómica).** `profileStore.ts.save()` y `store.ts.save()` usan `writeFileSync(...)` **directo**, sin estrategia temp+rename. Por tanto la persistencia **no es atómica**: un corte justo durante la escritura podría dejar el archivo truncado/corrupto. Lo que **sí** existe es **recuperación**: `load()` cae al fallback en `catch` si el JSON es inválido o falta. ED-45 se reformula en consecuencia.

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| ED-40 | Crear botón persiste tras reinicio | 1. Crear botón (ED-01). 2. Cerrar y reabrir el servidor Electron. 3. Reconectar móvil. | `profile.json` contiene el botón; tras reinicio el `layout:sync` lo incluye con el mismo `rev` y la misma posición/parámetros. | manual |
| ED-41 | Eliminar botón persiste tras reinicio | 1. Eliminar botón. 2. Reiniciar servidor. 3. Reconectar. | El botón eliminado no reaparece; `profile.json` no lo contiene; `rev` consistente. | manual |
| ED-42 | Reordenar persiste tras reinicio | 1. Mover botón (‹ ›). 2. Reiniciar. 3. Reconectar. | El nuevo orden se conserva en `profile.json` y en el `layout:sync`. | manual |
| ED-43 | Páginas (add/rename/delete) persisten | 1. Añadir, renombrar y eliminar páginas. 2. Reiniciar. 3. Reconectar. | El conjunto de páginas y sus nombres reflejan el estado final guardado. | manual |
| ED-44 | `rev` persiste y no retrocede | 1. Aplicar varias ediciones (rev=K). 2. Reiniciar. | Tras reinicio el `rev` cargado = K (no se reinicia a 1). Nuevas ediciones continúan en K+1. | auto |
| ED-45 | Recuperación ante perfil corrupto/truncado (NO escritura atómica) | 1. Corromper/truncar `profile.json` (simulando un corte durante la escritura, dado que la escritura **no es atómica**). 2. Reiniciar servidor. | `load()` detecta el JSON inválido y **cae al fallback** (`DEFAULT_PROFILE`): el servidor arranca con un perfil válido (≥1 página), `rev` inicial coherente, sin crash. *(Pendiente: implementar temp+rename para garantizar atomicidad — bug abierto.)* | auto |
| ED-46 | Perfil ausente -> perfil por defecto | 1. Borrar `profile.json`. 2. Iniciar servidor. | El servidor usa `DEFAULT_PROFILE` (mín. una página), `rev` inicial coherente; no crashea; al primer cambio se vuelve a crear el archivo. | auto |
| ED-47 | Edición inválida no toca el archivo | 1. Enviar edición inválida. 2. Inspeccionar `profile.json` y su timestamp. | El archivo no se reescribe (sin `commit()`/`save()`); sin cambios de contenido ni de `rev`. | auto |
| ED-48 | Persistencia tras edición concurrente | 1. Dos clientes aplican ediciones válidas. 2. Reiniciar. | `profile.json` contiene ambas ediciones; `rev` = suma coherente; sin pérdidas por condición de carrera. | manual |

Notas de cobertura: ED-01..ED-04 cubren la creación por cada tipo de acción (hotkey/launch/obs/media). Los casos marcados `auto` son candidatos a las suites headless existentes (`profileStore.test.cjs`, `layout.test.cjs`, `state.test.cjs`, `dispatcher.test.cjs`); los `manual` requieren la UI del móvil y/o reinicio real del proceso Electron.

---

### 4.4 Robustez, Seguridad y Rendimiento/Latencia (RB)

> Convenciones usadas (verificadas en el código del proyecto):
> - **Chip de latencia** (`deck.tsx` + `classifyLatency`): umbrales reales `Excelente <60 ms` (verde), `Aceptable 60–150 ms` (ámbar), `Lenta >150 ms` (rojo), `Sin conexión` (`latencyMs = null`). El cálculo es `latencyMs = max(0, Date.now() - pong.ts)` (RTT ping→pong; el `ts` lo pone el móvil y el servidor lo refleja, así que no hay sesgo de reloj; ping cada 5 s).
> - **Banner de conexión** (`deck.tsx`): mientras `status ∈ {connecting, reconnecting}` muestra "Reconectando con la PC…" (sin botón); mientras `status ∈ {disconnected, error, idle}` muestra "Sin conexión con la PC." + botón **"Reconectar"**.
> - **Reconexión** (`WifiTransport`): backoff exponencial `base 500 ms`, `máx 10 000 ms`, `delay = min(500·2^intentos, 10000)`; al reabrir socket re-envía hello + auth automáticamente (`sendHandshake` en `onStatus === "connected"`).
> - **Errores del servidor** (`server.ts`): `pair` inválido → `error pairing_failed` + cierre; `auth` con token inválido/revocado o mensaje sin auth → `error unauthorized` + cierre; revocar/olvidar → `disconnectDevice` cierra el socket del dispositivo.
> - **Timeout de handshake**: **8000 ms hardcodeado** en `connection/store.ts` (`waitForHandshake`). El token `thresholds.handshakeTimeoutMs = 5000` existe pero **no se usa** (valor muerto/contradictorio; ver hueco al final de la sección).
> - **Pruebas auto**: arnés headless Node sobre `StreamDeckServer` con cliente `ws` real (`apps/desktop/test/*.test.cjs`), se ejecuta con `npm --workspace @streamdesck/desktop run test`.

#### 1. Corte y recuperación de WiFi

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| RB-01 | Corte breve de WiFi del teléfono y reconexión automática | 1. Móvil emparejado y `Conectado` (chip con latencia). 2. Activar modo avión / apagar WiFi del teléfono ~10 s. 3. Reactivar WiFi (misma LAN). | Al cortar: chip pasa a "Sin conexión", botones del deck se deshabilitan (`disabled`, opacidad 0.5), aparece banner. La app NO crashea. Al volver el WiFi: el transporte reconecta solo con backoff, re-envía hello+auth, recibe `authed` + `layout:sync`, chip vuelve a mostrar latencia y los botones se reactivan. No se requiere acción manual. | manual |
| RB-02 | Corte prolongado de WiFi (backoff exponencial) | 1. Emparejado. 2. Cortar WiFi 60+ s. 3. Restaurar. | Estado del transporte oscila `reconnecting` con reintentos espaciados (500 ms → 1 s → 2 s → … hasta tope 10 s). Banner muestra "Reconectando con la PC…". Al volver la red reconecta y re-autentica sin reabrir la app ni re-emparejar. Sin fugas de timers ni reintentos en ráfaga. | manual |
| RB-03 | Cambio de red WiFi (AP distinto / roaming a otra subred) | 1. Emparejado en red A. 2. Conmutar el teléfono a red B que no alcanza la PC. 3. Volver a red A. | En red B: queda en "Sin conexión"/"Reconectando…", no ejecuta acciones, no crashea. En red A: reconecta y re-autentica automáticamente. | manual |
| RB-04 | Toque de botón durante el corte (sin conexión) | 1. Emparejado. 2. Cortar WiFi. 3. Tocar varios botones del deck. | `pressButton` captura el error de envío silenciosamente (transporte no conectado lanza, se traga en try/catch). No se ejecuta ninguna acción en la PC, no aparece crash ni excepción. Botones deshabilitados visualmente. | manual |
| RB-05 | (auto) Reconexión + re-auth tras caída del socket | Con arnés headless: cliente `ws` emparejado; cerrar el socket desde el servidor; el cliente reconecta y envía hello+auth con el token de sesión guardado. | El servidor responde `authed` y reenvía `layout:sync`; `connectedCount` vuelve a 1; no se ejecuta ninguna acción mientras `authed=false`. | auto |

#### 2. Pérdida del servidor (PC/Electron caído)

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| RB-06 | Cierre del servidor Electron con el móvil conectado | 1. Emparejado y conectado. 2. Cerrar la app de escritorio (o detener `StreamDeckServer`). | Socket cierra. Como no es cierre manual, el móvil entra en `reconnecting` y muestra banner "Reconectando con la PC…". La app no crashea. Botones deshabilitados. | manual |
| RB-07 | Banner "Sin conexión" + botón Reconectar tras agotar/cesar reintentos | 1. Servidor caído. 2. Esperar a que el estado quede `disconnected`/`error` (p. ej. cerrar app de PC definitivamente). | Banner muestra "Sin conexión con la PC." con botón **"Reconectar"** visible. Chip de cabecera muestra "Sin conexión". | manual |
| RB-08 | Reconectar manual cuando el servidor vuelve | 1. Estado "Sin conexión con la PC." (RB-07). 2. Volver a abrir la app de escritorio. 3. Pulsar **"Reconectar"**. | `reconnect()` reusa las credenciales guardadas, ejecuta hello+auth, recibe `authed`+`layout:sync`. Banner desaparece, chip vuelve a latencia, botones reactivados. | manual |
| RB-09 | Recuperación automática si el servidor vuelve durante el backoff | 1. Conectado. 2. Reiniciar la app de escritorio (caída + reinicio en <20 s). | El móvil reconecta solo en el siguiente reintento de backoff sin pulsar nada; re-autentica y sincroniza layout (`rev` actualizado si cambió). | manual |
| RB-10 | Timeout de handshake si el servidor acepta socket pero no responde | 1. Servidor que abre socket pero no emite `paired`/`authed`. 2. Intentar conectar/reconectar. | A los **8 s** (valor hardcodeado en `waitForHandshake`) se rechaza con "Tiempo de espera agotado. Revisa la red y el firewall."; el estado pasa a error y se muestra el banner con Reconectar. Sin crash. | manual |

#### 3. Seguridad: rechazo de clientes (token ausente / inválido / revocado)

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| RB-11 | (auto) Mensaje de acción sin autenticar | Cliente `ws` envía `button:press` (o cualquier edit) sin haber pasado por `pair`/`auth`. | Servidor responde `error unauthorized` ("No autenticado.") y cierra el socket. La acción NO se ejecuta (ejecutor falso no se invoca). | auto |
| RB-12 | (auto) `auth` con token de sesión inválido | Cliente envía hello + `auth` con `sessionToken` falso/vacío. | Servidor responde `error unauthorized` ("Token de sesión inválido. Vuelve a emparejar.") y cierra el socket. `connectedCount` permanece en 0. | auto |
| RB-13 | (auto) `pair` con token de emparejamiento inválido o vencido | Cliente envía hello + `pair` con `pairingToken` incorrecto (o tras `regeneratePairingToken`/reinicio). | Servidor responde `error pairing_failed` ("Token de emparejamiento inválido o vencido.") y cierra el socket. No se crea sesión. | auto |
| RB-14 | (auto) Token revocado tras "Olvidar dispositivo" | 1. Emparejar dispositivo A (obtiene `sessionToken`). 2. `store.removeDevice(A)` + `server.disconnectDevice(A)`. 3. A intenta reconectar con el token guardado. | (a) El socket vivo de A se cierra al revocar. (b) El re-`auth` con el token revocado recibe `error unauthorized` y cierre. A no puede ejecutar ninguna acción. | auto |
| RB-15 | (manual) "Salir/Olvidar" desde el móvil revoca y limpia | 1. Emparejado. 2. Pulsar "Salir" (forget). | El móvil desconecta el transporte, borra la sesión de `expo-secure-store` (`clearSession`) y navega a `/pair`. Reabrir la app NO auto-conecta (sin sesión guardada). | manual |
| RB-16 | (auto) Protocolo incompatible en hello | Cliente envía `hello` con `protocol` distinto de `PROTOCOL_VERSION`. | Servidor responde `error bad_protocol` y cierra el socket; no avanza el handshake. | auto |
| RB-17 | (auto) Payload no decodificable | Cliente envía texto no-JSON o JSON que `decode` no puede parsear. | Servidor ignora el payload (`catch { return; }`: no responde, no crashea, socket sigue vivo); el transporte del móvil también descarta `decode` fallido. | auto |
| RB-17b | (auto) Mensaje con `t` desconocido (autenticado) | Cliente **ya autenticado** envía un JSON válido con un discriminador `t` no soportado por el servidor. | Cae en el `default` interno del switch y se **ignora silenciosamente** (sin respuesta, socket vivo). *(Distinto de RB-11: sin autenticar, cualquier `t` no-handshake produce `unauthorized` + cierre.)* | auto |
| RB-18 | (auto) Métrica PRD "0 acciones de dispositivo no emparejado" — combinada | Repetir RB-11..RB-14, RB-16 verificando que el ejecutor de acciones (mock) **nunca** se invoca en ninguno de esos flujos. | Conteo de invocaciones del ejecutor = 0 para todos los clientes no autenticados/revocados. | auto |

#### 4. Múltiples dispositivos simultáneos

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| RB-19 | (auto) Dos dispositivos emparejados a la vez | Emparejar A y B contra el mismo servidor; ambos autenticados. | `connectedCount === 2`; cada uno tiene su propio `sessionToken`; ambos reciben `layout:sync`. | auto |
| RB-20 | (auto) Broadcast de estado a todos los autenticados | Con A y B conectados, disparar `broadcastState([...])` (ej. OBS empieza a grabar). | A y B reciben el mismo `state:update`; clientes no autenticados no lo reciben. | auto |
| RB-21 | (auto) Edición en un dispositivo se propaga al otro | A envía `layout:upsertButton` válido. | El servidor aplica, persiste (`rev` incrementado) y reenvía `layout:sync` a A y B; el `rev` de B avanza y el botón aparece en ambos. | auto |
| RB-22 | (auto) Revocar A no afecta a B | Con A y B conectados, `disconnectDevice(A)`. | Solo el socket de A se cierra; B sigue `authed`, `connectedCount === 1`, B sigue recibiendo `state:update`. | auto |
| RB-23 | (manual) Dos teléfonos tocan botones concurrentemente | A y B emparejados; ambos pulsan botones casi a la vez (incluido el mismo botón). | Cada `button:press` recibe su `action:result {ok}` en su propio socket; no hay cruces de respuestas entre dispositivos; ambas acciones se ejecutan en la PC sin bloqueo. | manual |
| RB-24 | (manual) Latencia bajo carga multidispositivo | 3 dispositivos emparejados pulsando botones simultáneamente durante 30 s; registrar las lecturas del chip de cada uno. | **Criterio cuantificado:** en cada dispositivo, **≥ 90 % de las lecturas del chip ≤ 150 ms** (Excelente/Aceptable) y ninguna racha sostenida en "Lenta"; la PC no degrada ni descarta acciones. | manual |

#### 5. Rendimiento / Latencia (toque → acción < 150 ms en LAN — objetivo O1)

> **Definiciones de medición**
> - **RTT de heartbeat (chip):** `latencyMs = max(0, Date.now() - pong.ts)`, mostrado en el chip de cabecera. Es el round-trip ping→pong; el `ts` lo origina y consume el **mismo** reloj del móvil (el server solo lo refleja), así que mide RTT real **sin sesgo de reloj**. Sirve como proxy continuo de salud de red. Clasificación: `<60` Excelente, `60–150` Aceptable, `>150` Lenta.
> - **Latencia toque→acción (extremo a extremo):** desde que se suelta el botón (`button:press.ts = Date.now()`) hasta recibir `action:result {ok}`. Es la métrica primaria del objetivo O1 (umbral <150 ms en LAN).
> - **Limitación de instrumentación (importante).** Hoy el servidor **no ecoa `ts` en `action:result`** (verificado en `server.ts`), y el cliente **no guarda** el `ts` del press para restarlo. Por tanto, medir toque→acción **en el dispositivo real** requiere **código nuevo** (instrumentar `handleMessage` para correlacionar el press con su `action:result`) **o** que el servidor devuelva el `ts` en `action:result`. Mientras eso no exista, el método reproducible y fiel es **RB-26b con un cliente `ws` de prueba** (no en el dispositivo). RB-26 (dispositivo real) queda condicionado a esa instrumentación.

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| RB-25 | Lectura del chip de latencia en LAN | 1. Móvil y PC en la misma LAN WiFi. 2. Emparejar y registrar las lecturas del chip durante 30 s. | **Criterio cuantificado de estabilidad:** **p95 de las lecturas ≤ 60 ms** y **ninguna lectura > 150 ms** sostenida. En LAN típica el chip cae en "Excelente" o "Aceptable"; nunca debería fijarse en "Lenta". | manual |
| RB-26 | Método dispositivo real: 20 toques cronometrados (toque→action:result) | 1. Emparejado en LAN. 2. Tocar el mismo botón 20 veces con ~1 s de separación. 3. Para cada toque registrar `Δ = t(action:result) − button:press.ts`. **Requiere instrumentación nueva**: guardar el `ts` del press en el cliente y/o que el server ecoe `ts` en `action:result` (ver limitación arriba). 4. Calcular media, p50 y p95. | **p95 ≤ 150 ms** y **≥ 95 % de los 20 toques < 150 ms** (≥19/20). Ningún toque queda sin `action:result`. Media esperada en LAN: bastante por debajo de 60 ms. | manual (condicionado a instrumentación) |
| RB-26b | Método reproducible sin instrumentar el móvil: 20 toques con cliente `ws` de prueba | 1. Cliente `ws` de prueba emparejado en LAN real contra el servidor. 2. Enviar `button:press {buttonId, ts}` 20 veces (~1 s). 3. Cronometrar `Δ = recepción(action:result) − ts` en el propio cliente (que controla ambos extremos del reloj). 4. Calcular media/p50/p95. | Mismos umbrales que RB-26 (p95 ≤ 150 ms; ≥19/20 < 150 ms). Es el método **primario reproducible** de O1 mientras el dispositivo no esté instrumentado. | manual |
| RB-27 | (auto) Medición de RTT/round-trip en arnés headless | Cliente `ws` envía `ping {ts}` y mide `Date.now()-ts` al recibir `pong`; repetir 20 veces contra `StreamDeckServer` local. | El servidor devuelve `pong` con el mismo `ts`; RTT loopback ~0–5 ms; valida que la fórmula del chip es correcta y que `pong` preserva `ts`. (Regresión del cálculo de latencia, sin red real.) | auto |
| RB-28 | (auto) Round-trip toque→resultado en headless | Cliente `ws` emparejado envía `button:press {buttonId, ts}` 20 veces; cronometrar hasta `action:result {ok:true}`. | 20/20 reciben `ok:true`; tiempo loopback muy por debajo de 150 ms; mide overhead del servidor aislado de la red. | auto |
| RB-29 | Latencia con la PC bajo carga | 1. Emparejado. 2. Generar carga en la PC (CPU alta / OBS grabando + streaming). 3. Repetir el protocolo de RB-26b. | p95 toque→acción se mantiene < 150 ms; si supera, el chip lo refleja como "Lenta" (rojo) — indicando regresión a investigar (no debe ocurrir en LAN sana). | manual |
| RB-30 | Latencia tras reconexión | 1. Provocar corte+reconexión (RB-01). 2. Tras volver a "Conectado", repetir RB-26b. | La latencia vuelve a "Excelente"/"Aceptable" tras reconectar; el primer `pong` post-reconexión reinicia el chip con un valor válido (no queda "Sin conexión"). | manual |

#### Notas de ejecución y trazabilidad (rutas absolutas)

- Lógica de reconexión/backoff y estados: `D:\Dev\StreamDesck\packages\transport\src\index.ts` (`WifiTransport`, `scheduleReconnect`, `setStatus`).
- Re-auth automática y heartbeat (ping cada 5 s, cálculo de `latencyMs`), **timeout de handshake 8000 ms hardcodeado**: `D:\Dev\StreamDesck\apps\mobile\src\connection\store.ts` (`sendHandshake`, `startHeartbeat`, `waitForHandshake`, caso `pong`).
- Chip de latencia y banner de reconexión/Reconectar: `D:\Dev\StreamDesck\apps\mobile\app\deck.tsx`; umbrales y etiquetas: `D:\Dev\StreamDesck\apps\mobile\src\theme\tokens.ts` (`classifyLatency`, `thresholds.latency = { goodMaxMs: 60, okMaxMs: 150 }`).
- Handshake, códigos de error (`unauthorized`/`pairing_failed`/`bad_protocol`), `connectedCount`, `disconnectDevice`, `broadcast`/`broadcastState`, `pong`, `action:result` (no ecoa `ts`; rama "Botón desconocido"): `D:\Dev\StreamDesck\apps\desktop\src\server.ts`.
- Revocación de token y persistencia de sesiones (sin TTL del `sessionToken`): `D:\Dev\StreamDesck\apps\desktop\src\store.ts` (`removeDevice`, `verifySession`, `verifyPairing`, `regeneratePairingToken`).
- Arnés de pruebas auto (cliente `ws` real, patrón `client()/waitFor`): `D:\Dev\StreamDesck\apps\desktop\test\protocol.test.cjs`, `keymap.test.cjs`, `state.test.cjs`, `dispatcher.test.cjs`, `launch.test.cjs`, `profileStore.test.cjs`, `server.test.cjs`, `layout.test.cjs` (+ helper `helpers\wsClient.cjs`). Ejecutar con `npm --workspace @streamdesck/desktop run test`. Los casos marcados **auto** (RB-05, RB-11–14, RB-16–22, RB-27, RB-28) que no estén ya cubiertos deberían añadirse a estos archivos `.test.cjs`.

> **Huecos/bugs de consistencia a reconciliar en código (no bloquean el diseño del plan, sí su ejecución fiel):**
> 1. `thresholds.handshakeTimeoutMs = 5000` no se usa (el efectivo es 8000 ms hardcodeado) → unificar.
> 2. `thresholds.actionTimeoutMs = 10000` no se usa: **no hay timeout de acción** en el móvil (ver AC-33). Un `button:press` sin `action:result` deja el botón sin feedback.
> 3. `action:result` no ecoa `ts` → impide medir toque→acción en el dispositivo real sin instrumentar (ver RB-26 vs RB-26b).
> 4. Persistencia no atómica (`writeFileSync` directo en `profileStore.ts`/`store.ts`) → riesgo de truncado en corte (ver ED-45).
> 5. `pair/manual.tsx` no valida formato de IP (ver EM-08).

---

## 5. Guión E2E manual en dispositivo real (Android + iOS)

Validación del flujo completo (emparejamiento → acciones → edición → resiliencia de red → olvido) en celulares y tablets reales, cubriendo Android e iOS.

### 5.1 Requisitos previos

| # | Requisito | Detalle / verificación |
|---|-----------|------------------------|
| P1 | PC con servidor Electron abierto | App de escritorio en ejecución; bandeja (tray) visible con estado "Esperando conexiones". |
| P2 | PC y celular en la MISMA red WiFi/LAN | Sin aislamiento de cliente (AP isolation) en el router; idealmente misma subred (p. ej. 192.168.1.x). |
| P3 | Firewall de Windows | Permitir la app/puerto del WebSocket en redes privadas. Si falla la conexión, primera sospecha. |
| P4 | QR de emparejamiento visible | La PC muestra QR con token de emparejamiento e IP:puerto. (El token se regenera al reiniciar el servidor.) |
| P5 | OBS (opcional) | OBS abierto con obs-websocket habilitado; al menos 2 escenas y una fuente de audio para probar mute. |
| P6 | App instalada en el celular | Expo Go (para QR/manual) o **dev build** (obligatorio para descubrimiento mDNS). Ver matriz de capacidades. |
| P7 | iOS: permiso de Red Local | iOS pedirá "Red local" en el primer intento de conexión LAN/mDNS. Tenerlo presente (ver paso A3). |
| P7b | Android: permiso de red cercana (dev build) | En Android 13+, el descubrimiento mDNS/zeroconf en dev build puede pedir `NEARBY_WIFI_DEVICES` (o ubicación en versiones anteriores). Tenerlo presente (ver A3b). |
| P8 | Hora/idioma | Dispositivo con hora correcta (tokens/handshake) e idioma indistinto. |
| P9 | Datos móviles | Recomendado desactivar datos móviles en el celular para forzar tráfico por WiFi durante la prueba. |

### Matriz de capacidades por modo de instalación

| Capacidad | Expo Go | Dev build |
|-----------|---------|-----------|
| Emparejar por QR (expo-camera) | Sí | Sí |
| Conexión manual IP:puerto + token | Sí | Sí |
| Descubrimiento mDNS | No | Sí |
| Permiso de Red Local en iOS | Aplica | Aplica |
| Permiso de red cercana en Android para zeroconf | No aplica | Aplica (Android 13+) |

### 5.2 Pasos numerados

> Notación de "Tipo": **manual** = requiere interacción física/observación en el dispositivo; **auto** = existe cobertura headless equivalente en `npm --workspace @streamdesck/desktop run test` que respalda el caso (se ejecuta aparte, no en el dispositivo).

#### Bloque A — Instalación y apertura

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| A1 | Abrir la app | 1. Instalar/abrir Expo Go (o dev build). 2. Cargar el proyecto StreamDesck. 3. Esperar a la pantalla inicial. | La app abre sin crash; muestra pantalla de conexión/emparejamiento (QR / manual / dispositivos descubiertos). | manual |
| A2 | Permiso de cámara | 1. Tocar "Emparejar por QR". 2. Aceptar el permiso de cámara cuando lo pida. | Se concede cámara; se muestra la vista del escáner. | manual |
| A3 | iOS — Permiso de Red Local | 1. En iOS, al primer intento de conexión/descubrimiento, aparece el diálogo "'StreamDesck' desea buscar dispositivos en tu red local". 2. Tocar "Permitir". | Permiso concedido; la app puede abrir el WebSocket LAN y/o ver dispositivos por mDNS. Si se deniega, la conexión LAN falla (ver A4). | manual |
| A3b | Android — Permiso de red cercana (dev build) | 1. En Android 13+ con dev build, al primer descubrimiento mDNS aparece el diálogo de `NEARBY_WIFI_DEVICES` (o ubicación). 2. Permitir. | Concedido: el descubrimiento puede listar la PC por mDNS. (En Expo Go no aplica: sin mDNS.) | manual |
| A4 | iOS — Red Local denegada (negativo) | 1. Denegar el permiso de Red Local. 2. Intentar emparejar/conectar. | La app muestra error/aviso de que no puede acceder a la red local e indica cómo habilitarlo en Ajustes > StreamDesck. No crashea. | manual |
| A4b | Android — red cercana denegada (negativo, dev build) | 1. Denegar `NEARBY_WIFI_DEVICES`/ubicación. 2. Intentar descubrir por mDNS. | El descubrimiento queda vacío con aviso; la app ofrece QR/manual como alternativa; no crashea. | manual |

#### Bloque B — Emparejamiento

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| B1 | Emparejar por QR (camino feliz) | 1. Apuntar la cámara al QR de la PC. 2. Esperar el handshake. | Secuencia hello → pair(token QR) → paired. El servidor entrega token de sesión; la app guarda el token en expo-secure-store. La PC pasa a "Conectado"; el dispositivo aparece en la lista de la bandeja. | auto |
| B2 | Sync de layout tras autenticar | 1. Tras B1, observar la grilla de botones. | Llega `layout:sync` con `rev`; se renderiza el deck (páginas y botones) idéntico al de la PC. | auto |
| B3 | Chip de latencia (heartbeat) | 1. Observar el chip de latencia tras conectar. | Heartbeat ping/pong activo; el chip muestra ms. Excelente <60, Aceptable 60–150, Lenta >150. En LAN debería ser bueno/aceptable. | manual |
| B4 | Conexión manual IP:puerto + token | 1. Elegir "Conexión manual". 2. Introducir IP:puerto y token mostrados en la PC. 3. Conectar. | Mismo resultado que B1 (paired/authed). Útil si el QR/mDNS no está disponible. | auto |
| B5 | Descubrimiento mDNS (solo dev build) | 1. En dev build, abrir la pantalla de descubrimiento. 2. Esperar a que aparezca la PC. 3. Tocarla para emparejar. | La PC aparece automáticamente por mDNS; al seleccionarla inicia el handshake. (En Expo Go NO aparece: comportamiento esperado.) | manual |
| B6 | Reapertura con token guardado (auth) | 1. Cerrar y reabrir la app ya emparejada. | Secuencia auth(token guardado) → authed sin re-escanear QR. Se re-sincroniza el layout. | auto |
| B7 | Token inválido (negativo) | 1. En conexión manual, introducir un token erróneo. | El servidor rechaza el handshake (`pairing_failed`/`unauthorized`); la app muestra error de emparejamiento; NO se concede sesión. | auto |

#### Bloque C — Acciones (tocar botones de cada tipo)

Probar un botón por cada tipo de acción y confirmar `action:result {ok}` y, donde aplique, `state:update` reflejado en el botón.

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| C1 | Acción hotkey | 1. Tener una ventana de texto enfocada en la PC (p. ej. Bloc de notas). 2. Tocar un botón hotkey (p. ej. Ctrl+S o un combo conocido). | nut.js ejecuta el combo en la PC; efecto visible (se guarda / se dispara el atajo). El botón confirma `ok`. Latencia toque→acción <150 ms. | auto |
| C2 | Acción launch (app/archivo/URL) | 1. Tocar un botón launch (p. ej. abrir Calculadora o una URL). | La PC abre la app/archivo/URL indicada. Resultado `ok`. | auto |
| C3 | OBS — cambiar escena | 1. Con OBS abierto, tocar un botón de escena. | OBS conmuta a la escena; `state:update` marca la escena activa en el botón. | auto |
| C4 | OBS — iniciar/detener grabación | 1. Tocar "Grabar". 2. Tocar de nuevo para detener. | OBS comienza/detiene grabación; el botón refleja estado "grabando" (on/off) vía `state:update`. | auto |
| C5 | OBS — iniciar/detener stream | 1. Tocar "Transmitir". 2. Tocar de nuevo. | OBS inicia/detiene stream; botón refleja "en vivo" on/off. | auto |
| C6 | OBS — mute/unmute | 1. Tocar "Silenciar" de una fuente de audio. | OBS silencia/activa la fuente; botón refleja "mute" on/off. | auto |
| C7 | Acción media/volumen | 1. Reproducir audio/video en la PC. 2. Tocar play/pause, subir/bajar volumen. | El SO responde (multimedia/volumen). Resultado `ok`. | auto |
| C8 | Cambio de página | 1. Si el deck tiene varias páginas, tocar otra pestaña de página. | Se muestran los botones de la otra página; las acciones siguen funcionando. | manual |
| C9 | Acción que falla (negativo) | 1. Forzar fallo (p. ej. tocar acción OBS con OBS cerrado, o launch a ruta inexistente). | El servidor responde `action:result {ok:false, error}`; la app muestra el error (toast) sin crashear; no queda estado inconsistente. | auto |
| C10 | Fiabilidad de toques (métrica PRD) | 1. Tocar 20 veces botones variados. | ≥95% ejecutan la acción correcta sin reintento (≥19/20 reciben `action:result {ok:true}`); latencia <150 ms en el chip la mayoría de las veces. **Criterio de "fallo" para el conteo:** un toque que **no** produce `action:result {ok:true}` (timeout observado, `ok:false` no esperado, o sin respuesta) cuenta como fallo; registrar cada fallo con su ID de caso. | manual |

#### Bloque D — Edición del deck (la PC es la fuente de verdad)

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| D1 | Entrar a modo edición | 1. Pulsar "Editar" en la app. | Se habilita la UI de edición (celda "+" para añadir, chevrons ‹ › para reordenar, "+ Página"). | manual |
| D2 | Crear botón (upsert) | 1. Tocar "+" y crear un botón con tipo de acción y etiqueta. 2. Guardar. | `layout:upsertButton`; la PC persiste a `profile.json` y sube `rev`; el botón aparece en el dispositivo. | auto |
| D3 | Editar botón existente | 1. Tocar un botón en edición; cambiar etiqueta/acción. 2. Guardar. | `layout:upsertButton` actualiza; nuevo `rev`; cambio reflejado. | auto |
| D4 | Reordenar botón (chevrons ‹ ›) | 1. Pulsar `‹`/`›` en un botón para moverlo ±1 posición. | `layout:moveButton {toIndex = i±1}`; nuevo orden persistido; `rev` sube. *(No hay drag-and-drop en el MVP.)* | auto |
| D5 | Borrar botón | 1. Editar botón -> "Eliminar botón". | `layout:deleteButton`; desaparece; `rev` sube. | auto |
| D6 | Agregar página | 1. Pulsar "+ Página". | `layout:addPage` (nombre vacío -> auto "Página N"); nueva página disponible; `rev` sube. | auto |
| D7 | Renombrar página | 1. Cambiar el nombre de una página. | `layout:renamePage`; nombre actualizado; `rev` sube. (Nombre vacío en rename -> `invalid_edit`.) | auto |
| D8 | Borrar página | 1. Eliminar una página (con ≥2 páginas). | `layout:deletePage`; página eliminada; `rev` sube. | auto |
| D9 | Edición inválida (negativo) | 1. Intentar una edición inválida (p. ej. borrar la única página, o `moveButton`/`deleteButton` con `id` inexistente). | El servidor responde `error invalid_edit`; la app no aplica el cambio; el layout queda coherente con la PC. | auto |
| D10 | Persistencia tras reinicio | 1. Tras editar, cerrar y reabrir el servidor de la PC. | El deck conserva los cambios (cargados de `profile.json` con el `rev` correcto); el dispositivo re-sincroniza. | manual |

#### Bloque E — Corte de WiFi / resiliencia

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| E1 | Pérdida breve de red | 1. Con sesión activa, activar modo avión 3–5 s y desactivar. | La app detecta la caída; intenta reconexión automática con backoff + re-auth; al volver la WiFi, reconecta y re-sincroniza el layout sin re-escanear QR. | manual |
| E2 | Pérdida prolongada | 1. Apagar WiFi 30–60 s. | La app sigue intentando con backoff (tope 10 s); muestra estado "Reconectando…"/"Sin conexión". Al restaurar, reconecta. | manual |
| E3 | Banner "Reconectar" manual | 1. Cuando el estado sea `disconnected`/`error`, tocar el botón "Reconectar" del banner. | Fuerza un intento manual; reconecta y re-autentica con el token guardado. | manual |
| E4 | Toques durante desconexión (negativo) | 1. Sin red, tocar botones. | Botones deshabilitados; `pressButton` traga el error (no encola de forma inconsistente); al reconectar el estado es coherente. La PC NO ejecuta acciones huérfanas. | manual |
| E5 | Servidor caído | 1. Cerrar el servidor de la PC con sesión activa. 2. Reabrirlo. | La app detecta caída y reintenta; al reabrir el servidor, re-autentica con token guardado y re-sincroniza. | manual |
| E6 | Latencia bajo carga | 1. Con varias acciones seguidas, observar el chip. | Latencia se mantiene mayormente <150 ms; degradaciones puntuales son aceptables si vuelve a verde/ámbar. | manual |

#### Bloque F — Olvidar dispositivo / seguridad

| ID | Caso | Pasos | Resultado esperado | Tipo |
|----|------|-------|--------------------|------|
| F1 | Olvidar desde la bandeja (PC) | 1. En la bandeja de la PC, seleccionar el dispositivo y "Olvidar". | El servidor revoca el token (`removeDevice`) y cierra esa conexión (`disconnectDevice`); el dispositivo desaparece de la lista. | auto |
| F2 | Efecto en el dispositivo olvidado | 1. Tras F1, intentar tocar un botón desde el celular. | La sesión está cerrada; las acciones son rechazadas/ya no llegan; la app vuelve a estado no autenticado y pide re-emparejar. | auto |
| F3 | Re-auth con token revocado (negativo) | 1. Reabrir la app olvidada (que aún tiene el token guardado). | El servidor rechaza el token revocado (`unauthorized`); no se concede sesión; la app guía a re-emparejar por QR. | auto |
| F4 | 0 acciones por dispositivo no emparejado (métrica PRD) | 1. Con un dispositivo sin emparejar (o tras olvido), intentar enviar acciones (incluido caso manual con IP correcta pero sin token válido). | El servidor NO ejecuta ninguna acción; valida el token en cada mensaje. Cumple "0 acciones por dispositivo no emparejado". | auto |
| F5 | Re-emparejar tras olvido | 1. Volver a escanear el QR (token de emparejamiento vigente). | Emparejamiento exitoso; nuevo token de sesión; deck re-sincronizado. | manual |

> Orden recomendado por dispositivo: A → B → C → D → E → F. Ejecutar F al final porque revoca el token y obliga a re-emparejar.

### 5.3 Matriz de dispositivos a cubrir

Marcar cada casilla: P = Pasa, F = Falla (abrir bug), N/A = no aplica. Repetir bloques A–F por dispositivo. Para iOS, registrar también el resultado del permiso de Red Local (A3/A4). Para Android en dev build, registrar el permiso de red cercana (A3b/A4b). Para mDNS (B5), usar **dev build**.

| Bloque / Caso | Android teléfono | Android tablet | iPhone | iPad |
|---------------|:----------------:|:--------------:|:------:|:----:|
| A1 Abrir app | ☐ | ☐ | ☐ | ☐ |
| A2 Permiso cámara | ☐ | ☐ | ☐ | ☐ |
| A3 iOS Red Local (permitir) | N/A | N/A | ☐ | ☐ |
| A3b Android red cercana (permitir, dev build) | ☐ | ☐ | N/A | N/A |
| A4 iOS Red Local (denegar) | N/A | N/A | ☐ | ☐ |
| A4b Android red cercana (denegar, dev build) | ☐ | ☐ | N/A | N/A |
| B1 QR camino feliz | ☐ | ☐ | ☐ | ☐ |
| B2 Sync layout | ☐ | ☐ | ☐ | ☐ |
| B3 Chip de latencia | ☐ | ☐ | ☐ | ☐ |
| B4 Conexión manual | ☐ | ☐ | ☐ | ☐ |
| B5 mDNS (dev build) | ☐ | ☐ | ☐ | ☐ |
| B6 Re-auth token guardado | ☐ | ☐ | ☐ | ☐ |
| B7 Token inválido | ☐ | ☐ | ☐ | ☐ |
| C1 Hotkey | ☐ | ☐ | ☐ | ☐ |
| C2 Launch | ☐ | ☐ | ☐ | ☐ |
| C3 OBS escena | ☐ | ☐ | ☐ | ☐ |
| C4 OBS grabar | ☐ | ☐ | ☐ | ☐ |
| C5 OBS stream | ☐ | ☐ | ☐ | ☐ |
| C6 OBS mute | ☐ | ☐ | ☐ | ☐ |
| C7 Media/volumen | ☐ | ☐ | ☐ | ☐ |
| C8 Cambio de página | ☐ | ☐ | ☐ | ☐ |
| C9 Acción que falla | ☐ | ☐ | ☐ | ☐ |
| C10 Fiabilidad 20 toques | ☐ | ☐ | ☐ | ☐ |
| D1 Modo edición | ☐ | ☐ | ☐ | ☐ |
| D2 Crear botón | ☐ | ☐ | ☐ | ☐ |
| D3 Editar botón | ☐ | ☐ | ☐ | ☐ |
| D4 Reordenar (chevrons) | ☐ | ☐ | ☐ | ☐ |
| D5 Borrar botón | ☐ | ☐ | ☐ | ☐ |
| D6 Agregar página | ☐ | ☐ | ☐ | ☐ |
| D7 Renombrar página | ☐ | ☐ | ☐ | ☐ |
| D8 Borrar página | ☐ | ☐ | ☐ | ☐ |
| D9 Edición inválida | ☐ | ☐ | ☐ | ☐ |
| D10 Persistencia reinicio | ☐ | ☐ | ☐ | ☐ |
| E1 Pérdida breve | ☐ | ☐ | ☐ | ☐ |
| E2 Pérdida prolongada | ☐ | ☐ | ☐ | ☐ |
| E3 Banner Reconectar | ☐ | ☐ | ☐ | ☐ |
| E4 Toques sin red | ☐ | ☐ | ☐ | ☐ |
| E5 Servidor caído | ☐ | ☐ | ☐ | ☐ |
| E6 Latencia bajo carga | ☐ | ☐ | ☐ | ☐ |
| F1 Olvidar (PC) | ☐ | ☐ | ☐ | ☐ |
| F2 Efecto en dispositivo | ☐ | ☐ | ☐ | ☐ |
| F3 Re-auth revocado | ☐ | ☐ | ☐ | ☐ |
| F4 0 acciones no emparejado | ☐ | ☐ | ☐ | ☐ |
| F5 Re-emparejar | ☐ | ☐ | ☐ | ☐ |

#### Datos del dispositivo (rellenar por columna)

| Campo | Android teléfono | Android tablet | iPhone | iPad |
|-------|------------------|----------------|--------|------|
| Modelo | | | | |
| Versión SO | | | | |
| Modo de instalación (Expo Go / dev build) | | | | |
| Versión de la app | | | | |
| SSID WiFi / subred | | | | |

---

## 6. Latencia y métricas de éxito del PRD

### 6.1 Definiciones de medición

- **RTT de heartbeat (chip):** `latencyMs = max(0, Date.now() - pong.ts)`, mostrado en el chip de cabecera. Es el round-trip ping→pong (ping cada 5 s); el `ts` lo origina y consume el mismo reloj del móvil, así que mide RTT real sin sesgo de reloj. Sirve como proxy continuo de salud de red. Clasificación: `<60` Excelente (verde), `60–150` Aceptable (ámbar), `>150` Lenta (rojo), `null` Sin conexión.
- **Latencia toque→acción (extremo a extremo):** desde que se suelta el botón (`button:press.ts = Date.now()`) hasta recibir `action:result {ok}`. Es la métrica primaria del **objetivo O1** (umbral < 150 ms en LAN). **Limitación de instrumentación:** el servidor no ecoa `ts` en `action:result` y el cliente no guarda el `ts` del press, por lo que medir esto requiere instrumentación nueva o un cliente `ws` de prueba (ver RB-26/RB-26b).

### 6.2 Mapeo a las Métricas de Éxito del PRD (y al objetivo O1)

> El PRD define **tres métricas de éxito** (las tres primeras filas). La latencia (cuarta fila) es el **objetivo O1 / requisito no funcional**, listado aquí por su relevancia de QA pero **no** como métrica de éxito.

| Métrica / Objetivo PRD | Tipo | Criterio de aceptación | Método de medición | Casos que la cubren |
|------------------------|------|------------------------|--------------------|---------------------|
| **95 % de toques ejecutan la acción correcta sin reintento** | Métrica de éxito | ≥ 95 % de los toques producen `action:result {ok:true}` con el efecto correcto, sin necesidad de reintentar (≥19/20 en el protocolo de 20 toques). | Manual: 20 toques en dispositivo real (C10/RB-26). Headless: 20 `button:press` → 20/20 `ok:true` (RB-28). | RB-04 (no se pierde estado offline), RB-23, RB-26/RB-26b (≥19/20), RB-28 (20/20 ok), RB-29; E2E C10 |
| **Emparejamiento exitoso al primer intento > 90 %** | Métrica de éxito | > 90 % de los intentos de emparejamiento (QR/manual/mDNS) llegan a `paired/authed` + `layout:sync` al primer intento; rechazos controlados cuando el token es inválido. | Manual: registro de éxito/fallo por intento en la matriz de dispositivos (B1/B4/B5). Headless: handshake `pair→paired`, `auth→authed`, rechazos (RB-13). | RB-08, RB-13 (rechazo controlado), RB-19, RB-21 (sync correcto al emparejar); E2E B1, B4, B5 |
| **0 acciones ejecutadas por un dispositivo no emparejado** | Métrica de éxito | El ejecutor de acciones **nunca** se invoca para clientes sin `authed` o con token revocado. Conteo de invocaciones = 0. | Headless: cada mensaje sin auth/con token revocado → `error` + ejecutor mock con 0 invocaciones (RB-18 consolidado). Manual: intentar acciones tras olvido (F2/F4). | RB-11, RB-12, RB-13, RB-14, RB-16, RB-18 (consolidado), RB-22; EM-25/EM-26; E2E F2, F4 |
| **Latencia toque→acción < 150 ms en LAN** | **Objetivo O1 / RNF** (no es métrica de éxito) | p95 toque→action:result ≤ 150 ms y ≥ 95 % de los toques < 150 ms en LAN sana; el chip no se fija en "Lenta" de forma sostenida. | Primario reproducible: protocolo de 20 toques con cliente `ws` de prueba, media/p50/p95 (RB-26b). Dispositivo real: RB-26 (condicionado a instrumentar `ts`). Headless: RTT loopback de regresión (RB-27/RB-28). | RB-24, RB-25, RB-26/RB-26b (método primario, p95 ≤150 ms), RB-27, RB-28, RB-29, RB-30; E2E B3, C1, C10 |

> **Objetivos del PRD relacionados:** O1 (toque→acción < 150 ms), O2 (emparejar < 30 s), O5 (reconexión automática).
> - **O2 — cronometraje definido.** **t0** = instante en que el usuario apunta la cámara al QR (B1) o pulsa "Conectar" en manual (B4) / selecciona la PC en mDNS (B5). **t1** = recepción de `layout:sync` con el deck renderizado en el móvil. Criterio: `t1 − t0 < 30 s`. Registrar el valor por intento en la matriz de dispositivos.
> - **O5** se valida en RB-01/RB-02 y E1/E2/E5.

---

## 7. Plantilla de reporte de bug

```
ID del bug:            BUG-____
Título:                (resumen corto y específico)
Fecha:                 2026-__-__
Reportado por:         luisacosta360@gmail.com

— Entorno —
Dispositivo / modelo:  (p. ej. Pixel 7 / iPad 10ª gen)
SO y versión:          (Android 14 / iOS 18.x)
Modo de instalación:   Expo Go | dev build
Versión de la app:     ____
PC / Windows:          (versión Windows + versión servidor Electron)
Red:                   SSID ____  | subred ____  | mDNS: sí/no
OBS:                   versión ____ (o N/A)
Caso afectado:         (ID de la tabla, p. ej. C4 / E1)

— Pasos para reproducir —
1.
2.
3.

— Resultado esperado —
(qué debería pasar, citando el contrato: action:result {ok}, state:update, rev, paired/authed, etc.)

— Resultado real —
(qué pasó realmente; incluir mensajes de error, error code como invalid_edit / unauthorized / pairing_failed / bad_protocol, etc.)

— Severidad —
[ ] Crítica  — crash, 0% de acciones, acción ejecutada por dispositivo NO emparejado (viola seguridad PRD), token revocado sigue funcionando
[ ] Alta     — funcionalidad principal rota (no empareja, acciones no ejecutan, no reconecta)
[ ] Media    — falla intermitente, latencia >150 ms recurrente, estado (state:update) no se refleja
[ ] Baja     — cosmético, texto, problema menor de UX sin bloqueo

— Frecuencia —
[ ] Siempre  [ ] A veces (___/10)  [ ] Una vez

— Métrica/Objetivo de PRD afectado (si aplica) —
[ ] 95% toques correctos sin reintento        (métrica de éxito)
[ ] Emparejamiento al 1er intento > 90%        (métrica de éxito)
[ ] 0 acciones por dispositivo no emparejado    (métrica de éxito)
[ ] Latencia toque→acción < 150 ms              (objetivo O1 / RNF)

— Evidencia —
(capturas/video; logs de la PC/servidor; chip de latencia; rev antes/después)

— Notas / workaround —
```

---

## 8. Definición de Hecho (DoD) de QA

Una entrega se considera **Hecha** desde el punto de vista de QA cuando se cumplen todos los criterios siguientes:

**Cobertura automatizada**
- [ ] `npm --workspace @streamdesck/desktop run test` pasa al 100 % en verde (sin tests omitidos sin justificar).
- [ ] Los casos marcados **auto** del plan (protocolo/handshake/auth/revocación, enrutado de las 4 acciones por rama ok/error, `computeButtonStates`, keymap, edición + persistencia, RTT loopback, "Botón desconocido") tienen test correspondiente en `apps/desktop/test/*.test.cjs` (`protocol`, `keymap`, `state`, `dispatcher`, `launch`, `profileStore`, `server`, `layout`).
- [ ] Verificación explícita de "0 acciones por dispositivo no emparejado": el ejecutor mock registra 0 invocaciones en RB-11..RB-14, RB-16, RB-18.

**Cobertura manual / E2E**
- [ ] Guión E2E (Bloques A–F) ejecutado en al menos **1 dispositivo Android y 1 iOS**, con tablets cubiertas si están disponibles; matriz de dispositivos rellenada (P/F/N/A) con datos de dispositivo completos.
- [ ] Permiso de Red Local en iOS verificado en positivo (A3) y negativo (A4); en Android dev build, permiso de red cercana verificado en positivo (A3b) y negativo (A4b).
- [ ] mDNS verificado en **dev build** (B5); confirmado que en Expo Go se degrada con alternativas (no crashea).
- [ ] Reconexión automática tras corte de WiFi y tras caída del servidor verificada sin re-emparejar (RB-01, RB-02, E1, E2, E5).
- [ ] Revocación ("Olvidar") verificada extremo a extremo: el dispositivo olvidado no ejecuta acciones y se le guía a re-emparejar (F1–F5).
- [ ] Reordenamiento verificado por **chevrons ‹ ›** (no drag); creación/edición/borrado por el formulario `/edit/button` (D2–D5).

**Métricas y objetivos del PRD**
- [ ] Latencia toque→acción medida con el protocolo de 20 toques (RB-26b primario, o RB-26 si el dispositivo está instrumentado): p95 ≤ 150 ms y ≥ 95 % < 150 ms en LAN; resultados registrados (media/p50/p95). (Objetivo O1.)
- [ ] Fiabilidad de toques ≥ 95 % sin reintento (C10/RB-26b/RB-28), con criterio de "fallo" definido en C10.
- [ ] Emparejamiento al primer intento > 90 % registrado en la matriz; tiempo de emparejamiento < 30 s observado con el cronometraje t0→t1 de la Sección 6 (O2).

**Calidad y trazabilidad**
- [ ] Todos los bugs **Críticos** y **Altos** resueltos y re-verificados; los **Medios/Bajos** triados y registrados con su ID. (Incluye los bugs de consistencia conocidos: validación de IP en EM-08, timeout de acción AC-33, escritura no atómica ED-45, tokens muertos `handshakeTimeoutMs`/`actionTimeoutMs`, `action:result` sin eco de `ts`.)
- [ ] Sin crashes en los flujos cubiertos; errores siempre con feedback al usuario (toast/banner), nunca estado inconsistente.
- [ ] Cada caso fallido tiene su reporte con la plantilla de la sección 7, enlazado al ID del caso.
- [ ] Cobertura de regresión confirmada: los cambios no rompen casos previamente verdes (re-ejecución de la suite auto + spot-check manual del flujo afectado).

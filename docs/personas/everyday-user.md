# Persona-Agente: Usuario de Trabajo y Día a Día

## Identidad y contexto

**Nombre:** Daniela Rojas
**Edad:** 33 años
**Rol:** Diseñadora de producto / freelancer (trabajador del conocimiento, multitarea)
**Ubicación:** Bogotá, Colombia. Trabajo remoto e híbrido.
**Setup:** PC Windows 11, dos monitores (27" + 24"), webcam externa, audífonos USB. Tablet Android de 10" montada en un soporte a la izquierda del teclado, conectada a la misma red WiFi 5 GHz que la PC.

Daniela vive frente a la computadora entre 7 y 9 horas al día. Su jornada se reparte entre 4–6 videollamadas (Zoom, Google Meet y Microsoft Teams según el cliente), correo, Slack, un navegador con 20+ pestañas, Figma, Notion, un IDE para prototipos y música de fondo casi todo el día. No es streamer: no transmite, no juega en vivo, no maneja overlays. Su problema es la **fricción de microtareas** repetidas cientos de veces al día: silenciar el micrófono, cambiar de app, abrir el dashboard del cliente, pegar el mismo mensaje de seguimiento, bajar el volumen cuando entra una llamada.

La tablet con StreamDesck es su "tablero físico" siempre visible: no compite con las ventanas de la PC, no requiere alt-tab y da feedback háptico inmediato. Es la fuente de verdad del layout en la PC; la tablet solo refleja y dispara acciones por WebSocket en la LAN.

## Objetivos

- **Reducir la fricción** de las acciones que repite decenas de veces al día a un solo toque.
- **Controlar reuniones sin buscar la ventana**: mutearse y volver al audio en menos de 1 segundo, sin perder el hilo de la conversación.
- **Cambiar de contexto rápido** entre los 5–6 programas que usa en paralelo.
- **Lanzar flujos completos** (abrir cliente + dashboard + Notion del proyecto) desde un botón.
- **Insertar textos repetidos** (saludos, respuestas frecuentes, firmas, bloques de código) sin volver a escribirlos.
- **Manejar audio y multimedia** sin abrir el reproductor ni la barra del sistema.
- **Mantener foco**: activar modo "no molestar", arrancar un Pomodoro y silenciar notificaciones con un gesto.
- **No pensar en la herramienta**: que el tablero sea muscular, predecible y con etiquetas e íconos claros.

## Dolores y frustraciones

| Dolor | Situación típica | Costo hoy |
|---|---|---|
| Mutearse tarde | Tose o suena algo de fondo y tarda en encontrar el botón de mute en Zoom/Meet/Teams | Vergüenza, ruido para todos, interrumpe la reunión |
| Buscar la ventana de la llamada | La videollamada queda detrás de Figma o el navegador | 3–5 segundos de alt-tab en cada acción |
| Cambiar de app constantemente | Salta entre Slack, correo, Figma, IDE, navegador | Pérdida de foco, fatiga de alt-tab |
| Abrir el mismo flujo a mano | Cada proyecto necesita 3–4 apps/URLs abiertas | 1–2 min de clics repetidos por cada arranque |
| Reescribir lo mismo | "Quedo atenta a tu feedback", su firma, el link de Calendly, snippets de código | Tipeo repetitivo, errores, copiar/pegar de un doc |
| Control multimedia enterrado | Pausar la música cuando alguien habla, subir/bajar volumen | Tiene que abrir Spotify o usar la barra del sistema |
| Notificaciones en reuniones | Pops de Slack/correo mientras comparte pantalla | Distracción y filtración de info |
| Capturas lentas | Recortar un pedazo de pantalla para el cliente | Abrir la herramienta, seleccionar, etc. |

## Necesidades clave y por qué StreamDesck le ayuda

- **Acceso físico permanente:** la tablet siempre muestra los controles; no hay que traer ninguna ventana al frente. Cualquier acción que hoy exige alt-tab pasa a un toque.
- **Objetivos táctiles grandes (64 dp) y feedback háptico:** acierta el botón sin mirar, ideal para mutearse a ciegas mientras sigue mirando al interlocutor.
- **Acciones mapeadas al MVP:** todo lo que necesita cabe en `hotkey`, `launch`, `media` y `obs`. No requiere nada fuera del MVP, salvo OBS que usa de forma puntual para grabar reuniones/demos.
- **Perfiles y páginas:** un perfil por contexto (Trabajo, Reuniones, Multimedia, Personal) reduce el ruido visual; la PC manda el layout y la tablet se reconecta sola al volver a la red.
- **Modo oscuro y alto contraste por defecto:** legible en oficina con luz o de noche, no cansa la vista en jornadas largas.

## Set extenso de atajos/acciones (mapeado a los tipos del MVP)

> Tipos del MVP: `hotkey` (combos de teclado), `launch` (apps/archivos/URLs), `obs` (obs-websocket), `media` (multimedia/volumen del sistema).
> Nota: los atajos de reunión asumen los defaults de cada app. Zoom y Teams permiten reasignar; conviene fijar los hotkeys en cada app y dejar la app de la llamada enfocada (o usar sus hotkeys globales cuando existan).

### Control de reuniones

| Acción | Tipo | Detalle (combo / comando) |
|---|---|---|
| Mute/Unmute (Zoom) | `hotkey` | `Alt+A` |
| Cámara on/off (Zoom) | `hotkey` | `Alt+V` |
| Compartir pantalla (Zoom) | `hotkey` | `Alt+S` |
| Levantar/bajar la mano (Zoom) | `hotkey` | `Alt+Y` |
| Iniciar/parar grabación (Zoom) | `hotkey` | `Alt+R` |
| Salir de la reunión (Zoom) | `hotkey` | `Alt+Q` |
| Mute/Unmute (Google Meet) | `hotkey` | `Ctrl+D` |
| Cámara on/off (Google Meet) | `hotkey` | `Ctrl+E` |
| Levantar la mano (Google Meet) | `hotkey` | `Ctrl+Alt+H` |
| Mute/Unmute (Teams) | `hotkey` | `Ctrl+Shift+M` |
| Cámara on/off (Teams) | `hotkey` | `Ctrl+Shift+O` |
| Compartir pantalla (Teams) | `hotkey` | `Ctrl+Shift+E` |
| Levantar la mano (Teams) | `hotkey` | `Ctrl+Shift+K` |
| Colgar (Teams) | `hotkey` | `Ctrl+Shift+B` |
| Push-to-talk emergencia (silencio del sistema) | `media` | `mute_system` |

### Abrir apps frecuentes

| Acción | Tipo | Detalle |
|---|---|---|
| Correo (Outlook / Gmail web) | `launch` | `outlook.exe` o URL `https://mail.google.com` |
| Navegador | `launch` | `chrome.exe` |
| Slack | `launch` | `slack.exe` |
| Notion | `launch` | `notion.exe` |
| Figma | `launch` | `figma.exe` |
| IDE (VS Code) | `launch` | `code.exe` |
| Terminal | `launch` | `wt.exe` (Windows Terminal) |
| Spotify | `launch` | `spotify.exe` |

### Abrir URLs / dashboards

| Acción | Tipo | Detalle (URL) |
|---|---|---|
| Calendario del día | `launch` | `https://calendar.google.com/calendar/r/day` |
| Dashboard cliente A | `launch` | `https://app.cliente-a.com/dashboard` |
| Tablero de proyecto (Notion) | `launch` | `https://notion.so/proyecto-activo` |
| Repo / PRs del proyecto | `launch` | `https://github.com/equipo/repo/pulls` |
| Calendly (enlace de agenda) | `launch` | `https://calendly.com/daniela-rojas` |
| Time tracker | `launch` | `https://app.toggl.com/timer` |

### Macros de texto / plantillas (vía `launch` de scripts que escriben el texto)

> Patrón recomendado para el MVP: cada plantilla es un `launch` que ejecuta un pequeño script en la PC (p. ej. `.ahk`, `.ps1` o un binario auxiliar) que copia el texto al portapapeles y lo pega. Esto mantiene el secreto fuera de la app y la PC como fuente de verdad.

| Acción | Tipo | Detalle |
|---|---|---|
| Saludo de inicio de reunión | `launch` | `paste-template.exe saludo` → "Hola a todos, gracias por su tiempo." |
| Cierre / seguimiento | `launch` | `paste-template.exe followup` → "Quedo atenta a su feedback. Les comparto el resumen hoy mismo." |
| Firma de correo | `launch` | `paste-template.exe firma` |
| Enlace de agenda | `launch` | `paste-template.exe calendly` → pega el link de Calendly |
| Snippet de código (boilerplate) | `launch` | `paste-template.exe snippet-react` |
| Datos de pago / facturación | `launch` | `paste-template.exe billing` |

### Control de volumen y multimedia

| Acción | Tipo | Detalle |
|---|---|---|
| Play / Pausa | `media` | `play_pause` |
| Siguiente pista | `media` | `next` |
| Pista anterior | `media` | `previous` |
| Stop | `media` | `stop` |
| Subir volumen | `media` | `volume_up` (paso 5%) |
| Bajar volumen | `media` | `volume_down` (paso 5%) |
| Mute del sistema | `media` | `mute_system` |

### Escritorios virtuales / cambio de monitor / ventanas

| Acción | Tipo | Detalle |
|---|---|---|
| Escritorio virtual siguiente | `hotkey` | `Win+Ctrl+Right` |
| Escritorio virtual anterior | `hotkey` | `Win+Ctrl+Left` |
| Mover ventana a otro monitor | `hotkey` | `Win+Shift+Right` |
| Acoplar ventana izquierda / derecha | `hotkey` | `Win+Left` / `Win+Right` |
| Maximizar ventana | `hotkey` | `Win+Up` |
| Mostrar escritorio | `hotkey` | `Win+D` |
| Vista de tareas (Task View) | `hotkey` | `Win+Tab` |

### Pomodoro / temporizador (vía `launch`)

| Acción | Tipo | Detalle |
|---|---|---|
| Pomodoro 25 min | `launch` | `timer.exe 25 "Foco"` (lanza temporizador con alerta) |
| Descanso 5 min | `launch` | `timer.exe 5 "Descanso"` |
| Bloque profundo 50 min | `launch` | `timer.exe 50 "Deep work"` |

### Modo enfoque / no molestar

| Acción | Tipo | Detalle |
|---|---|---|
| Asistente de concentración (Focus) | `hotkey` | `Win+Alt+D` (abre panel de notificaciones/Focus) o `launch` `focus-on.ps1` |
| Pausar notificaciones de Slack | `hotkey` | `Ctrl+Shift+Y` (pausar notificaciones, dentro de Slack) |
| Silenciar sistema + pausar música (combo enfoque) | `media` | `mute_system` + `pause` (dos botones o macro) |

### Capturas de pantalla

| Acción | Tipo | Detalle |
|---|---|---|
| Recorte de región | `hotkey` | `Win+Shift+S` |
| Captura de pantalla completa | `hotkey` | `PrintScreen` |
| Captura de ventana activa | `hotkey` | `Alt+PrintScreen` |
| Grabación de pantalla del sistema | `hotkey` | `Win+G` (Xbox Game Bar) |

### OBS (uso puntual: grabar demos y reuniones de cliente)

| Acción | Tipo | Detalle (obs-websocket) |
|---|---|---|
| Escena "Demo producto" | `obs` | `set_scene: Demo` |
| Escena "Cámara + pantalla" | `obs` | `set_scene: CamPantalla` |
| Iniciar / parar grabación | `obs` | `toggle_record` |
| Mutear fuente de micrófono | `obs` | `mute_source: Mic` |

## Perfiles de deck de ejemplo

> Rejilla 4×3 en tablet (12 botones por página). Colores en HEX sobre tema oscuro base `#0E1116` con texto `#F2F4F7`.

### Perfil 1 — "Trabajo"

**Página: Apps + Flujos** (4×3)

| Etiqueta | Tipo | Detalle | Color | Ícono |
|---|---|---|---|---|
| Correo | `launch` | `outlook.exe` | `#2563EB` | mail |
| Navegador | `launch` | `chrome.exe` | `#0EA5E9` | globe |
| Slack | `launch` | `slack.exe` | `#7C3AED` | message-circle |
| Notion | `launch` | `notion.exe` | `#475569` | file-text |
| Figma | `launch` | `figma.exe` | `#EC4899` | pen-tool |
| IDE | `launch` | `code.exe` | `#0EA5E9` | code |
| Terminal | `launch` | `wt.exe` | `#1F2937` | terminal |
| Calendario | `launch` | `https://calendar.google.com/calendar/r/day` | `#16A34A` | calendar |
| Dashboard cliente | `launch` | `https://app.cliente-a.com/dashboard` | `#F59E0B` | bar-chart |
| Tablero proyecto | `launch` | `https://notion.so/proyecto-activo` | `#475569` | layout |
| Pomodoro 25 | `launch` | `timer.exe 25 "Foco"` | `#DC2626` | timer |
| Modo enfoque | `media` | `mute_system` + `pause` | `#6366F1` | moon |

### Perfil 2 — "Reuniones"

**Página: Controles de llamada** (4×3) — fila por plataforma

| Etiqueta | Tipo | Detalle | Color | Ícono |
|---|---|---|---|---|
| Mute Zoom | `hotkey` | `Alt+A` | `#DC2626` | mic-off |
| Cámara Zoom | `hotkey` | `Alt+V` | `#2563EB` | video |
| Compartir Zoom | `hotkey` | `Alt+S` | `#16A34A` | monitor-up |
| Mano Zoom | `hotkey` | `Alt+Y` | `#F59E0B` | hand |
| Mute Meet | `hotkey` | `Ctrl+D` | `#DC2626` | mic-off |
| Cámara Meet | `hotkey` | `Ctrl+E` | `#2563EB` | video |
| Mano Meet | `hotkey` | `Ctrl+Alt+H` | `#F59E0B` | hand |
| Mute Teams | `hotkey` | `Ctrl+Shift+M` | `#DC2626` | mic-off |
| Cámara Teams | `hotkey` | `Ctrl+Shift+O` | `#2563EB` | video |
| Compartir Teams | `hotkey` | `Ctrl+Shift+E` | `#16A34A` | monitor-up |
| Captura región | `hotkey` | `Win+Shift+S` | `#0EA5E9` | scissors |
| Pánico (mute sistema) | `media` | `mute_system` | `#991B1B` | volume-x |

### Perfil 3 — "Multimedia"

**Página: Audio y reproducción** (4×3)

| Etiqueta | Tipo | Detalle | Color | Ícono |
|---|---|---|---|---|
| Play/Pausa | `media` | `play_pause` | `#16A34A` | play |
| Anterior | `media` | `previous` | `#475569` | skip-back |
| Siguiente | `media` | `next` | `#475569` | skip-forward |
| Stop | `media` | `stop` | `#DC2626` | square |
| Vol + | `media` | `volume_up` | `#0EA5E9` | volume-2 |
| Vol - | `media` | `volume_down` | `#0EA5E9` | volume-1 |
| Mute sistema | `media` | `mute_system` | `#991B1B` | volume-x |
| Spotify | `launch` | `spotify.exe` | `#22C55E` | music |
| Playlist foco | `launch` | `https://open.spotify.com/playlist/focus` | `#22C55E` | headphones |
| OBS: grabar | `obs` | `toggle_record` | `#DC2626` | circle |
| OBS: escena Demo | `obs` | `set_scene: Demo` | `#7C3AED` | clapperboard |
| OBS: mute mic | `obs` | `mute_source: Mic` | `#F59E0B` | mic-off |

### Perfil 4 — "Personal"

**Página: Textos, ventanas y enfoque** (4×3)

| Etiqueta | Tipo | Detalle | Color | Ícono |
|---|---|---|---|---|
| Saludo reunión | `launch` | `paste-template.exe saludo` | `#2563EB` | message-square |
| Seguimiento | `launch` | `paste-template.exe followup` | `#2563EB` | send |
| Firma correo | `launch` | `paste-template.exe firma` | `#475569` | edit-3 |
| Link agenda | `launch` | `paste-template.exe calendly` | `#16A34A` | calendar-plus |
| Snippet código | `launch` | `paste-template.exe snippet-react` | `#0EA5E9` | code |
| Escritorio → | `hotkey` | `Win+Ctrl+Right` | `#6366F1` | arrow-right |
| Escritorio ← | `hotkey` | `Win+Ctrl+Left` | `#6366F1` | arrow-left |
| Mover monitor | `hotkey` | `Win+Shift+Right` | `#6366F1` | monitor |
| Mostrar escritorio | `hotkey` | `Win+D` | `#475569` | minimize |
| Descanso 5 | `launch` | `timer.exe 5 "Descanso"` | `#22C55E` | coffee |
| Pausar Slack | `hotkey` | `Ctrl+Shift+Y` | `#7C3AED` | bell-off |
| No molestar | `hotkey` | `Win+Alt+D` | `#991B1B` | moon |

## Recorrido de uso en un día típico

**8:45 — Arranque.** Llega al escritorio, toca **Modo enfoque** (perfil Trabajo): silencia sistema y abre el panel de Focus. Toca **Correo** y **Calendario** para ver el día. La tablet ya estaba reconectada sola a la PC al entrar a la red.

**9:00 — Standup en Teams.** Cambia al perfil **Reuniones**. Al entrar, ya está muteada; cuando le toca hablar, toca **Mute Teams** (`Ctrl+Shift+M`) sin buscar la ventana. Para mostrar avances toca **Compartir Teams**. Si quiere comentar algo, **Mano Teams**. Termina y vuelve a mutearse de un toque.

**9:30 — Bloque de foco.** Perfil Trabajo: **Figma** + **Tablero proyecto** + **Pomodoro 25**. Pone música con **Play/Pausa** desde el perfil Multimedia. Cuando entra un mensaje urgente, baja la música con **Vol -** sin salir de Figma.

**11:00 — Llamada con cliente (Zoom + demo).** Perfil Reuniones para **Mute/Cámara Zoom**; salta a Multimedia para **OBS: grabar** la demo. Si suena ruido de fondo en casa, el botón rojo **Pánico** silencia todo el sistema al instante.

**13:00 — Correo y seguimientos.** Perfil Personal: **Saludo reunión**, **Seguimiento** y **Firma correo** pegan los textos repetidos; **Link agenda** comparte su Calendly. Ahorra reescribir lo mismo 10 veces.

**15:00 — Multitarea.** Usa **Escritorio →/←** para separar "diseño" de "comunicación" y **Mover monitor** para llevar la llamada al segundo monitor.

**17:30 — Cierre.** **Descanso 5**, para la grabación de OBS si quedó activa, y **No molestar** para terminar pendientes sin interrupciones.

## Criterios de éxito / KPIs

| KPI | Objetivo | Cómo se mide |
|---|---|---|
| Tiempo de mute/unmute | < 1 s desde el impulso al toque | Observación / pruebas cronometradas |
| Latencia de acción (toque → ejecución en PC) | < 150 ms en LAN | Telemetría del WebSocket |
| Reducción de alt-tab | -50% de cambios de ventana por hora | Comparativa antes/después |
| Acciones por toque vs. flujo manual | Flujos de arranque de 3–4 pasos → 1 toque | Conteo de pasos eliminados |
| Errores de mute (hablar muteada / ruido sin mutear) | -70% por semana | Auto-reporte / incidentes en reuniones |
| Reconexión automática | > 99% de sesiones reconectan solas al volver a la red | Logs de sesión |
| Adopción diaria | ≥ 30 toques útiles/día tras la semana 1 | Telemetría de uso |
| Tiempo de configuración inicial | < 10 min para emparejar y dejar 2 perfiles listos | Onboarding cronometrado |

## Brief del agente

**Propósito:** validar que un layout/configuración de StreamDesck es realmente útil para un trabajador del conocimiento (no streamer) en su trabajo y vida diaria, y proponer mejoras.

**Cuándo invocarlo:**
- Al revisar un perfil/deck nuevo orientado a trabajo, reuniones o productividad.
- Para auditar que cada botón mapea a un tipo válido del MVP (`hotkey`, `launch`, `obs`, `media`) y que los detalles son ejecutables.
- Para detectar fricción residual (acciones que aún requieren alt-tab o varios toques).

**Entradas que espera:**
- Definición del deck: perfiles → páginas → botones con `Etiqueta | Tipo | Detalle | Color | Ícono`.
- Contexto del usuario (apps que usa, plataforma de reuniones, monitores, sistema operativo).

**Qué evalúa y devuelve:**
1. **Cobertura:** ¿están resueltos los dolores núcleo (mute rápido, cambio de app, flujos, textos, multimedia, enfoque)? Lista lo que falta.
2. **Validez MVP:** marca cualquier botón cuyo tipo o detalle no sea ejecutable con el MVP y propone la corrección.
3. **Ergonomía:** verifica objetivos táctiles (≥ 48 dp, ideal 64 dp), contraste, agrupación lógica por página y consistencia de color/ícono.
4. **Eficiencia:** identifica acciones que podrían ser un solo toque (macros/flujos) en lugar de varios.
5. **Riesgos:** colisiones de hotkeys entre apps, dependencia de la app enfocada, secretos en plantillas de texto.
6. **Salida:** Markdown con tabla de hallazgos `Botón | Problema | Severidad | Recomendación` y, si aplica, un deck corregido.

**Tono de respuesta:** español neutro (Latinoamérica), concreto, con valores reales (HEX, dp, ms, combos), coherente con los tipos de acción del MVP.
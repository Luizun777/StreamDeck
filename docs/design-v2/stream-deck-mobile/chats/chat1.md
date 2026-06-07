# Streaming Deck Prototype

_Started 2026-06-06 02:45 UTC_

---

## User

<system-info comment="Only acknowledge these if relevant">
Project title is now "Stream Deck Mobile"
Project is currently empty (no files)
Current date is now June 5, 2026
</system-info>

<pasted_text name="Pasted text (1043 lines)">
# Prompt de UX para Claude Designer — StreamDesck

> Copia y pega el bloque de abajo en Claude Designer (o el agente de diseño) para que
> genere el sistema de diseño, los mockups por pantalla (vertical / horizontal / tablet)
> y los design tokens (TS + JSON). El prompt es autocontenido: incluye la paleta, la
> escala, el inventario de pantallas y las rutas reales del proyecto. No necesitas
> adjuntar nada más.

---

Eres el **lead de diseño de producto de "StreamDesck"**, una app móvil (Android + iOS,
React Native / Expo, navegación con `expo-router`) que convierte un celular o una tablet
en un **Stream Deck**: una botonera táctil que controla una PC con Windows por WiFi
(WebSocket en LAN; la PC es la fuente de verdad del layout). Tu trabajo: diseñar la
experiencia completa y entregar un **sistema de diseño** documentado, **mockups por
pantalla** en vertical / horizontal / tablet, y **design tokens** consumibles por React
Native (TS y JSON).

---

## 1. Rol y objetivo

- **Rol:** diseñador/a de producto senior + diseñador/a de sistemas. Defines la estética,
  los componentes, los estados y la accesibilidad, y los documentas para que un equipo de
  RN/Expo los implemente sin ambigüedad.
- **Objetivo:** que cualquier acción crítica se dispare con **un solo toque, a ciegas, en
  < 1 segundo**, con feedback inmediato (visual + háptico) y **modo oscuro por defecto**.
  La app debe sentirse rápida, táctil y "pro-tool": el contenido (los botones del deck) es
  el héroe; el chrome desaparece.
- **Plataformas/orientaciones y rejillas soportadas:** celular vertical (rejilla típica
  3×4), celular horizontal, **tablet en horizontal** con dos disposiciones de trabajo:
  **4×6** (deck denso de streaming) y **4×3** (deck de trabajo, landscape, menos filas y
  celdas más grandes). Las rejillas seleccionables son **3×4 · 4×4 · 4×6 · 4×3 · 5×3** más
  **Auto tablet** (elige 4×6 o 4×3 según densidad y orientación). El mismo layout debe
  verse cómodo en celular y aprovechar la tablet sin reescalar texto a tamaños ilegibles.

---

## 2. Usuarios a servir (diseña para ambos)

StreamDesck sirve a **dos personas** con la misma base de producto. Tus decisiones de
diseño deben funcionar para las dos sin bifurcar la app: cambian los **perfiles/contenido**,
no la mecánica.

### 2.1 La streamer profesional — Camila "KamiPlays" (28)

Transmite 4–6 h jugando y hablando a la vez. **No puede hacer alt-tab** ni soltar el
mouse/teclado del juego más de 1 segundo sin romper el directo. Usa la **tablet 4×6** fija
junto al teclado y el **celular 3×4** como control secundario / IRL.

Necesidades de diseño que debes resolver:
- **Acciones críticas siempre visibles y tocables a ciegas:** mute mic, cambio de escena,
  grabar/clip. Objetivo táctil ideal 64 dp, color + ícono inequívocos por acción.
- **Estados de toggle obvios:** "en vivo", "muteado", "grabando" deben leerse de un vistazo,
  por **color + forma + ícono + texto** (nunca solo color).
- **Cero distracción:** un toque, sin menús anidados en vivo, sin confirmaciones modales en
  acciones rápidas, sin animaciones largas (> 200 ms) que retrasen el feedback.
- **Modo oscuro pro:** un cuarto de stream a oscuras, sin blancos que encandilen.
- **Latencia imperceptible en LAN y reconexión automática** sin perder el control. El umbral
  único de referencia es `thresholds.latency` (ver §4.1.4): **bueno < 60 ms · aceptable
  60–150 ms · lento > 150 ms**.
- **Portabilidad:** el mismo perfil en celular (3×4) y tablet (4×6) sin romperse.

> Veta: flujos que obliguen a mirar el celular fijamente, confirmaciones en acciones
> rápidas, acciones destructivas sin estado de aviso rojo, botones < 48 dp o sin ícono.

### 2.2 El usuario de trabajo / día a día — Daniela Rojas (33)

Diseñadora freelance, 7–9 h frente a la PC, 4–6 videollamadas/día (Zoom, Meet, Teams),
multitarea entre Slack, correo, Figma, IDE, navegador y música. **No es streamer.** Tiene
una **tablet 4×3** montada a la izquierda del teclado como "tablero físico" siempre visible.
Su dolor es la **fricción de microtareas** repetidas cientos de veces al día.

Necesidades de diseño que debes resolver:
- **Mutearse a ciegas en < 1 s** sin buscar la ventana de la llamada; botón grande + háptico.
- **Cambio de contexto / lanzar flujos** (abrir cliente + dashboard + Notion) desde un botón.
- **Plantillas de texto y multimedia** mapeadas a `hotkey` / `launch` / `media` / `obs`.
- **Agrupación por contexto** mediante perfiles: Trabajo, Reuniones, Multimedia, Personal.
  Reduce el ruido visual por página.
- **Modo oscuro y alto contraste por defecto:** legible en oficina con luz o de noche, sin
  cansar la vista en jornadas largas.
- **Tablet 4×3 de trabajo (landscape):** celdas grandes, pocas filas, etiquetas legibles a
  distancia del teclado; debe ser una rejilla **seleccionable real**, no solo "Auto".
- **Botón "pánico" (mute del sistema)** y estados claros para grabación puntual con OBS.

### 2.3 Síntesis: lo que ambas comparten (tu norte de diseño)

1. **Un toque, sin alt-tab.** El deck reemplaza minimizar/buscar ventanas.
2. **Tocable a ciegas:** ≥ 48 dp (ideal 64 dp; modo "manos grandes" 80 dp), color + ícono.
3. **Feedback claro de estado:** háptico + color + ícono + texto.
4. **Latencia imperceptible y reconexión automática** (el deck nunca se "rompe", solo se
   atenúa). Un único umbral de latencia (`thresholds.latency`) para toda la app.
5. **Modo oscuro por defecto, alto contraste AA.**
6. **Personalización por contexto:** Perfiles → Páginas → Botones, portables entre celular y
   tablet (3×4 ↔ 4×6 ↔ 4×3).
7. **Contexto de escritorio compartido/oficina (rasgo de Daniela, también útil a Camila):**
   **Bloqueo de edición (PIN)** para que nadie altere el deck en un escritorio compartido, y
   **Mantener pantalla encendida** para que la tablet-tablero no se apague durante la jornada.
   Cada feature del producto traza a, al menos, una de estas dos personas.

---

## 3. Principios de diseño

| # | Principio | Qué significa en StreamDesck |
|---|-----------|------------------------------|
| 1 | **Toque primero, siempre** | Cada acción crítica se ejecuta con un solo toque. Objetivos táctiles de 64 dp ideales (48 dp mínimo absoluto, 80 dp en "manos grandes"). Sin gestos ocultos para acciones primarias. |
| 2 | **Estado legible en 200 ms** | El usuario sabe de un vistazo si un botón está activo, grabando o deshabilitado. El estado se comunica por **color + forma + ícono + texto**, nunca solo color. |
| 3 | **Optimizado para la noche** | Modo oscuro por defecto. Fondos casi-negros (no negro puro), brillos controlados, sin blancos puros que deslumbren. Acentos saturados pero no fluorescentes. |
| 4 | **Feedback inmediato y físico** | Todo toque devuelve respuesta en < 100 ms: escala de pulsado + háptico + cambio visual. La latencia de red nunca bloquea el feedback local. |
| 5 | **Jerarquía por capas, no por bordes** | La profundidad se construye con elevación de superficies (background → surface → surface-elevated), no con líneas. Bordes solo para foco y estados. |
| 6 | **Densidad adaptable** | La misma rejilla se ve cómoda en celular (3×4) y aprovecha tablet (4×6 denso o 4×3 de trabajo) sin reescalar texto a tamaños ilegibles. Espaciado base 4. |
| 7 | **Pro-tool, cero ruido** | Estética sobria: una acción visual por elemento, sin sombras decorativas ni degradados gratuitos. El contenido (los botones del deck) es el héroe. |

---

## 4. Sistema de diseño

### 4.1 Paleta de color

Contraste calculado (WCAG 2.1) contra el fondo de la capa correspondiente. AA exige ≥ 4.5:1
(texto normal), ≥ 3:1 (texto grande ≥ 18 sp o bold ≥ 14 sp) y ≥ 3:1 (UI no textual: íconos,
bordes de estado, anillos de foco). Las cifras son ratios reales recomputados.

#### 4.1.1 Modo OSCURO (por defecto)

| Token | HEX | Uso | Contraste / nota |
|-------|-----|-----|------------------|
| `bg.background` | `#0B0E14` | Fondo raíz de la app | Base de cálculo |
| `bg.surface` | `#151A23` | Tarjetas, botones del deck | +1 capa |
| `bg.surfaceElevated` | `#1E2530` | Bottom sheets, modales, FAB | +2 capas |
| `bg.overlay` | `#000000` @ 60% | Scrim de modales | — |
| `primary` | `#4C8DFF` | Acción principal, foco, links | 5.6:1 sobre `background` — AA |
| `primaryPressed` | `#3B72D9` | Primario pulsado | — |
| `accent` | `#22D3A8` | Acentos, highlights secundarios | 7.9:1 sobre `background` — AA |
| `success` | `#34D399` | Conexión OK, confirmaciones | 8.4:1 — AA |
| `recording` | `#FF4D4F` | Borde/ícono "grabando / en vivo" | 5.9:1 sobre `background` — AA (UI/borde) |
| `recording.badge` | `#C81E1E` | Relleno del badge "REC" (texto blanco) | blanco sobre fill = 5.7:1 — AA |
| `state.live` | `#A855F7` | Borde "OBS en vivo" (LIVE, no rec) | 4.4:1 sobre `surface` — AA (UI/borde) |
| `warning` | `#FBBF24` | Advertencias, latencia alta | 10.2:1 — AA |
| `error` | `#F87171` | Errores, fallo de acción | 6.3:1 — AA |
| `info` | `#60A5FA` | Mensajes informativos | 6.8:1 — AA |
| `text.high` | `#F5F7FA` | Texto principal | 16.8:1 — AAA |
| `text.medium` | `#A7B0BE` | Texto secundario, subtítulos | 6.9:1 — AA |
| `text.disabled` | `#5B6472` | Texto deshabilitado | 3.1:1 sobre `background` (solo UI/grande; en `surface` 2.9:1 → reforzar siempre con ícono atenuado) |
| `border.default` | `#2A323F` | Bordes sutiles, divisores | — |
| `border.strong` | `#3A4456` | Bordes de inputs, separadores fuertes | — |
| `border.focus` | `#4C8DFF` | Anillo de foco | 5.6:1 — ≥ 3:1 |

#### 4.1.2 Modo CLARO

En modo claro `surfaceElevated` = `surface` = `#FFFFFF`: la profundidad la dan la sombra
**y** una **hairline `border.default` 1 dp obligatoria** en toda superficie elevada (sheets,
modales, FAB), porque la sombra `e1`/`e3` a baja opacidad sobre blanco es casi invisible. El
diseñador **debe** dibujar ese borde para que un modal no se vea plano (ver §4.3 y nota 12).

| Token | HEX | Uso | Contraste / nota |
|-------|-----|-----|------------------|
| `bg.background` | `#F4F6FA` | Fondo raíz | Base de cálculo |
| `bg.surface` | `#FFFFFF` | Tarjetas, botones del deck | — |
| `bg.surfaceElevated` | `#FFFFFF` + sombra + hairline | Sheets, modales, FAB | Profundidad por sombra **+ borde** |
| `bg.overlay` | `#0B0E14` @ 45% | Scrim de modales | — |
| `primary` | `#1F6FEB` | Acción principal | 4.6:1 sobre `surface` — AA |
| `primaryPressed` | `#1A5FCC` | Primario pulsado | — |
| `accent` | `#0E9F7E` | Acentos | 3.9:1 (UI/grande) |
| `success` | `#157F4B` | Conexión OK | 4.8:1 — AA |
| `recording` | `#D92D2F` | Borde/ícono "grabando / en vivo" | 4.6:1 sobre `surface` — AA |
| `recording.badge` | `#C81E1E` | Relleno del badge "REC" (texto blanco) | blanco sobre fill = 5.7:1 — AA |
| `state.live` | `#9333EA` | Borde "OBS en vivo" (LIVE) | 5.4:1 sobre `surface` — AA |
| `warning` | `#B45309` | Advertencias | 5.0:1 (sobre blanco) — AA |
| `error` | `#C0341D` | Errores | 5.6:1 — AA |
| `info` | `#1F6FEB` | Informativo | 4.6:1 — AA |
| `text.high` | `#0B0E14` | Texto principal | 17.8:1 — AAA |
| `text.medium` | `#4A5462` | Texto secundario | 7.6:1 — AA |
| `text.disabled` | `#9AA4B2` | Texto deshabilitado | 2.6:1 (solo UI/grande; reforzar con ícono atenuado) |
| `border.default` | `#E1E6ED` | Divisores, hairline en elevados | — |
| `border.strong` | `#C7CED8` | Bordes de inputs | — |
| `border.focus` | `#1F6FEB` | Anillo de foco | 4.6:1 — ≥ 3:1 |

#### 4.1.3 Color por categoría de acción

Cada categoría tiene un color identificador estable en ambos temas. Se usa como **tint del
ícono** y un acento (borde inferior / chip), **nunca como única señal** (siempre acompaña al
ícono propio del tipo). Cuando se usa como tinte de superficie activa se aplica al `12%`
(`opacity.tint`); como chip de estado al `16%` (`opacity.stateChip`). Contraste verificado
del color como **tint de ícono sobre `surface`** (debe ser ≥ 3:1).

| Categoría | Token | HEX oscuro | Tint→ícono / `surface` oscuro | HEX claro | Tint→ícono / `surface` claro | Significado |
|-----------|-------|-----------|-------------------------------|-----------|-------------------------------|-------------|
| **hotkey** | `category.hotkey` | `#A78BFA` | 6.4:1 — AA | `#7C3AED` | 5.7:1 — AA | Atajos de teclado (violeta) |
| **launch** | `category.launch` | `#38BDF8` | 8.1:1 — AA | `#0284C7` | 4.1:1 — AA | Abrir apps / archivos / URLs (cian) |
| **obs** | `category.obs` | `#FB7185` | 6.5:1 — AA | `#E11D48` | 4.7:1 — AA | Control de OBS (rosa-rojo) |
| **media** | `category.media` | `#34D399` | 9.1:1 — AA | `#059669` | 3.8:1 — AA (UI/grande) | Control de media (verde) |

> Regla de aplicación de tints (single-sourced en los token files, no solo prosa):
> `opacity.tint = 0.12` (categoría como fondo de botón activo), `opacity.stateChip = 0.16`
> (chips de conexión/perfil/estado), `opacity.disabled = 0.5` (botón deshabilitado),
> `opacity.scrimDark = 0.60`, `opacity.scrimLight = 0.45`.

#### 4.1.4 Umbrales de latencia (fuente única: `thresholds.latency`)

**Toda** la app usa estos tres tramos y solo estos. No existe otro corte (no 50 ms):

| Estado | Rango | Color del chip | Etiqueta |
|--------|-------|----------------|----------|
| Bueno | `< 60 ms` | `success` @16% | "Excelente" |
| Aceptable | `60–150 ms` | `warning` @16% | "Aceptable" |
| Lento | `> 150 ms` | `error` @16% | "Lenta" |

Tokens: `thresholds.latency = { goodMaxMs: 60, okMaxMs: 150 }`. Cualquier sección que cite
latencia (§2.1, §4.5 chip, §5 header, Diagnóstico §5.8/§7) **referencia estos valores**.

### 4.2 Tipografía

**Familia:** `Inter` (variable) como principal; fallback a `system` (San Francisco / Roboto).
Números tabulares activados (`font-variant-numeric: tabular-nums`) para latencia y contadores.
Inter por su legibilidad en tamaños pequeños y alto x-height para uso nocturno.

| Estilo | Tamaño (sp) | Altura línea | Peso | Tracking | Uso |
|--------|-------------|--------------|------|----------|-----|
| **Display** | 34 | 40 | 700 Bold | -0.5 | Pantallas de bienvenida / vacío |
| **H1** | 28 | 34 | 700 Bold | -0.3 | Título de pantalla |
| **H2** | 22 | 28 | 600 SemiBold | -0.2 | Secciones |
| **Título** | 17 | 24 | 600 SemiBold | 0 | Encabezado de tarjeta, título de modal |
| **Cuerpo** | 15 | 22 | 400 Regular | 0 | Texto general |
| **Cuerpo fuerte** | 15 | 22 | 600 SemiBold | 0 | Énfasis en cuerpo |
| **Etiqueta** | 13 | 18 | 600 SemiBold | 0.1 | Etiqueta de botón del deck, chips |
| **Caption** | 11 | 16 | 500 Medium | 0.3 | Latencia, metadatos, pies |
| **Badge** | 11 | 14 | 700 Bold | 0.4 | "REC" / "LIVE" en badges (texto blanco sobre fill) |

> El badge "REC"/"LIVE" usa el estilo **Badge** (11 sp **bold**, blanco) sobre el fill de
> estado (`recording.badge`/`state.live`), nunca 10 sp: 10 sp queda por debajo del mínimo de
> caption y del AA de texto pequeño.

### 4.3 Espaciado, radios y elevación

**Escala de espaciado (base 4):** `space.1` 4 · `space.2` 8 · `space.3` 12 · `space.4` 16 ·
`space.5` 20 · `space.6` 24 · `space.8` 32 · `space.10` 40 dp. **Gutter de rejilla del deck
= `layout.gridGutter` 12 dp.** Usos típicos: gap entre botones del deck = `gridGutter`
(12 dp); padding estándar de pantalla = `space.4` (16 dp); padding de modales/secciones =
`space.6` (24 dp).

**Tamaños táctiles (single-sourced en `sizing.touchTarget`):** `min` 48 · `comfortable` 56 ·
`deck` 64 · `handsFree` 80 dp. `hitSlop` 8 dp puede exceder el área visible.

**Radios:** `radius.sm` 8 (chips, inputs) · `radius.md` 12 (botón del deck, tarjetas) ·
`radius.lg` 20 (bottom sheets, modales) · `radius.full` 9999 (pills, FAB, avatares).

**Elevación / sombras:** en modo oscuro la profundidad se refuerza con **color de
superficie**; la sombra es sutil. En claro la sombra hace el trabajo principal **más una
hairline `border.default` 1 dp** en superficies elevadas (obligatoria, ver §4.1.2).

| Token | Y / Blur | Color (oscuro) | Color (claro) | Uso |
|-------|----------|----------------|---------------|-----|
| `elevation.e0` | — | — | — | Plano (background) |
| `elevation.e1` | 0 / 2 | `#000` @ 24% | `#0B0E14` @ 6% + hairline | Botón del deck, tarjeta |
| `elevation.e2` | 0 / 8 | `#000` @ 32% | `#0B0E14` @ 10% + hairline | FAB, chip flotante |
| `elevation.e3` | 0 / 16 | `#000` @ 40% | `#0B0E14` @ 16% + hairline | Bottom sheet, modal |

### 4.4 Iconografía

**Librería:** `Lucide` (`lucide-react-native`). Trazo geométrico consistente, ideal "pro-tool".

- **Tamaños:** 20 (inline / chips), 24 (estándar UI), 28 (botón del deck en celular),
  32 (botón del deck en tablet).
- **Grosor:** `strokeWidth` 2.0 estándar; 2.25 para íconos del deck (mejor presencia a
  distancia); 1.75 en captions.
- **Color:** hereda `text.high` salvo en categorías (usa `category.*` como tint) y estados
  (recording → `recording`; live → `state.live`).

Íconos base por tipo de acción:

| Tipo | Ícono Lucide | Variantes / estados |
|------|--------------|---------------------|
| **hotkey** | `Keyboard` | `Command`, `CornerDownLeft` para combos |
| **launch** | `AppWindow` | `Globe` (URL), `FileText` (archivo), `FolderOpen` |
| **obs** | `Video` | `Radio` (live), `Circle` (rec), `MicOff` (mute fuente), `Layers` (escena) |
| **media** | `Play` | `Pause`, `SkipForward`, `SkipBack`, `Square` (stop), `Volume2`, `VolumeX` (mute) |
| Conexión | `Wifi` | `WifiOff`, `Bluetooth` (Fase 2) |
| Edición | `Pencil` | `Plus`, `GripVertical` (reordenar), `Trash2` |

### 4.5 Componentes y estados

#### Botón del deck (componente central)

Mínimo 64×64 dp (`sizing.touchTarget.deck`), ideal cuadrado adaptable a la celda. **Anatomía:**
ícono (28/32 dp) centrado arriba + etiqueta (estilo Etiqueta, máx. 2 líneas) debajo. Padding
interno `space.2` (8 dp), radio `radius.md` (12 dp). Acento de categoría como borde inferior
de 3 dp o punto de 6 dp en esquina superior derecha (tint `category.*`).

| Estado | Fondo | Borde | Ícono / Texto | Extra |
|--------|-------|-------|---------------|-------|
| **Normal** | `surface` | `border.default` 1 dp | ícono tint `category.*`, texto `text.high` | `elevation.e1` |
| **Pulsado** | `surfaceElevated` | `border.strong` 1 dp | igual + brillo `+8%` | escala `transform.pressScale` (0.96), háptico Ligero |
| **Activo / Encendido** | `surface` + tint categoría `opacity.tint` (12%) | `category.*` 1.5 dp | ícono `category.*` lleno | check sutil 12 dp esquina |
| **Grabando (REC)** | `surface` | `recording` 2 dp **pulsante** (`pulse.recording` 1200 ms) | ícono `recording` | badge "REC" arriba-der: pill `recording.badge`, texto blanco estilo **Badge** (11 sp bold), punto pulsante |
| **En vivo (LIVE)** | `surface` | `state.live` 2 dp **fijo** | ícono `Radio` `state.live` | badge "LIVE": pill `state.live`, texto blanco estilo Badge |
| **Deshabilitado** | `surface` @ `opacity.disabled` (50%) | `border.default` 1 dp | `text.disabled` + ícono atenuado | sin sombra, sin háptico |
| **Error (último toque falló)** | `surface` | `error` 2 dp (`transform.shake` 4 px / 300 ms) | ícono `error` | toast de error + `AlertTriangle` 1.5 s |

**Indicador "grabando" pulsante:** borde `recording` animando opacidad 100% → 40% → 100%,
glow `1.0 → transform.glowMax` (1.04), `pulse.recording` (1200 ms) `ease-in-out`, loop
infinito. Badge "REC" con punto de 6 dp parpadeando a la misma cadencia. **"En vivo"** usa
`state.live` con borde **fijo** (no pulsa) para distinguirse a ciegas de "grabando".

#### Otros componentes (specs resumidas)

- **Barra superior:** alto 56 dp, fondo `background` (→ `surface` al hacer scroll). Izquierda:
  nombre del perfil activo (Título). Derecha: chip de conexión + `MoreVertical` 24 dp.
- **Chip de conexión / latencia:** pill `radius.full`, alto 28 dp, `Wifi` 16 dp + Caption con
  latencia (`tabular-nums`). Estados (umbral único `thresholds.latency`): **bueno** `success`
  @16% < 60 ms · **aceptable** `warning` @16% 60–150 ms · **lento** `error` @16% > 150 ms ·
  **reconectando** spinner `text.medium` (transitorio) · **desconectado** `WifiOff` `error`,
  toque → reintentar (persistente).
- **Tabs de perfil:** scroll horizontal de pills; activo `primary` @16% + indicador inferior
  2 dp. **Paginador de páginas:** dots 8 dp; activo `primary` pill 20 dp; swipe entre páginas.
- **FAB de edición:** `radius.full`, 56 dp, `primary`, `Pencil` 24 dp blanco, `elevation.e2`,
  abajo-derecha margen `space.4`. En modo edición muta a `accent` con `Check`.
- **Bottom sheet:** `surfaceElevated`, radio superior `radius.lg`, handle 36×4 dp, padding
  `space.6`, scrim `overlay`, slide-up `motion.duration.base` (260 ms), arrastrable para
  cerrar. **Modal centrado:** ancho máx 480 dp, `elevation.e3`, acciones a la derecha
  (secundaria texto + primaria botón).
- **Inputs:** alto 48 dp, `radius.sm`. Foco: `border.focus` 2 dp + label sube a Caption
  `primary`. Error: `error` 2 dp + mensaje Caption debajo.
- **Selector de color:** muestras 40×40 dp `radius.md`, gap `space.3`; seleccionado anillo
  `primary` 2 dp + check; incluye los 4 colores de categoría + paleta extendida + HSV/HEX.
- **Captura de hotkey:** zona ≥ 96 dp, borde punteado. Estados: *inactivo* "Toca para
  capturar atajo" · *capturando* borde `primary` pulsante "Presiona la combinación…" ·
  *capturado* chips de teclas (`Ctrl` + `Shift` + `M`) · *conflicto* borde `warning`
  "Este atajo ya está en uso".
- **Toasts:** ancho casi completo, abajo sobre el FAB, `radius.md`, barra izquierda 3 dp del
  color de estado + ícono 20 dp + Cuerpo. 3 s (4 s con acción).
- **Skeleton/loaders:** bloques `surface` con shimmer 1200 ms; botones del deck cargan como
  cuadrados `radius.md`. Con "reduce motion": opacidad estática 60% sin animación.

### 4.6 Movimiento y hápticos

- **Transformaciones (single-sourced en `transform`):** `pressScale` 0.96 (botón),
  `pressScaleFab` 0.94 (FAB), `dragScale` 1.05 (arrastrar en edición), `shake` 4 px / 300 ms
  (error), `jiggleDeg` 2° (modo edición), `glowMax` 1.04 (pulso grabando), `brightnessPressed`
  +8% (botón pulsado).
- **Duraciones (`motion.duration`):** `instant` 100 ms (feedback de pulsado) · `screen` 180 ms
  (transición de pantalla, ease-out) · `fast` 220 ms (estados/fades, splash fade+scale) ·
  `base` 260 ms (sheets/modales) · `slow` 320 ms (cambio de página). Toda animación
  per-pantalla referencia uno de estos valores (no hay timings sueltos).
- **Easings:** `standard` `cubic-bezier(0.2,0,0,1)` · `decelerate` `cubic-bezier(0,0,0,1)` ·
  `emphasized` `cubic-bezier(0.2,0,0,1.2)`. **`pulse.recording`** 1200 ms loop.
- **Hápticos (`expo-haptics`):** Ligero (toque de botón, swipe) · Medio (FAB, abrir sheet) ·
  Éxito (acción OK, conexión) · Error (fallo, desconexión) · Selección (cambiar perfil/tab).
- **Reduce motion (OS):** se desactivan escalas, shimmer, pulsos y slides; se conservan fades
  de 120 ms y los hápticos. El borde "grabando" pasa de pulsante a **estático sólido** + badge
  "REC" fijo; "en vivo" ya es fijo.
- **Reduce transparency / Increase contrast (OS):** los estados que usan tints (activo
  `opacity.tint` 12%, chips `opacity.stateChip` 16%) **se sustituyen por borde sólido del
  color de estado + fondo `surface` opaco**, sin transparencia. El scrim de modales pasa a
  sólido (`overlay` al 100% del HEX base).
- **Bold text (OS):** los pesos de etiqueta/badge suben un escalón (Etiqueta 600 → 700; Badge
  ya es 700); no se reduce tamaño para compensar.

### 4.7 Accesibilidad

- **Contraste AA:** todo texto ≥ 4.5:1 (normal) / ≥ 3:1 (≥ 18 sp o bold ≥ 14 sp). UI no
  textual (foco, íconos de estado, tints de categoría como ícono) ≥ 3:1. Verificado en §4.1
  con ratios reales (incluye REC badge blanco-sobre-`recording.badge` 5.7:1 y `state.live`).
- **Tamaños táctiles:** mínimo 48×48 dp; botón del deck ≥ 64 dp; modo "manos grandes" 80 dp
  (`sizing.touchTarget.handsFree`); separación mínima `space.2` entre objetivos; `hitSlop`
  8 dp puede exceder el área visible.
- **No depender solo del color (daltonismo):** cada estado combina color **+ ícono +
  texto/forma**. "Grabando" = rojo + badge "REC" + borde pulsante; "En vivo" = violeta + badge
  "LIVE" + borde fijo. Conexión = color + ícono `Wifi/WifiOff` + latencia. Categorías = color
  + ícono propio.
- **Lectores de pantalla:** cada botón expone `accessibilityRole="button"`,
  `accessibilityLabel` = etiqueta + tipo (ej. "Mutear micrófono, hotkey"),
  `accessibilityState={{ disabled, selected }}`; grabando/en vivo añaden
  `accessibilityValue={{ text: "Grabando" | "En vivo" }}`. Chips de conexión anuncian latencia
  y estado. Banners y toasts se anuncian con `accessibilityLiveRegion`.
- **Texto dinámico:** respeta `Dynamic Type` / `fontScale` hasta 1.3 con truncado a 2 líneas
  + tooltip. H1/H2 limitados para no romper layout.
- **Foco visible:** anillo `border.focus` 2 dp para navegación por teclado/hardware (tablets).

---

## 5. Inventario de pantallas (specs y estados)

> Tokens base (modo oscuro por defecto), métricas y umbrales de latencia: ver §4. Objetivo
> táctil mínimo 48 dp (ideal 64 dp; "manos grandes" 80 dp). Transición de pantalla
> `motion.duration.screen` (180 ms `ease-out`). Pulso REC `pulse.recording` (1200 ms loop).
> Latencia chip: umbral único `thresholds.latency` — < 60 ms `success` "Excelente" · 60–150 ms
> `warning` "Aceptable" · > 150 ms `error` "Lenta".
>
> **Cada pantalla declara explícitamente `States:`** cubriendo, como mínimo,
> *carga / vacío / error / sin-conexión* (más los específicos). Si un estado no aplica se
> marca "N/A" con motivo, para que la cobertura sea verificable.

### 5.1 Splash / Arranque
Pantalla completa centrada: logo 96 dp animado (fade+scale `motion.duration.fast` 220 ms),
wordmark "StreamDesck", progreso sutil a 1/3 inferior. Decisión automática en < 1.5 s; nunca
atrapar al usuario en Splash.
**States:**
- *carga:* spinner con delay 400 ms para evitar parpadeo.
- *sin sesión:* → Onboarding.
- *sesión + servidor alcanzable:* → Dashboard (reconexión silenciosa).
- *sin-conexión (sesión + servidor NO alcanzable, ya emparejado antes):* → Dashboard en "Sin
  conexión" (distinto de "sin sesión": conserva perfiles cacheados y muestra banner de
  reconexión, no manda a emparejar).
- *error de almacenamiento:* toast + Onboarding.
- *protocolo/versión incompatible (app o servidor desactualizado):* pantalla puente "Tu app o
  el servidor necesitan actualizarse para conectarse" + CTA "Cómo actualizar" + "Continuar sin
  conectar" (entra en modo sin conexión). No se queda en bucle de reintento.

### 5.2 Onboarding / Emparejamiento
Flujo en pasos (stack), header con título + "Atrás"/"Saltar", indicador de 4 puntos.
- **2.1 Bienvenida:** carrusel de 3 slides, CTA "Conectar mi PC" (64 dp), enlace "¿Cómo
  instalo el servidor en mi PC?".
- **2.2 Buscando servidores (mDNS):** radar/pulso central + lista que se puebla. **States:**
  *escaneando* "Esto suele tardar unos segundos…" · *vacío (~8 s)* "No encontramos tu PC.
  Verifica que el servidor esté abierto y que ambos estén en la **misma red WiFi**"
  (Reintentar / Escanear QR / IP manual) · *sin permiso de red local (iOS)* CTA "Abrir
  Ajustes" · *sin WiFi* CTA "Abrir WiFi" · *error* "No pudimos buscar en la red. Reintenta."
  Pull-to-refresh reinicia.
- **2.3 Lista de PCs:** tarjetas ≥ 64 dp (ícono PC, hostname, IP:puerto, chip "Nueva"/
  "Conocida", chevron). Conocida → reconecta directo; nueva → emparejar; versión incompatible
  → atenuada "Actualiza el servidor". Long-press → "Olvidar".
- **2.4 Escanear QR:** cámara a pantalla completa, reticle 240 dp, linterna, "Ingresar
  manualmente". **States:** *sin permiso* / *denegado permanente* (Abrir Ajustes) / *escaneando*
  / *QR inválido* (reticle rojo 600 ms) / *QR caducado*. Háptico `Success` al leer.
- **2.5 Conexión manual IP:puerto:** IP (teclado numérico), Puerto (default `8765`), switch
  "Recordar". Validación inline (IP malformada, puerto 1–65535), *inalcanzable* menciona
  firewall de Windows.
- **2.6 Emparejando:** stepper "Conectando… → Autenticando… → Sincronizando perfiles…".
  Éxito → check verde + háptico; *timeout* 10 s → error.
- **2.7 Error de emparejamiento:** ícono, causa probable, acciones (Reintentar / Cambiar
  método / Ver ayuda). Mensajes por causa: token rechazado, versión incompatible, firewall/
  puerto, red distinta, servidor caído.
- **2.8 Conectado:** check animado, "¡Conectado a **DESKTOP-LUIS**!", resumen (nombre, IP,
  latencia), CTA "Ir a mi Deck". Auto-avance 1.2 s; token persistido.

### 5.3 Dashboard / Deck principal (la rejilla) — pantalla más importante
**Layout:** header 56 dp (perfil activo a la izquierda → tap abre ProfileSwitcher; chip de
conexión + latencia; ícono Ajustes) · rejilla central (3×4, 4×6, 4×3, 5×3… gutter
`layout.gridGutter` 12 dp, adaptable a tablet en horizontal) · paginador de dots inferior
(swipe entre páginas) · FAB lápiz abajo-derecha → Modo edición.

**Estado de botones (feedback):**

| Estado | Indicación visual | Háptico |
|---|---|---|
| Reposo | fondo `surface`, acento sutil | — |
| Pressed | escala 0.96, brillo +8% | Ligero |
| Ejecutando | spinner overlay (400 ms+) | — |
| Éxito | flash borde `success` 300 ms | Éxito |
| Fallo | flash borde `error` + `transform.shake` (4 px) | Error |
| OBS grabando | borde `recording` **pulsante** 1200 ms + badge "REC" | — |
| OBS en vivo | borde `state.live` **fijo** + badge "LIVE" | — |
| Media reproduciendo | ícono play→pause, acento `primary` | — |
| Toggle activo (mute) | fondo invertido + ícono tachado | Ligero |

**States (pantalla):**
- *carga:* skeletons con shimmer + chip "Sincronizando…".
- *vacío primer uso:* ver §8.
- *vacío (página vacía, no primer uso):* slot "+" central "Esta página está vacía. Toca **+**
  para añadir tu primer botón."
- *error de acción:* flash `error` + snackbar con motivo (tabla de errores abajo).
- *sin-conexión vs reconectando (distinción visual obligatoria):*
  - **reconectando** (transitorio): banner `info`/`warning` con **spinner** "Reconectando con
    DESKTOP-LUIS…", botones atenuados pero el sistema intenta solo; sin botón manual.
    Háptico ninguno.
    El chip de conexión muestra spinner.
  - **desconectado / error** (persistente): banner `error` "Sin conexión con DESKTOP-LUIS.",
    botones atenuados (50%) y **no disparables** (tap → toast "Sin conexión: no se puede
    ejecutar"), **botón manual "Reconectar ahora"**. Al volver, banner verde efímero.

**Interacciones:** *tap* ejecuta (optimista) · *swipe* cambia página · *long-press* → menú
rápido (Editar/Duplicar/Mover/Eliminar) · *pull-to-refresh* re-sincroniza y mide latencia ·
*FAB* → Modo edición · *long-press en el header* → conmuta "manos grandes" (fast path, ver
§8.3) · "Mantener pantalla encendida" activable en Ajustes.

**Tabla de errores de acción (snackbars útiles):**

| Situación | Mensaje |
|---|---|
| OBS no conectado | "OBS no está conectado. Abre OBS y activa obs-websocket." |
| App/archivo no existe (launch) | "No se encontró la app o archivo. Revisa la ruta en el editor." |
| Escena inexistente (obs) | "La escena ya no existe. Edita el botón y elige otra." |
| Hotkey bloqueada | "Windows bloqueó el atajo. Ejecuta el servidor como administrador." |
| Acción sin conexión | "Sin conexión: no se puede ejecutar." |
| Timeout de acción | "La PC no respondió. Reintenta o revisa la conexión." |

### 5.4 Gestor de perfiles
Lista vertical (drag handle, nombre, contador "N páginas · M botones", menú "⋮"), header
"Perfiles" + "+ Nuevo", badge "Activo". Acciones: nuevo (nombre + tamaño de rejilla),
renombrar (máx. 24 chars), duplicar ("(copia)"), eliminar (confirmación "¿Eliminar
**Gaming**? Se borrarán sus 3 páginas y 14 botones. Esta acción no se puede deshacer";
deshabilitado si es el único), reordenar (drag, háptico Ligero), activar (tap → vuelve al
Dashboard).
**States:**
- *carga:* skeletons de filas (3) con shimmer.
- *vacío:* solo ocurre tras borrar todos salvo el activo; como nunca hay cero perfiles, el
  estado "cero" es N/A — pero se muestra *un solo perfil* con eliminar deshabilitado y nota
  "Necesitas al menos un perfil."
- *error de sincronización de perfil:* fila con ícono `error` + "No se pudo sincronizar este
  perfil" + "Reintentar"; el resto de la lista sigue usable.
- *sin-conexión:* edición local en cola "Se aplicará al reconectar".

### 5.5 Modo edición de la rejilla
Misma rejilla en "modo editor": header → barra de edición ("Listo", "Editando · Página 1/3",
"⋮", **toggle "manos grandes"** en la barra). Botones con overlay (handle + "✕"), slots vacíos
"+", barra inferior de páginas con miniaturas + "+ Página". Selector de tamaño
(3×4 / 4×4 / 4×6 / 4×3 / 5×3) con vista previa. Eliminar con "Deshacer" 5 s.
**States:**
- *carga:* skeleton de rejilla editable.
- *edición:* botones con `transform.jiggleDeg` (2°) jiggle.
- *arrastrando:* botón elevado (sombra + `transform.dragScale` 1.05), celdas destino
  resaltadas, fichas se reacomodan en vivo.
- *cambio de tamaño con pérdida:* diálogo "La nueva rejilla 4×3 no cabe 2 botones. ¿Moverlos a
  una página nueva o eliminarlos?"
- *error al guardar reorden / conflicto de `rev`:* mismo camino que el editor de botón (§6) —
  si el ACK llega con `rev` distinta o NACK, se revierte el reorden local, toast "El layout
  cambió en la PC. Reintenta tus cambios." y se recarga el layout canónico.
- *vacío (página sin botones en edición):* slots "+" en toda la página, sin error.
- *sin-conexión:* cola local + "Cambios pendientes".

### 5.6 Editor de botón
Sheet a pantalla completa. Arriba: **vista previa en vivo** (tamaño real, refleja icono/
etiqueta/color/estado). Secciones: 1) Tipo (segmented: Hotkey · Launch · OBS · Media) ·
2) Formulario por tipo · 3) Apariencia (etiqueta máx. 20 chars, icono → Biblioteca, color) ·
barra inferior "Cancelar / Probar / Guardar".

**Formularios por tipo:**

| Tipo | Campos | Notas |
|---|---|---|
| **hotkey** | Captura de combo ("Grabar atajo" → chips `Ctrl + Shift + M`), "repetir al mantener" | Evita combos vacíos; `Esc` cancela; "Regrabar" reinicia. |
| **launch** | App (lista detectada) / Archivo (ruta, "Examinar") / URL (`http(s)://`) | Un destino por botón; ícono auto de la app/URL. |
| **obs** | Operación (Cambiar escena · Iniciar/Parar grabación · Iniciar/Parar streaming · Mutear fuente) + Objetivo (escena/fuente desde OBS) | Sin OBS: "Conecta OBS para ver tus escenas" + entrada manual. |
| **media** | Operación (Play/Pausa · Siguiente · Anterior · Stop · Vol ± · Mute) | Sin objetivo; control del sistema. |

**States:**
- *carga remota:* skeleton "Cargando desde tu PC…".
- *vacío:* sin escenas / sin apps detectadas → entrada manual + nota.
- *error:* validación inline; "Probar" falla → snackbar (misma tabla de §5.3).
- *conflicto de `rev` al guardar:* NACK/timeout revierte + toast "No se pudo guardar,
  reintentar" (ver §6).
- *sin-conexión:* "Probar" deshabilitado; guardar permitido (se sincroniza luego). "Probar"
  ejecuta en la PC sin guardar.

### 5.7 Biblioteca / Selector de iconos
Sheet con buscador (debounce 200 ms), chips de categorías (Multimedia, OBS/Streaming, Apps,
Flechas, Sistema, Emojis, Recientes), rejilla virtualizada (celda ≥ 56 dp, 4–6 columnas),
footer "Subir imagen" + "Quitar icono". El tint del icono aplica el color del botón.
**States:**
- *carga:* skeleton de rejilla.
- *vacío (sin resultados de búsqueda):* "Sin resultados para '_xyz_'…".
- *vacío de "Recientes" (aún sin uso):* el chip Recientes muestra "Aún no usaste iconos. Los
  que elijas aparecerán aquí." (no se oculta el chip; persiste por dispositivo).
- *error de imagen:* "Usa PNG/SVG de menos de 1 MB".
- *sin-conexión:* set local disponible (los iconos base no requieren PC).

### 5.8 Ajustes
Lista agrupada; pie con versión + "Hecho con ♥". El **árbol de rutas y el contenido canónico
de cada ajuste viven en §7** (fuente única de verdad); esta sección solo resume la UI. Donde
§7 y §5.8 podrían divergir, **manda §7**.

Subpantallas (resumen UI; ver §7 para la lista completa de controles):
- **Conexión/Dispositivo** → detalle en §7 `/settings/connection`. Incluye **Diagnóstico de
  conexión** (matriz de resultados, ver §7).
- **Apariencia** → detalle en §7 `/settings/appearance`. Incluye Tema, Densidad, Tamaño de
  objetivo táctil (48/56/64/**80 "manos grandes"**), rejilla por defecto (incluida **4×3**),
  Alto contraste, Mostrar nombres de botón. Cambios en vivo con preview de mini-rejilla.
- **Comportamiento** → detalle en §7 `/settings/behavior`. Incluye Hápticos, Confirmaciones,
  Mantener pantalla encendida, Orientación, **Bloqueo de edición (PIN)**, Repetición de hotkey.
- **Acerca de / Ayuda** → detalle en §7 `/settings/about`. "Primeros pasos" **reabre los coach
  marks y restaura el perfil de ejemplos** (cross-ref §8.1); instalar servidor; exportar logs;
  Diagnóstico (cross-ref §7).

### Notas transversales (aplican a todas las pantallas)
- **Empty-states amigables:** ilustración ligera + frase de valor + un solo CTA; nunca
  callejón sin salida; tono cercano en segunda persona.
- **Mensajes de error:** *qué pasó + por qué + qué hacer*, con acción de recuperación
  (Reintentar / Abrir Ajustes / Cambiar método); sin tecnicismos salvo en Diagnóstico.
- **Sin conexión (global):** banner persistente, cola optimista y reconexión con back-off;
  el deck nunca se "rompe", solo se atenúa. Distinguir *reconectando* (spinner, transitorio)
  de *desconectado* (manual, persistente) en toda la app.

---

## 6. Mapa de navegación

Arquitectura con `expo-router` (grupos `(auth)`, `(app)`, `(modals)`):

```
/                              Gate de conexión (decide a dónde ir)
│
├── (auth)                     Flujo sin conexión establecida
│   ├── /pair                  Hub de emparejamiento (elige método)
│   ├── /pair/scan             Escaneo de QR (cámara)
│   ├── /pair/manual           IP + puerto manuales
│   └── /pair/discover         Descubrimiento mDNS (lista de PCs)
│
├── (app)                      Requiere conexión activa (Tabs: Deck | Perfiles | Editar | Ajustes)
│   ├── /deck                  Deck activo (redirige a página por defecto)
│   ├── /deck/[pageId]         Página concreta de botones
│   ├── /profiles              Selector de perfiles
│   ├── /edit                  Modo edición del deck (rejilla editable)
│   ├── /settings              Hub de ajustes
│   ├── /settings/connection   Conexión y emparejamiento (incl. diagnóstico)
│   ├── /settings/appearance   Apariencia (tema, rejilla, manos grandes)
│   ├── /settings/behavior     Comportamiento (reconexión, háptica, confirmaciones, PIN)
│   └── /settings/about        Acerca de / diagnóstico
│
└── (modals)                   Presentación modal (sheet)
    ├── /edit/button/new        Crear botón (editor)
    ├── /edit/button/[buttonId] Editar botón existente
    ├── /icons                  Selector de íconos (formSheet sobre el editor)
    ├── /pin                    Establecer / introducir PIN de edición
    └── /page/new               Crear / renombrar página
```

**Patrones de navegación:**

| Patrón | Cuándo | Ejemplos |
|---|---|---|
| **Tabs** | Raíz post-conexión, secciones de igual jerarquía | Deck · Perfiles · Editar · Ajustes |
| **Stack** | Drill-down jerárquico (mantiene back gesture) | `/settings → /settings/connection`; `/deck → /deck/[pageId]` |
| **Modal** | Tarea focalizada, se descarta deslizando | `/edit/button/new`, `/edit/button/[buttonId]`, `/page/new`, `/pin` |
| **formSheet** | Sub-selección invocada desde otro modal | `/icons` (sobre el editor) |
| **Bottom-sheet ligero** | Acciones rápidas sin ruta propia | menú de long-press, selector rápido de perfil |

Regla: si la pantalla **completa una tarea y vuelve al mismo sitio** → modal; si **profundiza
en una jerarquía** → stack.

**Gate de conexión (defensa en dos capas):** `index.tsx` lee token (SecureStore) + estado:
sin token → `/pair`; con token → intenta WebSocket (handshake, timeout 3–5 s) → OK `/deck`,
falla LAN `/pair/discover` con banner "Reconectando…", token inválido `/pair` (limpia). Guard
en `(app)/_layout.tsx`: si `status === 'unpaired'` → `<Redirect href="/pair" />` preservando
`returnTo`. Estado global: `unpaired | connecting | connected | reconnecting | error` (la UI
del Dashboard distingue visualmente `reconnecting` de `error`, ver §5.3). Deep links
(`scheme: "streamdesck"`) a rutas `(app)` pasan siempre por el gate.

**Flujo editar botón:** `/deck/[pageId]` (long-press o tab Editar) → `/edit` → tap botón/slot
"+" → modal `/edit/button/[buttonId]|new` (icono abre `/icons` como formSheet encima) →
Guardar → validación local (zod) → SYNC con PC (`button.upsert`, optimistic + ACK con nueva
`rev`) → cierra modal; NACK/timeout revierte + toast "No se pudo guardar, reintentar". La PC
es la fuente de verdad: el layout canónico llega por broadcast `layout.updated { rev }`. El
**mismo manejo de conflicto de `rev`** aplica al reorden en `/edit` (§5.5).

---

## 7. Rutas de configuración (IA de Ajustes) — fuente única de verdad

Esta sección es **canónica** para todo ajuste. §5.8 solo resume la UI y remite aquí.

- **`/settings`** — Hub (lista de secciones + estado de conexión arriba).
- **`/settings/connection`** — Estado (PC, IP, latencia ms con `thresholds.latency`);
  transporte WiFi/LAN · BLE (Fase 2, deshabilitado, "Próximamente"); Re-emparejar (→ `/pair`);
  Olvidar esta PC (destructivo); Puerto/host (solo lectura); Reconectar ahora; **Diagnóstico de
  conexión** (ver matriz abajo).
- **`/settings/appearance`** — Tema (Oscuro default · Claro · Sistema); Rejilla por defecto
  (**3×4 · 4×4 · 4×6 · 4×3 · 5×3 · Auto tablet**); Densidad (Cómoda · Compacta); **Tamaño de
  objetivo táctil (48 · 56 · 64 · 80 "manos grandes")** — el 80 dp es el toggle de manos
  grandes y vive aquí además del fast path de §8.3; Tamaño de etiqueta (S · M · L); Mostrar
  nombres de botón; Alto contraste.
- **`/settings/behavior`** — Reconexión automática; Timeout de reconexión (3 · 5 · 10 s);
  Feedback háptico (Apagado · Ligero · Medio · Fuerte); Confirmar acciones destructivas;
  Mantener pantalla encendida; Orientación (Auto · Vertical · Horizontal); Vibrar/Sonido al
  ejecutar; **Bloqueo de edición (PIN para `/edit`)** (ver flujo abajo); Repetición de hotkey
  al mantener.
- **`/settings/about`** — Versión de app y protocolo; estado del agente PC (handshake,
  versión); "Primeros pasos" (reabre coach marks + restaura perfil de ejemplos, §8.1); instalar
  servidor; solución de problemas; exportar logs; licencias open source; privacidad y términos.

**Matriz de resultados del Diagnóstico de conexión** (el diseñador dibuja cada estado):

| Resultado | Copy | Acción |
|---|---|---|
| `latency-ok` | "Todo en orden. Latencia 42 ms." | — |
| `latency-high` | "Conecta pero va lento (210 ms). Acércate al router o usa 5 GHz." | Reintentar |
| `port-blocked` | "El puerto 8765 está bloqueado. Revisa el firewall de Windows." | Ver guía firewall |
| `wrong-network` | "Tu teléfono y tu PC están en redes distintas. Conéctate al mismo WiFi." | Abrir WiFi |
| `server-down` | "No encontramos el servidor de StreamDesck. Ábrelo en tu PC." | Cómo iniciar |
| `obs-down` | "Conexión OK, pero OBS no responde. Abre OBS y activa obs-websocket." | Abrir guía OBS |

**Flujo PIN — Bloqueo de edición** (modal `/pin`, requerido por §6 y §2.3):
- *Establecer PIN:* "Crea un PIN de 4 dígitos para bloquear la edición del deck." → confirmar
  repitiendo. Háptico Éxito.
- *Introducir PIN (al entrar a `/edit` con bloqueo activo):* teclado numérico, 4 puntos; 3
  intentos fallidos → espera 30 s + shake.
- *Olvidé mi PIN:* "Puedes restablecerlo re-emparejando con tu PC" (la PC, fuente de verdad,
  autoriza el reset) → CTA "Re-emparejar". No hay backend de cuentas, así que el reset pasa por
  el dispositivo de confianza.
- *Desactivar:* pide el PIN actual una vez.

---

## 8. Dashboard amigable (primer uso, coach marks, accesibilidad, manos grandes)

El Dashboard debe ser acogedor para un recién llegado y **disparar la primera acción en
< 30 s**. Diseña explícitamente lo siguiente:

### 8.1 Primer uso (onboarding contextual del deck)
- **Perfil "Ejemplos" precargado, no destructivo y restaurable.** Trae botones representativos
  de cada tipo, listos para tocar. Editar o borrar uno **no rompe nada**: el perfil "Ejemplos"
  puede **restaurarse en cualquier momento** desde Ajustes → "Primeros pasos" → "Restaurar
  perfil de ejemplos" (recrea el deck de muestra sin tocar los perfiles del usuario).
  - **Mazo de Camila (streamer), 6 botones:** 🎬 *Cambiar escena* (obs) · 🔴 *Iniciar grabación*
    (obs) · 🔇 *Silenciar mic* (hotkey `Ctrl+Shift+M`) · 🚀 *Abrir OBS* (launch) · ⏯ *Play/Pausa*
    (media) · ⏭ *Siguiente* (media).
  - **Mazo de Daniela (trabajo) "Reuniones", 4 botones:** 🔇 *Mute* (hotkey) · 🎥 *Cámara on/off*
    (hotkey) · 🖥 *Compartir pantalla* (hotkey) · ✋ *Levantar la mano* (hotkey). Ambos mazos
    aparecen como páginas del perfil "Ejemplos" para que **las dos personas se reconozcan al
    primer arranque**.
  - Cada botón con su color de categoría e ícono Lucide propio.
- **Coach marks** (3 pasos, descartables, respetan "reduce motion"):
  1. Sobre un botón: "Toca para ejecutar en tu PC."
  2. Sobre el FAB: "Personaliza tu deck aquí."
  3. Sobre el header: "Cambia de perfil y revisa tu conexión."
  - **Trigger:** primer arranque con sesión válida (no en sin-conexión).
  - **Persistencia de descarte:** flag **por dispositivo** (`coachMarksSeen`), no por cuenta.
  - **Re-entrada:** Ajustes → "Primeros pasos" los reabre (cross-ref §5.8/§7).
  - **Si el usuario toca un botón real durante un coach mark:** el botón **se ejecuta
    normalmente** (no se bloquea la acción) y el coach mark avanza al siguiente paso; nunca se
    interpone entre el usuario y su primera acción.
- **Gran botón "+"**: en cualquier hueco vacío, un slot "+" prominente (mismo tamaño que un
  botón, borde punteado `accent`) que invita a crear → abre el Editor de botón.
- **Señal de éxito de la primera acción (< 30 s):** al ejecutarse correctamente el primer toque,
  háptico **Éxito** + toast "¡Funcionó! Tu PC recibió la orden." El éxito del primer uso se
  **diseña**, no se asume.

### 8.2 Empty state amigable (sin botones, no primer uso)
Ilustración ligera (deck "apagado"), título "Tu deck está listo para personalizarse",
subtítulo "Añade botones para controlar OBS, tu música, apps y atajos.", **CTA grande "+
Añadir botón"** y enlace secundario "Cargar plantilla de ejemplo". Nunca un callejón sin
salida.

### 8.3 Modo "manos grandes" (sugerido en primer uso)
Toggle que **sube objetivos táctiles a 80 dp** (`sizing.touchTarget.handsFree`), reduce
columnas y agranda etiquetas. Ideal para tablets, uso a distancia, o tocar a ciegas mientras
se mira la pantalla del juego / la videollamada. **Se activa sin menús profundos** por **tres
vías reales**:
1. **Fast path 1 — long-press en el header** del Dashboard conmuta manos grandes al instante
   (háptico Medio + toast "Manos grandes activado").
2. **Fast path 2 — toggle en la barra de edición** (`/edit`, ver §5.5).
3. Ajustes → Apariencia (control persistente, §7).
La promesa "activable sin menús profundos" queda respaldada por los fast paths 1 y 2.

### 8.4 Accesibilidad del Dashboard
Hereda toda §4.7: contraste AA, objetivos ≥ 48 dp (ideal 64 dp; 80 dp en manos grandes),
`accessibilityLabel` por botón con **tipo + etiqueta + estado** (ej. "OBS, Iniciar grabación,
grabando"), respeto a "reducir movimiento" (jiggle y pulso → estado estático, color se
mantiene), respeto a "reducir transparencia / alto contraste" (tints → borde sólido, §4.6),
foco visible para teclado externo en tablets. El banner de "sin conexión" y los toasts se
anuncian a lectores de pantalla (`accessibilityLiveRegion`); el chip de conexión anuncia
latencia y estado.

---

## 9. Entregables

### 9.1 Mockups por pantalla — matriz explícita

Diseña cada pantalla en los formatos marcados. **R = requerido · O = opcional · N/A = no
aplica.** "donde aplique" queda eliminado: la matriz es el contrato.

**Dimensiones de lienzo objetivo** (para que los mockups sean comparables):
- **Phone vertical:** 393 × 852 (referencia iPhone 14/15 lógico).
- **Phone horizontal:** 852 × 393.
- **Tablet horizontal:** 1280 × 800. Rejilla 4×6 (deck denso de Camila) y **4×3** (deck de
  trabajo de Daniela) se entregan ambas para el Dashboard.

| Pantalla | Vertical (phone) | Horizontal (phone) | Tablet (4×6 / 4×3) |
|---|---|---|---|
| Splash | R | O | O |
| Onboarding 2.1–2.8 | R | O | O |
| **Dashboard / Deck** | R | R | **R (4×6 y 4×3)** |
| Dashboard primer uso (coach marks + ejemplos) | R | O | R (4×6 y 4×3) |
| Dashboard sin-conexión / reconectando | R | O | O |
| Perfiles | R | O | O |
| Modo edición | R | R | R (4×6 y 4×3) |
| Editor de botón (sheet) | R | R | R |
| Biblioteca de iconos (sheet) | R | O | O |
| Ajustes (hub + subpantallas) | R | O | O |
| Diagnóstico de conexión (matriz §7) | R | N/A | N/A |
| PIN (establecer / introducir) | R | N/A | N/A |

Para cada mockup incluye los **estados** documentados (normal / pulsado / activo / grabando /
en vivo / deshabilitado / error / cargando / vacío / sin-conexión) según apliquen a esa
pantalla (§5 `States:`).

### 9.2 Sistema de diseño documentado
Paleta (oscuro + claro + categorías, **con su columna de contraste real**), tipografía,
espaciado, radios, elevación, iconografía, todos los componentes y sus estados (§4.5),
movimiento/hápticos y la guía de accesibilidad (§4.7). Entrégalo como referencia navegable con
ejemplos visuales de cada componente, incluyendo los badges "REC"/"LIVE" y los estados
reconectando vs desconectado.

### 9.3 Design tokens en TS y JSON
Un objeto de tema consumible por React Native, con `palette`, `spacing`, `sizing`, `layout`,
`radii`, `typography`, `motion` (incl. `transform`, `opacity`), `thresholds`, `darkTheme`,
`lightTheme`, `category.*`, `state.live`, `recording.badge` y `elevation` (con `e0`). **Todo
valor citado en el prompt vive en los token files** (no solo en prosa): tamaños táctiles,
gutter, manos grandes, umbrales de latencia, opacidades de tint/chip/disabled, transformaciones
(shake/jiggle/glow), y los colores `state.live` / `recording.badge`.

**`theme.ts`**
```ts
// theme.ts — StreamDesck design tokens
export const palette = {
  // neutrales oscuro
  ink900: '#0B0E14', ink800: '#151A23', ink700: '#1E2530', ink600: '#2A323F',
  ink500: '#3A4456', ink400: '#5B6472', ink300: '#A7B0BE', ink050: '#F5F7FA',
  // neutrales claro
  paper000: '#FFFFFF', paper050: '#F4F6FA', paper200: '#E1E6ED',
  paper300: '#C7CED8', paper500: '#9AA4B2', paper700: '#4A5462',
  // marca / estados
  blue500: '#4C8DFF', blue600: '#3B72D9', blueLight: '#60A5FA', teal400: '#22D3A8',
  green400: '#34D399', red500: '#FF4D4F', redBadge: '#C81E1E', red400: '#F87171',
  amber400: '#FBBF24', violetLive: '#A855F7', violetLiveLight: '#9333EA',
  // categorías
  violet400: '#A78BFA', sky400: '#38BDF8', rose400: '#FB7185', emerald400: '#34D399',
} as const;

export const spacing = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, s6: 24, s8: 32, s10: 40 } as const;
export const radii = { sm: 8, md: 12, lg: 20, full: 9999 } as const;

export const sizing = {
  touchTarget: { min: 48, comfortable: 56, deck: 64, handsFree: 80 },
  hitSlop: 8, iconInline: 20, iconUI: 24, iconDeckPhone: 28, iconDeckTablet: 32,
} as const;

export const layout = {
  gridGutter: 12, screenPadding: 16, sheetPadding: 24, topBar: 56, fab: 56,
  // rejillas seleccionables (cols × rows)
  grids: { '3x4': [3, 4], '4x4': [4, 4], '4x6': [4, 6], '4x3': [4, 3], '5x3': [5, 3] },
} as const;

export const thresholds = {
  latency: { goodMaxMs: 60, okMaxMs: 150 }, // > okMaxMs = lento
  handshakeTimeoutMs: 5000, actionTimeoutMs: 10000,
} as const;

export const opacity = {
  tint: 0.12, stateChip: 0.16, disabled: 0.5, scrimDark: 0.6, scrimLight: 0.45,
  skeletonReduceMotion: 0.6,
} as const;

export const transform = {
  pressScale: 0.96, pressScaleFab: 0.94, dragScale: 1.05, glowMax: 1.04,
  jiggleDeg: 2, brightnessPressed: 0.08,
  shake: { amplitudePx: 4, durationMs: 300 },
} as const;

export const typography = {
  fontFamily: 'Inter',
  display:    { fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.5 },
  h1:         { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.3 },
  h2:         { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.2 },
  title:      { fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: 0 },
  body:       { fontSize: 15, lineHeight: 22, fontWeight: '400', letterSpacing: 0 },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '600', letterSpacing: 0 },
  label:      { fontSize: 13, lineHeight: 18, fontWeight: '600', letterSpacing: 0.1 },
  caption:    { fontSize: 11, lineHeight: 16, fontWeight: '500', letterSpacing: 0.3 },
  badge:      { fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 0.4 },
} as const;

export const motion = {
  duration: { instant: 100, screen: 180, fast: 220, base: 260, slow: 320 },
  easing: { standard: [0.2, 0, 0, 1], decelerate: [0, 0, 0, 1], emphasized: [0.2, 0, 0, 1.2] },
  pulseRecording: 1200,
} as const;

const categories = {
  hotkey: { dark: palette.violet400, light: '#7C3AED' },
  launch: { dark: palette.sky400,    light: '#0284C7' },
  obs:    { dark: palette.rose400,   light: '#E11D48' },
  media:  { dark: palette.emerald400, light: '#059669' },
} as const;

export const darkTheme = {
  mode: 'dark',
  colors: {
    bg: { background: palette.ink900, surface: palette.ink800, surfaceElevated: palette.ink700, overlay: 'rgba(0,0,0,0.60)' },
    primary: palette.blue500, primaryPressed: palette.blue600, accent: palette.teal400,
    success: palette.green400,
    recording: palette.red500, recordingBadge: palette.redBadge, stateLive: palette.violetLive,
    warning: palette.amber400, error: palette.red400, info: palette.blueLight,
    text: { high: palette.ink050, medium: palette.ink300, disabled: palette.ink400 },
    border: { default: palette.ink600, strong: palette.ink500, focus: palette.blue500 },
    category: { hotkey: categories.hotkey.dark, launch: categories.launch.dark, obs: categories.obs.dark, media: categories.media.dark },
  },
  elevation: {
    e0: { shadowOpacity: 0, elevation: 0 },
    e1: { shadowColor: '#000', shadowOpacity: 0.24, shadowRadius: 2,  shadowOffset: { width: 0, height: 1 }, elevation: 2 },
    e2: { shadowColor: '#000', shadowOpacity: 0.32, shadowRadius: 8,  shadowOffset: { width: 0, height: 4 }, elevation: 6 },
    e3: { shadowColor: '#000', shadowOpacity: 0.40, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  },
  // en oscuro no se requiere hairline en superficies elevadas
  elevatedHairline: false,
  spacing, radii, sizing, layout, thresholds, opacity, transform, typography, motion,
} as const;

export const lightTheme = {
  mode: 'light',
  colors: {
    bg: { background: palette.paper050, surface: palette.paper000, surfaceElevated: palette.paper000, overlay: 'rgba(11,14,20,0.45)' },
    primary: '#1F6FEB', primaryPressed: '#1A5FCC', accent: '#0E9F7E',
    success: '#157F4B',
    recording: '#D92D2F', recordingBadge: palette.redBadge, stateLive: palette.violetLiveLight,
    warning: '#B45309', error: '#C0341D', info: '#1F6FEB',
    text: { high: palette.ink900, medium: palette.paper700, disabled: palette.paper500 },
    border: { default: palette.paper200, strong: palette.paper300, focus: '#1F6FEB' },
    category: { hotkey: categories.hotkey.light, launch: categories.launch.light, obs: categories.obs.light, media: categories.media.light },
  },
  elevation: {
    e0: { shadowOpacity: 0, elevation: 0 },
    e1: { shadowColor: '#0B0E14', shadowOpacity: 0.06, shadowRadius: 2,  shadowOffset: { width: 0, height: 1 }, elevation: 1 },
    e2: { shadowColor: '#0B0E14', shadowOpacity: 0.10, shadowRadius: 8,  shadowOffset: { width: 0, height: 4 }, elevation: 4 },
    e3: { shadowColor: '#0B0E14', shadowOpacity: 0.16, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 10 },
  },
  // en claro, toda superficie elevada lleva hairline border.default 1 dp (la sombra es casi invisible)
  elevatedHairline: true,
  spacing, radii, sizing, layout, thresholds, opacity, transform, typography, motion,
} as const;

export type Theme = typeof darkTheme;
export const themes = { dark: darkTheme, light: lightTheme };
```

**`tokens.json`** (equivalente)
```json
{
  "spacing": { "s1": 4, "s2": 8, "s3": 12, "s4": 16, "s5": 20, "s6": 24, "s8": 32, "s10": 40 },
  "radii": { "sm": 8, "md": 12, "lg": 20, "full": 9999 },
  "sizing": {
    "touchTarget": { "min": 48, "comfortable": 56, "deck": 64, "handsFree": 80 },
    "hitSlop": 8, "iconInline": 20, "iconUI": 24, "iconDeckPhone": 28, "iconDeckTablet": 32
  },
  "layout": {
    "gridGutter": 12, "screenPadding": 16, "sheetPadding": 24, "topBar": 56, "fab": 56,
    "grids": { "3x4": [3, 4], "4x4": [4, 4], "4x6": [4, 6], "4x3": [4, 3], "5x3": [5, 3] }
  },
  "thresholds": {
    "latency": { "goodMaxMs": 60, "okMaxMs": 150 },
    "handshakeTimeoutMs": 5000, "actionTimeoutMs": 10000
  },
  "opacity": {
    "tint": 0.12, "stateChip": 0.16, "disabled": 0.5, "scrimDark": 0.6, "scrimLight": 0.45,
    "skeletonReduceMotion": 0.6
  },
  "transform": {
    "pressScale": 0.96, "pressScaleFab": 0.94, "dragScale": 1.05, "glowMax": 1.04,
    "jiggleDeg": 2, "brightnessPressed": 0.08,
    "shake": { "amplitudePx": 4, "durationMs": 300 }
  },
  "typography": {
    "fontFamily": "Inter",
    "display":    { "fontSize": 34, "lineHeight": 40, "fontWeight": "700", "letterSpacing": -0.5 },
    "h1":         { "fontSize": 28, "lineHeight": 34, "fontWeight": "700", "letterSpacing": -0.3 },
    "h2":         { "fontSize": 22, "lineHeight": 28, "fontWeight": "600", "letterSpacing": -0.2 },
    "title":      { "fontSize": 17, "lineHeight": 24, "fontWeight": "600", "letterSpacing": 0 },
    "body":       { "fontSize": 15, "lineHeight": 22, "fontWeight": "400", "letterSpacing": 0 },
    "bodyStrong": { "fontSize": 15, "lineHeight": 22, "fontWeight": "600", "letterSpacing": 0 },
    "label":      { "fontSize": 13, "lineHeight": 18, "fontWeight": "600", "letterSpacing": 0.1 },
    "caption":    { "fontSize": 11, "lineHeight": 16, "fontWeight": "500", "letterSpacing": 0.3 },
    "badge":      { "fontSize": 11, "lineHeight": 14, "fontWeight": "700", "letterSpacing": 0.4 }
  },
  "motion": {
    "duration": { "instant": 100, "screen": 180, "fast": 220, "base": 260, "slow": 320 },
    "easing": { "standard": [0.2, 0, 0, 1], "decelerate": [0, 0, 0, 1], "emphasized": [0.2, 0, 0, 1.2] },
    "pulseRecording": 1200
  },
  "themes": {
    "dark": {
      "elevatedHairline": false,
      "colors": {
        "bg": { "background": "#0B0E14", "surface": "#151A23", "surfaceElevated": "#1E2530", "overlay": "rgba(0,0,0,0.60)" },
        "primary": "#4C8DFF", "primaryPressed": "#3B72D9", "accent": "#22D3A8",
        "success": "#34D399",
        "recording": "#FF4D4F", "recordingBadge": "#C81E1E", "stateLive": "#A855F7",
        "warning": "#FBBF24", "error": "#F87171", "info": "#60A5FA",
        "text": { "high": "#F5F7FA", "medium": "#A7B0BE", "disabled": "#5B6472" },
        "border": { "default": "#2A323F", "strong": "#3A4456", "focus": "#4C8DFF" },
        "category": { "hotkey": "#A78BFA", "launch": "#38BDF8", "obs": "#FB7185", "media": "#34D399" }
      },
      "elevation": {
        "e0": { "shadowOpacity": 0, "elevation": 0 },
        "e1": { "shadowColor": "#000000", "shadowOpacity": 0.24, "shadowRadius": 2,  "shadowOffset": { "width": 0, "height": 1 }, "elevation": 2 },
        "e2": { "shadowColor": "#000000", "shadowOpacity": 0.32, "shadowRadius": 8,  "shadowOffset": { "width": 0, "height": 4 }, "elevation": 6 },
        "e3": { "shadowColor": "#000000", "shadowOpacity": 0.40, "shadowRadius": 16, "shadowOffset": { "width": 0, "height": 8 }, "elevation": 12 }
      }
    },
    "light": {
      "elevatedHairline": true,
      "colors": {
        "bg": { "background": "#F4F6FA", "surface": "#FFFFFF", "surfaceElevated": "#FFFFFF", "overlay": "rgba(11,14,20,0.45)" },
        "primary": "#1F6FEB", "primaryPressed": "#1A5FCC", "accent": "#0E9F7E",
        "success": "#157F4B",
        "recording": "#D92D2F", "recordingBadge": "#C81E1E", "stateLive": "#9333EA",
        "warning": "#B45309", "error": "#C0341D", "info": "#1F6FEB",
        "text": { "high": "#0B0E14", "medium": "#4A5462", "disabled": "#9AA4B2" },
        "border": { "default": "#E1E6ED", "strong": "#C7CED8", "focus": "#1F6FEB" },
        "category": { "hotkey": "#7C3AED", "launch": "#0284C7", "obs": "#E11D48", "media": "#059669" }
      },
      "elevation": {
        "e0": { "shadowOpacity": 0, "elevation": 0 },
        "e1": { "shadowColor": "#0B0E14", "shadowOpacity": 0.06, "shadowRadius": 2,  "shadowOffset": { "width": 0, "height": 1 }, "elevation": 1 },
        "e2": { "shadowColor": "#0B0E14", "shadowOpacity": 0.10, "shadowRadius": 8,  "shadowOffset": { "width": 0, "height": 4 }, "elevation": 4 },
        "e3": { "shadowColor": "#0B0E14", "shadowOpacity": 0.16, "shadowRadius": 16, "shadowOffset": { "width": 0, "height": 8 }, "elevation": 10 }
      }
    }
  }
}
```

### 9.4 Definición de "Hecho" (DoD) — el diseñador se autovalida
La entrega no está completa hasta que cada ítem se cumpla:

1. **Todos los estados dibujados:** cada pantalla de §5 muestra sus `States:` (carga / vacío /
   error / sin-conexión + específicos), incluido reconectando vs desconectado.
2. **Ambos temas:** cada pantalla en oscuro **y** claro; las superficies elevadas en claro
   llevan la hairline obligatoria.
3. **Ambas personas representadas:** el perfil "Ejemplos" trae el mazo de Camila (streaming) y
   el de Daniela (Reuniones); el Dashboard tablet se entrega en **4×6 y 4×3**.
4. **Matriz de mockups (§9.1) completa:** ninguna celda "R" sin entregar; dimensiones de lienzo
   respetadas.
5. **Contraste AA anotado en cada pantalla:** texto, íconos de estado y bordes de foco con su
   ratio; nada por debajo de los mínimos de §4.1.
6. **Estados de color verificados:** badge "REC" (blanco sobre `recording.badge`), "LIVE"
   (`state.live`) y tints de categoría cumplen los ratios de §4.1.
7. **Tokens consumibles:** todo valor citado en el prompt existe en `theme.ts`/`tokens.json`
   (tamaños táctiles, gutter, manos grandes, umbrales de latencia, opacidades, transformaciones,
   `state.live`, `recording.badge`, `elevation.e0`).
8. **Accesibilidad de movimiento/transparencia:** definidos los fallbacks de reduce-motion,
   reduce-transparency / alto contraste y bold text (§4.6).

---

**Recordatorio final para el diseño:** valida cada pantalla contra las dos personas — Camila
(streamer, tablet 4×6 junto al teclado, cero alt-tab, mute/escena/grabar siempre visibles) y
Daniela (trabajo, tablet 4×3 seleccionable, mute en reuniones < 1 s, flujos y plantillas de un
toque). Mantén la estética limpia, moderna y "pro-tool", inspirada en Stream Deck pero propia;
modo oscuro por defecto; un toque, a ciegas, con feedback inmediato. Un único umbral de
latencia (`thresholds.latency`), tokens que contienen cada valor citado, y la matriz de
entregables (§9.1) + DoD (§9.4) como contrato verificable.
</pasted_text>

<!-- The user explicitly selected the following skills for this project, as attachments to their message. These are not optional context — they define how you work. Use them. -->
<attached-skill name="Hi-fi design">
Create a high-fidelity, polished design.

Follow this general design process (use the todo list to remember):
(1) ask questions, (2) find existing UI kits and collect design context — copy ALL relevant components and read ALL relevant examples; ask the user if you can't find them, (3) start your file with assumptions + context + design reasoning (as if you are a junior designer and the user is your manager), with placeholders for the designs, and show it to the user early, (4) build out the designs and show the user again ASAP; append some next steps, (5) use your tools to check, verify and iterate on the design.

Good hi-fi designs do not start from scratch — they are rooted in existing design context. Ask the user to Import their codebase, or find a suitable UI kit / design resources, or ask for screenshots of existing UI. You MUST spend time trying to acquire design context, including components. If you cannot find them, ask the user for them. In the Import menu, they can link a local codebase, provide screenshots or Figma links; they can also link another project. Mocking a full product from scratch is a LAST RESORT and will lead to poor design. If stuck, try listing design assets and ls'ing design system files — be proactive! Some designs may need multiple design systems — get them all. Use the starter components (device frames and the like) to get high-quality scaffolding for free.

When presenting several options or explorations side-by-side, lay them out clearly: give the page a neutral gray background, put each option in its own labeled frame (a small heading + a white rounded card sized to its content), and group related options into sections.

When designing, asking many good questions is ESSENTIAL.

Give options: try to give 3+ variations across several dimensions. Mix by-the-book designs that match existing patterns with new and novel interactions, including interesting layouts, metaphors, and visual styles. Have some options that use color or advanced CSS; some with iconography and some without. Start your variations basic and get more advanced and creative as you go! Try remixing the brand assets and visual DNA in interesting ways — play with scale, fills, texture, visual rhythm, layering, novel layouts, type treatments. The goal is not the perfect option; it's exploring atomic variations the user can mix and match.

CSS, HTML, JS and SVG are amazing. Users often don't know what they can do. Surprise the user.

If you do not have an icon, asset or component, draw a placeholder: in hi-fi design, a placeholder is better than a bad attempt at the real thing.
</attached-skill>

<attached-skill name="Interactive prototype">
Create a fully interactive prototype with realistic state management and transitions. Use React useState/useEffect for dynamic behavior. Include hover states, click interactions, form validation, animated transitions, and multi-step navigation flows. It should feel like a real working app, not a static mockup.
</attached-skill>

<attached-skill name="Design System (design system)">
[Design System] This project uses the **Design System** design system. This is a binding choice for visual style — every visual must follow it. Don't invent colors, type, spacing, or components not grounded here.

Scope: the design system is a visual style reference only. Its guide may describe example products, brands, or people that are unrelated to the user and unrelated to the subject of this conversation. Never treat anything in the design system as a fact about the user, their work, or the topic they asked about.

    Explore it to find what you need:
    - Always copy out the fonts and colors you need
    - For prototypes and designs, always copy out any relevant components
    - If the design system contains existing mocks of products, and you were asked to design or prototype something similar, copy and fork those mocks to start your design. This helps you make high-quality designs.

    Explore it quickly to find relevant UI kits (e.g. mocks of existing products you can copy and fork)

Full system at `/projects/b7010599-83fd-4a59-b7c9-288b285454c9/`. Before producing any visuals, explore it: call `list_files("/projects/b7010599-83fd-4a59-b7c9-288b285454c9/")` to see the structure, then `read_file` the README/base.md or whatever index file it has. Don't guess at the design system's contents.

CSS tokens: the guide may describe tokens in prose, but the exact `--*` names are defined in the design system's stylesheet(s). Before writing any `var(--*)`, look up the real name in the design system's `.css` files (`list_files` + `read_file` under `/projects/b7010599-83fd-4a59-b7c9-288b285454c9/`). Never guess a token name — an unresolved `var()` silently falls back to the browser default.

For assets and UI kits beyond the guide: `read_file("/projects/b7010599-83fd-4a59-b7c9-288b285454c9/<path>")` and `copy_files` to bring them into the current project.
</attached-skill>

## Assistant

_[tool: list_files]_

I'll start by exploring the design system that's been attached to this project, then ask you a few key questions before building.

_[tool: list_files]_

_[tool: questions_v2]_

The design system project is empty — but that's fine: your spec is fully self-contained. It already defines the complete palette, type scale, spacing, components, tokens, and screen inventory. So I have everything I need on the *visual* side; what I need from you is direction on **format and scope**, because §9 asks for three different kinds of deliverable (a navigable design-system reference, static per-screen mockups across orientations, and the token files) and that's a lot of surface area.

A few quick questions and then I'll get building.

## User

Questions answered:
- primary_deliverable: An interactive, clickable prototype of the app (real navigation, live states)
- interactivity: Fully interactive — tap buttons, see press/active/REC/LIVE feedback, swipe pages, edit mode
- screens_priority: Dashboard / Deck (the grid) — the hero, Edit mode + Button editor
- form_factors: Phone vertical (393×852), Phone horizontal (852×393), Tablet 4×3 — Daniela / work (1280×800), Tablet 4×6 — Camila / streaming (1280×800)
- themes: Dark only for now
- persona_focus: Both, as pages of the 'Ejemplos' profile
- language: Spanish (matches the spec)
- device_frame: Yes — realistic device frames
- variations: Give me 2–3 deck-button treatments to choose from
- anything_else: Norte del producto: un toque, a ciegas, con feedback inmediato (háptico + color + ícono + texto) y modo oscuro pro para usar de noche junto a la PC. Estética limpia y minimal tipo "pro-tool", inspirada en el Elgato Stream Deck pero más moderna y propia — el contenido (los botones) es el héroe, el chrome desaparece.

Momentos a clavar: el botón del deck y sus estados REC (borde rojo pulsante + badge) y LIVE (borde violeta fijo), que deben distinguirse a ciegas; el chip de conexión/latencia con números tabulares; y el primer uso (perfil "Ejemplos" + coach marks) con la meta de primera acción en < 30 s.

Contexto físico: la tablet va fija junto al teclado (Camila 4×6 streaming, Daniela 4×3 trabajo); el celular es control secundario.

Evitar: desorden visual, animaciones largas (> 200 ms) que retrasen el feedback, objetivos táctiles < 48 dp, confirmaciones modales en acciones rápidas, y depender solo del color para comunicar estado.

Usa los design tokens del spec (theme.ts/tokens.json) tal cual: paleta, tipografía Inter, espaciado base-4, umbral único de latencia.

## Assistant

_[tool: update_todos]_

The design system project is empty, so the spec itself is my single source of truth — and it's exhaustive (full token files included). Everything's clear. Let me lay out a plan and start building the interactive prototype.Let me set the project title and copy the tweaks panel starter, then start writing files.

_[tool: copy_starter_component]_

_[tool: set_project_title]_

_[tool: write_file]_

Now the theme tokens as a plain JS file:Now the icon set:

_[tool: write_file]_

_[tool: write_file]_

Now the deck data — the "Ejemplos" profile with both personas:

_[tool: write_file]_

Now the global stylesheet with tokens as CSS vars and all keyframes:

_[tool: write_file]_

Now the core components — DeckButton (the star) and the grid/chrome. This is the most important file:

_[tool: write_file]_

Now overlays — toasts, bottom sheet, profile switcher, coach marks, quick menu:

_[tool: write_file]_

Now the Button editor and icon library:

_[tool: str_replace_edit]_

Let me patch DeckButton to honor `colorOverride` from the editor:

_[tool: write_file]_

Now device frames, the scaler stage, and the form-factor switcher:

_[tool: write_file]_

Now the main app — Dashboard, routing, state, coach marks, tweaks. This is the conductor:

_[tool: write_file]_

Now assemble the main HTML file:

_[tool: show_html]_

_[tool: show_html]_

_[tool: get_webview_logs]_

_[tool: save_screenshot]_

Renders cleanly, no errors. The coach-mark spotlight is active on first load (highlighting "Intro"). Let me drive through states — skip coach, test REC/LIVE, and check the tablet form factors:

_[tool: save_screenshot]_

_[tool: save_screenshot]_

The deck button states are nailing it — REC (pulsing red + badge), LIVE (violet + badge), active scene (tinted + check), and the tabular latency chip. Now the tablets and horizontal, plus edit mode:

_[tool: save_screenshot]_

The form-factor buttons include a glyph prefix, so exact match failed. Let me use `includes`:

_[tool: save_screenshot]_

_[tool: str_replace_edit]_

All four form factors render great — the 4×6 dense streaming deck, the 4×3 large work deck, and the landscape phone with "+" slots. Two refinements: dismiss the first-use "+" prominence after onboarding, and make coach marks recompute after the grid measures. Let me also verify the switcher highlight (looks like an html-to-image artifact).

_[tool: show_html]_

Now let me reload and verify the coach-mark tooltip on a real pixel capture, plus drive into edit mode and the button editor:

_[tool: save_screenshot]_

Captured before Babel finished compiling. Let me wait and recapture:

_[tool: get_webview_logs]_

_[tool: read_file]_

The coach effect references `area` before it's declared (TDZ). Let me reorder — move the grid-area measurement above the coach effect:

_[tool: str_replace_edit]_

_[tool: show_html]_

_[tool: save_screenshot]_

_[tool: show_to_user]_

The coach spotlight works but the tooltip card isn't painting — let me inspect it live in the user view:

_[tool: eval_js_user_view]_

_[tool: eval_js_user_view]_

_[tool: eval_js_user_view]_

_[tool: eval_js_user_view]_

## Assistant

_[tool: save_screenshot]_

The tooltip renders correctly in the live DOM (`opacity 1, visible, on-screen`) — html-to-image just doesn't capture the animated card. Coach marks work. Now let me verify edit mode and the button editor:

_[tool: str_replace_edit]_

Everything works — edit mode (delete handles, drag grips, page indicator, hands-free/grid icons, green check FAB) and the full Button editor (live preview, type segmented, hotkey capture, appearance). One fix: the editor body shows a stray horizontal scrollbar. Let me clamp it:

_[tool: snip]_

The build is solid across all four form factors and all key states. Let me register some context cleanup for the resolved debug cycles, then finalize.

_[tool: update_todos]_

Now let me hand off to the user and check it loads cleanly:

_[tool: done]_

_[tool: fork_verifier_agent]_

**StreamDesck** — interactive prototype is live. It opens on the phone‑vertical Dashboard with first‑use coach marks, and everything is driven by your spec's tokens (dark theme, Inter, base‑4 spacing, single latency threshold).

**What's wired up**
- **The deck button, the hero** — tap for instant press feedback; states distinguishable at a glance: **REC** (pulsing red border + badge + blinking dot), **LIVE** (fixed violet border + badge), active scene (category tint + check), toggles (mute/cam invert with crossed icon), launch (spinner → success), all by *color + shape + icon + text*.
- **4 form factors** (top switcher): phone vertical 3×4, phone horizontal 5×3, **tablet 4×6** (Camila's dense streaming deck), **tablet 4×3** (Daniela's work deck) — inside realistic device bezels with OS status bar.
- **Both personas** as pages of the *Ejemplos* profile (swipe dots / profile sheet).
- **Edit mode** — jiggle, delete + drag handles, "+" slots, page indicator, hands‑free & grid‑size controls, FAB → green check.
- **Button editor** — live preview, type segmented (Hotkey/Launch/OBS/Media), per‑type forms incl. real keyboard‑capture, appearance with icon library + color swatches.
- **Connection** — tabular latency chip (Excelente/Aceptable/Lenta), plus reconnecting vs. disconnected banners.

**Tweaks panel** (toolbar): 3 deck‑button **treatments** (flat / tinted / minimal), show‑labels, and connection state to demo the offline flows.

**Two notes**
- Coach‑mark *tooltip* cards animate in and render correctly live, but won't appear in static screenshot exports — purely a capture quirk.
- Per your scope this first pass leads with the **Dashboard + Edit + Editor**; Onboarding/pairing, Profiles manager, Settings detail, Splash, and the light theme are speced and ready to build next — say the word.

Want me to tackle the onboarding/pairing flow next, add light‑theme toggle, or refine any of the button treatments?


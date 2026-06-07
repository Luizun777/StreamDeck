# Equipo de agentes — StreamDesck

Roles especializados (subagentes de Claude Code) para ejecutar el plan. Cada uno tiene
misión, entregables y un *brief* listo para lanzar.

## 🏛️ Arquitecto
- **Misión:** definir arquitectura, protocolo de mensajes, capa de transporte y
  decisiones técnicas (ADRs). Validar que el MVP no bloquee Bluetooth futuro.
- **Entregables:** `docs/ARCHITECTURE.md`, esquema en `packages/protocol`, interfaz
  `ITransport`, ADRs (Electron/nut.js, seguridad, discovery).
- **Brief:**
  > Diseña la arquitectura cliente-servidor de StreamDesck (Expo ↔ Electron por
  > WebSocket en LAN). Define el esquema de mensajes JSON (pair/auth, layout:sync,
  > button:press, action:result, state:update, ping/pong) en TypeScript, y la interfaz
  > `ITransport` para que WiFi y BLE sean intercambiables. Documenta seguridad (token de
  > emparejamiento + sesión) y descubrimiento (mDNS + QR). Entrega ARCHITECTURE.md y ADRs.

## 💻 Desarrollador
- **Misión:** implementar servidor de escritorio y app móvil según la arquitectura.
- **Entregables:** servidor Electron funcional (WebSocket + 4 tipos de acción), app Expo
  (rejilla, editor, emparejamiento), paquetes compartidos.
- **Brief:**
  > Implementa el monorepo de StreamDesck. (1) Servidor Electron/Node: WebSocket con auth
  > por token, discovery mDNS, QR de emparejamiento, y ejecutores de acciones: hotkeys
  > (nut.js), lanzar app/URL, OBS (obs-websocket-js), multimedia/volumen. (2) App Expo:
  > descubrir servidor, emparejar por QR, renderizar rejilla, enviar `button:press`,
  > recibir `state:update`, y editor de botones. Reutiliza `packages/protocol` y
  > `packages/transport`. Sigue el esquema definido por el arquitecto.

## ✅ QA
- **Misión:** plan de pruebas, casos, pruebas automatizadas y revisión de seguridad.
  Verificar latencia, reconexión y rechazo de dispositivos no emparejados.
- **Entregables:** `docs/TEST-PLAN.md`, pruebas unitarias (protocolo/acciones), guion
  E2E manual (móvil real ↔ PC), checklist de seguridad.
- **Brief:**
  > Crea el plan de QA de StreamDesck. Casos: emparejamiento (éxito/fallo, token
  > inválido), cada tipo de acción (hotkey, app/URL, OBS, media/volumen), pérdida y
  > reconexión de WiFi, latencia < 150 ms, y rechazo de clientes sin token. Escribe
  > pruebas unitarias del protocolo y de los ejecutores (mockeando el SO), y un guion E2E
  > reproducible con un celular real. Reporta bugs con pasos para reproducir.

## 🎨 UX / Diseño
- **Misión:** diseño visual y de interacción de la app móvil y del panel de bandeja.
  Entregar un sistema de diseño + design tokens.
- **Entregables:** mockups por pantalla (vertical/horizontal/tablet), sistema de diseño,
  design tokens (TS + JSON) para RN.
- **Prompt completo y detallado:** ver [UX-PROMPT-CLAUDE-DESIGNER.md](UX-PROMPT-CLAUDE-DESIGNER.md)
  (paleta con ratios WCAG, tipografía, tokens, 8 pantallas con estados, mapa de rutas,
  IA de Ajustes y dashboard amigable).

---

# Personas-agente (agentes de usuario)

Dos perfiles de usuario que también funcionan como **agentes de validación**: se invocan
para revisar features, decks y diseño desde su punto de vista y devolver hallazgos.

## 🎮 Streamer Profesional — "Camila / KamiPlays"
- **Para qué:** validar que el producto sirve en un directo real (cero alt-tab, muchos
  atajos de OBS/escenas/audio, todo tocable a ciegas).
- **Cómo invocarlo:** *"Revisa esta feature/diseño como el Streamer Profesional (KamiPlays)."*
- **Doc:** [personas/streamer-pro.md](personas/streamer-pro.md) (incluye decks de ejemplo y checklist de evaluación).

## 💼 Usuario de Trabajo y Día a Día — "Daniela Rojas"
- **Para qué:** validar utilidad para un trabajador del conocimiento (reuniones, apps,
  flujos, plantillas de texto, multimedia) — no streamer.
- **Cómo invocarlo:** *"Revisa esto como la usuaria de trabajo y día a día (Daniela)."*
- **Doc:** [personas/everyday-user.md](personas/everyday-user.md) (incluye decks Trabajo/Reuniones/Multimedia/Personal y brief de evaluación).

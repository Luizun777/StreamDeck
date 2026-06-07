// screens.jsx — ButtonEditor (full-screen sheet), IconLibrary, EditBar, GridSizeSelector.
(function () {
  const { useState, useEffect, useRef } = React;
  const Icon = window.Icon;
  const DeckButton = window.DeckButton;

  const TYPES = [
    { id: "hotkey", label: "Hotkey", icon: "keyboard" },
    { id: "launch", label: "Launch", icon: "appWindow" },
    { id: "obs", label: "OBS", icon: "video" },
    { id: "media", label: "Media", icon: "play" },
  ];
  const DEFAULT_ICON = { hotkey: "keyboard", launch: "appWindow", obs: "video", media: "play" };

  const SWATCHES = [
    { key: "cat", label: "Categoría", value: null },
    { key: "violet", value: "#A78BFA" },
    { key: "sky", value: "#38BDF8" },
    { key: "rose", value: "#FB7185" },
    { key: "emerald", value: "#34D399" },
    { key: "amber", value: "#FBBF24" },
    { key: "blue", value: "#4C8DFF" },
    { key: "teal", value: "#22D3A8" },
    { key: "red", value: "#FF4D4F" },
    { key: "white", value: "#F5F7FA" },
  ];

  function Field({ label, children, hint }) {
    return React.createElement(
      "div",
      { style: { marginBottom: 16 } },
      React.createElement(
        "div",
        { className: "t-label", style: { color: "var(--text-medium)", marginBottom: 8 } },
        label,
      ),
      children,
      hint
        ? React.createElement(
            "div",
            { className: "t-caption", style: { color: "var(--text-medium)", marginTop: 6 } },
            hint,
          )
        : null,
    );
  }

  function inputStyle(focus) {
    return {
      width: "100%",
      height: 48,
      borderRadius: "var(--r-sm)",
      background: "var(--surface)",
      border: `${focus ? 2 : 1}px solid ${focus ? "var(--border-focus)" : "var(--border-strong)"}`,
      color: "var(--text-high)",
      padding: "0 14px",
      fontSize: 15,
      fontFamily: "inherit",
      outline: "none",
    };
  }

  function Segmented({ options, value, onChange }) {
    return React.createElement(
      "div",
      {
        style: {
          display: "flex",
          gap: 4,
          background: "var(--surface)",
          borderRadius: "var(--r-sm)",
          padding: 4,
          border: "1px solid var(--border-default)",
        },
      },
      options.map((o) =>
        React.createElement(
          "button",
          {
            key: o.id,
            className: "sd-reset",
            onClick: () => onChange(o.id),
            style: {
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
              padding: "9px 4px",
              borderRadius: 6,
              background: value === o.id ? "var(--surface-elev)" : "transparent",
              border: `1px solid ${value === o.id ? "var(--border-strong)" : "transparent"}`,
            },
          },
          o.icon
            ? React.createElement(Icon, {
                name: o.icon,
                size: 18,
                color: value === o.id ? "var(--text-high)" : "var(--text-medium)",
              })
            : null,
          React.createElement(
            "span",
            {
              className: "t-label",
              style: {
                color: value === o.id ? "var(--text-high)" : "var(--text-medium)",
                fontSize: 12,
              },
            },
            o.label,
          ),
        ),
      ),
    );
  }

  function Selectish({ value, placeholder, options, onChange }) {
    return React.createElement(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: 6 } },
      options.map((o) =>
        React.createElement(
          "button",
          {
            key: o,
            className: "sd-reset",
            onClick: () => onChange(o),
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              height: 46,
              padding: "0 14px",
              borderRadius: "var(--r-sm)",
              background:
                value === o
                  ? "color-mix(in srgb, var(--primary) 10%, var(--surface))"
                  : "var(--surface)",
              border: `1px solid ${value === o ? "var(--primary)" : "var(--border-default)"}`,
            },
          },
          React.createElement(
            "span",
            { className: "t-body", style: { fontSize: 14, color: "var(--text-high)" } },
            o,
          ),
          value === o
            ? React.createElement(Icon, { name: "check", size: 18, color: "var(--primary)" })
            : null,
        ),
      ),
    );
  }

  // ---------- Hotkey capture ----------
  function HotkeyCapture({ keysStr, onChange }) {
    const [capturing, setCapturing] = useState(false);
    useEffect(() => {
      if (!capturing) return;
      const onKey = (e) => {
        e.preventDefault();
        const mods = [];
        if (e.ctrlKey) mods.push("Ctrl");
        if (e.shiftKey) mods.push("Shift");
        if (e.altKey) mods.push("Alt");
        if (e.metaKey) mods.push("Win");
        const k = e.key;
        if (["Control", "Shift", "Alt", "Meta"].includes(k)) return;
        if (k === "Escape") {
          setCapturing(false);
          return;
        }
        const main = k.length === 1 ? k.toUpperCase() : k;
        onChange([...mods, main].join(" + "));
        setCapturing(false);
      };
      window.addEventListener("keydown", onKey, true);
      return () => window.removeEventListener("keydown", onKey, true);
    }, [capturing]);

    const chips = keysStr ? keysStr.split(" + ") : [];
    return React.createElement(
      "button",
      {
        className: "sd-reset",
        onClick: () => setCapturing(true),
        style: {
          width: "100%",
          minHeight: 96,
          borderRadius: "var(--r-md)",
          padding: 16,
          border: `2px dashed ${capturing ? "var(--primary)" : "var(--border-strong)"}`,
          background: capturing
            ? "color-mix(in srgb, var(--primary) 8%, var(--surface))"
            : "var(--surface)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          animation: capturing ? "sd-pulse-rec 1200ms ease-in-out infinite" : "none",
        },
      },
      capturing
        ? React.createElement(
            "span",
            { className: "t-body", style: { color: "var(--primary)", fontSize: 14 } },
            "Presiona la combinación…",
          )
        : chips.length
          ? chips.map((c, i) =>
              React.createElement(
                "span",
                {
                  key: i,
                  className: "t-label",
                  style: {
                    padding: "7px 11px",
                    borderRadius: "var(--r-sm)",
                    background: "var(--surface-elev)",
                    border: "1px solid var(--border-strong)",
                    color: "var(--text-high)",
                    fontSize: 14,
                  },
                },
                c,
              ),
            )
          : React.createElement(
              "span",
              { className: "t-body", style: { color: "var(--text-medium)", fontSize: 14 } },
              "Toca para capturar atajo",
            ),
    );
  }

  // ---------- ButtonEditor ----------
  function ButtonEditor({
    initial,
    isNew,
    treatment,
    hasOBS = true,
    onCancel,
    onSave,
    onTest,
    onOpenIcons,
  }) {
    const [draft, setDraft] = useState(() =>
      Object.assign(
        {
          type: "hotkey",
          label: "",
          icon: "keyboard",
          kind: "hotkey",
          hotkeyKeys: "",
          repeat: false,
          launchMode: "app",
          launchValue: "",
          obsOp: "Cambiar escena",
          obsTarget: "",
          mediaOp: "Play / Pausa",
          colorOverride: null,
        },
        initial || {},
      ),
    );
    const set = (patch) => setDraft((d) => Object.assign({}, d, patch));

    const previewBtn = {
      id: "preview",
      type: draft.type,
      label: draft.label || "Etiqueta",
      icon: draft.icon,
      kind: draft.kind === "toggle" ? "hotkey" : draft.kind,
      colorOverride: draft.colorOverride,
    };

    function setType(t) {
      set({ type: t, icon: DEFAULT_ICON[t], kind: t });
    }

    const obsOps = [
      "Cambiar escena",
      "Iniciar/Parar grabación",
      "Iniciar/Parar streaming",
      "Mutear fuente",
    ];
    const mediaOps = [
      "Play / Pausa",
      "Siguiente",
      "Anterior",
      "Stop",
      "Volumen +",
      "Volumen −",
      "Silenciar",
    ];

    return React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          inset: 0,
          background: "var(--bg)",
          zIndex: 80,
          display: "flex",
          flexDirection: "column",
          animation: "sd-sheet-up 260ms cubic-bezier(0.2,0,0,1)",
        },
      },
      // header
      React.createElement(
        "div",
        {
          style: {
            height: 56,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 8px 0 16px",
            borderBottom: "1px solid var(--border-default)",
          },
        },
        React.createElement(
          "button",
          {
            className: "sd-reset",
            onClick: onCancel,
            style: {
              width: 40,
              height: 40,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 9999,
            },
          },
          React.createElement(Icon, { name: "x", size: 22, color: "var(--text-medium)" }),
        ),
        React.createElement(
          "div",
          { className: "t-title", style: { color: "var(--text-high)" } },
          isNew ? "Nuevo botón" : "Editar botón",
        ),
        React.createElement("div", { style: { width: 40 } }),
      ),
      // scroll body
      React.createElement(
        "div",
        { style: { flex: 1, overflowY: "auto", overflowX: "hidden", padding: 20 } },
        // live preview
        React.createElement(
          "div",
          { style: { display: "flex", justifyContent: "center", marginBottom: 20 } },
          React.createElement(
            "div",
            { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 8 } },
            React.createElement(DeckButton, {
              btn: previewBtn,
              size: 104,
              iconSize: 30,
              treatment,
              showLabel: true,
              st: {},
            }),
            React.createElement(
              "div",
              { className: "t-caption", style: { color: "var(--text-medium)" } },
              "Vista previa en vivo",
            ),
          ),
        ),
        // type
        React.createElement(
          Field,
          { label: "Tipo de acción" },
          React.createElement(Segmented, { options: TYPES, value: draft.type, onChange: setType }),
        ),
        // per-type form
        draft.type === "hotkey"
          ? React.createElement(
              "div",
              null,
              React.createElement(
                Field,
                { label: "Atajo de teclado" },
                React.createElement(HotkeyCapture, {
                  keysStr: draft.hotkeyKeys,
                  onChange: (k) => set({ hotkeyKeys: k }),
                }),
              ),
              React.createElement(ToggleRow, {
                label: "Repetir al mantener pulsado",
                value: draft.repeat,
                onChange: (v) => set({ repeat: v }),
              }),
            )
          : null,
        draft.type === "launch"
          ? React.createElement(
              "div",
              null,
              React.createElement(
                Field,
                { label: "Destino" },
                React.createElement(Segmented, {
                  options: [
                    { id: "app", label: "App", icon: "appWindow" },
                    { id: "file", label: "Archivo", icon: "fileText" },
                    { id: "url", label: "URL", icon: "globe" },
                  ],
                  value: draft.launchMode,
                  onChange: (m) =>
                    set({
                      launchMode: m,
                      icon: m === "url" ? "globe" : m === "file" ? "fileText" : "appWindow",
                    }),
                }),
              ),
              draft.launchMode === "app"
                ? React.createElement(
                    Field,
                    { label: "Aplicación detectada" },
                    React.createElement(Selectish, {
                      value: draft.launchValue,
                      options: ["OBS Studio", "Discord", "Spotify", "Chrome", "Zoom", "Figma"],
                      onChange: (v) => set({ launchValue: v }),
                    }),
                  )
                : React.createElement(
                    Field,
                    {
                      label: draft.launchMode === "url" ? "Dirección web" : "Ruta del archivo",
                      hint:
                        draft.launchMode === "url" ? "Debe empezar por http:// o https://" : null,
                    },
                    React.createElement(
                      "div",
                      { style: { display: "flex", gap: 8 } },
                      React.createElement(TextInput, {
                        value: draft.launchValue,
                        placeholder: draft.launchMode === "url" ? "https://…" : "C:\\…",
                        onChange: (v) => set({ launchValue: v }),
                      }),
                      draft.launchMode === "file"
                        ? React.createElement(
                            "button",
                            {
                              className: "sd-reset",
                              style: {
                                flexShrink: 0,
                                padding: "0 14px",
                                height: 48,
                                borderRadius: "var(--r-sm)",
                                background: "var(--surface-elev)",
                                border: "1px solid var(--border-strong)",
                                color: "var(--text-high)",
                                fontSize: 14,
                                fontWeight: 600,
                              },
                            },
                            "Examinar",
                          )
                        : null,
                    ),
                  ),
            )
          : null,
        draft.type === "obs"
          ? React.createElement(
              "div",
              null,
              !hasOBS
                ? React.createElement(
                    "div",
                    {
                      style: {
                        display: "flex",
                        gap: 10,
                        padding: 12,
                        borderRadius: "var(--r-sm)",
                        background: "color-mix(in srgb, var(--warning) 12%, var(--surface))",
                        border: "1px solid color-mix(in srgb, var(--warning) 35%, transparent)",
                        marginBottom: 16,
                      },
                    },
                    React.createElement(Icon, {
                      name: "alertTriangle",
                      size: 18,
                      color: "var(--warning)",
                    }),
                    React.createElement(
                      "span",
                      { className: "t-body", style: { fontSize: 13, color: "var(--text-high)" } },
                      "Conecta OBS para ver tus escenas y fuentes.",
                    ),
                  )
                : null,
              React.createElement(
                Field,
                { label: "Operación" },
                React.createElement(Selectish, {
                  value: draft.obsOp,
                  options: obsOps,
                  onChange: (v) =>
                    set({
                      obsOp: v,
                      icon: v.includes("grabación")
                        ? "circle"
                        : v.includes("streaming")
                          ? "radio"
                          : v.includes("Mutear")
                            ? "micOff"
                            : "layers",
                    }),
                }),
              ),
              draft.obsOp === "Cambiar escena"
                ? React.createElement(
                    Field,
                    { label: "Escena objetivo" },
                    React.createElement(Selectish, {
                      value: draft.obsTarget,
                      options: ["Intro", "Gameplay", "BRB", "Outro"],
                      onChange: (v) => set({ obsTarget: v }),
                    }),
                  )
                : null,
              draft.obsOp === "Mutear fuente"
                ? React.createElement(
                    Field,
                    { label: "Fuente objetivo" },
                    React.createElement(Selectish, {
                      value: draft.obsTarget,
                      options: ["Micrófono", "Escritorio", "Alertas", "Música"],
                      onChange: (v) => set({ obsTarget: v }),
                    }),
                  )
                : null,
            )
          : null,
        draft.type === "media"
          ? React.createElement(
              "div",
              null,
              React.createElement(
                Field,
                {
                  label: "Operación",
                  hint: "Controla el reproductor del sistema. No requiere objetivo.",
                },
                React.createElement(Selectish, {
                  value: draft.mediaOp,
                  options: mediaOps,
                  onChange: (v) =>
                    set({
                      mediaOp: v,
                      icon: v.includes("Siguiente")
                        ? "skipForward"
                        : v.includes("Anterior")
                          ? "skipBack"
                          : v.includes("Stop")
                            ? "square"
                            : v.includes("Silenciar")
                              ? "volumeX"
                              : v.includes("Volumen")
                                ? "volume2"
                                : "play",
                    }),
                }),
              ),
            )
          : null,

        // appearance
        React.createElement("div", {
          style: { height: 1, background: "var(--border-default)", margin: "8px 0 18px" },
        }),
        React.createElement(
          "div",
          {
            className: "t-h2",
            style: { fontSize: 17, color: "var(--text-high)", marginBottom: 14 },
          },
          "Apariencia",
        ),
        React.createElement(
          Field,
          { label: `Etiqueta · ${(draft.label || "").length}/20` },
          React.createElement(TextInput, {
            value: draft.label,
            placeholder: "Ej. Silenciar mic",
            maxLength: 20,
            onChange: (v) => set({ label: v }),
          }),
        ),
        React.createElement(
          Field,
          { label: "Icono" },
          React.createElement(
            "button",
            {
              className: "sd-reset",
              onClick: () => onOpenIcons(draft.icon, (name) => set({ icon: name })),
              style: {
                display: "flex",
                alignItems: "center",
                gap: 12,
                width: "100%",
                padding: 12,
                borderRadius: "var(--r-sm)",
                background: "var(--surface)",
                border: "1px solid var(--border-default)",
              },
            },
            React.createElement(
              "div",
              {
                style: {
                  width: 44,
                  height: 44,
                  borderRadius: "var(--r-sm)",
                  background: "var(--surface-elev)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                },
              },
              React.createElement(Icon, { name: draft.icon, size: 24, color: "var(--text-high)" }),
            ),
            React.createElement(
              "span",
              {
                className: "t-body",
                style: { flex: 1, textAlign: "left", fontSize: 14, color: "var(--text-high)" },
              },
              "Cambiar desde la biblioteca",
            ),
            React.createElement(Icon, {
              name: "chevronRight",
              size: 18,
              color: "var(--text-medium)",
            }),
          ),
        ),
        React.createElement(
          Field,
          { label: "Color" },
          React.createElement(
            "div",
            { style: { display: "flex", flexWrap: "wrap", gap: 12 } },
            SWATCHES.map((s) =>
              React.createElement(
                "button",
                {
                  key: s.key,
                  className: "sd-reset",
                  onClick: () => set({ colorOverride: s.value }),
                  "aria-label": s.label || s.key,
                  style: {
                    width: 40,
                    height: 40,
                    borderRadius: "var(--r-md)",
                    background:
                      s.value || `linear-gradient(135deg, var(--cat-hotkey), var(--cat-media))`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow:
                      draft.colorOverride === s.value
                        ? "0 0 0 2px var(--bg), 0 0 0 4px var(--primary)"
                        : "none",
                  },
                },
                draft.colorOverride === s.value
                  ? React.createElement(Icon, {
                      name: "check",
                      size: 18,
                      stroke: 3,
                      color: "#0B0E14",
                    })
                  : null,
              ),
            ),
          ),
        ),
      ),
      // bottom bar
      React.createElement(
        "div",
        {
          style: {
            flexShrink: 0,
            display: "flex",
            gap: 10,
            padding: 14,
            borderTop: "1px solid var(--border-default)",
            background: "var(--bg)",
          },
        },
        React.createElement(
          "button",
          {
            className: "sd-reset",
            onClick: onCancel,
            style: {
              padding: "0 18px",
              height: 48,
              borderRadius: "var(--r-md)",
              color: "var(--text-medium)",
              fontWeight: 600,
              fontSize: 15,
            },
          },
          "Cancelar",
        ),
        React.createElement(
          "button",
          {
            className: "sd-reset",
            onClick: () => onTest(draft),
            style: {
              flex: 1,
              height: 48,
              borderRadius: "var(--r-md)",
              background: "var(--surface-elev)",
              border: "1px solid var(--border-strong)",
              color: "var(--text-high)",
              fontWeight: 600,
              fontSize: 15,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            },
          },
          React.createElement(Icon, { name: "play", size: 17, color: "var(--accent)" }),
          "Probar",
        ),
        React.createElement(
          "button",
          {
            className: "sd-reset",
            onClick: () => onSave(draft),
            style: {
              flex: 1,
              height: 48,
              borderRadius: "var(--r-md)",
              background: "var(--primary)",
              color: "#fff",
              fontWeight: 700,
              fontSize: 15,
            },
          },
          "Guardar",
        ),
      ),
    );
  }

  function TextInput({ value, placeholder, onChange, maxLength }) {
    const [focus, setFocus] = useState(false);
    return React.createElement("input", {
      value: value || "",
      placeholder,
      maxLength,
      onChange: (e) => onChange(e.target.value),
      onFocus: () => setFocus(true),
      onBlur: () => setFocus(false),
      style: inputStyle(focus),
    });
  }

  function ToggleRow({ label, value, onChange }) {
    return React.createElement(
      "button",
      {
        className: "sd-reset",
        onClick: () => onChange(!value),
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          padding: "12px 0",
        },
      },
      React.createElement(
        "span",
        { className: "t-body", style: { fontSize: 14, color: "var(--text-high)" } },
        label,
      ),
      React.createElement(
        "div",
        {
          style: {
            width: 46,
            height: 28,
            borderRadius: 9999,
            background: value ? "var(--primary)" : "var(--border-strong)",
            padding: 3,
            transition: "background 160ms ease",
          },
        },
        React.createElement("div", {
          style: {
            width: 22,
            height: 22,
            borderRadius: 9999,
            background: "#fff",
            transform: `translateX(${value ? 18 : 0}px)`,
            transition: "transform 160ms cubic-bezier(0.2,0,0,1)",
          },
        }),
      ),
    );
  }

  // ---------- IconLibrary ----------
  const ICON_CATS = {
    Recientes: ["mic", "micOff", "camera", "video", "play", "layers"],
    Multimedia: [
      "play",
      "pause",
      "skipForward",
      "skipBack",
      "square",
      "volume2",
      "volume1",
      "volumeX",
      "music",
    ],
    "OBS / Streaming": [
      "video",
      "radio",
      "circle",
      "layers",
      "clapperboard",
      "scissors",
      "repeat",
      "bookmark",
      "gamepad",
    ],
    Apps: ["appWindow", "globe", "messageSquare", "monitor", "fileText", "folderOpen", "rocket"],
    Sistema: ["keyboard", "command", "cornerDownLeft", "lock", "power", "bell", "wifi", "settings"],
    Otros: [
      "hand",
      "screenShare",
      "eye",
      "smile",
      "sparkles",
      "check",
      "plus",
      "mic",
      "camera",
      "cameraOff",
    ],
  };

  function IconLibrary({ current, onPick, onClose }) {
    const [q, setQ] = useState("");
    const [cat, setCat] = useState("Recientes");
    const all = window.ICON_NAMES;
    const list = q
      ? all.filter((n) => n.toLowerCase().includes(q.toLowerCase()))
      : ICON_CATS[cat] || [];
    return React.createElement(
      window.BottomSheet,
      { title: "Biblioteca de iconos", onClose, maxHeight: "82%" },
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            height: 44,
            padding: "0 12px",
            borderRadius: "var(--r-sm)",
            background: "var(--surface)",
            border: "1px solid var(--border-default)",
            marginBottom: 12,
          },
        },
        React.createElement(Icon, { name: "search", size: 18, color: "var(--text-medium)" }),
        React.createElement("input", {
          value: q,
          placeholder: "Buscar icono…",
          onChange: (e) => setQ(e.target.value),
          style: {
            flex: 1,
            background: "none",
            border: "none",
            outline: "none",
            color: "var(--text-high)",
            fontSize: 15,
            fontFamily: "inherit",
          },
        }),
      ),
      !q
        ? React.createElement(
            "div",
            {
              style: {
                display: "flex",
                gap: 8,
                overflowX: "auto",
                paddingBottom: 12,
                margin: "0 -2px",
              },
            },
            Object.keys(ICON_CATS).map((c) =>
              React.createElement(
                "button",
                {
                  key: c,
                  className: "sd-reset",
                  onClick: () => setCat(c),
                  style: {
                    flexShrink: 0,
                    padding: "7px 13px",
                    borderRadius: 9999,
                    fontSize: 13,
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                    background:
                      cat === c
                        ? "color-mix(in srgb, var(--primary) 16%, var(--surface))"
                        : "var(--surface)",
                    color: cat === c ? "var(--primary)" : "var(--text-medium)",
                    border: `1px solid ${cat === c ? "color-mix(in srgb, var(--primary) 40%, transparent)" : "var(--border-default)"}`,
                  },
                },
                c,
              ),
            ),
          )
        : null,
      list.length === 0
        ? React.createElement(
            "div",
            { style: { textAlign: "center", color: "var(--text-medium)", padding: "32px 0" } },
            React.createElement("div", { className: "t-body" }, `Sin resultados para "${q}".`),
          )
        : React.createElement(
            "div",
            { style: { display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8 } },
            list.map((name) =>
              React.createElement(
                "button",
                {
                  key: name,
                  className: "sd-reset",
                  onClick: () => onPick(name),
                  style: {
                    aspectRatio: "1",
                    borderRadius: "var(--r-sm)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background:
                      current === name
                        ? "color-mix(in srgb, var(--primary) 14%, var(--surface))"
                        : "var(--surface)",
                    border: `1px solid ${current === name ? "var(--primary)" : "var(--border-default)"}`,
                  },
                },
                React.createElement(Icon, { name, size: 24, color: "var(--text-high)" }),
              ),
            ),
          ),
      React.createElement(
        "div",
        { style: { display: "flex", gap: 10, marginTop: 14 } },
        React.createElement(
          "button",
          {
            className: "sd-reset",
            style: {
              flex: 1,
              height: 44,
              borderRadius: "var(--r-sm)",
              background: "var(--surface)",
              border: "1px solid var(--border-default)",
              color: "var(--text-high)",
              fontSize: 14,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            },
          },
          React.createElement(Icon, { name: "upload", size: 17, color: "var(--text-medium)" }),
          "Subir imagen",
        ),
        React.createElement(
          "button",
          {
            className: "sd-reset",
            onClick: () => onPick("help"),
            style: {
              padding: "0 16px",
              height: 44,
              borderRadius: "var(--r-sm)",
              background: "var(--surface)",
              border: "1px solid var(--border-default)",
              color: "var(--text-medium)",
              fontSize: 14,
              fontWeight: 600,
            },
          },
          "Quitar",
        ),
      ),
    );
  }

  // ---------- EditBar ----------
  function EditBar({ pageIndex, pageCount, handsFree, onToggleHands, onDone, onSize, gridKey }) {
    const SIZES = ["3x4", "4x4", "4x6", "4x3", "5x3"];
    return React.createElement(
      "div",
      {
        style: {
          height: 56,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 8px 0 12px",
          background: "var(--surface)",
          borderBottom: "1px solid var(--border-default)",
        },
      },
      React.createElement(
        "button",
        {
          className: "sd-reset",
          onClick: onDone,
          style: {
            padding: "8px 14px",
            borderRadius: "var(--r-sm)",
            background: "var(--accent)",
            color: "var(--bg)",
            fontWeight: 700,
            fontSize: 14,
          },
        },
        "Listo",
      ),
      React.createElement(
        "div",
        { className: "t-label", style: { color: "var(--text-medium)" } },
        `Editando · Página ${pageIndex + 1}/${pageCount}`,
      ),
      React.createElement(
        "div",
        { style: { display: "flex", alignItems: "center", gap: 4 } },
        React.createElement(
          "button",
          {
            className: "sd-reset",
            onClick: onToggleHands,
            "aria-label": "Manos grandes",
            style: {
              width: 38,
              height: 38,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 9999,
              background: handsFree
                ? "color-mix(in srgb, var(--accent) 18%, transparent)"
                : "transparent",
            },
          },
          React.createElement(Icon, {
            name: "hand",
            size: 20,
            color: handsFree ? "var(--accent)" : "var(--text-medium)",
          }),
        ),
        React.createElement(
          "button",
          {
            className: "sd-reset",
            onClick: onSize,
            "aria-label": "Tamaño de rejilla",
            style: {
              width: 38,
              height: 38,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 9999,
            },
          },
          React.createElement(Icon, { name: "layers", size: 20, color: "var(--text-medium)" }),
        ),
      ),
    );
  }

  Object.assign(window, { ButtonEditor, IconLibrary, EditBar, Segmented });
})();

// components.jsx — DeckButton (the hero), DeckGrid, TopBar, ConnectionChip, Pager, Fab, Banner.
(function () {
  const { useState, useRef, useEffect, useCallback } = React;
  const Icon = window.Icon;

  const CAT_VAR = {
    hotkey: "var(--cat-hotkey)",
    launch: "var(--cat-launch)",
    obs: "var(--cat-obs)",
    media: "var(--cat-media)",
  };
  const CAT_LABEL = { hotkey: "hotkey", launch: "launch", obs: "obs", media: "media" };
  function catColor(type) {
    return CAT_VAR[type] || "var(--text-high)";
  }

  // ---------- useLongPress ----------
  function usePress({ onTap, onLongPress, disabled }) {
    const timer = useRef(null);
    const longed = useRef(false);
    const moved = useRef(false);
    const start = useRef([0, 0]);
    const clear = () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };
    return {
      onPointerDown: (e) => {
        if (disabled) return;
        longed.current = false;
        moved.current = false;
        start.current = [e.clientX, e.clientY];
        if (onLongPress)
          timer.current = setTimeout(() => {
            longed.current = true;
            onLongPress(e);
          }, 480);
      },
      onPointerMove: (e) => {
        if (
          Math.abs(e.clientX - start.current[0]) > 10 ||
          Math.abs(e.clientY - start.current[1]) > 10
        ) {
          moved.current = true;
          clear();
        }
      },
      onPointerUp: (e) => {
        clear();
        if (disabled) return;
        if (!longed.current && !moved.current && onTap) onTap(e);
      },
      onPointerLeave: () => clear(),
      onPointerCancel: () => clear(),
    };
  }

  // ---------- DeckButton ----------
  function DeckButton(props) {
    const {
      btn,
      size = 96,
      iconSize = 28,
      treatment = "flat",
      showLabel = true,
      st = {},
      editMode = false,
      onTap,
      onLongPress,
      onEdit,
      onDelete,
      dragging = false,
    } = props;
    const [pressed, setPressed] = useState(false);
    const cat = btn.colorOverride || catColor(btn.type);
    const { transient, active, recording, live, playing, disabled } = st;

    const press = usePress({
      disabled,
      onTap: editMode ? () => onEdit && onEdit(btn) : () => onTap && onTap(btn),
      onLongPress: editMode ? null : () => onLongPress && onLongPress(btn),
    });

    // resolve icon (play/pause, mute toggles)
    let iconName = btn.icon;
    if (btn.kind === "play") iconName = playing ? btn.altIcon || "pause" : btn.icon;
    else if (active && btn.altIcon) iconName = btn.altIcon;
    if (recording) iconName = "circleDot";
    if (live) iconName = "radio";

    // base look
    let bg = "var(--surface)";
    let border = "1px solid var(--border-default)";
    let iconColor = treatment === "minimal" ? "var(--text-high)" : cat;
    let shadow = "0 1px 2px rgba(0,0,0,0.24)";
    const isToggleOn = active || (btn.kind === "play" && playing);

    if (treatment === "tinted") {
      bg = `color-mix(in srgb, ${cat} 12%, var(--surface))`;
      border = `1px solid color-mix(in srgb, ${cat} 38%, transparent)`;
      iconColor = cat;
    }

    // ACTIVE / toggle-on
    if (isToggleOn) {
      bg = `color-mix(in srgb, ${cat} 16%, var(--surface))`;
      border = `1.5px solid ${cat}`;
      iconColor = cat;
    }
    // RECORDING
    if (recording) {
      border = "2px solid var(--recording)";
      iconColor = "var(--recording)";
      bg = "var(--surface)";
    }
    // LIVE
    if (live) {
      border = "2px solid var(--state-live)";
      iconColor = "var(--state-live)";
      bg = "var(--surface)";
    }
    // ERROR
    if (transient === "error") {
      border = "2px solid var(--error)";
      iconColor = "var(--error)";
    }
    // PRESSED
    if (pressed && !disabled) {
      bg = recording || live ? bg : "var(--surface-elev)";
      border = recording || live ? border : "1px solid var(--border-strong)";
    }

    const motionClass =
      transient === "error"
        ? "sd-shake"
        : transient === "success"
          ? "sd-flash"
          : recording
            ? "sd-rec"
            : "";

    const scale = (pressed && !disabled ? 0.96 : 1) * (dragging ? 1.05 : 1);
    const brightness = pressed && !disabled ? 1.08 : 1;

    return React.createElement(
      "div",
      {
        className: "sd-deckbtn-wrap" + (editMode ? " sd-jiggle" : ""),
        style: {
          position: "relative",
          width: size,
          height: size,
          animationDelay: editMode ? `${(btn.id.length % 5) * 40}ms` : undefined,
        },
      },
      React.createElement(
        "button",
        Object.assign({
          className: "sd-reset " + motionClass,
          "aria-label": `${btn.label}, ${CAT_LABEL[btn.type]}${recording ? ", grabando" : live ? ", en vivo" : isToggleOn ? ", activo" : ""}`,
          onPointerDown: (e) => {
            setPressed(true);
            press.onPointerDown(e);
          },
          onPointerMove: press.onPointerMove,
          onPointerUp: (e) => {
            setPressed(false);
            press.onPointerUp(e);
          },
          onPointerLeave: (e) => {
            setPressed(false);
            press.onPointerLeave(e);
          },
          onPointerCancel: (e) => {
            setPressed(false);
            press.onPointerCancel(e);
          },
          style: {
            width: "100%",
            height: "100%",
            borderRadius: "var(--r-md)",
            background: bg,
            border,
            boxShadow: disabled || recording || live ? "none" : shadow,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            padding: 8,
            position: "relative",
            overflow: "hidden",
            opacity: disabled ? 0.5 : 1,
            cursor: disabled ? "not-allowed" : "pointer",
            transform: `scale(${scale})`,
            filter: `brightness(${brightness})`,
            transition:
              "transform 100ms cubic-bezier(0.2,0,0,1), filter 100ms ease, background 120ms ease, border-color 120ms ease",
          },
        }),
        // category accent — flat: bottom bar; minimal: corner dot
        treatment === "flat" && !recording && !live
          ? React.createElement("div", {
              style: {
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: 3,
                background: cat,
                opacity: isToggleOn ? 1 : 0.85,
              },
            })
          : null,
        treatment === "minimal" && !recording && !live
          ? React.createElement("div", {
              style: {
                position: "absolute",
                top: 7,
                right: 7,
                width: 6,
                height: 6,
                borderRadius: 9999,
                background: cat,
              },
            })
          : null,

        React.createElement(Icon, {
          name: iconName,
          size: iconSize,
          stroke: 2.25,
          color: disabled ? "var(--text-disabled)" : iconColor,
        }),

        showLabel
          ? React.createElement(
              "div",
              {
                className: "t-label",
                style: {
                  color: disabled ? "var(--text-disabled)" : "var(--text-high)",
                  textAlign: "center",
                  maxWidth: "100%",
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                  fontSize: Math.max(11, Math.min(13, size * 0.135)),
                  lineHeight: 1.15,
                  wordBreak: "break-word",
                },
              },
              btn.label,
            )
          : null,

        // active check
        isToggleOn && !recording && !live
          ? React.createElement(
              "div",
              {
                style: {
                  position: "absolute",
                  top: 6,
                  left: 6,
                  width: 14,
                  height: 14,
                  borderRadius: 9999,
                  background: cat,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                },
              },
              React.createElement(Icon, { name: "check", size: 10, stroke: 3, color: "var(--bg)" }),
            )
          : null,

        // executing spinner overlay
        transient === "executing"
          ? React.createElement(
              "div",
              {
                style: {
                  position: "absolute",
                  inset: 0,
                  background: "rgba(11,14,20,0.45)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                },
              },
              React.createElement(Icon, {
                name: "loader",
                size: 22,
                color: "var(--text-high)",
                className: "sd-spin",
              }),
            )
          : null,

        // REC badge
        recording ? React.createElement(Badge, { kind: "rec" }) : null,
        live ? React.createElement(Badge, { kind: "live" }) : null,
      ),

      // edit-mode overlays
      editMode
        ? React.createElement(
            "button",
            {
              className: "sd-reset",
              "aria-label": `Eliminar ${btn.label}`,
              onClick: (e) => {
                e.stopPropagation();
                onDelete && onDelete(btn);
              },
              onPointerDown: (e) => e.stopPropagation(),
              style: {
                position: "absolute",
                top: -7,
                left: -7,
                width: 24,
                height: 24,
                borderRadius: 9999,
                background: "var(--error)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 6px rgba(0,0,0,0.4)",
                zIndex: 3,
              },
            },
            React.createElement(Icon, { name: "x", size: 14, stroke: 2.5, color: "#fff" }),
          )
        : null,
      editMode
        ? React.createElement(
            "div",
            {
              style: {
                position: "absolute",
                bottom: -7,
                right: -7,
                width: 24,
                height: 24,
                borderRadius: 9999,
                background: "var(--surface-elev)",
                border: "1px solid var(--border-strong)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 3,
              },
            },
            React.createElement(Icon, {
              name: "gripVertical",
              size: 14,
              color: "var(--text-medium)",
            }),
          )
        : null,
    );
  }

  function Badge({ kind }) {
    const isRec = kind === "rec";
    return React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          top: 6,
          right: 6,
          display: "flex",
          alignItems: "center",
          gap: 4,
          background: isRec ? "var(--recording-badge)" : "var(--state-live)",
          borderRadius: 9999,
          padding: "2px 6px 2px 5px",
        },
      },
      React.createElement("div", {
        className: isRec ? "" : "",
        style: {
          width: 6,
          height: 6,
          borderRadius: 9999,
          background: "#fff",
          animation: isRec ? "sd-rec-dot 1200ms ease-in-out infinite" : "none",
        },
      }),
      React.createElement(
        "span",
        { className: "t-badge", style: { color: "#fff" } },
        isRec ? "REC" : "LIVE",
      ),
    );
  }

  // ---------- Empty "+" slot ----------
  function PlusSlot({ size, onClick, prominent }) {
    return React.createElement(
      "button",
      {
        className: "sd-reset",
        "aria-label": "Añadir botón",
        onClick,
        style: {
          width: size,
          height: size,
          borderRadius: "var(--r-md)",
          border: `2px dashed ${prominent ? "var(--accent)" : "var(--border-strong)"}`,
          background: prominent
            ? "color-mix(in srgb, var(--accent) 8%, transparent)"
            : "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          opacity: prominent ? 1 : 0.55,
          transition: "opacity 120ms ease",
        },
      },
      React.createElement(Icon, {
        name: "plus",
        size: Math.min(28, size * 0.34),
        color: prominent ? "var(--accent)" : "var(--text-medium)",
      }),
    );
  }

  // ---------- DeckGrid ----------
  function DeckGrid(props) {
    const {
      buttons,
      cols,
      rows,
      cellSize,
      gap = 12,
      iconSize,
      treatment,
      showLabel,
      runtime,
      editMode,
      onTap,
      onLongPress,
      onEdit,
      onDelete,
      onAdd,
      firstUse,
    } = props;
    const total = cols * rows;
    const cells = [];
    for (let i = 0; i < total; i++) {
      const btn = buttons[i];
      if (btn) {
        cells.push(
          React.createElement(DeckButton, {
            key: btn.id,
            btn,
            size: cellSize,
            iconSize,
            treatment,
            showLabel,
            st: runtime(btn),
            editMode,
            onTap,
            onLongPress,
            onEdit,
            onDelete,
          }),
        );
      } else {
        // first empty slot is prominent in first-use
        const prominent = firstUse && buttons.length > 0 && i === buttons.length;
        cells.push(
          editMode || firstUse
            ? React.createElement(PlusSlot, {
                key: "empty-" + i,
                size: cellSize,
                onClick: () => onAdd && onAdd(i),
                prominent,
              })
            : React.createElement("div", {
                key: "empty-" + i,
                style: { width: cellSize, height: cellSize },
              }),
        );
      }
    }
    return React.createElement(
      "div",
      {
        style: {
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
          gridAutoRows: `${cellSize}px`,
          gap,
          justifyContent: "center",
          alignContent: "center",
        },
      },
      cells,
    );
  }

  // ---------- ConnectionChip ----------
  function ConnectionChip({ status, latency, onClick }) {
    let icon = "wifi",
      color = "var(--text-medium)",
      label = "",
      tint = "var(--surface-elev)",
      spin = false;
    if (status === "connected") {
      const c = window.SD.classifyLatency(latency);
      color = c.color;
      tint = `color-mix(in srgb, ${c.color} 16%, var(--surface))`;
      label = `${latency} ms`;
    } else if (status === "reconnecting") {
      icon = "loader";
      color = "var(--text-medium)";
      label = "Reconectando";
      spin = true;
      tint = "var(--surface-elev)";
    } else {
      // disconnected
      icon = "wifiOff";
      color = "var(--error)";
      label = "Sin conexión";
      tint = "color-mix(in srgb, var(--error) 16%, var(--surface))";
    }
    return React.createElement(
      "button",
      {
        className: "sd-reset",
        onClick,
        "aria-label": `Conexión: ${label}`,
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          height: 28,
          padding: "0 10px",
          borderRadius: 9999,
          background: tint,
          border: "1px solid var(--border-default)",
          cursor: "pointer",
        },
      },
      React.createElement(Icon, {
        name: icon,
        size: 16,
        color,
        className: spin ? "sd-spin" : "",
        stroke: 2,
      }),
      label
        ? React.createElement(
            "span",
            {
              className: "t-caption tnum",
              style: { color: status === "connected" ? "var(--text-high)" : color },
            },
            label,
          )
        : null,
    );
  }

  // ---------- TopBar ----------
  function TopBar({
    profileName,
    pageName,
    status,
    latency,
    onProfile,
    onMenu,
    onChip,
    scrolled,
    onHeaderLongPress,
  }) {
    const press = usePress({ onLongPress: onHeaderLongPress });
    return React.createElement(
      "div",
      {
        onPointerDown: press.onPointerDown,
        onPointerMove: press.onPointerMove,
        onPointerUp: press.onPointerUp,
        onPointerLeave: press.onPointerLeave,
        style: {
          height: 56,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 12px 0 16px",
          background: scrolled ? "var(--surface)" : "var(--bg)",
          borderBottom: scrolled ? "1px solid var(--border-default)" : "1px solid transparent",
          transition: "background 160ms ease",
        },
      },
      React.createElement(
        "button",
        {
          className: "sd-reset",
          onClick: onProfile,
          style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 },
        },
        React.createElement(
          "div",
          { style: { minWidth: 0 } },
          React.createElement(
            "div",
            {
              className: "t-title",
              style: {
                color: "var(--text-high)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              },
            },
            profileName,
          ),
          pageName
            ? React.createElement(
                "div",
                { className: "t-caption", style: { color: "var(--text-medium)", marginTop: -2 } },
                pageName,
              )
            : null,
        ),
        React.createElement(Icon, { name: "chevronDown", size: 16, color: "var(--text-medium)" }),
      ),
      React.createElement(
        "div",
        { style: { display: "flex", alignItems: "center", gap: 8 } },
        React.createElement(ConnectionChip, { status, latency, onClick: onChip }),
        React.createElement(
          "button",
          {
            className: "sd-reset",
            onClick: onMenu,
            "aria-label": "Ajustes",
            style: {
              width: 36,
              height: 36,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 9999,
            },
          },
          React.createElement(Icon, { name: "settings", size: 22, color: "var(--text-medium)" }),
        ),
      ),
    );
  }

  // ---------- Pager dots ----------
  function Pager({ count, index, onSelect }) {
    if (count <= 1) return null;
    return React.createElement(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          padding: "10px 0",
        },
      },
      Array.from({ length: count }).map((_, i) =>
        React.createElement("button", {
          key: i,
          className: "sd-reset",
          onClick: () => onSelect(i),
          "aria-label": `Página ${i + 1}`,
          style: {
            height: 8,
            width: i === index ? 20 : 8,
            borderRadius: 9999,
            background: i === index ? "var(--primary)" : "var(--border-strong)",
            transition: "width 200ms ease, background 200ms ease",
          },
        }),
      ),
    );
  }

  // ---------- FAB ----------
  function Fab({ editing, onClick }) {
    const [p, setP] = useState(false);
    return React.createElement(
      "button",
      {
        className: "sd-reset",
        "aria-label": editing ? "Listo" : "Editar deck",
        onPointerDown: () => setP(true),
        onPointerUp: () => setP(false),
        onPointerLeave: () => setP(false),
        onClick,
        style: {
          width: 56,
          height: 56,
          borderRadius: 9999,
          background: editing ? "var(--accent)" : "var(--primary)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 4px 16px rgba(0,0,0,0.45)",
          transform: `scale(${p ? 0.94 : 1})`,
          transition: "transform 100ms ease, background 160ms ease",
        },
      },
      React.createElement(Icon, {
        name: editing ? "check" : "pencil",
        size: 24,
        color: editing ? "var(--bg)" : "#fff",
        stroke: 2.4,
      }),
    );
  }

  // ---------- Banner (reconnecting / disconnected) ----------
  function Banner({ status, deviceName, onReconnect }) {
    if (status === "connected") return null;
    const reconnecting = status === "reconnecting";
    return React.createElement(
      "div",
      {
        role: "status",
        "aria-live": "polite",
        style: {
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 14px",
          margin: "0 12px",
          borderRadius: "var(--r-md)",
          background: reconnecting
            ? "color-mix(in srgb, var(--warning) 14%, var(--surface))"
            : "color-mix(in srgb, var(--error) 16%, var(--surface))",
          border: `1px solid ${reconnecting ? "color-mix(in srgb, var(--warning) 40%, transparent)" : "color-mix(in srgb, var(--error) 50%, transparent)"}`,
        },
      },
      React.createElement(Icon, {
        name: reconnecting ? "loader" : "wifiOff",
        size: 18,
        color: reconnecting ? "var(--warning)" : "var(--error)",
        className: reconnecting ? "sd-spin" : "",
      }),
      React.createElement(
        "div",
        { style: { flex: 1, minWidth: 0 } },
        React.createElement(
          "div",
          { className: "t-body-strong", style: { fontSize: 13, color: "var(--text-high)" } },
          reconnecting ? `Reconectando con ${deviceName}…` : `Sin conexión con ${deviceName}.`,
        ),
        React.createElement(
          "div",
          { className: "t-caption", style: { color: "var(--text-medium)" } },
          reconnecting
            ? "Reintentando automáticamente. El deck está atenuado."
            : "Los botones están deshabilitados.",
        ),
      ),
      !reconnecting
        ? React.createElement(
            "button",
            {
              className: "sd-reset",
              onClick: onReconnect,
              style: {
                flexShrink: 0,
                padding: "7px 12px",
                borderRadius: "var(--r-sm)",
                background: "var(--error)",
                color: "#fff",
                fontSize: 13,
                fontWeight: 600,
              },
            },
            "Reconectar",
          )
        : null,
    );
  }

  Object.assign(window, {
    DeckButton,
    DeckGrid,
    ConnectionChip,
    TopBar,
    Pager,
    Fab,
    Banner,
    PlusSlot,
    catColor,
    usePress,
  });
})();

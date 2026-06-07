// overlays.jsx — ToastHost, BottomSheet, ProfileSwitcher, CoachMarks, QuickMenu, Scrim.
(function () {
  const { useState, useEffect, useRef } = React;
  const Icon = window.Icon;

  // ---------- Scrim ----------
  function Scrim({ onClick, children, align = "flex-end", z = 40 }) {
    return React.createElement(
      "div",
      {
        onPointerDown: (e) => {
          if (e.target === e.currentTarget && onClick) onClick();
        },
        style: {
          position: "absolute",
          inset: 0,
          background: "var(--overlay)",
          zIndex: z,
          display: "flex",
          flexDirection: "column",
          justifyContent: align,
          alignItems: "stretch",
          animation: "sd-scrim-in 180ms ease",
        },
      },
      children,
    );
  }

  // ---------- BottomSheet ----------
  function BottomSheet({ title, onClose, children, maxHeight = "78%" }) {
    return React.createElement(
      Scrim,
      { onClick: onClose },
      React.createElement(
        "div",
        {
          style: {
            background: "var(--surface-elev)",
            borderTopLeftRadius: "var(--r-lg)",
            borderTopRightRadius: "var(--r-lg)",
            padding: 24,
            paddingTop: 12,
            maxHeight,
            display: "flex",
            flexDirection: "column",
            boxShadow: "0 -8px 32px rgba(0,0,0,0.5)",
            animation: "sd-sheet-up 260ms cubic-bezier(0.2,0,0,1)",
          },
        },
        React.createElement("div", {
          style: {
            width: 36,
            height: 4,
            borderRadius: 9999,
            background: "var(--border-strong)",
            margin: "0 auto 14px",
          },
        }),
        title
          ? React.createElement(
              "div",
              {
                style: {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 12,
                },
              },
              React.createElement(
                "div",
                { className: "t-title", style: { color: "var(--text-high)" } },
                title,
              ),
              React.createElement(
                "button",
                {
                  className: "sd-reset",
                  onClick: onClose,
                  "aria-label": "Cerrar",
                  style: {
                    width: 32,
                    height: 32,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 9999,
                    background: "var(--surface)",
                  },
                },
                React.createElement(Icon, { name: "x", size: 18, color: "var(--text-medium)" }),
              ),
            )
          : null,
        React.createElement(
          "div",
          { style: { overflowY: "auto", flex: 1, margin: "0 -24px", padding: "0 24px" } },
          children,
        ),
      ),
    );
  }

  // ---------- ProfileSwitcher ----------
  function ProfileSwitcher({ profiles, pages, activePageId, onPickPage, onClose, onManage }) {
    return React.createElement(
      BottomSheet,
      { title: "Perfiles", onClose },
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 8 } },
        profiles.map((pf) =>
          React.createElement(
            "div",
            {
              key: pf.id,
              style: {
                borderRadius: "var(--r-md)",
                background: pf.active
                  ? "color-mix(in srgb, var(--primary) 10%, var(--surface))"
                  : "var(--surface)",
                border: `1px solid ${pf.active ? "color-mix(in srgb, var(--primary) 40%, transparent)" : "var(--border-default)"}`,
                overflow: "hidden",
              },
            },
            React.createElement(
              "div",
              { style: { display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" } },
              React.createElement(
                "div",
                {
                  style: {
                    width: 40,
                    height: 40,
                    borderRadius: "var(--r-sm)",
                    background: "var(--surface-elev)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  },
                },
                React.createElement(Icon, {
                  name: pf.active ? "sparkles" : "layers",
                  size: 20,
                  color: pf.active ? "var(--accent)" : "var(--text-medium)",
                }),
              ),
              React.createElement(
                "div",
                { style: { flex: 1, minWidth: 0 } },
                React.createElement(
                  "div",
                  { className: "t-body-strong", style: { color: "var(--text-high)" } },
                  pf.name,
                ),
                React.createElement(
                  "div",
                  { className: "t-caption", style: { color: "var(--text-medium)" } },
                  `${pf.pages} páginas · ${pf.buttons} botones`,
                ),
              ),
              pf.active
                ? React.createElement(
                    "span",
                    {
                      className: "t-caption",
                      style: {
                        color: "var(--primary)",
                        background: "color-mix(in srgb, var(--primary) 16%, transparent)",
                        padding: "3px 8px",
                        borderRadius: 9999,
                        fontWeight: 700,
                      },
                    },
                    "Activo",
                  )
                : null,
            ),
            // pages of active profile
            pf.active
              ? React.createElement(
                  "div",
                  { style: { display: "flex", gap: 8, padding: "0 14px 12px" } },
                  pages.map((pg) =>
                    React.createElement(
                      "button",
                      {
                        key: pg.id,
                        className: "sd-reset",
                        onClick: () => onPickPage(pg.id),
                        style: {
                          flex: 1,
                          padding: "9px 10px",
                          borderRadius: "var(--r-sm)",
                          textAlign: "left",
                          background:
                            pg.id === activePageId ? "var(--surface-elev)" : "var(--surface)",
                          border: `1px solid ${pg.id === activePageId ? "var(--primary)" : "var(--border-default)"}`,
                        },
                      },
                      React.createElement(
                        "div",
                        { className: "t-label", style: { color: "var(--text-high)" } },
                        pg.name,
                      ),
                      React.createElement(
                        "div",
                        { className: "t-caption", style: { color: "var(--text-medium)" } },
                        pg.persona,
                      ),
                    ),
                  ),
                )
              : null,
          ),
        ),
        React.createElement(
          "button",
          {
            className: "sd-reset",
            onClick: onManage,
            style: {
              marginTop: 4,
              padding: "12px",
              borderRadius: "var(--r-md)",
              border: "1px dashed var(--border-strong)",
              color: "var(--text-medium)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            },
          },
          React.createElement(Icon, { name: "settings", size: 18, color: "var(--text-medium)" }),
          React.createElement(
            "span",
            { className: "t-body-strong", style: { fontSize: 14 } },
            "Gestionar perfiles",
          ),
        ),
      ),
    );
  }

  // ---------- QuickMenu (long-press) ----------
  function QuickMenu({ btn, onClose, onAction }) {
    const items = [
      { id: "edit", label: "Editar", icon: "pencil" },
      { id: "duplicate", label: "Duplicar", icon: "appWindow" },
      { id: "move", label: "Mover", icon: "gripVertical" },
      { id: "delete", label: "Eliminar", icon: "trash", danger: true },
    ];
    return React.createElement(
      BottomSheet,
      { title: btn ? btn.label : "Acciones", onClose, maxHeight: "50%" },
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column" } },
        items.map((it, i) =>
          React.createElement(
            "button",
            {
              key: it.id,
              className: "sd-reset",
              onClick: () => onAction(it.id),
              style: {
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 4px",
                borderBottom: i < items.length - 1 ? "1px solid var(--border-default)" : "none",
                color: it.danger ? "var(--error)" : "var(--text-high)",
              },
            },
            React.createElement(Icon, {
              name: it.icon,
              size: 20,
              color: it.danger ? "var(--error)" : "var(--text-medium)",
            }),
            React.createElement("span", { className: "t-body", style: { fontSize: 15 } }, it.label),
          ),
        ),
      ),
    );
  }

  // ---------- ToastHost ----------
  function ToastHost({ toasts, onDismiss }) {
    return React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          left: 12,
          right: 12,
          bottom: 84,
          display: "flex",
          flexDirection: "column",
          gap: 8,
          zIndex: 60,
          pointerEvents: "none",
        },
      },
      toasts.map((t) =>
        React.createElement(
          "div",
          {
            key: t.id,
            role: "status",
            "aria-live": "polite",
            style: {
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "11px 14px",
              borderRadius: "var(--r-md)",
              background: "var(--surface-elev)",
              borderLeft: `3px solid ${t.color || "var(--success)"}`,
              boxShadow: "0 6px 20px rgba(0,0,0,0.45)",
              animation: "sd-fade-up 200ms ease",
              pointerEvents: "auto",
            },
          },
          React.createElement(Icon, {
            name: t.icon || "check",
            size: 20,
            color: t.color || "var(--success)",
          }),
          React.createElement(
            "div",
            { style: { flex: 1, minWidth: 0 } },
            React.createElement(
              "div",
              { className: "t-body", style: { fontSize: 14, color: "var(--text-high)" } },
              t.msg,
            ),
          ),
          t.action
            ? React.createElement(
                "button",
                {
                  className: "sd-reset",
                  onClick: () => t.action.fn(),
                  style: {
                    color: "var(--primary)",
                    fontWeight: 700,
                    fontSize: 13,
                    padding: "4px 6px",
                  },
                },
                t.action.label,
              )
            : null,
        ),
      ),
    );
  }

  // ---------- CoachMarks ----------
  // steps: [{ rectKey, title }] — anchored to known regions via getRect(rectKey)
  function CoachMarks({ step, total, data, onNext, onSkip }) {
    if (!data) return null;
    const { rect, title, tipPos } = data;
    const pad = 8;
    return React.createElement(
      "div",
      { style: { position: "absolute", inset: 0, zIndex: 70 } },
      // 4 dark panels around the hole (spotlight)
      React.createElement("div", {
        onClick: onNext,
        style: { position: "absolute", inset: 0, pointerEvents: "auto" },
      }),
      rect
        ? React.createElement("div", {
            style: {
              position: "absolute",
              left: rect.x - pad,
              top: rect.y - pad,
              width: rect.w + pad * 2,
              height: rect.h + pad * 2,
              borderRadius: 16,
              boxShadow: "0 0 0 9999px rgba(7,9,13,0.82)",
              border: "2px solid var(--primary)",
              pointerEvents: "none",
              transition: "all 220ms cubic-bezier(0.2,0,0,1)",
            },
          })
        : null,
      // tooltip
      React.createElement(
        "div",
        {
          style: Object.assign(
            {
              position: "absolute",
              width: 240,
              maxWidth: "74%",
              pointerEvents: "auto",
              animation: "sd-pop-in 220ms ease",
            },
            tipPos,
          ),
        },
        React.createElement(
          "div",
          {
            style: {
              background: "var(--surface-elev)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--r-md)",
              padding: 14,
              boxShadow: "0 8px 28px rgba(0,0,0,0.5)",
            },
          },
          React.createElement(
            "div",
            {
              className: "t-body-strong",
              style: { fontSize: 15, color: "var(--text-high)", marginBottom: 12 },
            },
            title,
          ),
          React.createElement(
            "div",
            { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
            React.createElement(
              "div",
              { style: { display: "flex", gap: 5 } },
              Array.from({ length: total }).map((_, i) =>
                React.createElement("div", {
                  key: i,
                  style: {
                    width: i === step ? 16 : 6,
                    height: 6,
                    borderRadius: 9999,
                    background: i === step ? "var(--primary)" : "var(--border-strong)",
                    transition: "width 200ms ease",
                  },
                }),
              ),
            ),
            React.createElement(
              "div",
              { style: { display: "flex", gap: 4 } },
              React.createElement(
                "button",
                {
                  className: "sd-reset",
                  onClick: onSkip,
                  style: {
                    color: "var(--text-medium)",
                    fontSize: 13,
                    fontWeight: 600,
                    padding: "6px 8px",
                  },
                },
                "Saltar",
              ),
              React.createElement(
                "button",
                {
                  className: "sd-reset",
                  onClick: onNext,
                  style: {
                    color: "#fff",
                    background: "var(--primary)",
                    fontSize: 13,
                    fontWeight: 700,
                    padding: "6px 14px",
                    borderRadius: "var(--r-sm)",
                  },
                },
                step === total - 1 ? "Listo" : "Siguiente",
              ),
            ),
          ),
        ),
      ),
    );
  }

  Object.assign(window, { Scrim, BottomSheet, ProfileSwitcher, QuickMenu, ToastHost, CoachMarks });
})();

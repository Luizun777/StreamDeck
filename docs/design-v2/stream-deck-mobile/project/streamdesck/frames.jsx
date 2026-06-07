// frames.jsx — device bezels (phone + tablet), OS status bar, scaler Stage, FormFactorSwitcher.
(function () {
  const { useState, useEffect, useRef, useLayoutEffect } = React;
  const Icon = window.Icon;

  function StatusBar({ landscape, height }) {
    const h = height || (landscape ? 26 : 32);
    return React.createElement(
      "div",
      {
        style: {
          height: h,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: landscape ? "0 24px" : "0 22px",
          background: "var(--bg)",
          color: "var(--text-high)",
          userSelect: "none",
        },
      },
      React.createElement(
        "span",
        { className: "t-caption tnum", style: { fontWeight: 700, fontSize: 13, letterSpacing: 0 } },
        "21:30",
      ),
      React.createElement(
        "div",
        { style: { display: "flex", alignItems: "center", gap: 6 } },
        // signal bars
        React.createElement(
          "svg",
          { width: 17, height: 12, viewBox: "0 0 17 12", fill: "var(--text-high)" },
          React.createElement("rect", { x: 0, y: 8, width: 3, height: 4, rx: 1 }),
          React.createElement("rect", { x: 4.5, y: 5, width: 3, height: 7, rx: 1 }),
          React.createElement("rect", { x: 9, y: 2.5, width: 3, height: 9.5, rx: 1 }),
          React.createElement("rect", { x: 13.5, y: 0, width: 3, height: 12, rx: 1 }),
        ),
        React.createElement(Icon, { name: "wifi", size: 15, color: "var(--text-high)", stroke: 2 }),
        // battery
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: 2 } },
          React.createElement(
            "div",
            {
              style: {
                width: 22,
                height: 12,
                borderRadius: 3,
                border: "1.5px solid var(--text-high)",
                padding: 1.5,
                opacity: 0.9,
              },
            },
            React.createElement("div", {
              style: {
                width: "78%",
                height: "100%",
                borderRadius: 1,
                background: "var(--text-high)",
              },
            }),
          ),
          React.createElement("div", {
            style: {
              width: 1.5,
              height: 4,
              borderRadius: 1,
              background: "var(--text-high)",
              opacity: 0.6,
            },
          }),
        ),
      ),
    );
  }

  function PhoneFrame({ landscape, w, h, children }) {
    const bezel = 13;
    return React.createElement(
      "div",
      {
        style: {
          width: w + bezel * 2,
          height: h + bezel * 2,
          background: "linear-gradient(150deg,#23262d,#0d0f13)",
          borderRadius: 52,
          padding: bezel,
          boxShadow: "0 24px 70px rgba(0,0,0,0.6), inset 0 0 0 1.5px rgba(255,255,255,0.06)",
          position: "relative",
        },
      },
      React.createElement(
        "div",
        {
          style: {
            width: w,
            height: h,
            borderRadius: 40,
            overflow: "hidden",
            background: "var(--bg)",
            position: "relative",
            display: "flex",
            flexDirection: "column",
          },
        },
        React.createElement(StatusBar, { landscape }),
        React.createElement(
          "div",
          {
            style: {
              flex: 1,
              minHeight: 0,
              position: "relative",
              display: "flex",
              flexDirection: "column",
            },
          },
          children,
        ),
        // dynamic-island notch
        React.createElement("div", {
          style: landscape
            ? {
                position: "absolute",
                left: 7,
                top: "50%",
                transform: "translateY(-50%)",
                width: 24,
                height: 84,
                background: "#000",
                borderRadius: 16,
              }
            : {
                position: "absolute",
                top: 8,
                left: "50%",
                transform: "translateX(-50%)",
                width: 84,
                height: 24,
                background: "#000",
                borderRadius: 16,
              },
        }),
      ),
    );
  }

  function TabletFrame({ w, h, children }) {
    const bezel = 22;
    return React.createElement(
      "div",
      {
        style: {
          width: w + bezel * 2,
          height: h + bezel * 2,
          background: "linear-gradient(150deg,#26292f,#0e1014)",
          borderRadius: 30,
          padding: bezel,
          boxShadow: "0 30px 90px rgba(0,0,0,0.6), inset 0 0 0 1.5px rgba(255,255,255,0.05)",
          position: "relative",
        },
      },
      React.createElement(
        "div",
        {
          style: {
            width: w,
            height: h,
            borderRadius: 12,
            overflow: "hidden",
            background: "var(--bg)",
            position: "relative",
            display: "flex",
            flexDirection: "column",
          },
        },
        React.createElement(StatusBar, { landscape: true, height: 28 }),
        React.createElement(
          "div",
          {
            style: {
              flex: 1,
              minHeight: 0,
              position: "relative",
              display: "flex",
              flexDirection: "column",
            },
          },
          children,
        ),
      ),
      // camera centered on top long edge
      React.createElement("div", {
        style: {
          position: "absolute",
          top: bezel / 2 - 3,
          left: "50%",
          transform: "translateX(-50%)",
          width: 7,
          height: 7,
          borderRadius: 9999,
          background: "#05060a",
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.12)",
        },
      }),
    );
  }

  function DeviceFrame({ ff, children }) {
    const [w, h] = ff.screen;
    if (ff.device === "tablet") return React.createElement(TabletFrame, { w, h }, children);
    return React.createElement(
      PhoneFrame,
      { landscape: ff.orient === "landscape", w, h },
      children,
    );
  }

  // ---------- Stage: scales the device to fit the viewport ----------
  function Stage({ children, frameW, frameH }) {
    const ref = useRef(null);
    const [scale, setScale] = useState(1);
    useLayoutEffect(() => {
      function fit() {
        const padX = 48,
          padTop = 96,
          padBottom = 48;
        const vw = window.innerWidth,
          vh = window.innerHeight;
        const s = Math.min((vw - padX) / frameW, (vh - padTop - padBottom) / frameH, 1.1);
        setScale(s);
      }
      fit();
      window.addEventListener("resize", fit);
      return () => window.removeEventListener("resize", fit);
    }, [frameW, frameH]);
    return React.createElement(
      "div",
      {
        style: {
          position: "fixed",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        },
      },
      React.createElement(
        "div",
        {
          ref,
          style: {
            width: frameW,
            height: frameH,
            transform: `scale(${scale})`,
            transformOrigin: "center center",
            flexShrink: 0,
          },
        },
        children,
      ),
    );
  }

  // ---------- FormFactorSwitcher (floating, outside the scaled frame) ----------
  function FormFactorSwitcher({ value, onChange, order }) {
    const labels = {
      phoneV: "Vertical",
      phoneH: "Horizontal",
      tablet46: "Tablet 4×6",
      tablet43: "Tablet 4×3",
    };
    const icons = { phoneV: "monitor", phoneH: "monitor", tablet46: "layers", tablet43: "layers" };
    return React.createElement(
      "div",
      {
        style: {
          position: "fixed",
          top: 16,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 200,
          display: "flex",
          gap: 4,
          padding: 4,
          borderRadius: 9999,
          background: "rgba(21,26,35,0.92)",
          border: "1px solid var(--border-default)",
          backdropFilter: "blur(8px)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
        },
      },
      order.map((k) =>
        React.createElement(
          "button",
          {
            key: k,
            className: "sd-reset",
            onClick: () => onChange(k),
            style: {
              display: "flex",
              alignItems: "center",
              gap: 7,
              padding: "7px 13px",
              borderRadius: 9999,
              fontSize: 12.5,
              fontWeight: 600,
              color: value === k ? "var(--text-high)" : "var(--text-medium)",
              background: value === k ? "var(--primary)" : "transparent",
              whiteSpace: "nowrap",
              transition: "background 140ms ease",
            },
          },
          React.createElement(
            "span",
            { style: { fontSize: 11.5 } },
            k === "phoneV" ? "▯" : k === "phoneH" ? "▭" : "▦",
          ),
          labels[k],
        ),
      ),
    );
  }

  Object.assign(window, {
    PhoneFrame,
    TabletFrame,
    DeviceFrame,
    Stage,
    FormFactorSwitcher,
    StatusBar,
  });
})();

// app.jsx — StreamDesck interactive prototype: Dashboard + edit + editor, state, coach marks.
(function () {
  const { useState, useEffect, useRef, useCallback, useLayoutEffect } = React;
  const Icon = window.Icon;
  const D = window.SD_DATA;
  const {
    DeckGrid,
    TopBar,
    Pager,
    Fab,
    Banner,
    ToastHost,
    BottomSheet,
    ProfileSwitcher,
    QuickMenu,
    CoachMarks,
  } = window;
  const { ButtonEditor, IconLibrary, EditBar } = window;
  const { DeviceFrame, Stage, FormFactorSwitcher } = window;

  function haptic() {
    try {
      if (navigator.vibrate) navigator.vibrate(8);
    } catch (e) {}
  }
  let UID = 1000;

  // ---------- offsetRect helper (transform-safe) ----------
  function offsetRect(el, root) {
    let x = 0,
      y = 0,
      node = el;
    while (node && node !== root) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }

  const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/ {
    treatment: "flat",
    showLabels: true,
    connection: "connected",
  }; /*EDITMODE-END*/

  function App() {
    const [t, setTweak] = window.useTweaks(TWEAK_DEFAULTS);
    const [ff, setFf] = useState("phoneV");
    const ffData = D.FORM_FACTORS[ff];

    // editable deck per page
    const [deck, setDeck] = useState(() => {
      const m = {};
      D.PAGES.forEach((p) => {
        m[p.id] = p.buttons.map((b) => Object.assign({}, b));
      });
      return m;
    });
    const [pageId, setPageId] = useState(ffData.defaultPage);

    // when form factor changes, jump to its default page
    useEffect(() => {
      setPageId(D.FORM_FACTORS[ff].defaultPage);
    }, [ff]);

    const page = D.PAGES.find((p) => p.id === pageId) || D.PAGES[0];
    const buttons = deck[pageId] || [];
    const pageIndex = D.PAGES.findIndex((p) => p.id === pageId);

    // ---- runtime state ----
    const [toggles, setToggles] = useState(() => new Set());
    const [recording, setRecording] = useState(false);
    const [live, setLive] = useState(false);
    const [playing, setPlaying] = useState(() => new Set());
    const [activeScene, setActiveScene] = useState("game");
    const [transient, setTransient] = useState({});
    const transTimers = useRef({});

    function setTrans(id, val, ms) {
      setTransient((m) => Object.assign({}, m, { [id]: val }));
      if (transTimers.current[id]) clearTimeout(transTimers.current[id]);
      if (ms)
        transTimers.current[id] = setTimeout(
          () =>
            setTransient((m) => {
              const n = Object.assign({}, m);
              delete n[id];
              return n;
            }),
          ms,
        );
    }

    // ---- toasts ----
    const [toasts, setToasts] = useState([]);
    const pushToast = useCallback((toast) => {
      const id = ++UID;
      setToasts((ts) => [
        ...ts.filter((x) => !toast.replace || x.tag !== toast.tag),
        Object.assign({ id }, toast),
      ]);
      setTimeout(
        () => setToasts((ts) => ts.filter((x) => x.id !== id)),
        toast.action ? 4200 : 2600,
      );
    }, []);

    // ---- mode / overlays ----
    const [editMode, setEditMode] = useState(false);
    const [handsFree, setHandsFree] = useState(false);
    const [sheet, setSheet] = useState(null); // 'profiles' | 'quick' | 'size' | 'settings'
    const [quickBtn, setQuickBtn] = useState(null);
    const [editor, setEditor] = useState(null); // { btn, isNew, atIndex }
    const [iconPicker, setIconPicker] = useState(null); // { current, onPick }
    const [firstUse, setFirstUse] = useState(true);
    const [coach, setCoach] = useState(0); // 0..2 active; -1 done
    const undoRef = useRef(null);

    const connection = t.connection || "connected";
    const offline = connection !== "connected";

    // simulated latency
    const [latency, setLatency] = useState(38);
    useEffect(() => {
      if (offline) return;
      const iv = setInterval(() => {
        setLatency((prev) => {
          const r = Math.random();
          if (r > 0.9) return 60 + Math.round(Math.random() * 50); // occasional aceptable
          return 26 + Math.round(Math.random() * 28);
        });
      }, 2200);
      return () => clearInterval(iv);
    }, [offline]);

    // ---- runtime(btn) ----
    function runtime(btn) {
      const st = {};
      if (btn.kind === "record") st.recording = recording;
      if (btn.kind === "stream") st.live = live;
      if (btn.kind === "scene") st.active = activeScene === btn.scene;
      if (btn.kind === "play") st.playing = playing.has(btn.id);
      if (btn.kind === "toggle") st.active = toggles.has(btn.id);
      if (transient[btn.id]) st.transient = transient[btn.id];
      if (offline) st.disabled = true;
      return st;
    }

    // ---- execute action ----
    function execute(btn) {
      if (offline) return;
      haptic();
      const firstAction = firstUse && coach < 0 ? false : !window.__sdFirstDone;
      switch (btn.kind) {
        case "scene":
          setActiveScene(btn.scene);
          setTrans(btn.id, "success", 340);
          break;
        case "record":
          setRecording((v) => {
            const nv = !v;
            pushToast(
              nv
                ? {
                    msg: "Grabación iniciada en OBS.",
                    icon: "circleDot",
                    color: "var(--recording)",
                    tag: "rec",
                    replace: true,
                  }
                : {
                    msg: "Grabación detenida.",
                    icon: "square",
                    color: "var(--text-medium)",
                    tag: "rec",
                    replace: true,
                  },
            );
            return nv;
          });
          break;
        case "stream":
          setLive((v) => {
            const nv = !v;
            pushToast(
              nv
                ? {
                    msg: "Transmisión EN VIVO.",
                    icon: "radio",
                    color: "var(--state-live)",
                    tag: "live",
                    replace: true,
                  }
                : {
                    msg: "Transmisión finalizada.",
                    icon: "radio",
                    color: "var(--text-medium)",
                    tag: "live",
                    replace: true,
                  },
            );
            return nv;
          });
          break;
        case "toggle":
          setToggles((s) => {
            const n = new Set(s);
            if (n.has(btn.id)) n.delete(btn.id);
            else n.add(btn.id);
            return n;
          });
          break;
        case "play":
          setPlaying((s) => {
            const n = new Set(s);
            if (n.has(btn.id)) n.delete(btn.id);
            else n.add(btn.id);
            return n;
          });
          break;
        case "launch":
          setTrans(btn.id, "executing", 9999);
          setTimeout(() => {
            setTrans(btn.id, "success", 340);
            successToast(btn);
          }, 520);
          return;
        default:
          setTrans(btn.id, "success", 340);
          break;
      }
      if (btn.kind !== "launch") successToast(btn);
    }

    function successToast(btn) {
      if (!window.__sdFirstDone) {
        window.__sdFirstDone = true;
        pushToast({
          msg: "¡Funcionó! Tu PC recibió la orden.",
          icon: "sparkles",
          color: "var(--success)",
        });
      }
    }

    // ---- tap on deck button ----
    function onTap(btn) {
      // advance coach if active
      if (coach >= 0 && coach < 3) advanceCoach();
      execute(btn);
    }
    function onLongPress(btn) {
      if (offline) return;
      haptic();
      setQuickBtn(btn);
      setSheet("quick");
    }

    // ---- edit ops ----
    function openEditorFor(btn) {
      setEditor({ btn: toDraft(btn), isNew: false, id: btn.id });
    }
    function openNewEditor(atIndex) {
      setEditor({ btn: null, isNew: true, atIndex });
    }
    function toDraft(btn) {
      const base = {
        type: btn.type,
        label: btn.label,
        icon: btn.icon,
        kind: btn.kind === "toggle" ? "toggle" : btn.type,
        colorOverride: btn.colorOverride || null,
      };
      return base;
    }
    function fromDraft(draft, existing) {
      const kind =
        draft.type === "media" && draft.mediaOp === "Play / Pausa"
          ? "play"
          : draft.type === "obs" && draft.obsOp === "Cambiar escena"
            ? "scene"
            : draft.type === "obs" && draft.obsOp.includes("grabación")
              ? "record"
              : draft.type === "obs" && draft.obsOp.includes("streaming")
                ? "stream"
                : draft.kind === "toggle"
                  ? "toggle"
                  : draft.type;
      return Object.assign({}, existing || {}, {
        id: existing ? existing.id : "b-" + ++UID,
        type: draft.type,
        label: draft.label || "Botón",
        icon: draft.icon,
        kind,
        altIcon: existing ? existing.altIcon : undefined,
        colorOverride: draft.colorOverride,
        scene: draft.obsTarget ? draft.obsTarget.toLowerCase() : existing && existing.scene,
      });
    }
    function saveButton(draft) {
      setDeck((dk) => {
        const arr = dk[pageId].slice();
        if (editor.isNew) {
          const nb = fromDraft(draft, null);
          if (editor.atIndex != null && editor.atIndex < arr.length)
            arr.splice(editor.atIndex, 0, nb);
          else arr.push(nb);
        } else {
          const i = arr.findIndex((b) => b.id === editor.id);
          if (i >= 0) arr[i] = fromDraft(draft, arr[i]);
        }
        return Object.assign({}, dk, { [pageId]: arr });
      });
      setEditor(null);
      pushToast({ msg: "Botón guardado y sincronizado.", icon: "check", color: "var(--success)" });
    }
    function deleteButton(btn) {
      let removed, idx;
      setDeck((dk) => {
        const arr = dk[pageId].slice();
        idx = arr.findIndex((b) => b.id === btn.id);
        removed = arr[idx];
        arr.splice(idx, 1);
        return Object.assign({}, dk, { [pageId]: arr });
      });
      undoRef.current = { btn: removed, idx };
      pushToast({
        msg: `"${btn.label}" eliminado.`,
        icon: "trash",
        color: "var(--error)",
        action: { label: "Deshacer", fn: undoDelete },
      });
    }
    function undoDelete() {
      const u = undoRef.current;
      if (!u) return;
      setDeck((dk) => {
        const arr = dk[pageId].slice();
        arr.splice(u.idx, 0, u.btn);
        return Object.assign({}, dk, { [pageId]: arr });
      });
      undoRef.current = null;
      setToasts([]);
    }

    // ---- coach marks ----
    const contentRef = useRef(null);
    const headerRef = useRef(null);
    const fabRef = useRef(null);
    const firstBtnRef = useRef(null);
    const [coachData, setCoachData] = useState(null);

    function advanceCoach() {
      setCoach((c) => {
        if (c >= 2) {
          setFirstUse(false);
          return -1;
        }
        return c + 1;
      });
    }
    function skipCoach() {
      setCoach(-1);
      setFirstUse(false);
    }
    useEffect(() => {
      if (coach < 0) {
        /* keep firstUse for + slot a bit then settle */
      }
    }, [coach]);

    // ---- grid sizing (measure area) ----
    const gridAreaRef = useRef(null);
    const [area, setArea] = useState({ w: 360, h: 560 });
    useLayoutEffect(() => {
      const el = gridAreaRef.current;
      if (!el) return;
      const ro = new ResizeObserver((entries) => {
        for (const e of entries) setArea({ w: e.contentRect.width, h: e.contentRect.height });
      });
      ro.observe(el);
      setArea({ w: el.clientWidth, h: el.clientHeight });
      return () => ro.disconnect();
    }, [ff, editMode]);

    useLayoutEffect(() => {
      if (coach < 0 || ff !== "phoneV" || offline) {
        setCoachData(null);
        return;
      }
      const root = contentRef.current;
      if (!root) return;
      const tgtEl =
        coach === 0 ? firstBtnRef.current : coach === 1 ? fabRef.current : headerRef.current;
      if (!tgtEl) {
        setCoachData(null);
        return;
      }
      const r = offsetRect(tgtEl, root);
      const ch = root.offsetHeight,
        cw = root.offsetWidth;
      const titles = [
        "Toca para ejecutar en tu PC.",
        "Personaliza tu deck aquí.",
        "Cambia de perfil y revisa tu conexión.",
      ];
      let tipPos = {};
      if (coach === 1) {
        tipPos = { right: 12, bottom: ch - r.y + 14 };
      } else if (coach === 2) {
        tipPos = { left: 12, top: r.y + r.h + 14 };
      } else {
        const cx = Math.min(Math.max(r.x + r.w / 2 - 120, 10), cw - 250);
        tipPos = { left: cx, top: r.y + r.h + 16 };
      }
      setCoachData({ rect: r, title: titles[coach], tipPos });
    }, [coach, ff, offline, buttons.length, handsFree, editMode, area.w, area.h]);

    let [cols, rows] = ffData.grid;
    if (handsFree && cols > 2) cols = cols - 1;
    const gutter = 12,
      pad = 16;
    const availW = area.w - pad * 2;
    const availH = area.h - pad * 2;
    let cellW = Math.floor((availW - (cols - 1) * gutter) / cols);
    let cellH = Math.floor((availH - (rows - 1) * gutter) / rows);
    let cell = handsFree ? Math.max(80, cellW) : Math.min(cellW, cellH);
    cell = Math.max(56, Math.min(cell, ffData.device === "tablet" ? 168 : 132));
    const iconSize = ffData.device === "tablet" ? 32 : cell >= 92 ? 30 : 28;
    const scrollable = handsFree || cell * rows + (rows - 1) * gutter + pad * 2 > area.h + 4;

    const frameW = ffData.screen[0] + (ffData.device === "tablet" ? 44 : 26);
    const frameH =
      ffData.screen[1] +
      (ffData.device === "tablet" ? 44 : 26) +
      (ffData.device === "tablet" ? 28 : ffData.orient === "landscape" ? 26 : 32);

    // ---- render screen content ----
    const screenContent = React.createElement(
      "div",
      {
        ref: contentRef,
        style: {
          position: "relative",
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          background: "var(--bg)",
        },
      },
      editMode
        ? React.createElement(EditBar, {
            pageIndex,
            pageCount: D.PAGES.length,
            handsFree,
            onToggleHands: () => {
              setHandsFree((v) => !v);
            },
            onDone: () => setEditMode(false),
            onSize: () => setSheet("size"),
            gridKey: ffData.grid.join("x"),
          })
        : React.createElement(
            "div",
            { ref: headerRef },
            React.createElement(TopBar, {
              profileName: "Ejemplos",
              pageName: page.name + " · " + page.persona,
              status: connection,
              latency,
              onProfile: () => setSheet("profiles"),
              onMenu: () => setSheet("settings"),
              onChip: () =>
                connection === "disconnected" ? setTweak("connection", "connected") : null,
              scrolled: false,
              onHeaderLongPress: () => {
                setHandsFree((v) => !v);
                haptic();
                pushToast({
                  msg: handsFree ? "Manos grandes desactivado." : "Manos grandes activado.",
                  icon: "hand",
                  color: "var(--accent)",
                });
              },
            }),
          ),

      offline
        ? React.createElement(
            "div",
            { style: { paddingTop: 10 } },
            React.createElement(Banner, {
              status: connection,
              deviceName: "DESKTOP-LUIS",
              onReconnect: () => setTweak("connection", "connected"),
            }),
          )
        : null,

      // grid area
      React.createElement(
        "div",
        {
          ref: gridAreaRef,
          onClick: offline
            ? () =>
                pushToast({
                  msg: "Sin conexión: no se puede ejecutar.",
                  icon: "wifiOff",
                  color: "var(--error)",
                  tag: "off",
                  replace: true,
                })
            : undefined,
          style: {
            flex: 1,
            minHeight: 0,
            overflowY: scrollable ? "auto" : "hidden",
            display: "flex",
            alignItems: scrollable ? "flex-start" : "center",
            justifyContent: "center",
            padding: pad,
            opacity: offline ? 0.55 : 1,
            pointerEvents: offline ? "none" : "auto",
          },
        },
        React.createElement(
          GridWrap,
          { firstBtnRef },
          React.createElement(DeckGrid, {
            buttons,
            cols,
            rows,
            cellSize: cell,
            gap: gutter,
            iconSize,
            treatment: t.treatment,
            showLabel: t.showLabels,
            runtime,
            editMode,
            onTap,
            onLongPress,
            onEdit: openEditorFor,
            onDelete: deleteButton,
            onAdd: openNewEditor,
            firstUse,
          }),
        ),
      ),

      // pager
      !editMode
        ? React.createElement(Pager, {
            count: D.PAGES.length,
            index: pageIndex,
            onSelect: (i) => setPageId(D.PAGES[i].id),
          })
        : React.createElement("div", { style: { height: 8 } }),

      // FAB
      React.createElement(
        "div",
        {
          ref: fabRef,
          style: { position: "absolute", right: 16, bottom: editMode ? 16 : 52, zIndex: 30 },
        },
        React.createElement(Fab, {
          editing: editMode,
          onClick: () => {
            setEditMode((v) => !v);
            if (firstUse) setFirstUse(true);
          },
        }),
      ),

      // toasts
      React.createElement(ToastHost, { toasts, onDismiss: () => {} }),

      // overlays
      sheet === "profiles"
        ? React.createElement(ProfileSwitcher, {
            profiles: D.PROFILES,
            pages: D.PAGES,
            activePageId: pageId,
            onPickPage: (id) => {
              setPageId(id);
              setSheet(null);
            },
            onClose: () => setSheet(null),
            onManage: () => setSheet(null),
          })
        : null,
      sheet === "quick"
        ? React.createElement(QuickMenu, {
            btn: quickBtn,
            onClose: () => setSheet(null),
            onAction: (a) => {
              setSheet(null);
              if (a === "edit") openEditorFor(quickBtn);
              else if (a === "delete") deleteButton(quickBtn);
              else if (a === "duplicate") {
                setDeck((dk) => {
                  const arr = dk[pageId].slice();
                  const i = arr.findIndex((b) => b.id === quickBtn.id);
                  const cp = Object.assign({}, quickBtn, {
                    id: "b-" + ++UID,
                    label: quickBtn.label + " (copia)",
                  });
                  arr.splice(i + 1, 0, cp);
                  return Object.assign({}, dk, { [pageId]: arr });
                });
                pushToast({ msg: "Botón duplicado.", icon: "check", color: "var(--success)" });
              } else if (a === "move") {
                setEditMode(true);
              }
            },
          })
        : null,
      sheet === "size"
        ? React.createElement(GridSizeSheet, {
            current: ffData.grid.join("x"),
            onClose: () => setSheet(null),
            onPick: () => {
              setSheet(null);
              pushToast({
                msg: "El tamaño de rejilla depende del dispositivo en esta demo.",
                icon: "layers",
                color: "var(--info)",
              });
            },
          })
        : null,
      sheet === "settings"
        ? React.createElement(SettingsSheet, {
            onClose: () => setSheet(null),
            connection,
            onSetConn: (c) => setTweak("connection", c),
            handsFree,
            onHands: (v) => setHandsFree(v),
            onRestartCoach: () => {
              setSheet(null);
              setFirstUse(true);
              window.__sdFirstDone = false;
              setCoach(0);
              setFf("phoneV");
            },
          })
        : null,

      // editor
      editor
        ? React.createElement(ButtonEditor, {
            initial: editor.btn,
            isNew: editor.isNew,
            treatment: t.treatment,
            hasOBS: !offline,
            onCancel: () => setEditor(null),
            onSave: saveButton,
            onTest: (d) =>
              pushToast({
                msg: offline
                  ? 'Sin conexión: "Probar" no disponible.'
                  : "Acción enviada a la PC. ✓",
                icon: offline ? "wifiOff" : "check",
                color: offline ? "var(--error)" : "var(--accent)",
              }),
            onOpenIcons: (cur, cb) => setIconPicker({ current: cur, onPick: cb }),
          })
        : null,
      iconPicker
        ? React.createElement(IconLibrary, {
            current: iconPicker.current,
            onPick: (n) => {
              iconPicker.onPick(n);
              setIconPicker(null);
            },
            onClose: () => setIconPicker(null),
          })
        : null,

      // coach marks
      coach >= 0 && ff === "phoneV" && !offline && !editor && !sheet
        ? React.createElement(CoachMarks, {
            step: coach,
            total: 3,
            data: coachData,
            onNext: advanceCoach,
            onSkip: skipCoach,
          })
        : null,
    );

    return React.createElement(
      "div",
      null,
      React.createElement(FormFactorSwitcher, {
        value: ff,
        onChange: setFf,
        order: ["phoneV", "phoneH", "tablet46", "tablet43"],
      }),
      React.createElement(
        Stage,
        { frameW, frameH },
        React.createElement(DeviceFrame, { ff: ffData }, screenContent),
      ),
      React.createElement(TweaksUI, { t, setTweak }),
    );
  }

  // wrapper to grab ref to the first deck button for coach marks
  function GridWrap({ firstBtnRef, children }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
      if (ref.current) {
        const first = ref.current.querySelector(".sd-deckbtn-wrap");
        if (first && firstBtnRef) firstBtnRef.current = first;
      }
    });
    return React.createElement("div", { ref }, children);
  }

  // ---------- Grid size sheet ----------
  function GridSizeSheet({ current, onClose, onPick }) {
    const sizes = [
      ["3x4", "Teléfono"],
      ["4x4", "Equilibrada"],
      ["4x6", "Tablet densa · Camila"],
      ["4x3", "Tablet trabajo · Daniela"],
      ["5x3", "Horizontal"],
    ];
    return React.createElement(
      BottomSheet,
      { title: "Tamaño de rejilla", onClose, maxHeight: "60%" },
      React.createElement(
        "div",
        { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
        sizes.map(([k, lbl]) => {
          const [c, r] = k.split("x").map(Number);
          const active = k === current;
          return React.createElement(
            "button",
            {
              key: k,
              className: "sd-reset",
              onClick: onPick,
              style: {
                padding: 12,
                borderRadius: "var(--r-md)",
                background: active
                  ? "color-mix(in srgb, var(--primary) 10%, var(--surface))"
                  : "var(--surface)",
                border: `1px solid ${active ? "var(--primary)" : "var(--border-default)"}`,
                textAlign: "left",
              },
            },
            React.createElement(
              "div",
              {
                style: {
                  display: "grid",
                  gridTemplateColumns: `repeat(${c}, 1fr)`,
                  gap: 3,
                  marginBottom: 8,
                  height: 44,
                  alignContent: "center",
                },
              },
              Array.from({ length: c * r }).map((_, i) =>
                React.createElement("div", {
                  key: i,
                  style: {
                    aspectRatio: "1",
                    borderRadius: 2,
                    background: active ? "var(--primary)" : "var(--border-strong)",
                    opacity: 0.8,
                  },
                }),
              ),
            ),
            React.createElement(
              "div",
              { className: "t-label", style: { color: "var(--text-high)" } },
              k,
            ),
            React.createElement(
              "div",
              { className: "t-caption", style: { color: "var(--text-medium)" } },
              lbl,
            ),
          );
        }),
      ),
    );
  }

  // ---------- Settings sheet ----------
  function SettingsSheet({ onClose, connection, onSetConn, handsFree, onHands, onRestartCoach }) {
    const Row = ({ icon, label, sub, right, onClick }) =>
      React.createElement(
        "button",
        {
          className: "sd-reset",
          onClick,
          style: {
            display: "flex",
            alignItems: "center",
            gap: 12,
            width: "100%",
            padding: "12px 2px",
            borderBottom: "1px solid var(--border-default)",
          },
        },
        React.createElement(
          "div",
          {
            style: {
              width: 36,
              height: 36,
              borderRadius: "var(--r-sm)",
              background: "var(--surface)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            },
          },
          React.createElement(Icon, { name: icon, size: 19, color: "var(--text-medium)" }),
        ),
        React.createElement(
          "div",
          { style: { flex: 1, textAlign: "left" } },
          React.createElement(
            "div",
            { className: "t-body", style: { fontSize: 14.5, color: "var(--text-high)" } },
            label,
          ),
          sub
            ? React.createElement(
                "div",
                { className: "t-caption", style: { color: "var(--text-medium)" } },
                sub,
              )
            : null,
        ),
        right ||
          React.createElement(Icon, {
            name: "chevronRight",
            size: 18,
            color: "var(--text-disabled)",
          }),
      );
    return React.createElement(
      BottomSheet,
      { title: "Ajustes", onClose },
      React.createElement(
        "div",
        { className: "t-label", style: { color: "var(--text-medium)", margin: "4px 0 8px" } },
        "CONEXIÓN",
      ),
      React.createElement(
        "div",
        { style: { display: "flex", gap: 6, marginBottom: 16 } },
        [
          ["connected", "Conectado"],
          ["reconnecting", "Reconectando"],
          ["disconnected", "Sin conexión"],
        ].map(([k, l]) =>
          React.createElement(
            "button",
            {
              key: k,
              className: "sd-reset",
              onClick: () => onSetConn(k),
              style: {
                flex: 1,
                padding: "9px 4px",
                borderRadius: "var(--r-sm)",
                fontSize: 12,
                fontWeight: 600,
                background:
                  connection === k
                    ? "color-mix(in srgb, var(--primary) 16%, var(--surface))"
                    : "var(--surface)",
                color: connection === k ? "var(--primary)" : "var(--text-medium)",
                border: `1px solid ${connection === k ? "var(--primary)" : "var(--border-default)"}`,
              },
            },
            l,
          ),
        ),
      ),
      React.createElement(
        "div",
        { className: "t-label", style: { color: "var(--text-medium)", margin: "4px 0 4px" } },
        "APARIENCIA",
      ),
      React.createElement(Row, {
        icon: "eye",
        label: "Tema",
        sub: "Oscuro (por defecto)",
        right: React.createElement(
          "span",
          { className: "t-caption", style: { color: "var(--text-medium)" } },
          "Oscuro",
        ),
      }),
      React.createElement(Row, {
        icon: "hand",
        label: "Manos grandes (80 dp)",
        sub: "Objetivos táctiles más grandes",
        onClick: () => onHands(!handsFree),
        right: React.createElement(MiniToggle, { on: handsFree }),
      }),
      React.createElement(
        "div",
        { className: "t-label", style: { color: "var(--text-medium)", margin: "14px 0 4px" } },
        "AYUDA",
      ),
      React.createElement(Row, {
        icon: "sparkles",
        label: "Primeros pasos",
        sub: "Reabrir guía y perfil de ejemplos",
        onClick: onRestartCoach,
      }),
      React.createElement(Row, {
        icon: "wifi",
        label: "Diagnóstico de conexión",
        sub: "Latencia, puerto, red, OBS",
      }),
      React.createElement(
        "div",
        {
          className: "t-caption",
          style: { color: "var(--text-disabled)", textAlign: "center", padding: "18px 0 4px" },
        },
        "StreamDesck v1.0 · Hecho con ♥",
      ),
    );
  }

  function MiniToggle({ on }) {
    return React.createElement(
      "div",
      {
        style: {
          width: 44,
          height: 26,
          borderRadius: 9999,
          background: on ? "var(--primary)" : "var(--border-strong)",
          padding: 3,
        },
      },
      React.createElement("div", {
        style: {
          width: 20,
          height: 20,
          borderRadius: 9999,
          background: "#fff",
          transform: `translateX(${on ? 18 : 0}px)`,
          transition: "transform 160ms ease",
        },
      }),
    );
  }

  // ---------- Tweaks UI ----------
  function TweaksUI({ t, setTweak }) {
    const { TweaksPanel, TweakSection, TweakRadio, TweakToggle } = window;
    return React.createElement(
      TweaksPanel,
      null,
      React.createElement(TweakSection, { label: "Botón del deck" }),
      React.createElement(TweakRadio, {
        label: "Tratamiento",
        value: t.treatment,
        options: ["flat", "tinted", "minimal"],
        onChange: (v) => setTweak("treatment", v),
      }),
      React.createElement(TweakToggle, {
        label: "Mostrar etiquetas",
        value: t.showLabels,
        onChange: (v) => setTweak("showLabels", v),
      }),
      React.createElement(TweakSection, { label: "Conexión" }),
      React.createElement(TweakRadio, {
        label: "Estado",
        value: t.connection,
        options: ["connected", "reconnecting", "disconnected"],
        onChange: (v) => setTweak("connection", v),
      }),
    );
  }

  window.SDApp = App;
})();

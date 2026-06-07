/**
 * Rejilla del deck con arrastrar-y-soltar para reordenar botones en modo
 * edición. Implementado con `PanResponder` + `Animated` (sin dependencias
 * nativas):
 *
 *  - **Scroll normal**: deslizar la rejilla la desplaza (ScrollView propio).
 *  - **Mantener pulsado** un botón (~250 ms) lo "levanta" (escala 1.05 + sombra);
 *    a partir de ahí se arrastra y los demás se reacomodan con spring. Esto evita
 *    que un deslizamiento para hacer scroll se confunda con un arrastre.
 *  - **Auto-scroll**: si mientras arrastras dejas el botón cerca del borde
 *    superior/inferior, la lista se desplaza automáticamente para alcanzar filas
 *    fuera de pantalla.
 *  - **Toque corto** abre el editor del botón.
 *
 * Las posiciones viven en valores `Animated` internos (no se reordena el array
 * renderizado), así que el commit al servidor no produce parpadeo: cuando llega
 * el `layout:sync` con el nuevo orden, las posiciones ya coinciden.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import type { ButtonConfig } from "@streamdesck/protocol";
import { layout, radii, transform as tf, typography, useTheme } from "../theme";
import { Icon } from "./Icon";
import { useJiggle } from "./motion";
import { TileVisual } from "./DeckTile";

interface XY {
  x: number;
  y: number;
}

const PICKUP_MS = 250; // mantener pulsado para levantar
const SCROLL_MIN = 2; // px por tick al entrar en la franja del borde (suave)
const SCROLL_MAX = 22; // px por tick en el extremo del borde (rápido)
const TICK_MS = 16;

export function DraggableDeckGrid({
  buttons,
  cols,
  cell,
  gap,
  buttonStates,
  transient,
  onReorder,
  onEditButton,
  onAdd,
}: {
  buttons: ButtonConfig[];
  cols: number;
  cell: number;
  gap: number;
  buttonStates: Record<string, { active?: boolean }>;
  transient: Record<string, "success" | "error">;
  onReorder: (buttonId: string, toIndex: number) => void;
  onEditButton: (button: ButtonConfig) => void;
  onAdd: () => void;
}) {
  const { theme } = useTheme();
  const n = buttons.length;

  const homeOf = useCallback(
    (slot: number): XY => ({
      x: (slot % cols) * (cell + gap),
      y: Math.floor(slot / cols) * (cell + gap),
    }),
    [cols, cell, gap],
  );

  // posiciones absolutas animadas por id
  const posRef = useRef<Record<string, Animated.ValueXY>>({});
  const getPos = useCallback(
    (id: string, slot: number): Animated.ValueXY => {
      let v = posRef.current[id];
      if (!v) {
        v = new Animated.ValueXY(homeOf(slot));
        posRef.current[id] = v;
      }
      return v;
    },
    [homeOf],
  );

  const orderRef = useRef<string[]>(buttons.map((b) => b.id));
  const buttonsRef = useRef(buttons);
  buttonsRef.current = buttons;

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const startHomeRef = useRef<XY>({ x: 0, y: 0 });

  // --- scroll / viewport ---
  const scrollRef = useRef<ScrollView>(null);
  const wrapRef = useRef<View>(null);
  const scrollYRef = useRef(0);
  const startScrollYRef = useRef(0);
  const viewportHRef = useRef(0);
  const contentHRef = useRef(0);

  // --- estado del arrastre en curso ---
  const lastDxRef = useRef(0);
  const lastDyRef = useRef(0);
  const autoScrollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Resincroniza posiciones cuando cambia el orden/conjunto de botones.
  const idSig = buttons.map((b) => b.id).join("|");
  useEffect(() => {
    orderRef.current = buttons.map((b) => b.id);
    orderRef.current.forEach((id, slot) => {
      Animated.spring(getPos(id, slot), {
        toValue: homeOf(slot),
        useNativeDriver: true,
        friction: 13,
        tension: 140,
      }).start();
    });
  }, [idSig, cols, cell, gap, buttons, getPos, homeOf]);

  useEffect(() => {
    return () => {
      if (autoScrollRef.current) clearInterval(autoScrollRef.current);
    };
  }, []);

  /** Reposiciona el tile arrastrado y reacomoda los demás según la posición actual. */
  const updateDrag = useCallback(() => {
    const id = draggingIdRef.current;
    if (!id) return;
    const sh = startHomeRef.current;
    const dx = lastDxRef.current;
    const dy = lastDyRef.current;
    const sy = scrollYRef.current - startScrollYRef.current; // desplazamiento por auto-scroll
    getPos(id, 0).setValue({ x: sh.x + dx, y: sh.y + dy + sy });

    const cx = sh.x + dx + cell / 2;
    const cy = sh.y + dy + sy + cell / 2;
    const col = Math.max(0, Math.min(cols - 1, Math.floor(cx / (cell + gap))));
    const row = Math.max(0, Math.floor(cy / (cell + gap)));
    const target = Math.max(0, Math.min(buttonsRef.current.length - 1, row * cols + col));

    const curSlot = orderRef.current.indexOf(id);
    if (target !== curSlot) {
      const arr = orderRef.current.slice();
      arr.splice(curSlot, 1);
      arr.splice(target, 0, id);
      orderRef.current = arr;
      arr.forEach((tid, slot) => {
        if (tid === id) return;
        Animated.spring(getPos(tid, slot), {
          toValue: homeOf(slot),
          useNativeDriver: true,
          friction: 16,
          tension: 130,
        }).start();
      });
    }
  }, [cell, cols, gap, getPos, homeOf]);

  /**
   * Tick de auto-scroll: desplaza si el botón arrastrado se acerca al borde
   * superior/inferior del viewport. Usa la posición del dedo *relativa al
   * viewport* (independiente del scroll y de coordenadas de pantalla), así que
   * es fiable en Android sin depender de `measureInWindow`/`pageY`.
   */
  const tick = useCallback(() => {
    if (!draggingIdRef.current) return;
    const vh = viewportHRef.current;
    if (!vh) return;
    // El centro del tile arrastrado sigue al dedo; su Y relativa al viewport no
    // depende del scroll: (home - scrollInicial) + media celda + desplazamiento.
    const relY = startHomeRef.current.y - startScrollYRef.current + cell / 2 + lastDyRef.current;
    const edge = Math.min(200, Math.max(130, vh * 0.22));
    // Velocidad proporcional a cuánto entra el dedo en la franja del borde
    // (suave al entrar, acelera hacia el extremo) → desplazamiento fluido.
    let dir = 0;
    let depth = 0;
    if (relY > vh - edge) {
      dir = 1;
      depth = (relY - (vh - edge)) / edge;
    } else if (relY < edge) {
      dir = -1;
      depth = (edge - relY) / edge;
    }
    if (dir === 0) return;
    depth = Math.min(1, Math.max(0, depth));
    const speed = SCROLL_MIN + depth * depth * (SCROLL_MAX - SCROLL_MIN); // px por tick
    const maxS = Math.max(0, contentHRef.current - vh);
    const cur = scrollYRef.current;
    const next = Math.max(0, Math.min(maxS, cur + dir * speed));
    if (next === cur) return; // ya en el tope/fondo
    scrollYRef.current = next;
    scrollRef.current?.scrollTo({ y: next, animated: false });
    updateDrag();
  }, [cell, updateDrag]);

  const startDrag = useCallback(
    (id: string) => {
      draggingIdRef.current = id;
      setDraggingId(id);
      const slot = orderRef.current.indexOf(id);
      startHomeRef.current = homeOf(slot);
      startScrollYRef.current = scrollYRef.current;
      lastDxRef.current = 0;
      lastDyRef.current = 0;
      // Respaldo de la altura del viewport por si `onLayout` aún no corrió.
      wrapRef.current?.measureInWindow((_x, _y, _w, h) => {
        if (h) viewportHRef.current = h;
      });
      if (!autoScrollRef.current) autoScrollRef.current = setInterval(tick, TICK_MS);
    },
    [homeOf, tick],
  );

  const moveDrag = useCallback(
    (dx: number, dy: number) => {
      lastDxRef.current = dx;
      lastDyRef.current = dy;
      updateDrag();
    },
    [updateDrag],
  );

  const endDrag = useCallback(() => {
    const id = draggingIdRef.current;
    if (!id) return;
    if (autoScrollRef.current) {
      clearInterval(autoScrollRef.current);
      autoScrollRef.current = null;
    }
    const slot = orderRef.current.indexOf(id);
    Animated.spring(getPos(id, slot), {
      toValue: homeOf(slot),
      useNativeDriver: true,
      friction: 13,
      tension: 140,
    }).start();
    draggingIdRef.current = null;
    setDraggingId(null);
    onReorder(id, slot);
  }, [getPos, homeOf, onReorder]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const rows = Math.ceil((n + 1) / cols);
  const gridHeight = rows * (cell + gap) - gap;
  const addHome = homeOf(n);

  return (
    <View ref={wrapRef} style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        scrollEnabled={draggingId === null}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onContentSizeChange={(_w, h) => {
          contentHRef.current = h;
        }}
        onLayout={(e: LayoutChangeEvent) => {
          viewportHRef.current = e.nativeEvent.layout.height;
        }}
        contentContainerStyle={{ padding: layout.screenPadding }}
      >
        <View style={{ height: gridHeight }}>
          {buttons.map((btn, i) => (
            <EditTile
              key={btn.id}
              button={btn}
              index={i}
              cell={cell}
              pos={getPos(btn.id, orderRef.current.indexOf(btn.id))}
              dragging={draggingId === btn.id}
              active={Boolean(buttonStates[btn.id]?.active)}
              transient={transient[btn.id]}
              onPickUp={startDrag}
              onMove={moveDrag}
              onEnd={endDrag}
              onEdit={onEditButton}
            />
          ))}

          {/* slot "+" para añadir (no arrastrable) */}
          <Pressable
            onPress={onAdd}
            style={{
              position: "absolute",
              left: addHome.x,
              top: addHome.y,
              width: cell,
              height: cell,
              borderRadius: radii.md,
              borderWidth: 2,
              borderStyle: "dashed",
              borderColor: theme.colors.accent,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme.colors.accent + "14",
            }}
          >
            <Icon name="plus" size={Math.min(28, cell * 0.34)} color={theme.colors.accent} />
          </Pressable>
        </View>

        <Text
          style={{
            ...typography.caption,
            color: theme.colors.text.disabled,
            textAlign: "center",
            marginTop: 16,
          }}
        >
          Mantén pulsado y arrastra para reordenar (la lista se desplaza sola en los bordes) · toca
          un botón para editarlo · + para añadir
        </Text>
      </ScrollView>
    </View>
  );
}

function EditTile({
  button,
  index,
  cell,
  pos,
  dragging,
  active,
  transient,
  onPickUp,
  onMove,
  onEnd,
  onEdit,
}: {
  button: ButtonConfig;
  index: number;
  cell: number;
  pos: Animated.ValueXY;
  dragging: boolean;
  active: boolean;
  transient?: "success" | "error";
  onPickUp: (id: string) => void;
  onMove: (dx: number, dy: number) => void;
  onEnd: () => void;
  onEdit: (button: ButtonConfig) => void;
}) {
  const rotate = useJiggle(!dragging, index);
  // Escala animada para levantar/soltar de forma suave (en vez de un salto).
  const lift = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(lift, {
      toValue: dragging ? tf.dragScale : 1,
      useNativeDriver: true,
      friction: 7,
      tension: 160,
    }).start();
  }, [dragging, lift]);
  const armed = useRef(false);
  const captured = useRef(false);
  const armTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearArm = () => {
    if (armTimer.current) {
      clearTimeout(armTimer.current);
      armTimer.current = null;
    }
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        // No reclama en el inicio (deja que el Pressable detecte toque/long-press
        // y que el ScrollView pueda desplazarse). Captura los movimientos sólo una
        // vez "levantado" (armed) tras el long-press.
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponderCapture: () => armed.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          captured.current = true;
        },
        onPanResponderMove: (_e, g) => onMove(g.dx, g.dy),
        onPanResponderRelease: () => {
          armed.current = false;
          captured.current = false;
          onEnd();
        },
        onPanResponderTerminate: () => {
          armed.current = false;
          captured.current = false;
          onEnd();
        },
      }),
    [onMove, onEnd],
  );

  return (
    <Animated.View
      {...responder.panHandlers}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: cell,
        height: cell,
        transform: [{ translateX: pos.x }, { translateY: pos.y }, { scale: lift }, { rotate }],
        zIndex: dragging ? 20 : 1,
        ...(dragging
          ? {
              shadowColor: "#000",
              shadowOpacity: 0.5,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 16,
            }
          : null),
      }}
    >
      <Pressable
        onPressIn={() => {
          clearArm();
          armTimer.current = setTimeout(() => {
            armed.current = true;
            onPickUp(button.id);
          }, PICKUP_MS);
        }}
        onPressOut={() => {
          clearArm();
          // Si se levantó pero no llegó a arrastrarse (soltó sin mover), cerramos el
          // drag. Confirmamos en el siguiente frame para no adelantarnos al `grant`
          // del PanResponder cuando sí empieza un arrastre (orden de eventos).
          if (armed.current && !captured.current) {
            requestAnimationFrame(() => {
              if (armed.current && !captured.current) {
                armed.current = false;
                onEnd();
              }
            });
          }
        }}
        onPress={() => {
          if (!armed.current) onEdit(button);
        }}
      >
        <TileVisual
          button={button}
          size={cell}
          state={{ active, editing: true, dragging, transient, showGrip: true }}
        />
      </Pressable>
    </Animated.View>
  );
}

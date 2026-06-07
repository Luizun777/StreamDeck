/**
 * Primitivas de movimiento de StreamDesck — port 1:1 de los keyframes del
 * handoff de diseño (`docs/design-v2/.../styles.css`) a la API `Animated` de
 * React Native. Cada hook/componente reproduce una animación del prototipo:
 *
 *   sd-jiggle      → useJiggle   (modo edición: rotación ±2° escalonada)
 *   sd-shake       → useShake    (acción fallida: sacudida horizontal 300ms)
 *   sd-success-flash → useFlash  (acción ok: destello de borde verde 320ms)
 *   sd-pulse-rec   → useRecPulse (grabando: borde/halo pulsante 1200ms)
 *   sd-rec-dot     → RecLiveBadge (punto REC parpadeante 1200ms)
 *   sd-spin        → Spinner     (loader girando 800ms lineal)
 *   sd-radar       → Radar       (descubrimiento: anillos expansivos)
 */
import { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import { motion, transform, typography } from "../theme";
import { Icon } from "./Icon";

// --- sd-jiggle: modo edición ------------------------------------------------
/** Rotación oscilante ±jiggleDeg, escalonada por índice (como iconos de iOS). */
export function useJiggle(active: boolean, index: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      // Vuelve a 0 con una transición suave (sin corte en seco) al levantar.
      Animated.timing(v, { toValue: 0, duration: 160, useNativeDriver: true }).start();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 160, useNativeDriver: true }),
        Animated.timing(v, { toValue: -1, duration: 160, useNativeDriver: true }),
      ]),
    );
    const t = setTimeout(() => loop.start(), (index % 5) * 40);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
  }, [active, index, v]);
  const rotate = v.interpolate({
    inputRange: [-1, 1],
    outputRange: [`-${transform.jiggleDeg}deg`, `${transform.jiggleDeg}deg`],
  });
  return rotate;
}

// --- sd-shake: acción fallida ----------------------------------------------
/** Sacudida horizontal de 300ms cuando `active` pasa a true. Devuelve translateX. */
export function useShake(active: boolean) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    v.setValue(0);
    const seg = (to: number) =>
      Animated.timing(v, { toValue: to, duration: 60, useNativeDriver: true });
    Animated.sequence([seg(-1), seg(1), seg(-0.75), seg(0.75), seg(0)]).start();
  }, [active, v]);
  return v.interpolate({
    inputRange: [-1, 1],
    outputRange: [-transform.shake.amplitudePx, transform.shake.amplitudePx],
  });
}

// --- sd-success-flash: acción ok -------------------------------------------
/** Opacidad de un borde verde que se desvanece en 320ms cuando `active` pasa a true. */
export function useFlash(active: boolean) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    v.setValue(1);
    Animated.timing(v, {
      toValue: 0,
      duration: motion.duration.slow,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [active, v]);
  return v;
}

// --- sd-pulse-rec: grabando -------------------------------------------------
/** Opacidad pulsante (1→0.25→1) en bucle 1200ms para el halo de grabación. */
export function useRecPulse(active: boolean) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active) {
      v.stopAnimation(() => v.setValue(1));
      return;
    }
    const half = motion.pulseRecording / 2;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, {
          toValue: 0.25,
          duration: half,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 1,
          duration: half,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      v.setValue(1);
    };
  }, [active, v]);
  return v;
}

// --- sd-rec-dot: punto REC/LIVE --------------------------------------------
/** Insignia REC/LIVE con punto parpadeante (REC) — esquina superior derecha. */
export function RecLiveBadge({ kind, color }: { kind: "rec" | "live"; color: string }) {
  const blink = useRecPulse(kind === "rec");
  return (
    <View
      style={{
        position: "absolute",
        top: 6,
        right: 6,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: color,
        borderRadius: 9999,
        paddingVertical: 2,
        paddingLeft: 5,
        paddingRight: 6,
      }}
    >
      <Animated.View
        style={{
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: "#fff",
          opacity: kind === "rec" ? blink : 1,
        }}
      />
      <Animated.Text style={{ ...typography.badge, color: "#fff" }}>
        {kind === "rec" ? "REC" : "LIVE"}
      </Animated.Text>
    </View>
  );
}

// --- sd-spin: loader --------------------------------------------------------
/** Icono `loader` girando 360° cada 800ms (lineal). */
export function Spinner({
  size = 16,
  color,
  stroke = 2,
}: {
  size?: number;
  color: string;
  stroke?: number;
}) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 800,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Icon name="loader" size={size} color={color} stroke={stroke} />
    </Animated.View>
  );
}

// --- sd-radar: descubrimiento ----------------------------------------------
/** Anillos concéntricos que se expanden (scale 0.4→2.2, opacidad 0.7→0) en bucle. */
export function Radar({
  size = 96,
  color,
  rings = 3,
}: {
  size?: number;
  color: string;
  rings?: number;
}) {
  const vals = useRef(Array.from({ length: rings }, () => new Animated.Value(0))).current;
  useEffect(() => {
    const period = 2000;
    const loops = vals.map((v, i) => {
      const loop = Animated.loop(
        Animated.timing(v, {
          toValue: 1,
          duration: period,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      );
      const t = setTimeout(() => loop.start(), (i * period) / rings);
      return { loop, t };
    });
    return () =>
      loops.forEach(({ loop, t }) => {
        clearTimeout(t);
        loop.stop();
      });
  }, [vals, rings]);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {vals.map((v, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 1.5,
            borderColor: color,
            opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
            transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 2.2] }) }],
          }}
        />
      ))}
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

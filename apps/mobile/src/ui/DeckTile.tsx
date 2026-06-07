/**
 * Visual de un botón del deck (sin gestos) — fiel al `DeckButton` del diseño
 * (treatment "flat"): superficie, barra de acento de categoría inferior, icono
 * centrado, etiqueta, insignia REC/LIVE, halo de grabación pulsante y destello
 * verde de éxito. Los contenedores (Pressable o arrastre) aplican las
 * transformaciones (escala, rotación, sacudida).
 */
import { Animated, Text, View } from "react-native";
import type { ButtonConfig } from "@streamdesck/protocol";
import { categoryColor, radii, sizing, spacing, typography, useTheme } from "../theme";
import { ButtonIcon, Icon } from "./Icon";
import { RecLiveBadge, useFlash, useRecPulse } from "./motion";

export interface TileState {
  active: boolean;
  pressed?: boolean;
  editing?: boolean;
  dragging?: boolean;
  transient?: "success" | "error";
  showGrip?: boolean;
}

/** Deriva si un botón está grabando / en vivo a partir de su acción y estado. */
export function tileFlags(button: ButtonConfig, active: boolean) {
  const a = button.action;
  const isRecord =
    a.type === "obs" &&
    (a.op === "toggleRecord" || a.op === "startRecord" || a.op === "stopRecord");
  const isStream =
    a.type === "obs" &&
    (a.op === "toggleStream" || a.op === "startStream" || a.op === "stopStream");
  return { recording: active && isRecord, live: active && isStream };
}

export function TileVisual({
  button,
  size,
  state,
}: {
  button: ButtonConfig;
  size: number;
  state: TileState;
}) {
  const { theme } = useTheme();
  const { active, pressed, editing, transient, showGrip } = state;
  const tint = button.color ?? categoryColor(button.action.type, theme);
  const { recording, live } = tileFlags(button, active);
  const genericActive = active && !recording && !live;

  const flash = useFlash(transient === "success");
  const recGlow = useRecPulse(recording);

  const borderColor = editing
    ? theme.colors.accent
    : transient === "error"
      ? theme.colors.error
      : live
        ? theme.colors.stateLive
        : recording
          ? theme.colors.recording
          : genericActive
            ? tint
            : theme.colors.border.default;

  const bg =
    pressed && !recording && !live ? theme.colors.bg.surfaceElevated : theme.colors.bg.surface;

  const fg = recording
    ? theme.colors.recording
    : live
      ? theme.colors.stateLive
      : genericActive
        ? tint
        : theme.colors.text.high;

  const iconSize = Math.min(30, Math.max(22, Math.round(size * 0.34)));
  const showAccentBar = !recording && !live;

  return (
    <View
      style={{
        width: size,
        height: size,
        minWidth: sizing.touchTarget.deck,
        minHeight: sizing.touchTarget.deck,
        borderRadius: radii.md,
        backgroundColor: bg,
        borderWidth: editing || recording || live ? 2 : genericActive ? 1.5 : 1,
        borderColor,
        overflow: "hidden",
        padding: spacing.s2,
      }}
    >
      {/* halo de grabación (sd-pulse-rec) */}
      {recording && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: radii.md,
            borderWidth: 2,
            borderColor: theme.colors.recording,
            opacity: recGlow,
          }}
        />
      )}
      {/* destello de éxito (sd-success-flash) */}
      {transient === "success" && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: radii.md,
            borderWidth: 2,
            borderColor: theme.colors.success,
            opacity: flash,
          }}
        />
      )}

      {/* fila superior: insignia REC/LIVE o asa de arrastre */}
      <View style={{ height: 16, flexDirection: "row", justifyContent: "flex-end" }}>
        {showGrip && !recording && !live && (
          <Icon name="gripVertical" size={14} color={theme.colors.text.disabled} />
        )}
      </View>

      {/* icono centrado */}
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ButtonIcon icon={button.icon} size={iconSize} color={fg} />
      </View>

      {/* etiqueta */}
      <Text numberOfLines={1} style={{ ...typography.label, color: fg, textAlign: "center" }}>
        {button.label}
      </Text>

      {/* barra de acento de categoría (treatment flat) */}
      {showAccentBar && (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 3,
            backgroundColor: tint,
            opacity: genericActive ? 1 : 0.85,
          }}
        />
      )}

      {recording && <RecLiveBadge kind="rec" color={theme.colors.recordingBadge} />}
      {live && <RecLiveBadge kind="live" color={theme.colors.stateLive} />}
    </View>
  );
}

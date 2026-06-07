/**
 * Coach marks de "primeros pasos" (3 pasos), portado del diseño (overlays.jsx):
 * fondo atenuado + tarjeta con título, indicadores de paso (dot activo más ancho)
 * y botones Saltar / Siguiente·Listo, con animación de aparición.
 */
import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, Text, View, type ViewStyle } from "react-native";
import { radii, spacing, typography, useTheme } from "../theme";

const STEPS: { title: string; pos: ViewStyle }[] = [
  {
    title: "Toca un botón para ejecutar la acción en tu PC al instante.",
    pos: { left: 24, right: 24, bottom: "34%" },
  },
  {
    title:
      'Toca "Editar" (arriba a la derecha) para personalizar tu deck: crear, mover y cambiar botones.',
    pos: { right: 16, top: 64, width: 260 },
  },
  {
    title: "Toca el perfil o las pestañas para cambiar de página, y revisa el chip de conexión.",
    pos: { left: 16, top: 64, width: 260 },
  },
];

export function CoachMarks({ onDone }: { onDone: () => void }) {
  const { theme } = useTheme();
  const [step, setStep] = useState(0);
  const op = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    op.setValue(0);
    Animated.timing(op, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  }, [step, op]);

  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  const next = () => (last ? onDone() : setStep((v) => v + 1));

  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 100 }}>
      <Pressable
        onPress={next}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(7,9,13,0.78)",
        }}
      />
      <Animated.View
        style={{
          position: "absolute",
          opacity: op,
          ...s.pos,
          backgroundColor: theme.colors.bg.surfaceElevated,
          borderWidth: 1,
          borderColor: theme.colors.border.strong,
          borderRadius: radii.md,
          padding: spacing.s4,
        }}
      >
        <Text
          style={{
            ...typography.bodyStrong,
            color: theme.colors.text.high,
            marginBottom: spacing.s3,
          }}
        >
          {s.title}
        </Text>
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <View style={{ flexDirection: "row", gap: 5, alignItems: "center" }}>
            {STEPS.map((_, i) => (
              <View
                key={i}
                style={{
                  width: i === step ? 16 : 6,
                  height: 6,
                  borderRadius: radii.full,
                  backgroundColor: i === step ? theme.colors.primary : theme.colors.border.strong,
                }}
              />
            ))}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.s2 }}>
            <Pressable
              onPress={onDone}
              hitSlop={8}
              style={{ paddingHorizontal: spacing.s2, paddingVertical: 6 }}
            >
              <Text style={{ ...typography.caption, color: theme.colors.text.medium }}>Saltar</Text>
            </Pressable>
            <Pressable
              onPress={next}
              style={{
                paddingHorizontal: spacing.s4,
                paddingVertical: 6,
                borderRadius: radii.sm,
                backgroundColor: theme.colors.primary,
              }}
            >
              <Text style={{ ...typography.label, color: "#FFFFFF" }}>
                {last ? "Listo" : "Siguiente"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

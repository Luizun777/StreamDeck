import { Pressable, Text } from "react-native";
import { radii, sizing, spacing, typography, useTheme } from "../theme";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export function PrimaryButton({ label, onPress, disabled }: Props) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        minHeight: sizing.touchTarget.deck,
        borderRadius: radii.md,
        paddingHorizontal: spacing.s5,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme.colors.primary,
        opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <Text style={{ ...typography.title, color: "#FFFFFF" }}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, disabled }: Props) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        minHeight: sizing.touchTarget.comfortable,
        borderRadius: radii.md,
        paddingHorizontal: spacing.s5,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme.colors.bg.surface,
        borderWidth: 1,
        borderColor: theme.colors.border.default,
        opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
      })}
    >
      <Text style={{ ...typography.bodyStrong, color: theme.colors.text.high }}>{label}</Text>
    </Pressable>
  );
}

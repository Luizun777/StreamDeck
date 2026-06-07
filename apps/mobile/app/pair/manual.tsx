import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DEFAULT_PORT } from "@streamdesck/protocol";
import { layout, radii, spacing, typography, useTheme } from "../../src/theme";
import { useConnection } from "../../src/connection/store";
import { PrimaryButton } from "../../src/ui/Button";

export default function ManualScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ host?: string; port?: string }>();

  const [host, setHost] = useState(params.host ?? "");
  const [port, setPort] = useState(params.port ?? String(DEFAULT_PORT));
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connectWithPairing = useConnection((s) => s.connectWithPairing);

  const portNum = Number(port);
  const valid =
    host.trim().length > 0 &&
    Number.isInteger(portNum) &&
    portNum > 0 &&
    portNum < 65536 &&
    token.trim().length > 0;

  async function onConnect() {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      await connectWithPairing(host.trim(), portNum, token.trim());
      router.replace("/deck");
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "No se pudo conectar.");
    }
  }

  const inputStyle = {
    height: 48,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.s4,
    backgroundColor: theme.colors.bg.surface,
    borderWidth: 1,
    borderColor: theme.colors.border.strong,
    color: theme.colors.text.high,
    fontSize: 15,
  } as const;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.colors.bg.background,
        padding: layout.screenPadding,
        paddingTop: insets.top + spacing.s6,
        gap: spacing.s4,
      }}
    >
      <StatusBar style="light" />
      <Text style={{ ...typography.h1, color: theme.colors.text.high }}>Conexión manual</Text>
      <Text style={{ ...typography.body, color: theme.colors.text.medium }}>
        Escribe la IP y el puerto que muestra StreamDesck en tu PC, y el código de emparejamiento.
      </Text>

      <View style={{ gap: spacing.s2 }}>
        <Text style={{ ...typography.label, color: theme.colors.text.medium }}>
          IP del servidor
        </Text>
        <TextInput
          value={host}
          onChangeText={setHost}
          placeholder="192.168.1.50"
          placeholderTextColor={theme.colors.text.disabled}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="numbers-and-punctuation"
          style={inputStyle}
        />
      </View>

      <View style={{ gap: spacing.s2 }}>
        <Text style={{ ...typography.label, color: theme.colors.text.medium }}>Puerto</Text>
        <TextInput
          value={port}
          onChangeText={setPort}
          placeholder={String(DEFAULT_PORT)}
          placeholderTextColor={theme.colors.text.disabled}
          keyboardType="number-pad"
          style={inputStyle}
        />
      </View>

      <View style={{ gap: spacing.s2 }}>
        <Text style={{ ...typography.label, color: theme.colors.text.medium }}>
          Código de emparejamiento
        </Text>
        <TextInput
          value={token}
          onChangeText={setToken}
          placeholder="ej. 123456"
          placeholderTextColor={theme.colors.text.disabled}
          keyboardType="number-pad"
          maxLength={6}
          autoCapitalize="none"
          autoCorrect={false}
          style={inputStyle}
        />
      </View>

      {error && <Text style={{ ...typography.caption, color: theme.colors.error }}>{error}</Text>}

      <View style={{ marginTop: spacing.s2 }}>
        <PrimaryButton
          label={busy ? "Conectando…" : "Conectar"}
          onPress={onConnect}
          disabled={!valid || busy}
        />
      </View>
    </View>
  );
}

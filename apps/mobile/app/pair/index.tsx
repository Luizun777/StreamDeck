import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { layout, radii, spacing, typography, useTheme } from "../../src/theme";
import { useConnection } from "../../src/connection/store";
import { useDiscovery } from "../../src/connection/useDiscovery";
import { PrimaryButton, SecondaryButton } from "../../src/ui/Button";
import { Radar } from "../../src/ui/motion";

export default function PairHub() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { available, servers } = useDiscovery();
  const { transportMode, setTransportMode, connectWithPairing } = useConnection();
  const [bleBusy, setBleBusy] = useState(false);

  async function tryBluetooth() {
    if (bleBusy) return;
    setBleBusy(true);
    try {
      await connectWithPairing("ble", 0, "ble", "Bluetooth");
      router.replace("/deck");
    } catch (err) {
      setBleBusy(false);
      Alert.alert(
        "Bluetooth",
        err instanceof Error ? err.message : "No se pudo conectar por Bluetooth.",
      );
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.bg.background }}
      contentContainerStyle={{
        padding: layout.screenPadding,
        paddingTop: insets.top + spacing.s6,
        gap: spacing.s4,
      }}
    >
      <StatusBar style="light" />
      <Text style={{ ...typography.h1, color: theme.colors.text.high }}>Conecta tu PC</Text>
      <Text style={{ ...typography.body, color: theme.colors.text.medium }}>
        Abre StreamDesck en tu computadora y asegúrate de estar en la misma red WiFi.
      </Text>

      {/* Selector de transporte */}
      <View style={{ flexDirection: "row", gap: spacing.s2 }}>
        <TransportChip
          label="WiFi"
          active={transportMode === "wifi"}
          onPress={() => setTransportMode("wifi")}
        />
        <TransportChip
          label="Bluetooth (beta)"
          active={transportMode === "ble"}
          onPress={() => setTransportMode("ble")}
        />
      </View>

      {transportMode === "wifi" ? (
        <>
          {/* Servidores descubiertos (mDNS) */}
          {available && servers.length > 0 && (
            <View style={{ gap: spacing.s2 }}>
              <Text style={{ ...typography.label, color: theme.colors.text.medium }}>
                PCs encontradas
              </Text>
              {servers.map((s) => (
                <SecondaryButton
                  key={`${s.host}:${s.port}`}
                  label={`${s.name} · ${s.host}:${s.port}`}
                  onPress={() =>
                    router.push({
                      pathname: "/pair/manual",
                      params: { host: s.host, port: String(s.port) },
                    })
                  }
                />
              ))}
              <Text style={{ ...typography.caption, color: theme.colors.text.disabled }}>
                Escanea el QR de esa PC para completar el emparejamiento.
              </Text>
            </View>
          )}

          {/* Radar de búsqueda (mDNS) mientras no se encuentra ninguna PC */}
          {available && servers.length === 0 && (
            <View style={{ alignItems: "center", paddingVertical: spacing.s6, gap: spacing.s4 }}>
              <Radar size={96} color={theme.colors.primary} />
              <Text style={{ ...typography.body, color: theme.colors.text.medium }}>
                Buscando tu PC en la red…
              </Text>
            </View>
          )}

          <View style={{ gap: spacing.s3, marginTop: spacing.s2 }}>
            <PrimaryButton label="Escanear código QR" onPress={() => router.push("/pair/scan")} />
            <SecondaryButton
              label="Conexión manual (IP)"
              onPress={() => router.push("/pair/manual")}
            />
          </View>

          {!available && (
            <View
              style={{
                marginTop: spacing.s2,
                padding: spacing.s4,
                borderRadius: radii.md,
                backgroundColor: theme.colors.bg.surface,
              }}
            >
              <Text style={{ ...typography.caption, color: theme.colors.text.medium }}>
                El descubrimiento automático (mDNS) requiere un dev build; en Expo Go usa el código
                QR o la conexión manual.
              </Text>
            </View>
          )}
        </>
      ) : (
        <>
          <View
            style={{
              padding: spacing.s4,
              borderRadius: radii.md,
              backgroundColor: theme.colors.bg.surface,
              borderWidth: 1,
              borderColor: theme.colors.warning,
            }}
          >
            <Text style={{ ...typography.caption, color: theme.colors.text.medium }}>
              Bluetooth es experimental (ver ADR-005): requiere un dev build con soporte BLE y un
              peripheral compatible en la PC. Si no está disponible, usa WiFi.
            </Text>
          </View>
          <PrimaryButton
            label={bleBusy ? "Buscando…" : "Buscar por Bluetooth"}
            onPress={tryBluetooth}
            disabled={bleBusy}
          />
        </>
      )}
    </ScrollView>
  );
}

function TransportChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        paddingVertical: spacing.s3,
        borderRadius: radii.md,
        alignItems: "center",
        backgroundColor: active ? theme.colors.primary : theme.colors.bg.surface,
        borderWidth: 1,
        borderColor: active ? theme.colors.primary : theme.colors.border.default,
      }}
    >
      <Text style={{ ...typography.label, color: active ? "#FFFFFF" : theme.colors.text.medium }}>
        {label}
      </Text>
    </Pressable>
  );
}

import { useRef, useState } from "react";
import { Alert, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { PairingQrPayload } from "@streamdesck/protocol";
import { layout, radii, spacing, typography, useTheme } from "../../src/theme";
import { useConnection } from "../../src/connection/store";
import { PrimaryButton } from "../../src/ui/Button";

export default function ScanScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const connectWithPairing = useConnection((s) => s.connectWithPairing);
  const [busy, setBusy] = useState(false);
  const handled = useRef(false);

  async function onScan(data: string) {
    if (handled.current || busy) return;
    let payload: PairingQrPayload;
    try {
      payload = JSON.parse(data) as PairingQrPayload;
      if (!payload.host || !payload.port || !payload.pairingToken) throw new Error("incompleto");
    } catch {
      return; // QR ajeno: seguir escaneando
    }
    handled.current = true;
    setBusy(true);
    try {
      await connectWithPairing(payload.host, payload.port, payload.pairingToken, payload.name);
      router.replace("/deck");
    } catch (err) {
      setBusy(false);
      handled.current = false;
      Alert.alert(
        "No se pudo emparejar",
        err instanceof Error ? err.message : "Inténtalo de nuevo.",
      );
    }
  }

  if (!permission) {
    return <View style={{ flex: 1, backgroundColor: theme.colors.bg.background }} />;
  }

  if (!permission.granted) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.colors.bg.background,
          padding: layout.screenPadding,
          paddingTop: insets.top + spacing.s10,
          gap: spacing.s4,
        }}
      >
        <StatusBar style="light" />
        <Text style={{ ...typography.h1, color: theme.colors.text.high }}>Permiso de cámara</Text>
        <Text style={{ ...typography.body, color: theme.colors.text.medium }}>
          Necesitamos la cámara para escanear el código QR que muestra tu PC.
        </Text>
        <PrimaryButton label="Permitir cámara" onPress={() => void requestPermission()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <StatusBar style="light" />
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={({ data }) => void onScan(data)}
      />
      {/* Marco guía */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: "center",
          justifyContent: "center",
        }}
        pointerEvents="none"
      >
        <View
          style={{
            width: 240,
            height: 240,
            borderRadius: radii.lg,
            borderWidth: 3,
            borderColor: theme.colors.primary,
          }}
        />
      </View>
      <View
        style={{
          position: "absolute",
          bottom: insets.bottom + spacing.s8,
          left: 0,
          right: 0,
          alignItems: "center",
        }}
      >
        <Text style={{ ...typography.body, color: "#FFFFFF" }}>
          {busy ? "Emparejando…" : "Apunta al código QR de tu PC"}
        </Text>
      </View>
    </View>
  );
}

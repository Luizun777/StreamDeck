import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { typography, useTheme } from "../src/theme";
import { useConnection } from "../src/connection/store";

/** Gate de conexión: intenta reconectar con el token guardado y redirige. */
export default function Gate() {
  const { theme } = useTheme();
  const tryAutoConnect = useConnection((s) => s.tryAutoConnect);
  const [target, setTarget] = useState<"/deck" | "/pair" | null>(null);

  useEffect(() => {
    let active = true;
    void tryAutoConnect().then((ok) => {
      if (active) setTarget(ok ? "/deck" : "/pair");
    });
    return () => {
      active = false;
    };
  }, [tryAutoConnect]);

  if (target) return <Redirect href={target} />;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.colors.bg.background,
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
      }}
    >
      <Text style={{ ...typography.h1, color: theme.colors.text.high }}>
        Stream<Text style={{ color: theme.colors.primary }}>Desck</Text>
      </Text>
      <ActivityIndicator color={theme.colors.primary} />
    </View>
  );
}

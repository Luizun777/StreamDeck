import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider } from "../src/theme";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode="dark">
        <Stack screenOptions={{ headerShown: false }}>
          {/* El editor entra como hoja desde abajo (sd-sheet-up del diseño). */}
          <Stack.Screen
            name="edit/button"
            options={{ presentation: "modal", animation: "slide_from_bottom" }}
          />
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

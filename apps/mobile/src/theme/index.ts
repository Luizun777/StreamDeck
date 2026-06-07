/**
 * Tema de StreamDesck para React Native. Reexporta tokens y expone un
 * `ThemeProvider` + `useTheme()` con conmutación oscuro/claro.
 */
import { createContext, createElement, useContext, useMemo, useState, type ReactNode } from "react";
import { darkTheme, lightTheme, type Theme } from "./tokens";

export * from "./tokens";

interface ThemeContextValue {
  theme: Theme;
  mode: "dark" | "light";
  setMode: (mode: "dark" | "light") => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  children,
  initialMode = "dark",
}: {
  children: ReactNode;
  initialMode?: "dark" | "light";
}) {
  const [mode, setMode] = useState<"dark" | "light">(initialMode);
  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: mode === "dark" ? darkTheme : lightTheme,
      mode,
      setMode,
      toggle: () => setMode((m) => (m === "dark" ? "light" : "dark")),
    }),
    [mode],
  );
  return createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme debe usarse dentro de <ThemeProvider>");
  return ctx;
}

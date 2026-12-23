import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// FastCRM no telemóvel: a agenda de bolso do comercial — cada tarefa abre com a sua hora na margem.
// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f7f8fa",
    foreground: "#0f1b33",
    card: "#ffffff",
    cardForeground: "#0f1b33",
    primary: "#1b2f5e",
    primaryForeground: "#ffffff",
    secondary: "#e8ebf1",
    secondaryForeground: "#0f1b33",
    muted: "#e8ebf1",
    mutedForeground: "#525d75",
    destructive: "#ba1a26",
    destructiveForeground: "#ffffff",
    border: "#e1e5ec",
    input: "#e8ebf1",
    accent: "#8a6212",
  },
  dark: {
    background: "#0b1426",
    foreground: "#f1f4fa",
    card: "#14203a",
    cardForeground: "#f1f4fa",
    primary: "#e0b454",
    primaryForeground: "#0b1426",
    secondary: "#1d2a47",
    secondaryForeground: "#f1f4fa",
    muted: "#1d2a47",
    mutedForeground: "#a3adc2",
    destructive: "#ff7a7a",
    destructiveForeground: "#0b1426",
    border: "#263352",
    input: "#1d2a47",
    accent: "#e0b454",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

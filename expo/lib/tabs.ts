import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { palette } from "./theme";

// A lista única de separadores: os dois layouts (telemóveis e Quick view) leem daqui.
export interface AppTab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

export const tabs: AppTab[] = [
  { name: "index", title: "Hoje", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today", web: "calendar_today" },
  { name: "leads", title: "Leads", sf: { default: "person.2", selected: "person.2.fill" }, md: "group", web: "group" },
  { name: "tarefas", title: "Tarefas", sf: { default: "checklist", selected: "checklist" }, md: "checklist", web: "checklist" },
  { name: "conta", title: "Conta", sf: { default: "person.circle", selected: "person.circle.fill" }, md: "account_circle", web: "account_circle" },
];

export const accent = { light: palette.light.primary, dark: palette.dark.primary } as const;
export const accentTint = { light: palette.light.secondary, dark: palette.dark.secondary } as const;

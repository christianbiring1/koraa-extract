export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_COOKIE = "budget_theme";
export const DEFAULT_THEME: Theme = "system";

export function normalizeTheme(value: string | null | undefined): Theme {
  return value === "light" || value === "dark" || value === "system"
    ? value
    : DEFAULT_THEME;
}

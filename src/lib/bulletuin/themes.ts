// Bulletuin theme registry and persistence key. Palette values live in
// src/styles/bulletuin.css and are selected through [data-switch-theme].
export const THEME_STORAGE_KEY = "bulletuin-theme";

export const THEMES = [
  { id: "deepsea", label: "deepsea" },
  { id: "gruvbox", label: "gruvbox" },
  { id: "dracula", label: "dracula" },
  { id: "tokyonight", label: "tokyonight" },
  { id: "everforest", label: "everforest" },
  { id: "matrix", label: "matrix" },
  { id: "acid-lime", label: "acid lime" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const DEFAULT_THEME: ThemeId = "deepsea";

// Narrows an arbitrary stored value to a known theme id.
export function isThemeId(value: string | null | undefined): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

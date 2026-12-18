// Theme registry for switch mode. Palette values live in src/styles/switch.css.
export const THEME_STORAGE_KEY = "switch-theme";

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

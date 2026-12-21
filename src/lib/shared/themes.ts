// Shared theme registry. Palette values live in src/styles/themes.css and are
// selected through [data-theme] on the document root.
export const THEME_STORAGE_KEY = "site-theme";
// Old Bulletuin-only key, read once so saved choices survive the rename.
export const LEGACY_THEME_STORAGE_KEY = "bulletuin-theme";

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

export const DEFAULT_THEME: ThemeId = "acid-lime";

// Narrows an arbitrary stored value to a known theme id.
export function isThemeId(value: string | null | undefined): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

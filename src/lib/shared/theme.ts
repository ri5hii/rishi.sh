// Shared theme application: restores the saved palette, applies it to the
// document root and keeps any theme pickers in sync.
import {
  DEFAULT_THEME,
  LEGACY_THEME_STORAGE_KEY,
  THEME_STORAGE_KEY,
  isThemeId,
  type ThemeId,
} from "./themes";

// Reads the persisted theme, migrating the legacy Bulletuin key once.
const readStoredTheme = (): ThemeId | null => {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeId(stored)) return stored;

    const legacy = localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (isThemeId(legacy)) {
      localStorage.setItem(THEME_STORAGE_KEY, legacy);
      localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
      return legacy;
    }
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }

  return null;
};

// Syncs picker buttons with the active theme.
const updateThemeOptions = (activeId: ThemeId): void => {
  document
    .querySelectorAll<HTMLElement>("[data-theme-option]")
    .forEach((option) => {
      const isActive = option.dataset.themeOption === activeId;
      option.classList.toggle("is-active", isActive);
      option.setAttribute("aria-pressed", String(isActive));
    });
};

// Returns the active theme, falling back to storage or the default.
export const getActiveThemeId = (): ThemeId => {
  const current = document.documentElement.dataset.theme;
  return isThemeId(current) ? current : (readStoredTheme() ?? DEFAULT_THEME);
};

// Applies a theme to the document root and optionally persists the choice.
export function applyTheme(themeId: ThemeId, persist = true): void {
  document.documentElement.dataset.theme = themeId;

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeId);
    } catch {
      // Storage can be unavailable in private or embedded contexts.
    }
  }

  updateThemeOptions(themeId);
}

// Restores the stored theme and wires the picker buttons.
export function initTheme(): void {
  applyTheme(readStoredTheme() ?? DEFAULT_THEME, false);

  document
    .querySelectorAll<HTMLElement>("[data-theme-option]")
    .forEach((option) => {
      option.addEventListener("click", () => {
        const themeId = option.dataset.themeOption;
        if (isThemeId(themeId)) applyTheme(themeId);
      });
    });
}

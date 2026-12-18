// Bulletuin theme application: restores the saved palette, applies it to the
// document root and keeps the theme picker in sync.
import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  isThemeId,
  type ThemeId,
} from "./themes";

// Reads the persisted theme, ignoring unavailable or invalid storage values.
function readStoredTheme(): ThemeId | null {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeId(stored) ? stored : null;
  } catch {
    return null;
  }
}

// Syncs the picker buttons with the active theme.
function updateThemeOptions(activeId: ThemeId): void {
  document
    .querySelectorAll<HTMLElement>("[data-theme-option]")
    .forEach((option) => {
      const isActive = option.dataset.themeOption === activeId;
      option.classList.toggle("is-active", isActive);
      option.setAttribute("aria-pressed", String(isActive));
    });
}

// Applies a theme to the document root and optionally persists the choice.
export function applyTheme(themeId: ThemeId, persist = true): void {
  document.documentElement.dataset.bulletuinTheme = themeId;

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeId);
    } catch {
      // Storage can be unavailable in private or embedded contexts.
    }
  }

  updateThemeOptions(themeId);
}

// Closes the picker that owns the given option.
function closePicker(option: HTMLElement): void {
  const picker = option.closest<HTMLDetailsElement>("details");
  if (picker) picker.open = false;
}

// Restores the stored theme and wires the theme picker buttons.
export function initTheme(): void {
  applyTheme(readStoredTheme() ?? DEFAULT_THEME, false);

  document
    .querySelectorAll<HTMLElement>("[data-theme-option]")
    .forEach((option) => {
      option.addEventListener("click", () => {
        const themeId = option.dataset.themeOption;
        if (!isThemeId(themeId)) return;
        applyTheme(themeId);
        closePicker(option);
      });
    });

  document
    .querySelectorAll<HTMLDetailsElement>(".ThemeSelector")
    .forEach((picker) => {
      picker.addEventListener("mouseleave", () => {
        picker.open = false;
      });
    });
}

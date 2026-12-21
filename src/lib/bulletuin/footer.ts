// Bulletuin footer telemetry: keeps the status readouts current.
import { DEFAULT_THEME, THEMES } from "../shared/themes";

// Resolves a theme id to its display label.
const DEFAULT_THEME_LABEL =
  THEMES.find((theme) => theme.id === DEFAULT_THEME)?.label ?? DEFAULT_THEME;

const themeLabel = (id: string | undefined): string =>
  THEMES.find((theme) => theme.id === id)?.label ?? DEFAULT_THEME_LABEL;

// Updates the theme, viewport and clock segments of the footer.
export function initFooterTelemetry(): void {
  const footer = document.querySelector<HTMLElement>(".BulletuinFooterRow");
  if (!footer) return;

  const themeNode = footer.querySelector<HTMLElement>("[data-footer-theme]");
  const viewportNode = footer.querySelector<HTMLElement>(
    "[data-footer-viewport]",
  );
  const clockNode = footer.querySelector<HTMLElement>("[data-footer-clock]");

  const update = () => {
    if (themeNode) {
      themeNode.textContent = themeLabel(document.documentElement.dataset.theme);
    }
    if (viewportNode) {
      viewportNode.textContent = `${window.innerWidth}×${window.innerHeight}`;
    }
    if (clockNode) {
      clockNode.textContent = new Date().toLocaleTimeString("en-GB", {
        hour12: false,
      });
    }
  };

  update();
  window.setInterval(update, 1000);
  window.addEventListener("resize", update, { passive: true });

  // Repaint the theme name as soon as the picker or terminal changes it.
  if (themeNode) {
    new MutationObserver(update).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }
}

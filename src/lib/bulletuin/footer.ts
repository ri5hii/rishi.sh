// Bulletuin footer telemetry: keeps the status readouts current.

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
      themeNode.textContent =
        document.documentElement.dataset.bulletuinTheme ?? "deepsea";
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
}

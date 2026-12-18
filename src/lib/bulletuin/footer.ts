// Bulletuin footer behavior: collapses the footer while the content panel is
// scrolled down and restores it on scroll up, at the edges, or on focus.

// Scroll distance before the footer is allowed to hide.
const HIDE_AFTER = 48;
// Minimum scroll delta that counts as a direction change.
const DIRECTION_DELTA = 4;
// Distance from either scroll edge where the footer always stays visible.
const EDGE_ZONE = 16;

// Collapses the footer while reading and restores it on scroll up, at the
// edges, or when something inside it receives focus.
export function initFooterAutoHide(): void {
  const app = document.querySelector<HTMLElement>(".BulletuinApp");
  const panel = document.querySelector<HTMLElement>(".BulletuinContentPanel");
  const footer = document.querySelector<HTMLElement>(".BulletuinFooterRow");
  if (!app || !panel || !footer) return;

  let lastY = panel.scrollTop;

  const setHidden = (hidden: boolean) => {
    if (app.classList.contains("is-footer-hidden") === hidden) return;
    app.classList.toggle("is-footer-hidden", hidden);
    footer.inert = hidden;
  };

  // Decide visibility from scroll direction, keeping the edges always visible.
  const update = () => {
    const y = panel.scrollTop;
    const max = panel.scrollHeight - panel.clientHeight;
    const delta = y - lastY;

    if (panel.scrollHeight <= panel.clientHeight) {
      setHidden(false);
    } else if (y <= EDGE_ZONE || y >= max - EDGE_ZONE) {
      setHidden(false);
    } else if (delta > DIRECTION_DELTA && y > HIDE_AFTER) {
      setHidden(true);
    } else if (delta < -DIRECTION_DELTA) {
      setHidden(false);
    }

    lastY = y;
  };

  panel.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  footer.addEventListener("focusin", () => setHidden(false));

  update();
}

// Bulletuin projects page behavior: switches project category tabs and
// opens/closes the per-project detail dialogs.
export function initProjectPage(): void {
  const tabs = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-project-tab]"),
  );
  const panels = Array.from(
    document.querySelectorAll<HTMLElement>("[data-project-panel]"),
  );

  const selectTab = (tab: HTMLButtonElement) => {
    tabs.forEach((item) => {
      const active = item === tab;
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.projectPanel !== tab.dataset.projectTab;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const next = tabs[(index + direction + tabs.length) % tabs.length];
      next.focus();
      selectTab(next);
    });
  });

  const initialTab =
    tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ?? tabs[0];
  if (initialTab) selectTab(initialTab);

  document
    .querySelectorAll<HTMLElement>("[data-project-open]")
    .forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const dialog = document.getElementById(
          `project-dialog-${trigger.dataset.projectOpen}`,
        );
        if (dialog instanceof HTMLDialogElement) dialog.showModal();
      });
    });

  document
    .querySelectorAll<HTMLDialogElement>(".ProjectDialog")
    .forEach((dialog) => {
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
      dialog
        .querySelector(".ProjectDialogClose")
        ?.addEventListener("click", () => dialog.close());
    });
}

// Keep the studio, standalone workbooks and guide in sync, even across open tabs.
const key = "pocket-rehearsal-theme";
const button = document.querySelector<HTMLButtonElement>("#theme-toggle");

const SUN_SVG =
  '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const MOON_SVG =
  '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

function paint(light: boolean) {
  document.documentElement.dataset.theme = light ? "light" : "dark";
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = light ? "#F4F1EA" : "#171A1D";
  if (button) {
    button.innerHTML =
      (light ? MOON_SVG : SUN_SVG) +
      '<span class="theme-label">' +
      (light ? "Dark" : "Light") +
      "</span>";
    button.title = light
      ? "Switch to graphite dark theme"
      : "Switch to warm paper light theme";
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-pressed", String(light));
  }
}

function restore() {
  try {
    paint(localStorage.getItem(key) === "light");
  } catch {
    paint(false);
  }
}

restore();

button?.addEventListener("click", () => {
  paint(document.documentElement.dataset.theme !== "light");
  try {
    localStorage.setItem(key, document.documentElement.dataset.theme!);
  } catch {
    /* The theme still works when browser storage is disabled. */
  }
});

window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) restore();
});

export {};

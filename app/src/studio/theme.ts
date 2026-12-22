// Keep the studio, standalone workbooks and guide in sync, even across open tabs.
const key = "pocket-rehearsal-theme";
const button = document.querySelector<HTMLButtonElement>("#theme-toggle");

const SUN_SVG =
  '<svg class="pr-icon" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none"><circle cx="10" cy="10" r="3.4"/><path d="M10 2.2v1.8m0 12v1.8M4.5 4.5l1.3 1.3m8.4 8.4 1.3 1.3M2.2 10H4m12 0h1.8M5.8 14.2l-1.3 1.3m11-11-1.3 1.3"/></svg>';
const MOON_SVG =
  '<svg class="pr-icon" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none"><path d="M16.8 11.2A7.2 7.2 0 1 1 8.8 3.2 5.6 5.6 0 0 0 16.8 11.2z"/></svg>';

function paint(light: boolean) {
  document.documentElement.dataset.theme = light ? "light" : "dark";
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = light ? "#F5F2EB" : "#151B21";
  if (button) {
    button.innerHTML =
      (light ? MOON_SVG : SUN_SVG) +
      '<span class="theme-label">' +
      (light ? "Dark" : "Light") +
      "</span>";
    const label = light
      ? "Switch to graphite dark theme"
      : "Switch to warm paper light theme";
    button.removeAttribute("title");
    button.setAttribute("data-tooltip", label);
    button.setAttribute("aria-label", label);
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

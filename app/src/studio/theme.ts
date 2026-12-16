const themeKey = "pocket-rehearsal-theme";

export function initTheme() {
  const button = document.getElementById("theme-toggle");
  if (!button) return;
  const apply = (light: boolean) => {
    document.documentElement.dataset.theme = light ? "light" : "dark";
    button.textContent = light ? "☾ Warm Dark" : "☀ Light";
    button.setAttribute("aria-pressed", String(light));
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#fbf9f4" : "#1c1f25");
  };
  let light = false;
  try { light = localStorage.getItem(themeKey) === "light"; } catch { /* Storage may be disabled. */ }
  apply(light);
  button.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme !== "light";
    apply(next);
    try { localStorage.setItem(themeKey, next ? "light" : "dark"); } catch { /* Keep the in-page choice. */ }
  });
  window.addEventListener("storage", (event) => {
    if (event.key === themeKey || event.key === null) apply(event.newValue === "light");
  });
}

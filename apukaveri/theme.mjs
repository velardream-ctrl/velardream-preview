export const themeModes = ["auto", "light", "dark"];
export const themeStorageKey = "apukaveri-theme-mode";
export function normalizeThemeMode(mode) {
  return themeModes.includes(mode) ? mode : "auto";
}
// Device local time, including daylight-saving changes.
export function resolveTheme(mode, date = new Date()) {
  const selected = normalizeThemeMode(mode);
  if (selected !== "auto") return selected;
  const hour = date.getHours();
  return hour >= 7 && hour < 20 ? "light" : "dark";
}
const labels = {
  fi: ["Ulkoasu", "Automaattinen", "Vaalea", "Tumma"],
  en: ["Appearance", "Automatic", "Light", "Dark"],
  ru: ["Оформление", "Автоматически", "Светлая", "Тёмная"]
};
export function initTheme({ root = document.documentElement, select = document.getElementById("themeMode"), clock = () => new Date() } = {}) {
  let mode = "auto";
  try { mode = normalizeThemeMode(localStorage.getItem(themeStorageKey)); } catch {}
  const apply = () => {
    const theme = resolveTheme(mode, clock());
    root.dataset.theme = theme;
    root.dataset.themeMode = mode;
    root.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#121614" : "#205942";
  };
  const translate = lang => {
    if (!select) return;
    const copy = labels[lang] || labels.fi;
    select.setAttribute("aria-label", copy[0]);
    for (const [i, value] of themeModes.entries()) {
      const option = select.querySelector('option[value="' + value + '"]');
      if (option) option.textContent = copy[i+1];
    }
    select.value = mode;
  };
  if (select) select.addEventListener("change", () => {
    mode = normalizeThemeMode(select.value);
    try { localStorage.setItem(themeStorageKey, mode); } catch {}
    apply();
  });
  window.addEventListener("storage", event => {
    if (event.key !== themeStorageKey && event.key !== null) return;
    mode = normalizeThemeMode(event.newValue);
    translate(root.lang);
    apply();
  });
  // Also refresh after returning from background or a change in local time.
  window.addEventListener("focus", apply);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) apply(); });
  window.setInterval(() => { if (mode === "auto") apply(); }, 15000);
  translate(root.lang);
  apply();
  return { translate, apply };
}

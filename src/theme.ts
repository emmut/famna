export const themeKey = "famna.theme";
export const darkQuery = "(prefers-color-scheme: dark)";

// Runs synchronously in the document head, before the SPA bundle loads.
export const themeScript = `(() => {
  let theme;
  try { theme = localStorage.getItem("${themeKey}") } catch {}
  const dark = theme === "dark" || (theme !== "light" && matchMedia("${darkQuery}").matches);
  document.documentElement.classList.toggle("dark", dark);
})();`;

export const themeStyle = `
  :root { color-scheme: light; --page: #f5f8fc; background: var(--page); }
  :root.dark { color-scheme: dark; --page: #0c1521; }
`;

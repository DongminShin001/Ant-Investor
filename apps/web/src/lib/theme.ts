// Colors for canvas-drawn charts, which cannot read Tailwind classes.
// Keep in sync with the tokens in src/app/globals.css.
export const chartTheme = {
  background: "#131823",
  grid: "#1c2231",
  text: "#8b93a7",
  border: "#232a3a",
  up: "#f23645",
  down: "#2f7bff",
  upVolume: "rgba(242, 54, 69, 0.35)",
  downVolume: "rgba(47, 123, 255, 0.35)",
  accent: "#f5b041",
} as const;

export const fonts = {
  sora: "Sora",
  inter: "Inter",
  space: "Space Grotesk",
  mono: "JetBrains Mono",
};
export const palettes = [
  "#f4c64e",
  "#83e6ce",
  "#ffa775",
  "#8ed8ff",
  "#61ecce",
  "#6949e6",
  "#08765a",
  "#3159cf",
];

// Derive a readable pair from the selected hue. Keep it intact on any
// surface where it already has enough contrast for a small control.
function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((channel) => {
    const v = channel / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function accentPair(color: string) {
  if (!/^#[\da-f]{6}$/i.test(color) || palettes.includes(color)) return "";
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  function adjust(light: boolean) {
    const base = light ? 0.9 : 0.022;
    for (let i = 0; i <= 100; i++) {
      const mixed = rgb.map((v) =>
        Math.round(v + (((light ? 0 : 255) - v) * i) / 100),
      );
      const ratio = (luminance(mixed) + 0.05) / (base + 0.05);
      if (light ? ratio < 1 / 4.5 : ratio > 4.5)
        return "rgb(" + mixed.join(" ") + ")";
    }
    return light ? "black" : "white";
  }
  return "light-dark(" + adjust(true) + ", " + adjust(false) + ")";
}

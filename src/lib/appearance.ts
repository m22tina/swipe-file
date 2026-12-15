import type { Appearance, StyleId } from "./types";

export const BACKGROUNDS = {
  Blush: { css: "linear-gradient(135deg, #fde2e4 0%, #f3e1f7 50%, #e4d9ff 100%)", dark: false },
  Mist: { css: "linear-gradient(180deg, #f6f7fb 0%, #eef1f7 100%)", dark: false },
  Aurora: { css: "linear-gradient(135deg, #c4b5fd 0%, #f9a8d4 50%, #93c5fd 100%)", dark: false },
  Paper: { css: "#f5f0e6", dark: false },
  Night: { css: "linear-gradient(160deg, #15121f 0%, #221a33 100%)", dark: true },
} as const;

export type BackgroundName = keyof typeof BACKGROUNDS;

export const FONTS = [
  "Bricolage Grotesque",
  "Manrope",
  "Inter",
  "Outfit",
  "Space Grotesk",
  "Fraunces",
  "Source Serif 4",
] as const;

export const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Manrope:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Outfit:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;700&family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap";

export const ACCENTS = ["#ff7aa8", "#7c5cff", "#4f46e5", "#db2777", "#0f9d76", "#f59e0b", "#9f1239", "#141414"];

type Preset = { label: string; description: string; defaults: Appearance };

export const STYLE_PRESETS: Record<StyleId, Preset> = {
  "neo-brutalist": {
    label: "Neo-brutalist",
    description: "Ink outlines, hard offset shadows and buttons that sink when pressed.",
    defaults: {
      style: "neo-brutalist",
      accent: "#ff7aa8",
      background: "Blush",
      headingFont: "Bricolage Grotesque",
      bodyFont: "Manrope",
      corners: "soft",
      borders: "bold",
      shadows: "hard",
      density: "comfortable",
    },
  },
  "ultra-modern": {
    label: "Ultra modern",
    description: "Clean and airy, with soft shadows and generous rounding.",
    defaults: {
      style: "ultra-modern",
      accent: "#4f46e5",
      background: "Mist",
      headingFont: "Inter",
      bodyFont: "Inter",
      corners: "round",
      borders: "thin",
      shadows: "soft",
      density: "spacious",
    },
  },
  "gradient-glow": {
    label: "Gradient glow",
    description: "Rich gradients behind frosted glass panels.",
    defaults: {
      style: "gradient-glow",
      accent: "#db2777",
      background: "Aurora",
      headingFont: "Outfit",
      bodyFont: "Outfit",
      corners: "round",
      borders: "none",
      shadows: "soft",
      density: "comfortable",
    },
  },
  editorial: {
    label: "Traditional editorial",
    description: "A serif, paper tones and fine rules, like a printed briefing.",
    defaults: {
      style: "editorial",
      accent: "#9f1239",
      background: "Paper",
      headingFont: "Fraunces",
      bodyFont: "Source Serif 4",
      corners: "square",
      borders: "thin",
      shadows: "none",
      density: "comfortable",
    },
  },
};

const RADIUS = { square: "0px", soft: "10px", round: "20px" };
const OUTER_BORDER = { none: "0px", thin: "1px", bold: "2px" };
const INNER_BORDER = { none: "0px", thin: "1px", bold: "1px" };
const DENSITY = { compact: "0.75", comfortable: "1", spacious: "1.3" };

function isHex(v: string) {
  return /^#[0-9a-f]{6}$/i.test(v);
}

/** Turns an appearance into CSS custom properties applied to <html>. */
export function appearanceVars(a: Appearance): Record<string, string> {
  const bg = BACKGROUNDS[a.background as BackgroundName] ?? BACKGROUNDS.Blush;
  const dark = bg.dark;
  const ink = dark ? "#f4f1fa" : a.style === "editorial" ? "#1c1917" : "#141414";
  const glass = a.style === "gradient-glow";
  const surface = dark
    ? glass ? "rgba(40, 32, 58, 0.6)" : "#1f1a2c"
    : glass ? "rgba(255, 255, 255, 0.55)" : a.style === "editorial" ? "#fffdf7" : "#fffdfb";
  const shadowColour = dark ? "#000" : ink;
  const outerShadow =
    a.shadows === "hard"
      ? `5px 5px 0 ${shadowColour}`
      : a.shadows === "soft"
        ? "0 10px 30px rgba(20, 20, 40, 0.10)"
        : "none";
  const buttonShadow =
    a.shadows === "hard" ? `3px 3px 0 ${shadowColour}` : a.shadows === "soft" ? "0 2px 8px rgba(20,20,40,.12)" : "none";
  return {
    "--bg": bg.css,
    "--ink": ink,
    "--muted": dark ? "#b9b2c9" : "#5b5566",
    "--surface": surface,
    "--surface-2": dark ? "rgba(255,255,255,0.06)" : "rgba(20,20,20,0.04)",
    "--line": a.borders === "none" ? (dark ? "rgba(255,255,255,.12)" : "rgba(20,20,20,.10)") : ink,
    "--accent": isHex(a.accent) ? a.accent : "#ff7aa8",
    "--heading-font": `"${a.headingFont}", system-ui, sans-serif`,
    "--body-font": `"${a.bodyFont}", system-ui, sans-serif`,
    "--radius": RADIUS[a.corners],
    "--outer-border": OUTER_BORDER[a.borders],
    "--inner-border": INNER_BORDER[a.borders],
    "--outer-shadow": outerShadow,
    "--button-shadow": buttonShadow,
    "--press-shift": a.shadows === "hard" ? "3px" : "0px",
    "--density": DENSITY[a.density],
    "--blur": glass ? "blur(18px)" : "none",
    "--color-scheme": dark ? "dark" : "light",
  };
}

/** Pastel tag colours for the ten disciplines. */
export const DISCIPLINE_COLOURS: Record<string, string> = {
  AI: "#c7d2fe",
  Marketing: "#fbcfe8",
  "Paid media": "#fde68a",
  "Social and creators": "#fecaca",
  "Search and AI search": "#bae6fd",
  "CRM and email": "#bbf7d0",
  "Customer experience": "#fed7aa",
  Branding: "#e9d5ff",
  Design: "#a7f3d0",
  UX: "#ddd6fe",
};

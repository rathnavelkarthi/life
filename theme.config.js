// V3 — "Ink & Mint" design system
// Inspired by the user's reference: near-black ink backgrounds, deep teal surfaces,
// mint primary accent, 60-30-10 color rule (ink / teal / mint), soft radial glow.
/** @type {const} */
const themeColors = {
  // Ink: near-black with subtle blue-green depth (60%)
  background: { light: '#EAF3F1', dark: '#060B12' },
  // Deep teal surfaces for cards & elevated layers (30%)
  surface: { light: '#FFFFFF', dark: '#0C1A23' },
  surface2: { light: '#DDE9E6', dark: '#10222E' },
  foreground: { light: '#0C1E2B', dark: '#E9F7F4' },
  muted: { light: '#5C737E', dark: '#7A979E' },
  border: { light: '#D4E2DF', dark: '#1B3A46' },
  // Mint primary (10%) — full-bleed buttons with ink text
  primary: { light: '#10A896', dark: '#2FE3C8' },
  // System tint (links, active tab) — brighter cyan-mint
  tint: { light: '#0D9687', dark: '#2FE3C8' },
  gold: { light: '#A07200', dark: '#F2C94C' },
  magenta: { light: '#B22A8C', dark: '#E84CB8' },
  success: { light: '#17A07F', dark: '#3DE8C4' },
  warning: { light: '#D97B1A', dark: '#F5B44B' },
  error: { light: '#D93D4B', dark: '#F26A74' },
};

module.exports = { themeColors };

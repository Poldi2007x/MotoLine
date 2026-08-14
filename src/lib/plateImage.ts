import sharp from "sharp";

const INSURANCE_LABEL = "GDV 2026";

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// No DOM/canvas is available in this server context to measure real glyph
// widths (unlike the browser-side PlatePreview, which shrinks to fit using
// getComputedTextLength). This is only a reference image for the workshop,
// so a conservative fixed size per line length is close enough: 2-char lines
// get the full size, 3-char lines are shrunk enough that even the widest
// combos ("WWW", "MMM") still fit inside the plate.
function fontSizeFor(text: string): number {
  return text.length <= 2 ? 78 : 52;
}

function buildPlateSvg(topText: string, bottomText: string): string {
  const top = escapeXml(topText || "123");
  const bottom = escapeXml(bottomText || "ABC");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 208 256">
    <rect x="3" y="3" width="202" height="250" rx="22" fill="#141414" />
    <rect x="17" y="17" width="174" height="222" rx="12" fill="#f7f6f1" />
    <text x="104" y="115" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="${fontSizeFor(top)}" letter-spacing="2" fill="#161616">${top}</text>
    <text x="104" y="199" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="${fontSizeFor(bottom)}" letter-spacing="2" fill="#161616">${bottom}</text>
    <text x="104" y="228" text-anchor="middle" font-family="Arial, sans-serif" font-weight="600" font-size="10" letter-spacing="1.5" fill="#3a3a3a">${INSURANCE_LABEL}</text>
  </svg>`;
}

export async function renderPlatePng(topText: string, bottomText: string): Promise<Buffer> {
  const svg = buildPlateSvg(topText, bottomText);
  return sharp(Buffer.from(svg)).resize(416, 512).png().toBuffer();
}

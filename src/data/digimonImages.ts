// Local transparent-background artwork (cutout PNG) and pixel dot sprites bundled in public/
export function getDigimonArtUrl(defId: string, star: 1 | 2 | 3): string {
  return `./art/${defId}_${star}.png`;
}

export function getDigimonDotUrl(defId: string, star: 1 | 2 | 3): string {
  return `./dots/${defId}_${star}.png?v=2`;
}

// Backward-compatible alias
export function getDigimonImageUrl(defId: string, star: 1 | 2 | 3): string {
  return getDigimonArtUrl(defId, star);
}

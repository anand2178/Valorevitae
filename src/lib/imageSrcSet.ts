const HERO_SET = new Set([
  'hd_hero_slide_1',
  'hd_hero_slide_2',
  'hd_hero_slide_3',
  'hd_hero_slide_4',
]);

/**
 * Returns a responsive `srcSet` string for local `/assets/hd/<name>.webp` images
 * backed by pre-generated WebP variants in `/assets/resp/`.
 * Returns `undefined` for external or non-HD URLs so they keep loading cleanly.
 */
export function getResponsiveSrcSet(src: string | undefined | null): string | undefined {
  if (!src) return undefined;
  const match = src.match(/^\/assets\/hd\/([A-Za-z0-9._-]+)\.webp$/);
  if (!match) return undefined;
  const base = match[1];
  if (HERO_SET.has(base)) {
    return `/assets/resp/${base}-640.webp 640w, /assets/resp/${base}-1024.webp 1024w, /assets/resp/${base}-1376.webp 1376w`;
  }
  return `/assets/resp/${base}-480.webp 480w, /assets/resp/${base}-880.webp 880w`;
}

/**
 * Returns the compact 480w (or 640w hero) WebP variant for fast thumbnails & cards.
 * Falls back to the original URL for external or non-HD assets.
 */
export function getCompactImageUrl(src: string | undefined | null): string {
  if (!src) return '';
  const match = src.match(/^\/assets\/hd\/([A-Za-z0-9._-]+)\.webp$/);
  if (!match) return src;
  const base = match[1];
  if (HERO_SET.has(base)) {
    return `/assets/resp/${base}-640.webp`;
  }
  return `/assets/resp/${base}-480.webp`;
}

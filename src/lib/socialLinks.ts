export const OFFICIAL_INSTAGRAM_URL =
  'https://www.instagram.com/valorevitae.clothing?fqnt=MWt0eHhidTV2MGc2dw%3D%3D&utm_source=qr';

export function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getInstagramUrl(configuredUrl?: string): string {
  const trimmed = configuredUrl?.trim();
  if (!trimmed || trimmed.includes('valorevitae.clo') || !isSafeHttpUrl(trimmed)) {
    return OFFICIAL_INSTAGRAM_URL;
  }
  return trimmed;
}

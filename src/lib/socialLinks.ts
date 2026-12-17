export const OFFICIAL_INSTAGRAM_URL =
  'https://www.instagram.com/valorevitae.clothing?fqnt=MWt0eHhidTV2MGc2dw%3D%3D&utm_source=qr';

export function getInstagramUrl(configuredUrl?: string): string {
  const trimmed = configuredUrl?.trim();
  if (!trimmed || trimmed.includes('valorevitae.clo')) {
    return OFFICIAL_INSTAGRAM_URL;
  }
  return trimmed;
}

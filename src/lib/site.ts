/** Absolute site origin: the production domain on Vercel (system variable), localhost otherwise. */
export function siteUrl(): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : 'http://localhost:3000';
}

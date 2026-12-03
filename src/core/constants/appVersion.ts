/**
 * JS-side app version. Bump this in the same release that ships a new binary —
 * remote `minSupportedVersion` is compared against it to block stale builds.
 * Kept in JS (not native) so OTA updates can enforce version gates without a
 * new native module.
 */
export const APP_VERSION = '1.0';

export function isVersionLower(current: string, minimum: string): boolean {
  const parse = (v: string) =>
    String(v || '0')
      .trim()
      .split('.')
      .map((part) => Number.parseInt(part.replace(/\D/g, ''), 10) || 0);

  const a = parse(current);
  const b = parse(minimum);
  const len = Math.max(a.length, b.length);

  for (let i = 0; i < len; i += 1) {
    const left = a[i] ?? 0;
    const right = b[i] ?? 0;
    if (left < right) return true;
    if (left > right) return false;
  }
  return false;
}

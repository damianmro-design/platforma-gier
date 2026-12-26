import { isTvBrowser } from "./tv-device.mjs";

// A local suggestion only: the visitor can always choose any instruction.
// No storage, analytics, device fingerprint or server-side user-agent logging.
export function detectInstallDevice(userAgent, platform, maxTouchPoints) {
  const ua = String(userAgent ?? "");
  const devicePlatform = String(platform ?? "");
  if (isTvBrowser(ua) || /android tv|google ?tv|appletv|web0s|webos\.tv/i.test(ua)) return "tv";
  if (/iphone|ipad|ipod/i.test(ua) ||
      (/macintosh/i.test(ua) && /mac/i.test(devicePlatform) && Number(maxTouchPoints) > 1)) return "ios";
  if (/android/i.test(ua)) return "android";
  if (/windows|macintosh|linux|cros/i.test(ua) && !/mobile/i.test(ua)) return "computer";
  return "unknown";
}

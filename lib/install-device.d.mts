export type InstallDevice = "tv" | "ios" | "android" | "computer" | "unknown";
export function detectInstallDevice(userAgent: unknown, platform: unknown, maxTouchPoints: unknown): InstallDevice;

/**
 * Prüft, ob ein Redirect-Wert sicher ist (nur relativer Pfad, kein Open Redirect).
 * Erlaubt: "/", "/invite?token=xxx"
 * Blockiert: "//evil.com", "https://evil.com"
 */
export function isSafeRedirect(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.startsWith("/") && !trimmed.startsWith("//");
}

export function getSafeRedirect(value: string, fallback: string): string {
  const trimmed = value.trim();
  return isSafeRedirect(trimmed) ? trimmed : fallback;
}

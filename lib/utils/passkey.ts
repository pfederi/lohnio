/** Unterstützt der Browser Passkeys (WebAuthn)? */
export function isPasskeySupported(): boolean {
  return typeof window !== "undefined" && typeof window.PublicKeyCredential === "function";
}

/**
 * True, wenn die Person den Passkey-Dialog selbst abgebrochen hat (oder er abgelaufen ist).
 * In diesem Fall zeigen wir keine Fehlermeldung.
 */
export function isPasskeyCancelled(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { name?: string; code?: string; cause?: { name?: string } };
  const names = [e.name, e.cause?.name];
  return (
    names.includes("NotAllowedError") ||
    names.includes("AbortError") ||
    e.code === "ERROR_CEREMONY_ABORTED"
  );
}

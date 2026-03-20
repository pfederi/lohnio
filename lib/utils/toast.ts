import { toast } from "sonner";

/** Kurze Fehlermeldungen für Nutzer; keine URLs oder überlangen Texte. */
function sanitizeErrorDescription(msg: string | undefined): string | undefined {
  if (!msg || typeof msg !== "string") return undefined;
  const trimmed = msg.trim();
  if (trimmed.length > 200) return undefined;
  if (/https?:\/\//i.test(trimmed)) return undefined;
  return trimmed;
}

/**
 * Zeigt eine Fehlermeldung als Toast an.
 * Interne Fehlerdetails werden nur in kurzer, bereinigter Form angezeigt.
 */
export function showError(message: string, error?: unknown) {
  if (process.env.NODE_ENV === "development") {
    console.error(message, error, JSON.stringify(error, null, 2));
  }
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null
        ? String(
            (error as { message?: string; error?: { message?: string }; details?: string }).message ??
              (error as { error?: { message?: string } }).error?.message ??
              (error as { details?: string }).details ??
              ""
          )
        : undefined;
  const description = sanitizeErrorDescription(rawMessage);
  toast.error(message, {
    description,
    duration: 8000,
  });
}

/**
 * Zeigt eine Erfolgsmeldung als Toast an
 */
export function showSuccess(message: string, description?: string) {
  toast.success(message, {
    description,
    duration: 3000,
  });
}

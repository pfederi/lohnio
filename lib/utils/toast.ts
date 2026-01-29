import { toast } from "sonner";

/**
 * Zeigt eine Fehlermeldung als Toast an
 */
export function showError(message: string, error?: unknown) {
  console.error(message, error);
  const errorMessage = error instanceof Error ? error.message : undefined;
  toast.error(message, {
    description: errorMessage,
    duration: 5000,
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

/**
 * Zeigt eine Info-Meldung als Toast an
 */
export function showInfo(message: string, description?: string) {
  toast.info(message, {
    description,
    duration: 4000,
  });
}

/**
 * Zeigt eine Warnung als Toast an
 */
export function showWarning(message: string, description?: string) {
  toast.warning(message, {
    description,
    duration: 4000,
  });
}

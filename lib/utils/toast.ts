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

import { Loader2 } from "lucide-react";

type LoadingSpinnerProps = {
  /** Text unter dem Spinner (z. B. "Laden…") */
  label?: string;
  /** Volle Viewport-Höhe zentrieren (min-h-screen) */
  fullScreen?: boolean;
};

export function LoadingSpinner({ label = "Laden…", fullScreen = true }: LoadingSpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={
        fullScreen
          ? "flex min-h-screen flex-col items-center justify-center gap-3 bg-background"
          : "flex min-h-[12rem] flex-col items-center justify-center gap-3"
      }
    >
      <Loader2 className="size-8 animate-spin text-muted-foreground" aria-hidden />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

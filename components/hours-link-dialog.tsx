"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, MessageCircle, RefreshCw, Share2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useConfirm } from "@/components/confirm-provider";
import {
  STUNDEN_LOCALE_NAMES,
  STUNDEN_LOCALES_SORTED,
  getStundenStrings,
  type StundenLocale,
} from "@/lib/i18n/stunden";
import { showError, showSuccess } from "@/lib/utils/toast";

type HoursLinkDialogProps = {
  employee: { id: string; firstName: string } | null;
  onOpenChange: (open: boolean) => void;
};

/** Sprache pro Person nur in diesem Browser merken (keine Datenbank-Spalte). */
const localeStorageKey = (employeeId: string) => `hours-link-locale:${employeeId}`;

function loadLocale(employeeId: string): StundenLocale {
  if (typeof window === "undefined") return "de";
  const stored = localStorage.getItem(localeStorageKey(employeeId));
  return stored && STUNDEN_LOCALES_SORTED.includes(stored as StundenLocale)
    ? (stored as StundenLocale)
    : "de";
}

async function fetchHoursLink(employeeId: string, regenerate = false): Promise<string> {
  const res = await fetch("/api/employees/hours-link", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ employeeId, regenerate }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.link) {
    throw new Error(data.error || "Link konnte nicht erstellt werden");
  }
  return data.link as string;
}

/**
 * Stundenlink mit Erklärtext in der Sprache der Person versenden.
 * Der Link enthält ?lang=, damit die Stundenseite direkt in dieser Sprache öffnet.
 */
export function HoursLinkDialog({ employee, onOpenChange }: HoursLinkDialogProps) {
  const { confirm } = useConfirm();
  const [locale, setLocale] = useState<StundenLocale>("de");
  const [baseLink, setBaseLink] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [canShare, setCanShare] = useState(false);

  const employeeId = employee?.id;
  // Ref, damit ein neu erzeugter Callback des Parents den Link nicht erneut lädt
  const onOpenChangeRef = useRef(onOpenChange);
  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!employeeId) return;
    let cancelled = false;
    setLocale(loadLocale(employeeId));
    setBaseLink(null);
    fetchHoursLink(employeeId)
      .then((link) => {
        if (!cancelled) setBaseLink(link);
      })
      .catch((err) => {
        if (cancelled) return;
        showError("Link konnte nicht erstellt werden", err);
        onOpenChangeRef.current(false);
      });
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  const handleLocaleChange = (value: string) => {
    const next = value as StundenLocale;
    setLocale(next);
    if (employeeId) localStorage.setItem(localeStorageKey(employeeId), next);
  };

  const link = baseLink ? `${baseLink}&lang=${locale}` : null;
  const message = link
    ? getStundenStrings(locale)
        .inviteMessage.replace("{name}", employee?.firstName ?? "")
        .replace("{link}", link)
    : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      showSuccess("Nachricht mit Link kopiert.");
    } catch (err) {
      showError("Kopieren fehlgeschlagen", err);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({ text: message });
    } catch (err) {
      // Abbruch im Teilen-Menü ist kein Fehler
      if (err instanceof Error && err.name === "AbortError") return;
      showError("Teilen fehlgeschlagen", err);
    }
  };

  const handleRegenerate = async () => {
    if (!employeeId) return;
    const ok = await confirm({
      title: "Neuen Link erstellen?",
      description:
        "Der bisher versendete Link funktioniert danach nicht mehr. Die Person braucht dann den neuen Link.",
      confirmLabel: "Neuen Link erstellen",
      variant: "destructive",
    });
    if (!ok) return;
    setRegenerating(true);
    try {
      setBaseLink(await fetchHoursLink(employeeId, true));
      showSuccess("Neuer Link erstellt. Der alte Link ist nicht mehr gültig.");
    } catch (err) {
      showError("Link konnte nicht erstellt werden", err);
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <AlertDialog open={employee !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>Stundenlink an {employee?.firstName} senden</AlertDialogTitle>
          <AlertDialogDescription>
            Wähle die Sprache der Person. Nachricht und Stundenseite erscheinen dann in dieser Sprache.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="hours-link-locale">Sprache</Label>
            <Select value={locale} onValueChange={handleLocaleChange}>
              <SelectTrigger id="hours-link-locale" className="w-full sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STUNDEN_LOCALES_SORTED.map((code) => (
                  <SelectItem key={code} value={code}>
                    {STUNDEN_LOCALE_NAMES[code]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Vorschau</Label>
            <div
              className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted/40 p-3 text-sm"
              lang={locale}
              aria-live="polite"
            >
              {link ? message : "Link wird erstellt…"}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {canShare && (
              <Button onClick={handleShare} disabled={!link} className="gap-2">
                <Share2 className="size-4" aria-hidden />
                Teilen
              </Button>
            )}
            <Button
              variant={canShare ? "outline" : "default"}
              disabled={!link}
              className="gap-2"
              onClick={() =>
                window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener")
              }
            >
              <MessageCircle className="size-4" aria-hidden />
              WhatsApp
            </Button>
            <Button variant="outline" onClick={handleCopy} disabled={!link} className="gap-2">
              <Copy className="size-4" aria-hidden />
              Kopieren
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Der Link bleibt gültig, bis du einen neuen erstellst.{" "}
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={!link || regenerating}
              className="inline-flex items-center gap-1 underline hover:no-underline disabled:opacity-50"
            >
              <RefreshCw className="size-3" aria-hidden />
              {regenerating ? "Wird erstellt…" : "Neuen Link erstellen"}
            </button>
          </p>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Schliessen</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConfirm } from "@/components/confirm-provider";
import { createClient } from "@/lib/supabase/client";
import { isPasskeyCancelled, isPasskeySupported } from "@/lib/utils/passkey";
import { showError, showSuccess } from "@/lib/utils/toast";

type PasskeyItem = {
  id: string;
  friendly_name?: string;
  created_at: string;
  last_used_at?: string;
};

/** Grober Gerätename als Vorschlag für den Passkey-Namen. */
function guessDeviceName(): string {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";
  if (/Android/i.test(ua)) return "Android";
  if (/Macintosh|Mac OS X/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Linux/i.test(ua)) return "Linux";
  return "Passkey";
}

function formatDate(iso?: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("de-CH");
}

/** Passkeys für das eigene Login hinzufügen und entfernen. */
export function PasskeySettings() {
  const { confirm } = useConfirm();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const loadPasskeys = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await createClient().auth.passkey.list();
      if (error) {
        showError("Passkeys konnten nicht geladen werden", error);
        return;
      }
      setPasskeys(data ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSupported(isPasskeySupported());
    loadPasskeys();
  }, [loadPasskeys]);

  const handleAdd = async () => {
    setAdding(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.registerPasskey();
      if (error) {
        if (!isPasskeyCancelled(error)) {
          showError("Passkey konnte nicht eingerichtet werden", error);
        }
        return;
      }
      if (data?.id && !data.friendly_name) {
        await supabase.auth.passkey.update({ passkeyId: data.id, friendlyName: guessDeviceName() });
      }
      showSuccess("Passkey eingerichtet. Du kannst dich ab jetzt damit anmelden.");
      await loadPasskeys();
    } catch (err) {
      if (!isPasskeyCancelled(err)) {
        showError("Passkey konnte nicht eingerichtet werden", err);
      }
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (passkey: PasskeyItem) => {
    const ok = await confirm({
      title: "Passkey entfernen?",
      description: `Mit «${passkey.friendly_name ?? "Passkey"}» kannst du dich danach nicht mehr anmelden. Der Eintrag im Passwort-Manager deines Geräts bleibt bestehen und kann dort gelöscht werden.`,
      confirmLabel: "Entfernen",
      variant: "destructive",
    });
    if (!ok) return;
    const { error } = await createClient().auth.passkey.delete({ passkeyId: passkey.id });
    if (error) {
      showError("Passkey konnte nicht entfernt werden", error);
      return;
    }
    showSuccess("Passkey entfernt.");
    await loadPasskeys();
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="text-lg">Passkeys</CardTitle>
        <p className="text-sm text-muted-foreground">
          Mit einem Passkey meldest du dich per Face ID, Touch ID, Fingerabdruck oder Geräte-PIN an – ohne Passwort.
          Dein Passwort bleibt zusätzlich gültig.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Laden…</p>
        ) : passkeys.length === 0 ? (
          <p className="text-sm text-muted-foreground">Noch kein Passkey eingerichtet.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {passkeys.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <KeyRound className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.friendly_name ?? "Passkey"}</p>
                    <p className="text-xs text-muted-foreground">
                      Erstellt {formatDate(p.created_at)}
                      {p.last_used_at && ` · zuletzt verwendet ${formatDate(p.last_used_at)}`}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(p)}
                  aria-label={`Passkey ${p.friendly_name ?? ""} entfernen`}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {supported === false ? (
          <p className="text-sm text-muted-foreground">
            Dieser Browser unterstützt keine Passkeys.
          </p>
        ) : (
          <Button onClick={handleAdd} disabled={adding || supported === null} className="gap-2">
            <KeyRound className="size-4" aria-hidden />
            {adding ? "Warte auf Passkey…" : "Passkey hinzufügen"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSettings, PASSWORD_HINT_EXPORT } from "@/lib/hooks/use-settings";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { UserMinus } from "lucide-react";
import { PasskeySettings } from "@/components/passkey-settings";

export default function SettingsPage() {
  const s = useSettings();

  if (s.isOwner === null) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6">Einstellungen</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">E-Mail & Passwort</CardTitle>
          <p className="text-sm text-muted-foreground">
            Aktuelle E-Mail: {s.userEmail ?? "—"}
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={s.handleUpdateEmail} className="space-y-2">
            <Label htmlFor="new-email">Neue E-Mail-Adresse</Label>
            <div className="flex gap-2">
              <Input
                id="new-email"
                type="email"
                placeholder="neue@beispiel.ch"
                value={s.newEmail}
                onChange={(e) => s.setNewEmail(e.target.value)}
                required
                autoComplete="email"
                className="flex-1"
              />
              <Button type="submit" disabled={s.emailUpdating}>
                {s.emailUpdating ? "Wird geändert…" : "E-Mail ändern"}
              </Button>
            </div>
          </form>
          <form onSubmit={s.handleUpdatePassword} className="space-y-2">
            <Label htmlFor="new-password">Neues Passwort</Label>
            <Input
              id="new-password"
              type="password"
              placeholder={PASSWORD_HINT_EXPORT}
              value={s.newPassword}
              onChange={(e) => s.setNewPassword(e.target.value)}
              minLength={8}
              autoComplete="new-password"
              className="mb-2"
            />
            <Input
              type="password"
              placeholder="Passwort bestätigen"
              value={s.confirmPassword}
              onChange={(e) => s.setConfirmPassword(e.target.value)}
              minLength={8}
              autoComplete="new-password"
              className="mb-2"
            />
            <p className="text-xs text-muted-foreground mb-2">{PASSWORD_HINT_EXPORT}</p>
            <Button
              type="submit"
              disabled={
                s.passwordUpdating ||
                !s.isValidPassword(s.newPassword) ||
                s.newPassword !== s.confirmPassword
              }
            >
              {s.passwordUpdating ? "Wird geändert…" : "Passwort ändern"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <PasskeySettings />

      {s.isOwner ? (
        <>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Personen mit Zugriff</CardTitle>
              <p className="text-sm text-muted-foreground">
                Alle Personen, die auf dieses Konto zugreifen können. Du kannst den Zugriff jederzeit entziehen.
              </p>
            </CardHeader>
            <CardContent>
              {s.membersLoading ? (
                <div className="flex items-center justify-center gap-2 py-6">
                  <LoadingSpinner fullScreen={false} />
                </div>
              ) : s.members.length === 0 ? (
                <p className="text-muted-foreground text-sm">Noch keine weiteren Personen.</p>
              ) : (
                <ul className="space-y-2">
                  {s.members.map((m) => (
                    <li
                      key={m.user_id}
                      className="flex items-center justify-between gap-4 rounded-lg border px-3 py-2"
                    >
                      <span className="text-sm">
                        {m.email ?? "E-Mail unbekannt"}
                        {m.is_owner && (
                          <span className="ml-2 text-muted-foreground">(Du)</span>
                        )}
                      </span>
                      {!m.is_owner && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          disabled={s.removingId === m.user_id}
                          onClick={() => s.handleRemoveMember(m.user_id)}
                        >
                          <UserMinus className="size-4 mr-1" />
                          {s.removingId === m.user_id ? "Entfernen…" : "Zugriff entziehen"}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Weitere Person einladen</CardTitle>
              <p className="text-sm text-muted-foreground">
                Gib die E-Mail der Person ein. Sie erhält einen Link; nach dem Anmelden oder Registrieren hat sie Zugriff auf dieses Konto (Employer, Mitarbeiter, Lohnabrechnungen).
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={s.handleCreateInvite} className="flex gap-2">
                <div className="flex-1">
                  <Label htmlFor="invite-email" className="sr-only">E-Mail</Label>
                  <Input
                    id="invite-email"
                    type="email"
                    placeholder="name@beispiel.ch"
                    value={s.email}
                    onChange={(e) => s.setEmail(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" disabled={s.loading}>
                  {s.loading ? "Erstellen…" : "Einladung erstellen"}
                </Button>
              </form>
              {s.inviteLink && (
                <div className="rounded-lg border bg-muted/50 p-3 space-y-2">
                  <p className="text-sm text-muted-foreground">Diesen Link an die Person senden (einmal gültig):</p>
                  <p className="text-sm font-mono break-all">{s.inviteLink}</p>
                  <Button type="button" variant="outline" size="sm" onClick={s.copyLink}>
                    Link kopieren
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">
              Du hast Zugriff auf ein geteiltes Konto. Nur der Kontoinhaber kann weitere Personen einladen.
            </p>
          </CardContent>
        </Card>
      )}

      <p className="mt-6">
        <Link href="/" className="text-sm text-muted-foreground underline hover:no-underline">
          ← Zurück zur Übersicht
        </Link>
      </p>
    </div>
  );
}

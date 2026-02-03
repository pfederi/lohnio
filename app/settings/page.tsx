"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getAccountId } from "@/lib/supabase/payroll-db";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { showError, showSuccess } from "@/lib/utils/toast";
import { isValidPassword, PASSWORD_HINT } from "@/lib/utils/password";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { UserMinus } from "lucide-react";

type Member = { user_id: string; email: string | null; is_owner: boolean };

function generateToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function SettingsPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const [newEmail, setNewEmail] = useState("");
  const [emailUpdating, setEmailUpdating] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordUpdating, setPasswordUpdating] = useState(false);

  const loadMembers = useCallback(async () => {
    const supabase = createClient();
    const accountId = await getAccountId(supabase);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || accountId !== user.id) return;
    setMembersLoading(true);
    try {
      const { data, error } = await supabase.rpc("get_account_members");
      if (error) throw error;
      setMembers((data as Member[]) ?? []);
    } catch {
      setMembers([]);
    } finally {
      setMembersLoading(false);
    }
  }, []);

  useEffect(() => {
    const check = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setIsOwner(false);
          return;
        }
        setUserEmail(user.email ?? null);
        const accountId = await getAccountId(supabase);
        setIsOwner(accountId === user.id);
        if (accountId === user.id) loadMembers();
      } catch {
        setIsOwner(true);
      }
    };
    check();
  }, [loadMembers]);

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setEmailUpdating(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ email: newEmail.trim().toLowerCase() });
      if (error) throw error;
      showSuccess("E-Mail wurde geändert. Prüfe dein Postfach (und ggf. Spam) – bei aktivierter Bestätigung musst du den Link in der E-Mail klicken.");
      setUserEmail(newEmail.trim().toLowerCase());
      setNewEmail("");
    } catch (err) {
      showError("E-Mail konnte nicht geändert werden", err);
    } finally {
      setEmailUpdating(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPassword(newPassword)) {
      showError("Passwort ungültig", PASSWORD_HINT);
      return;
    }
    if (newPassword !== confirmPassword) {
      showError("Passwörter stimmen nicht überein.");
      return;
    }
    setPasswordUpdating(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      showSuccess("Passwort wurde geändert.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      showError("Passwort konnte nicht geändert werden", err);
    } finally {
      setPasswordUpdating(false);
    }
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setInviteLink(null);
    try {
      const supabase = createClient();
      const accountId = await getAccountId(supabase);
      if (!accountId) {
        showError("Kein Konto gefunden");
        return;
      }
      const token = generateToken();
      const { error } = await supabase.from("invites").insert({
        account_id: accountId,
        email: email.trim().toLowerCase(),
        token,
      });
      if (error) {
        showError("Einladung konnte nicht erstellt werden", error);
        return;
      }
      const base = typeof window !== "undefined" ? window.location.origin : "";
      setInviteLink(`${base}/invite?token=${token}`);
      showSuccess("Einladung erstellt. Link kopieren und an die Person senden.");
      setEmail("");
      loadMembers();
    } catch (err) {
      showError("Fehler", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (memberUserId: string) => {
    const supabase = createClient();
    const accountId = await getAccountId(supabase);
    if (!accountId) return;
    setRemovingId(memberUserId);
    try {
      const { error } = await supabase
        .from("account_members")
        .delete()
        .eq("account_id", accountId)
        .eq("user_id", memberUserId);
      if (error) throw error;
      showSuccess("Zugriff wurde entzogen.");
      loadMembers();
    } catch (err) {
      showError("Zugriff konnte nicht entzogen werden", err);
    } finally {
      setRemovingId(null);
    }
  };

  const copyLink = () => {
    if (inviteLink) {
      navigator.clipboard.writeText(inviteLink);
      showSuccess("Link in Zwischenablage kopiert.");
    }
  };

  if (isOwner === null) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6">Einstellungen</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">E-Mail & Passwort</CardTitle>
          <p className="text-sm text-muted-foreground">
            Aktuelle E-Mail: {userEmail ?? "—"}
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleUpdateEmail} className="space-y-2">
            <Label htmlFor="new-email">Neue E-Mail-Adresse</Label>
            <div className="flex gap-2">
              <Input
                id="new-email"
                type="email"
                placeholder="neue@beispiel.ch"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
                autoComplete="email"
                className="flex-1"
              />
              <Button type="submit" disabled={emailUpdating}>
                {emailUpdating ? "Wird geändert…" : "E-Mail ändern"}
              </Button>
            </div>
          </form>
          <form onSubmit={handleUpdatePassword} className="space-y-2">
            <Label htmlFor="new-password">Neues Passwort</Label>
            <Input
              id="new-password"
              type="password"
              placeholder={PASSWORD_HINT}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              autoComplete="new-password"
              className="mb-2"
            />
            <Input
              type="password"
              placeholder="Passwort bestätigen"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              autoComplete="new-password"
              className="mb-2"
            />
            <p className="text-xs text-muted-foreground mb-2">{PASSWORD_HINT}</p>
            <Button type="submit" disabled={passwordUpdating || !isValidPassword(newPassword) || newPassword !== confirmPassword}>
              {passwordUpdating ? "Wird geändert…" : "Passwort ändern"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {isOwner ? (
        <>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Personen mit Zugriff</CardTitle>
              <p className="text-sm text-muted-foreground">
                Alle Personen, die auf dieses Konto zugreifen können. Du kannst den Zugriff jederzeit entziehen.
              </p>
            </CardHeader>
            <CardContent>
              {membersLoading ? (
                <div className="flex items-center justify-center gap-2 py-6">
                  <LoadingSpinner fullScreen={false} />
                </div>
              ) : members.length === 0 ? (
                <p className="text-muted-foreground text-sm">Noch keine weiteren Personen.</p>
              ) : (
                <ul className="space-y-2">
                  {members.map((m) => (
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
                          disabled={removingId === m.user_id}
                          onClick={() => handleRemoveMember(m.user_id)}
                        >
                          <UserMinus className="size-4 mr-1" />
                          {removingId === m.user_id ? "Entfernen…" : "Zugriff entziehen"}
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
              <form onSubmit={handleCreateInvite} className="flex gap-2">
                <div className="flex-1">
                  <Label htmlFor="invite-email" className="sr-only">E-Mail</Label>
                  <Input
                    id="invite-email"
                    type="email"
                    placeholder="name@beispiel.ch"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" disabled={loading}>
                  {loading ? "Erstellen…" : "Einladung erstellen"}
                </Button>
              </form>
              {inviteLink && (
                <div className="rounded-lg border bg-muted/50 p-3 space-y-2">
                  <p className="text-sm text-muted-foreground">Diesen Link an die Person senden (einmal gültig):</p>
                  <p className="text-sm font-mono break-all">{inviteLink}</p>
                  <Button type="button" variant="outline" size="sm" onClick={copyLink}>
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

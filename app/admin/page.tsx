"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { showSuccess, showError } from "@/lib/utils/toast";
import { Shield, Mail } from "lucide-react";

type AdminUser = {
  id: string;
  email?: string;
  created_at: string;
  email_confirmed_at?: string;
  payroll_count: number;
  employees_count: number;
  linked_with: string;
};

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [resendEmail, setResendEmail] = useState<string | null>(null);
  const [resendLink, setResendLink] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      setUsersLoading(true);
      setUsersError(null);
      try {
        const res = await fetch("/api/admin/users");
        if (!res.ok) {
          if (res.status === 403) {
            setUsersError("Kein Zugriff. Deine E-Mail muss in NEXT_PUBLIC_ADMIN_EMAIL auf Vercel hinterlegt sein.");
            return;
          }
          if (res.status === 503) {
            setUsersError("Admin nicht konfiguriert. Auf Vercel NEXT_PUBLIC_ADMIN_EMAIL setzen.");
            return;
          }
          const text = await res.text();
          setUsersError(text || "Nutzer konnten nicht geladen werden.");
          setUsers([]);
          return;
        }
        const json = await res.json();
        setUsers(json.users ?? []);
      } catch (err) {
        setUsers([]);
        setUsersError(err instanceof Error ? err.message : "Fehler beim Laden.");
      } finally {
        setUsersLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleResendConfirm = async (email: string) => {
    setResendEmail(email);
    setResendLink(null);
    try {
      const res = await fetch("/api/admin/resend-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok) {
        showError("Link konnte nicht erstellt werden", json.error ?? res.statusText);
        return;
      }
      setResendLink(json.link ?? null);
      if (json.link) {
        showSuccess("Link erstellt. Du kannst ihn kopieren und an die Person senden.");
      } else {
        showError("Kein Link zurückgegeben.");
      }
    } catch (err) {
      showError("Fehler", err);
    } finally {
      setResendEmail(null);
    }
  };

  const copyLink = () => {
    if (resendLink) {
      navigator.clipboard.writeText(resendLink);
      showSuccess("Link in Zwischenablage kopiert.");
    }
  };

  if (usersLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mx-auto max-w-7xl px-4 py-8 md:px-8 lg:px-12">
      <div className="flex items-center gap-2 mb-6">
        <Shield className="size-6 text-accent" />
        <h1 className="text-2xl font-semibold">Admin</h1>
      </div>
      <p className="text-muted-foreground mb-8">
        Usermanagement: alle Nutzer mit Lohnabrechnungen, Mitarbeitenden und Verknüpfungen.
      </p>

      <section className="mb-8">
        <h2 className="text-lg font-medium text-foreground mb-4">Usermanagement</h2>
        <Card>
          <CardContent className="pt-6">
            {usersError ? (
              <p className="text-sm text-amber-600 dark:text-amber-400">{usersError}</p>
            ) : users.length === 0 ? (
              <p className="text-muted-foreground text-sm">Keine Nutzer geladen.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm" aria-label="Usermanagement: alle Nutzer mit Lohnabrechnungen, Mitarbeitenden und Verknüpfungen">
                  <caption className="sr-only">Usermanagement: E-Mail, Registrierung, Bestätigung, Lohnabrechnungen, Mitarbeitende, Verknüpfungen, Aktionen</caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="pb-2 pr-4 font-medium">E-Mail</th>
                      <th scope="col" className="pb-2 pr-4 font-medium">Registriert</th>
                      <th scope="col" className="pb-2 pr-4 font-medium">Bestätigt</th>
                      <th scope="col" className="pb-2 pr-4 font-medium">Lohnabrechnungen</th>
                      <th scope="col" className="pb-2 pr-4 font-medium">Mitarbeitende</th>
                      <th scope="col" className="pb-2 pr-4 font-medium">Mit wem verknüpft</th>
                      <th scope="col" className="pb-2 font-medium">Aktion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-b last:border-0">
                        <td className="py-2 pr-4">{u.email ?? "—"}</td>
                        <td className="py-2 pr-4 text-muted-foreground">
                          {u.created_at
                            ? new Date(u.created_at).toLocaleDateString("de-CH", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              })
                            : "—"}
                        </td>
                        <td className="py-2 pr-4 text-muted-foreground">
                          {u.email_confirmed_at ? "Ja" : "Nein"}
                        </td>
                        <td className="py-2 pr-4">{u.payroll_count}</td>
                        <td className="py-2 pr-4">{u.employees_count}</td>
                        <td className="py-2 pr-4 text-muted-foreground max-w-[320px] truncate" title={u.linked_with}>
                          {u.linked_with}
                        </td>
                        <td className="py-2">
                          {u.email && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="gap-1"
                              disabled={resendEmail === u.email}
                              onClick={() => handleResendConfirm(u.email!)}
                            >
                              <Mail className="size-4" />
                              {resendEmail === u.email
                                ? "Erstellen…"
                                : !u.email_confirmed_at
                                  ? "Bestätigungsmail erneut senden"
                                  : "Anmeldelink erstellen"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {resendLink && (
              <div className="mt-6 rounded-lg border bg-muted/50 p-3 space-y-2">
                <p className="text-sm text-muted-foreground">
                  Magic-Link (an die Person senden oder selbst öffnen):
                </p>
                <p className="text-sm font-mono break-all">{resendLink}</p>
                <Button type="button" variant="outline" size="sm" onClick={copyLink}>
                  Link kopieren
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <p className="mt-6">
        <Link href="/" className="text-sm text-muted-foreground underline hover:no-underline">
          ← Zurück zur Übersicht
        </Link>
      </p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useAdminUsers } from "@/lib/hooks/use-admin-users";
import { Shield, Mail } from "lucide-react";

export default function AdminPage() {
  const { users, usersLoading, usersError, resendEmail, resendLink, handleResendConfirm, copyLink } =
    useAdminUsers();

  if (usersLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 md:px-8 lg:px-12">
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
              <>
                {/* Mobile: Karten-Liste */}
                <div className="md:hidden space-y-4" aria-label="Usermanagement: Nutzer als Liste">
                  {users.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-lg border border-border bg-card p-4 space-y-3"
                    >
                      <p className="font-medium break-all">{u.email ?? "—"}</p>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                        <dt className="text-muted-foreground">Registriert</dt>
                        <dd className="text-right">
                          {u.created_at
                            ? new Date(u.created_at).toLocaleDateString("de-CH", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              })
                            : "—"}
                        </dd>
                        <dt className="text-muted-foreground">Bestätigt</dt>
                        <dd className="text-right">{u.email_confirmed_at ? "Ja" : "Nein"}</dd>
                        <dt className="text-muted-foreground">Lohnabrechnungen</dt>
                        <dd className="text-right">{u.payroll_count}</dd>
                        <dt className="text-muted-foreground">Mitarbeitende</dt>
                        <dd className="text-right">{u.employees_count}</dd>
                        <dt className="text-muted-foreground col-span-2">Verknüpft mit</dt>
                        <dd className="col-span-2 text-right break-words text-muted-foreground" title={u.linked_with}>
                          {u.linked_with}
                        </dd>
                      </dl>
                      {u.email && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full gap-1"
                          disabled={resendEmail === u.email}
                          onClick={() => handleResendConfirm(u.email!)}
                        >
                          <Mail className="size-4 shrink-0" />
                          {resendEmail === u.email
                            ? "Erstellen…"
                            : !u.email_confirmed_at
                              ? "Bestätigungsmail erneut senden"
                              : "Anmeldelink erstellen"}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Desktop: Tabelle */}
                <div className="hidden md:block overflow-x-auto">
                  <table
                    className="w-full text-sm min-w-[640px]"
                    aria-label="Usermanagement: alle Nutzer mit Lohnabrechnungen, Mitarbeitenden und Verknüpfungen"
                  >
                    <caption className="sr-only">
                      Usermanagement: E-Mail, Registrierung, Bestätigung, Lohnabrechnungen, Mitarbeitende, Verknüpfungen, Aktionen
                    </caption>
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
              </>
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

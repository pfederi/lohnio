"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { showError } from "@/lib/utils/toast";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        showError("Anmeldung fehlgeschlagen", error);
        return;
      }
      // Vollständige Navigation, damit Cookies/Session beim nächsten Request mitgeschickt werden (wichtig für Vercel/Production)
      window.location.href = redirect;
      return;
    } catch (err) {
      showError("Fehler bei der Anmeldung", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-accent/10 via-accent/5 to-background">
      <div className="container mx-auto max-w-7xl">
        {/* Mobile: Beschreibung oben */}
        <div className="lg:hidden px-4 pt-8 pb-6">
          <div className="max-w-sm mx-auto space-y-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-1">Lohnio</h1>
              <p className="text-sm text-muted-foreground">
                Einfache Lohnabrechnung für Haushaltshilfen und Betreuungspersonen
              </p>
            </div>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="flex gap-2">
                <div className="shrink-0 mt-1">
                  <div className="size-1.5 rounded-full bg-accent" />
                </div>
                <p>
                  <strong className="text-foreground">Lohnabrechnungen erstellen</strong> – AHV, ALV, Ferien, 13. Monatslohn
                </p>
              </div>
              <div className="flex gap-2">
                <div className="shrink-0 mt-1">
                  <div className="size-1.5 rounded-full bg-accent" />
                </div>
                <p>
                  <strong className="text-foreground">Stunden erfassen</strong> – Mitarbeiter tragen Stunden selbst ein
                </p>
              </div>
              <div className="flex gap-2">
                <div className="shrink-0 mt-1">
                  <div className="size-1.5 rounded-full bg-accent" />
                </div>
                <p>
                  <strong className="text-foreground">Jahresübersicht & Lohnausweis</strong> – Offizielles ESTV-Formular
                </p>
              </div>
              <div className="flex gap-2">
                <div className="shrink-0 mt-1">
                  <div className="size-1.5 rounded-full bg-accent" />
                </div>
                <p>
                  <strong className="text-foreground">Konto teilen</strong> – Gemeinsamer Zugriff für Partner/in
                </p>
              </div>
            </div>
            <div className="pt-2">
              <div className="rounded-lg border border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/30 p-3">
                <p className="text-xs text-orange-800 dark:text-orange-200 leading-relaxed">
                  <strong className="text-orange-900 dark:text-orange-100">Hinweis:</strong> Dies ist ein privates Projekt in Entwicklung. Beta-Tester sind herzlich willkommen – Nutzung ohne Gewähr.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-h-screen items-start gap-2">
          {/* Desktop: Beschreibung links (2/3) */}
          <div className="hidden lg:flex lg:w-2/3 items-start justify-center p-4 lg:p-8 lg:pt-24">
            <div className="w-full max-w-lg space-y-6">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Lohnio</h1>
            <p className="text-lg text-muted-foreground">
              Einfache Lohnabrechnung für Haushaltshilfen und Betreuungspersonen
            </p>
          </div>
          <div className="space-y-4 text-muted-foreground">
            <div className="flex gap-3">
              <div className="shrink-0 mt-1">
                <div className="size-2 rounded-full bg-accent" />
              </div>
              <p>
                <strong className="text-foreground">Lohnabrechnungen erstellen</strong> – AHV, ALV, Ferien, 13. Monatslohn – alles automatisch berechnet
              </p>
            </div>
            <div className="flex gap-3">
              <div className="shrink-0 mt-1">
                <div className="size-2 rounded-full bg-accent" />
              </div>
              <p>
                <strong className="text-foreground">Stunden erfassen</strong> – Mitarbeiter tragen ihre Stunden selbst ein, ohne Anmeldung
              </p>
            </div>
            <div className="flex gap-3">
              <div className="shrink-0 mt-1">
                <div className="size-2 rounded-full bg-accent" />
              </div>
              <p>
                <strong className="text-foreground">Jahresübersicht & Lohnausweis</strong> – Alle Abrechnungen auf einen Blick, offizielles ESTV-Formular befüllen
              </p>
            </div>
            <div className="flex gap-3">
              <div className="shrink-0 mt-1">
                <div className="size-2 rounded-full bg-accent" />
              </div>
              <p>
                <strong className="text-foreground">Konto teilen</strong> – Lade eine weitere Person ein (z. B. Partner/in) für gemeinsamen Zugriff
              </p>
            </div>
          </div>
          <div className="pt-4">
            <div className="rounded-lg border border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/30 p-4">
              <p className="text-sm text-orange-800 dark:text-orange-200 leading-relaxed">
                <strong className="text-orange-900 dark:text-orange-100">Hinweis:</strong> Dies ist ein privates Projekt in Entwicklung. Beta-Tester sind herzlich willkommen – Nutzung ohne Gewähr.
              </p>
            </div>
          </div>
        </div>
      </div>

          {/* Rechte Seite: Login-Formular (1/3) */}
          <div className="flex-1 lg:w-1/3 flex items-start justify-center p-4 lg:p-8 lg:pt-24">
            <div className="w-full max-w-sm">
              <Card className="border-0 shadow-none lg:border lg:shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">Anmelden</CardTitle>
            <p className="text-sm text-muted-foreground">
              Melde dich mit deinem Konto an.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="email">E-Mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@beispiel.ch"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="password">Passwort</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="mt-1"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Wird angemeldet…" : "Anmelden"}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Noch kein Konto?{" "}
              <Link href="/auth/signup" className="underline hover:no-underline">
                Registrieren
              </Link>
            </p>
              </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
          <LoadingSpinner fullScreen={false} />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

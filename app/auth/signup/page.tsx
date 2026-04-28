"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { showError, showSuccess } from "@/lib/utils/toast";
import { isValidPassword, PASSWORD_HINT } from "@/lib/utils/password";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

function SignupForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "";
  const isInvite = redirect.startsWith("/invite");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPassword(password)) {
      showError("Passwort ungültig", PASSWORD_HINT);
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        showError("Registrierung fehlgeschlagen", error.message);
        return;
      }
      setSignupSuccess(true);
    } catch (err) {
      showError("Fehler bei der Registrierung", err);
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    if (redirect && redirect.startsWith("/")) {
      window.location.href = redirect;
    } else {
      window.location.href = "/auth/login";
    }
  };

  if (signupSuccess) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="text-xl">Registrierung gestartet</CardTitle>
            <p className="text-sm text-muted-foreground">
              Es wurde eine E-Mail an <strong>{email}</strong> gesendet. Bitte prüfe dein Postfach (und ggf. den Spam-Ordner) und klicke auf den Link in der E-Mail, um dein Konto zu bestätigen.
            </p>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Nach der Bestätigung kannst du dich anmelden und erhältst Zugriff auf das Konto.
            </p>
            <Button onClick={handleContinue} className="w-full">
              {isInvite ? "Weiter zum Einladungslink" : "Zur Anmeldung"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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
              <a
                href="https://github.com/pfederi/lohnio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.745 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/></svg>
                Open Source auf GitHub
              </a>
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
            <a
              href="https://github.com/pfederi/lohnio"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.745 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/></svg>
              Open Source auf GitHub
            </a>
          </div>
        </div>
      </div>

          {/* Rechte Seite: Registrierungs-Formular (1/3) */}
          <div className="flex-1 lg:w-1/3 flex items-start justify-center p-4 lg:p-8 lg:pt-24">
            <div className="w-full max-w-sm">
              <Card className="border-0 shadow-none lg:border lg:shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">Registrieren</CardTitle>
            <p className="text-sm text-muted-foreground">
              {isInvite
                ? "Du wurdest eingeladen. Erstelle ein Konto – danach erhältst du Zugriff auf das geteilte Konto."
                : "Erstelle ein neues Konto für Lohnio."}
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignup} className="space-y-4">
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
                  minLength={8}
                  autoComplete="new-password"
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {PASSWORD_HINT}
                </p>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Wird erstellt…" : "Konto erstellen"}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Bereits ein Konto?{" "}
              <Link
                href={redirect ? `/auth/login?redirect=${encodeURIComponent(redirect)}` : "/auth/login"}
                className="underline hover:no-underline"
              >
                Anmelden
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

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
          <LoadingSpinner fullScreen={false} />
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}

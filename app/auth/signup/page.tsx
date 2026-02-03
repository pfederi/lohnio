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
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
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
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
      <Card className="w-full max-w-sm">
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

"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { showError, showSuccess } from "@/lib/utils/toast";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

function InviteAccept() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"pending" | "ok" | "error">("pending");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      return;
    }
    const run = async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("accept_invite", { invite_token: token });
      if (error) {
        console.error(error);
        showError("Einladung konnte nicht angenommen werden", error);
        setStatus("error");
        return;
      }
      if (data === true) {
        showSuccess("Einladung angenommen. Du hast jetzt Zugriff auf das Konto.");
        setStatus("ok");
        setTimeout(() => {
          window.location.href = "/";
        }, 1500);
      } else {
        showError("Einladung ungültig oder bereits verwendet.");
        setStatus("error");
      }
    };
    run();
  }, [token]);

  if (status === "pending" && token) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardContent className="pt-6">
            <p className="text-muted-foreground">Einladung wird angenommen…</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === "ok") {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardContent className="pt-6">
            <p className="text-foreground">Einladung angenommen. Du wirst weitergeleitet…</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Einladung ungültig</CardTitle>
          <p className="text-sm text-muted-foreground">
            Der Link ist abgelaufen, wurde bereits verwendet oder ist fehlerhaft.
          </p>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/">Zur Übersicht</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function InvitePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
          <LoadingSpinner fullScreen={false} />
        </div>
      }
    >
      <InviteAccept />
    </Suspense>
  );
}

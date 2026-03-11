"use client";

import { useEffect, useState } from "react";
import { showSuccess, showError } from "@/lib/utils/toast";

export type AdminUser = {
  id: string;
  email?: string;
  created_at: string;
  email_confirmed_at?: string;
  payroll_count: number;
  employees_count: number;
  linked_with: string;
};

export function useAdminUsers() {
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
            setUsersError("Kein Zugriff. Deine E-Mail muss in NEXT_PUBLIC_ADMIN_EMAIL hinterlegt sein.");
            return;
          }
          if (res.status === 503) {
            setUsersError("Admin nicht konfiguriert. NEXT_PUBLIC_ADMIN_EMAIL in den Umgebungsvariablen setzen.");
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

  return {
    users,
    usersLoading,
    usersError,
    resendEmail,
    resendLink,
    handleResendConfirm,
    copyLink,
  };
}

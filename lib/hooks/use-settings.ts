"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getAccountId } from "@/lib/supabase/payroll-db";
import { showError, showSuccess } from "@/lib/utils/toast";
import { isValidPassword, PASSWORD_HINT } from "@/lib/utils/password";
import { generateInviteToken } from "@/lib/utils/invite-token";

export type Member = { user_id: string; email: string | null; is_owner: boolean };

export const PASSWORD_HINT_EXPORT = PASSWORD_HINT;

export function useSettings() {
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
      const token = generateInviteToken();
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

  return {
    userEmail,
    email,
    setEmail,
    inviteLink,
    loading,
    isOwner,
    members,
    membersLoading,
    removingId,
    newEmail,
    setNewEmail,
    emailUpdating,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    passwordUpdating,
    handleUpdateEmail,
    handleUpdatePassword,
    handleCreateInvite,
    handleRemoveMember,
    copyLink,
    isValidPassword,
  };
}

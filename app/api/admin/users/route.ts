import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL;

export async function GET() {
  if (!ADMIN_EMAIL) {
    return NextResponse.json({ error: "Admin not configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const admin = createAdminClient();

    const { data: authData, error: authError } = await admin.auth.admin.listUsers({ perPage: 500 });
    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 500 });
    }
    const authUsers = authData?.users ?? [];
    const emailById = new Map<string, string>();
    authUsers.forEach((u) => {
      if (u.email) emailById.set(u.id, u.email);
    });

    const { data: membersRows } = await admin.from("account_members").select("account_id, user_id");
    const memberToAccount = new Map<string, string>();
    (membersRows ?? []).forEach((r: { account_id: string; user_id: string }) => {
      memberToAccount.set(r.user_id, r.account_id);
    });

    const { data: payrollRows } = await admin.from("payroll_entries").select("user_id");
    const payrollCountByAccount = new Map<string, number>();
    (payrollRows ?? []).forEach((r: { user_id: string }) => {
      payrollCountByAccount.set(r.user_id, (payrollCountByAccount.get(r.user_id) ?? 0) + 1);
    });

    const { data: employeeRows } = await admin.from("employees").select("user_id");
    const employeesCountByAccount = new Map<string, number>();
    (employeeRows ?? []).forEach((r: { user_id: string }) => {
      employeesCountByAccount.set(r.user_id, (employeesCountByAccount.get(r.user_id) ?? 0) + 1);
    });

    const accountIdToMemberIds = new Map<string, string[]>();
    (membersRows ?? []).forEach((r: { account_id: string; user_id: string }) => {
      const list = accountIdToMemberIds.get(r.account_id) ?? [];
      list.push(r.user_id);
      accountIdToMemberIds.set(r.account_id, list);
    });

    const users = authUsers.map((u) => {
      const accountId = memberToAccount.get(u.id) ?? u.id;
      const isMember = accountId !== u.id;
      const ownerEmail = isMember ? emailById.get(accountId) : undefined;
      const memberIds = accountIdToMemberIds.get(accountId) ?? [];
      const myEmail = u.email ?? "";
      const memberEmails = memberIds
        .map((id) => emailById.get(id))
        .filter((e): e is string => Boolean(e) && e !== myEmail);
      let linked_with = "";
      if (isMember && ownerEmail) {
        linked_with = "Mitglied von: " + ownerEmail;
      }
      if (memberEmails.length > 0) {
        linked_with = linked_with ? linked_with + "; Geteilt mit: " + memberEmails.join(", ") : "Geteilt mit: " + memberEmails.join(", ");
      }
      if (!linked_with) linked_with = "—";

      return {
        id: u.id,
        email: u.email ?? undefined,
        created_at: u.created_at,
        email_confirmed_at: u.email_confirmed_at ?? undefined,
        payroll_count: payrollCountByAccount.get(accountId) ?? 0,
        employees_count: employeesCountByAccount.get(accountId) ?? 0,
        linked_with,
      };
    });

    return NextResponse.json({ users });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}

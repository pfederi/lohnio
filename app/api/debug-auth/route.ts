import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAccountId } from "@/lib/supabase/payroll-db";

/** Debug: Zeigt user_id, accountId und ob Daten gefunden werden. GET /api/debug-auth */
export async function GET() {
  const supabase = await createClient();
  const admin = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const accountId = await getAccountId(supabase);

  let employerCount = 0;
  let employeesCount = 0;
  let payrollCount = 0;
  if (accountId) {
    const [e, emp, p] = await Promise.all([
      supabase.from("employer").select("id").eq("user_id", accountId),
      supabase.from("employees").select("id").eq("user_id", accountId),
      supabase.from("payroll_entries").select("id").eq("user_id", accountId),
    ]);
    employerCount = e.data?.length ?? 0;
    employeesCount = emp.data?.length ?? 0;
    payrollCount = p.data?.length ?? 0;
  }

  // Mit Admin (ohne RLS): Welche user_ids sind in der DB?
  const [allEmployer, allEmp, allPayroll] = await Promise.all([
    admin.from("employer").select("id, user_id"),
    admin.from("employees").select("id, user_id"),
    admin.from("payroll_entries").select("id, user_id").limit(5),
  ]);

  return NextResponse.json({
    loggedIn: !!user,
    userEmail: user?.email ?? null,
    userId: user?.id ?? null,
    accountId,
    match: user?.id === accountId ? "ja" : "nein",
    employerCount,
    employeesCount,
    payrollCount,
    dbCheck: {
      employerRows: allEmployer.data ?? [],
      employeesRows: allEmp.data ?? [],
      payrollSample: allPayroll.data ?? [],
      totalPayroll: (allPayroll.data?.length ?? 0) < 5 ? (allPayroll.data?.length ?? 0) : "5+",
    },
  });
}

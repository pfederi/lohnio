import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAccountId } from "@/lib/supabase/payroll-db";
import { getHourSubmissionsForAccount } from "@/lib/supabase/hours-submit-db";

/** Geschützt: Stundeneingaben des Kontos abrufen (für Arbeitgeber-Ansicht). */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });
  }

  let accountId = await getAccountId(supabase);
  if (accountId) accountId = accountId.trim();
  if (!accountId) {
    return NextResponse.json({ error: "Kein Konto" }, { status: 403 });
  }

  try {
    const admin = createAdminClient();
    const rows = await getHourSubmissionsForAccount(admin, accountId);
    const withNames = rows.map((r) => ({
      id: r.id,
      employeeId: r.employeeId,
      employeeFirstName: r.employeeFirstName,
      employeeLastName: r.employeeLastName,
      period: { month: r.periodMonth, year: r.periodYear },
      totalHours: r.totalHours,
      totalWeekendHours: r.totalWeekendHours,
      submissionCount: r.submissionCount,
      lastSubmittedAt: r.lastSubmittedAt,
      entries: r.entries,
    }));
    return NextResponse.json({ submissions: withNames, withNames });
  } catch (e) {
    console.error("hour-submissions GET error:", e);
    return NextResponse.json({ error: "Fehler beim Laden" }, { status: 500 });
  }
}

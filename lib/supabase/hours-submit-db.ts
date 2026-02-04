import type { SupabaseClient } from "@supabase/supabase-js";

/** Gibt Mitarbeiter-Name zurück, wenn Token gültig (ohne Auth, für öffentliche Stundeneingabe). */
export async function getEmployeeByHoursToken(
  supabase: SupabaseClient,
  token: string
): Promise<{ id: string; firstName: string; lastName: string; userId: string } | null> {
  if (!token?.trim()) return null;
  const { data, error } = await supabase
    .from("employees")
    .select("id, first_name, last_name, user_id")
    .eq("hours_submit_token", token.trim())
    .maybeSingle();
  if (error || !data) return null;
  const row = data as { id: string; first_name: string; last_name: string; user_id: string };
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    userId: row.user_id,
  };
}

/** Gibt Arbeitgeber-Namen für eine user_id zurück (für Anzeige auf der Stundeneingabe-Seite). */
export async function getEmployerNameByUserId(
  supabase: SupabaseClient,
  userId: string
): Promise<string | null> {
  if (!userId) return null;
  const { data, error } = await supabase
    .from("employer")
    .select("first_name, last_name")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as { first_name: string; last_name: string };
  return [row.first_name, row.last_name].filter(Boolean).join(" ").trim() || null;
}

/** Speichert eine Stundeneingabe (ohne Auth). */
export async function insertHourSubmission(
  supabase: SupabaseClient,
  payload: {
    employeeId: string;
    periodMonth: number;
    periodYear: number;
    hours: number;
    weekendHours?: number;
  }
): Promise<{ id: string } | null> {
  const { data, error } = await supabase
    .from("hour_submissions")
    .insert({
      employee_id: payload.employeeId,
      period_month: payload.periodMonth,
      period_year: payload.periodYear,
      hours: payload.hours,
      weekend_hours: payload.weekendHours ?? null,
      submitted_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) {
    console.error("insertHourSubmission error:", error);
    return null;
  }
  return data ? { id: (data as { id: string }).id } : null;
}

/** Einzelne Stundeneingabe (für Auflistung in Arbeitgeber-Übersicht). */
export type HourSubmissionEntry = {
  submittedAt: string;
  hours: number;
  weekendHours: number;
};

/** Pro (Mitarbeiter, Monat, Jahr) kumulierte Summen für Arbeitgeber inkl. Einzeleinträge. */
export type HourSubmissionForEmployer = {
  id: string;
  employeeId: string;
  employeeFirstName: string;
  employeeLastName: string;
  periodMonth: number;
  periodYear: number;
  totalHours: number;
  totalWeekendHours: number;
  submissionCount: number;
  lastSubmittedAt: string;
  /** Einzelne Meldungen (älteste zuerst). */
  entries: HourSubmissionEntry[];
};

/** Liest alle Stundeneingaben für ein Konto, pro (Mitarbeiter, Monat, Jahr) kumuliert. */
export async function getHourSubmissionsForAccount(
  supabase: SupabaseClient,
  accountId: string
): Promise<HourSubmissionForEmployer[]> {
  const { data: employees, error: empError } = await supabase
    .from("employees")
    .select("id, first_name, last_name")
    .eq("user_id", accountId);
  if (empError || !employees?.length) return [];
  const ids = (employees as { id: string }[]).map((e) => e.id);
  const empMap = new Map(
    (employees as { id: string; first_name: string; last_name: string }[]).map((e) => [
      e.id,
      { firstName: e.first_name, lastName: e.last_name },
    ])
  );

  const { data: rows, error } = await supabase
    .from("hour_submissions")
    .select("employee_id, period_month, period_year, hours, weekend_hours, submitted_at")
    .in("employee_id", ids)
    .order("submitted_at", { ascending: false });
  if (error) {
    console.error("getHourSubmissionsForAccount error:", error);
    return [];
  }
  if (!rows?.length) return [];

  type Row = {
    employee_id: string;
    period_month: number;
    period_year: number;
    hours: number;
    weekend_hours: number | null;
    submitted_at: string;
  };
  const key = (r: Row) => `${r.employee_id}-${r.period_year}-${r.period_month}`;
  type Agg = {
    totalHours: number;
    totalWeekendHours: number;
    count: number;
    lastAt: string;
    entries: { submittedAt: string; hours: number; weekendHours: number }[];
  };
  const agg = new Map<string, Agg>();
  for (const r of rows as Row[]) {
    const k = key(r);
    const wh = r.weekend_hours ?? 0;
    const entry = { submittedAt: r.submitted_at, hours: r.hours, weekendHours: wh };
    const cur = agg.get(k);
    if (!cur) {
      agg.set(k, {
        totalHours: r.hours,
        totalWeekendHours: wh,
        count: 1,
        lastAt: r.submitted_at,
        entries: [entry],
      });
    } else {
      cur.totalHours += r.hours;
      cur.totalWeekendHours += wh;
      cur.count += 1;
      if (r.submitted_at > cur.lastAt) cur.lastAt = r.submitted_at;
      cur.entries.push(entry);
    }
  }

  return Array.from(agg.entries()).map(([k, v]) => {
    const parts = k.split("-");
    const periodMonth = parts[parts.length - 1];
    const periodYear = parts[parts.length - 2];
    const employeeId = parts.slice(0, -2).join("-");
    const names = empMap.get(employeeId) ?? { firstName: "", lastName: "" };
    const entriesSorted = [...v.entries].sort(
      (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
    );
    return {
      id: k,
      employeeId,
      employeeFirstName: names.firstName,
      employeeLastName: names.lastName,
      periodMonth: parseInt(periodMonth, 10),
      periodYear: parseInt(periodYear, 10),
      totalHours: v.totalHours,
      totalWeekendHours: v.totalWeekendHours,
      submissionCount: v.count,
      lastSubmittedAt: v.lastAt,
      entries: entriesSorted,
    };
  });
}

/** Pro (Monat, Jahr) kumulierte Summen für einen Mitarbeiter (Stundeneingabe-Seite). */
export type PeriodSummary = {
  month: number;
  year: number;
  totalHours: number;
  totalWeekendHours: number;
  submissionCount: number;
};

export async function getPeriodSummariesForEmployee(
  supabase: SupabaseClient,
  employeeId: string
): Promise<PeriodSummary[]> {
  const { data: rows, error } = await supabase
    .from("hour_submissions")
    .select("period_month, period_year, hours, weekend_hours")
    .eq("employee_id", employeeId);
  if (error) {
    console.error("getPeriodSummariesForEmployee error:", error);
    return [];
  }
  if (!rows?.length) return [];

  type Row = { period_month: number; period_year: number; hours: number; weekend_hours: number | null };
  const key = (r: Row) => `${r.period_year}-${r.period_month}`;
  const agg = new Map<string, { totalHours: number; totalWeekendHours: number; count: number }>();
  for (const r of rows as Row[]) {
    const k = key(r);
    const cur = agg.get(k);
    const wh = r.weekend_hours ?? 0;
    if (!cur) {
      agg.set(k, { totalHours: r.hours, totalWeekendHours: wh, count: 1 });
    } else {
      cur.totalHours += r.hours;
      cur.totalWeekendHours += wh;
      cur.count += 1;
    }
  }

  return Array.from(agg.entries())
    .map(([k, v]) => {
      const [y, m] = k.split("-").map(Number);
      return { month: m, year: y, totalHours: v.totalHours, totalWeekendHours: v.totalWeekendHours, submissionCount: v.count };
    })
    .sort((a, b) => (a.year !== b.year ? b.year - a.year : b.month - a.month));
}

/** Einzelne Stundeneingabe für Auflistung (Mitarbeiter). */
export type HourSubmissionItem = {
  id: string;
  periodMonth: number;
  periodYear: number;
  hours: number;
  weekendHours: number;
  submittedAt: string;
};

/** Liest alle Einzelmeldungen eines Mitarbeiters (neueste zuerst). */
export async function getSubmissionsForEmployee(
  supabase: SupabaseClient,
  employeeId: string
): Promise<HourSubmissionItem[]> {
  const { data: rows, error } = await supabase
    .from("hour_submissions")
    .select("id, period_month, period_year, hours, weekend_hours, submitted_at")
    .eq("employee_id", employeeId)
    .order("submitted_at", { ascending: false });
  if (error) {
    console.error("getSubmissionsForEmployee error:", error);
    return [];
  }
  if (!rows?.length) return [];
  return (rows as {
    id: string;
    period_month: number;
    period_year: number;
    hours: number;
    weekend_hours: number | null;
    submitted_at: string;
  }[]).map((r) => ({
    id: r.id,
    periodMonth: r.period_month,
    periodYear: r.period_year,
    hours: r.hours,
    weekendHours: r.weekend_hours ?? 0,
    submittedAt: r.submitted_at,
  }));
}

/** Löscht eine Stundeneingabe, nur wenn sie dem Mitarbeiter gehört. */
export async function deleteHourSubmission(
  supabase: SupabaseClient,
  submissionId: string,
  employeeId: string
): Promise<boolean> {
  const { error } = await supabase
    .from("hour_submissions")
    .delete()
    .eq("id", submissionId)
    .eq("employee_id", employeeId);
  if (error) {
    console.error("deleteHourSubmission error:", error);
    return false;
  }
  return true;
}

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getEmployeeByHoursToken,
  getEmployerNameByUserId,
  getPeriodSummariesForEmployee,
  getSubmissionsForEmployee,
  insertHourSubmission,
  deleteHourSubmission,
} from "@/lib/supabase/hours-submit-db";

/** Öffentlich: Name, Arbeitgeber, Summen pro Monat und Einzelmeldungen für Token. */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token?.trim()) {
    return NextResponse.json({ error: "Token fehlt" }, { status: 400 });
  }
  try {
    const admin = createAdminClient();
    const employee = await getEmployeeByHoursToken(admin, token);
    if (!employee) {
      return NextResponse.json({ error: "Ungültiger Link" }, { status: 404 });
    }
    const [employerName, periodSummaries, submissions] = await Promise.all([
      getEmployerNameByUserId(admin, employee.userId),
      getPeriodSummariesForEmployee(admin, employee.id),
      getSubmissionsForEmployee(admin, employee.id),
    ]);
    return NextResponse.json({
      name: `${employee.firstName} ${employee.lastName}`,
      employer: employerName ?? undefined,
      periodSummaries,
      submissions,
    });
  } catch (e) {
    console.error("hours-submit GET error:", e);
    return NextResponse.json({ error: "Fehler" }, { status: 500 });
  }
}

/** Öffentlich: Stundeneingabe absenden (ohne Login). */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token.trim() : "";
    const month = typeof body.month === "number" ? body.month : parseInt(String(body.month), 10);
    const year = typeof body.year === "number" ? body.year : parseInt(String(body.year), 10);
    const hours = typeof body.hours === "number" ? body.hours : parseFloat(String(body.hours));
    const weekendHours =
      body.weekendHours != null
        ? typeof body.weekendHours === "number"
          ? body.weekendHours
          : parseFloat(String(body.weekendHours))
        : undefined;

    if (!token) {
      return NextResponse.json({ error: "Token fehlt" }, { status: 400 });
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return NextResponse.json({ error: "Ungültiger Monat" }, { status: 400 });
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ error: "Ungültiges Jahr" }, { status: 400 });
    }
    if (typeof hours !== "number" || !Number.isFinite(hours) || hours <= 0) {
      return NextResponse.json({ error: "Bitte gültige Stunden eingeben" }, { status: 400 });
    }

    const admin = createAdminClient();
    const employee = await getEmployeeByHoursToken(admin, token);
    if (!employee) {
      return NextResponse.json({ error: "Ungültiger Link" }, { status: 404 });
    }

    const result = await insertHourSubmission(admin, {
      employeeId: employee.id,
      periodMonth: month,
      periodYear: year,
      hours,
      weekendHours:
        weekendHours != null && Number.isFinite(weekendHours) && weekendHours >= 0
          ? weekendHours
          : undefined,
    });

    if (!result) {
      return NextResponse.json({ error: "Speichern fehlgeschlagen" }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("hours-submit POST error:", e);
    return NextResponse.json({ error: "Fehler" }, { status: 500 });
  }
}

/** Öffentlich: Einzelmeldung löschen (nur eigene, per Token). */
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body.token === "string" ? body.token.trim() : "";
    const submissionId = typeof body.submissionId === "string" ? body.submissionId.trim() : "";
    if (!token) {
      return NextResponse.json({ error: "Token fehlt" }, { status: 400 });
    }
    if (!submissionId) {
      return NextResponse.json({ error: "Meldung fehlt" }, { status: 400 });
    }
    const admin = createAdminClient();
    const employee = await getEmployeeByHoursToken(admin, token);
    if (!employee) {
      return NextResponse.json({ error: "Ungültiger Link" }, { status: 404 });
    }
    const ok = await deleteHourSubmission(admin, submissionId, employee.id);
    if (!ok) {
      return NextResponse.json({ error: "Löschen fehlgeschlagen" }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("hours-submit DELETE error:", e);
    return NextResponse.json({ error: "Fehler" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAccountId } from "@/lib/supabase/payroll-db";

function generateToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Geschützt: Link für Stundeneingabe erstellen (Token setzen, Link zurückgeben). */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });
  }

  const accountId = await getAccountId(supabase);
  if (!accountId) {
    return NextResponse.json({ error: "Kein Konto" }, { status: 403 });
  }

  let body: { employeeId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage" }, { status: 400 });
  }
  const employeeId = typeof body.employeeId === "string" ? body.employeeId.trim() : "";
  if (!employeeId) {
    return NextResponse.json({ error: "employeeId fehlt" }, { status: 400 });
  }

  const token = generateToken();
  const admin = createAdminClient();
  const { error } = await admin
    .from("employees")
    .update({ hours_submit_token: token })
    .eq("id", employeeId)
    .eq("user_id", accountId);

  if (error) {
    console.error("hours-link update error:", error);
    return NextResponse.json({ error: "Link konnte nicht erstellt werden" }, { status: 500 });
  }

  const origin = request.headers.get("origin") || request.nextUrl.origin;
  const link = `${origin}/stunden?token=${encodeURIComponent(token)}`;
  return NextResponse.json({ link });
}

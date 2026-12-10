import type { SupabaseClient } from "@supabase/supabase-js";
import type { Employer, Employee, PayrollEntry, PayrollData, PayrollCustomEntry } from "@/lib/data/schema";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function ensureUUID(id: string): string {
  return UUID_RE.test(id) ? id : crypto.randomUUID();
}

type EmployerRow = {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  street: string;
  zip_code: string;
  city: string;
  country: string | null;
  gender: string;
  iban: string | null;
  bic: string | null;
  bank_name: string | null;
  created_at: string;
  updated_at: string;
};

type EmployeeRow = {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  street: string;
  zip_code: string;
  city: string;
  country: string | null;
  ahv_number: string;
  date_of_birth: string | null;
  hourly_wage: number;
  holiday_allowance_percent: number | null;
  canton: string;
  procedure: string;
  gender: string;
  iban: string | null;
  bic: string | null;
  bank_name: string | null;
  quellensteuer_e0n: boolean | null;
  quellensteuer_e0n_from: string | null;
  quellensteuer_e0n_to: string | null;
  hours_submit_token: string | null;
  created_at: string;
  updated_at: string;
};

type PayrollEntryRow = {
  id: string;
  user_id: string;
  employee_id: string;
  period_month: number;
  period_year: number;
  hours: number;
  weekend_hours: number | null;
  custom_entries: unknown; // JSONB: PayrollCustomEntry[]
  working_wage: number;
  holiday_allowance: number;
  weekend_allowance: number | null;
  thirteenth_month: number | null;
  gross_wage: number;
  ahv_deduction: number;
  alv_deduction: number;
  ktv_deduction: number;
  nbu_deduction: number;
  total_deductions: number;
  net_wage: number;
  withholding_tax_e0n_deduction: number | null;
  paid: boolean;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

function parseCustomEntries(val: unknown): PayrollCustomEntry[] {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .filter((e): e is Record<string, unknown> => e != null && typeof e === "object")
      .map((e) => ({
        id: String(e.id ?? crypto.randomUUID()),
        label: String(e.label ?? ""),
        hours: Number(e.hours) || 0,
        paid: Boolean(e.paid),
      }))
      .filter((e) => e.label.trim() !== "" || e.hours > 0);
  }
  return [];
}

function rowToEmployer(r: EmployerRow): Employer {
  return {
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    street: r.street,
    zipCode: r.zip_code,
    city: r.city,
    country: r.country ?? undefined,
    gender: r.gender as "male" | "female",
    iban: r.iban ?? undefined,
    bic: r.bic ?? undefined,
    bankName: r.bank_name ?? undefined,
  };
}

function rowToEmployee(r: EmployeeRow): Employee {
  return {
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    street: r.street,
    zipCode: r.zip_code,
    city: r.city,
    country: r.country ?? undefined,
    ahvNumber: r.ahv_number,
    dateOfBirth: r.date_of_birth ?? undefined,
    hourlyWage: Number(r.hourly_wage),
    holidayAllowancePercent:
      r.holiday_allowance_percent != null ? Number(r.holiday_allowance_percent) : undefined,
    canton: r.canton,
    procedure: r.procedure as "vereinfacht" | "ordentlich",
    gender: r.gender as "male" | "female",
    iban: r.iban ?? undefined,
    bic: r.bic ?? undefined,
    bankName: r.bank_name ?? undefined,
    quellensteuerE0N: r.quellensteuer_e0n ?? undefined,
    quellensteuerE0NFrom: r.quellensteuer_e0n_from ?? undefined,
    quellensteuerE0NTo: r.quellensteuer_e0n_to ?? undefined,
    hoursSubmitToken: r.hours_submit_token ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function rowToPayrollEntry(r: PayrollEntryRow): PayrollEntry {
  return {
    id: r.id,
    employeeId: r.employee_id,
    period: { month: r.period_month, year: r.period_year },
    hours: Number(r.hours),
    weekendHours: r.weekend_hours != null ? Number(r.weekend_hours) : undefined,
    customEntries: parseCustomEntries(r.custom_entries),
    workingWage: Number(r.working_wage),
    holidayAllowance: Number(r.holiday_allowance),
    weekendAllowance:
      r.weekend_allowance != null ? Number(r.weekend_allowance) : undefined,
    thirteenthMonth:
      r.thirteenth_month != null ? Number(r.thirteenth_month) : undefined,
    grossWage: Number(r.gross_wage),
    ahvDeduction: Number(r.ahv_deduction),
    alvDeduction: Number(r.alv_deduction),
    ktvDeduction: Number(r.ktv_deduction),
    nbuDeduction: Number(r.nbu_deduction),
    totalDeductions: Number(r.total_deductions),
    netWage: Number(r.net_wage),
    withholdingTaxE0NDeduction:
      r.withholding_tax_e0n_deduction != null
        ? Number(r.withholding_tax_e0n_deduction)
        : undefined,
    paid: r.paid,
    paidAt: r.paid_at ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function employerToRow(e: Employer, userId: string): Omit<EmployerRow, "created_at" | "updated_at"> {
  return {
    id: e.id,
    user_id: userId,
    first_name: e.firstName,
    last_name: e.lastName,
    street: e.street,
    zip_code: e.zipCode,
    city: e.city,
    country: e.country ?? null,
    gender: e.gender,
    iban: e.iban ?? null,
    bic: e.bic ?? null,
    bank_name: e.bankName ?? null,
  };
}

/**
 * hours_submit_token wird bewusst nicht geschrieben: Er wird nur über /api/employees/hours-link
 * gesetzt. Sonst könnte ein Speichern mit veralteten Daten einen versendeten Link ungültig machen.
 */
function employeeToRow(
  emp: Employee,
  userId: string
): Omit<EmployeeRow, "created_at" | "updated_at" | "hours_submit_token"> {
  return {
    id: ensureUUID(emp.id),
    user_id: userId,
    first_name: emp.firstName,
    last_name: emp.lastName,
    street: emp.street,
    zip_code: emp.zipCode,
    city: emp.city,
    country: emp.country ?? null,
    ahv_number: emp.ahvNumber,
    date_of_birth: emp.dateOfBirth ?? null,
    hourly_wage: emp.hourlyWage,
    holiday_allowance_percent: emp.holidayAllowancePercent ?? null,
    canton: emp.canton,
    procedure: emp.procedure,
    gender: emp.gender,
    iban: emp.iban ?? null,
    bic: emp.bic ?? null,
    bank_name: emp.bankName ?? null,
    quellensteuer_e0n: emp.quellensteuerE0N ?? null,
    quellensteuer_e0n_from: emp.quellensteuerE0NFrom ?? null,
    quellensteuer_e0n_to: emp.quellensteuerE0NTo ?? null,
  };
}

function payrollEntryToRow(
  entry: PayrollEntry,
  userId: string
): Omit<PayrollEntryRow, "created_at" | "updated_at"> {
  return {
    id: ensureUUID(entry.id),
    user_id: userId,
    employee_id: ensureUUID(entry.employeeId),
    period_month: entry.period.month,
    period_year: entry.period.year,
    hours: entry.hours,
    weekend_hours: entry.weekendHours ?? null,
    custom_entries: entry.customEntries && entry.customEntries.length > 0 ? entry.customEntries : [],
    working_wage: entry.workingWage,
    holiday_allowance: entry.holidayAllowance,
    weekend_allowance: entry.weekendAllowance ?? null,
    thirteenth_month: entry.thirteenthMonth ?? null,
    gross_wage: entry.grossWage,
    ahv_deduction: entry.ahvDeduction,
    alv_deduction: entry.alvDeduction,
    ktv_deduction: entry.ktvDeduction ?? 0,
    nbu_deduction: entry.nbuDeduction ?? 0,
    total_deductions: entry.totalDeductions,
    net_wage: entry.netWage,
    withholding_tax_e0n_deduction: entry.withholdingTaxE0NDeduction ?? null,
    paid: entry.paid,
    paid_at: entry.paidAt ?? null,
  };
}

/** Gibt die Account-ID zurück (eigenes Konto oder Konto, zu dem man eingeladen ist). */
export async function getAccountId(supabase: SupabaseClient): Promise<string | null> {
  const { data, error } = await supabase.rpc("get_my_account_id");
  if (error) {
    console.error("get_my_account_id error:", error);
    return null;
  }
  if (data == null) return null;
  return String(data).trim() || null;
}

export async function fetchPayrollData(
  supabase: SupabaseClient
): Promise<PayrollData | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const accountId = await getAccountId(supabase);
  if (!accountId) return null;

  const [employerRes, employeesRes, entriesRes] = await Promise.all([
    supabase.from("employer").select("*").eq("user_id", accountId),
    supabase.from("employees").select("*").eq("user_id", accountId),
    supabase.from("payroll_entries").select("*").eq("user_id", accountId),
  ]);

  if (employerRes.error || employeesRes.error || entriesRes.error) {
    console.error("Supabase fetch error:", employerRes.error ?? employeesRes.error ?? entriesRes.error);
    return null;
  }

  const employerRow = (employerRes.data as EmployerRow[])[0];
  const employer: Employer = employerRow
    ? rowToEmployer(employerRow)
    : {
        id: "employer-1",
        firstName: "",
        lastName: "",
        street: "",
        zipCode: "",
        city: "",
        country: "Schweiz",
        gender: "male",
      };

  const employees = (employeesRes.data as EmployeeRow[]).map(rowToEmployee);
  const payrollEntries = (entriesRes.data as PayrollEntryRow[]).map(rowToPayrollEntry);

  return {
    employer,
    employees,
    payrollEntries,
  };
}

export async function savePayrollData(
  supabase: SupabaseClient,
  data: PayrollData
): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Nicht angemeldet");

  const accountId = await getAccountId(supabase);
  if (!accountId) throw new Error("Kein Konto zugeordnet");

  const now = new Date().toISOString();

  const employerRow = {
    ...employerToRow(data.employer, accountId),
    updated_at: now,
  };
  const { error: employerError } = await supabase
    .from("employer")
    .upsert(employerRow, { onConflict: "user_id" });
  if (employerError) throw employerError;

  const employeeIds = new Set(data.employees.map((e) => e.id));
  if (data.employees.length > 0) {
    const employeeRows = data.employees.map((e) => ({
      ...employeeToRow(e, accountId),
      updated_at: now,
    }));
    const { error: empError } = await supabase.from("employees").upsert(employeeRows);
    if (empError) throw empError;
  }
  const { data: existingEmployees } = await supabase
    .from("employees")
    .select("id")
    .eq("user_id", accountId);
  const toDeleteEmployees = (existingEmployees || []).filter((r) => !employeeIds.has(r.id)).map((r) => r.id);
  if (toDeleteEmployees.length > 0) {
    const { error: delEmpError } = await supabase.from("employees").delete().in("id", toDeleteEmployees);
    if (delEmpError) throw delEmpError;
  }

  const entryIds = new Set(data.payrollEntries.map((e) => e.id));
  if (data.payrollEntries.length > 0) {
    const entryRows = data.payrollEntries.map((e) => ({
      ...payrollEntryToRow(e, accountId),
      updated_at: now,
    }));
    const { error: entriesError } = await supabase
      .from("payroll_entries")
      .upsert(entryRows);
    if (entriesError) {
      const msg = String(entriesError.message ?? "");
      const isColumnMissing =
        msg.includes("custom_entries") ||
        msg.includes("does not exist") ||
        (entriesError as { code?: string }).code === "42703";
      if (isColumnMissing) {
        throw new Error(
          "Migration fehlt: Führe im Supabase SQL Editor die Migration 20260207000000_payroll_sickness_hours.sql aus (Spalte custom_entries)."
        );
      }
      throw entriesError;
    }
  }
  const { data: existingEntries } = await supabase
    .from("payroll_entries")
    .select("id")
    .eq("user_id", accountId);
  const toDeleteEntries = (existingEntries || []).filter((r) => !entryIds.has(r.id)).map((r) => r.id);
  if (toDeleteEntries.length > 0) {
    const { error: delEntriesError } = await supabase.from("payroll_entries").delete().in("id", toDeleteEntries);
    if (delEntriesError) throw delEntriesError;
  }
}

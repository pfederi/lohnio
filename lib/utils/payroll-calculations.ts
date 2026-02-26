import { DEFAULT_HOLIDAY_ALLOWANCE_PERCENT, PAYROLL_RATES, type PayrollCustomEntry } from "@/lib/data/schema";
import type { Employee, PayrollEntry } from "@/lib/data/schema";

/** Wochenendzuschlag: 50 % auf die Wochenendstunden */
const WEEKEND_ALLOWANCE_RATE = 0.5;

/** Quellensteuer E0N: 5 % vom Bruttolohn */
const WITHHOLDING_TAX_E0N_RATE = 0.05;

/** Gibt den Ferienzuschlag in Prozent für Anzeige zurück (z. B. 8.33). */
export function getHolidayAllowancePercent(employee: Employee): number {
  return employee.holidayAllowancePercent ?? DEFAULT_HOLIDAY_ALLOWANCE_PERCENT;
}

/**
 * Prüft, ob für einen Mitarbeiter im angegebenen Monat/Jahr Quellensteuerabzug E0N gilt.
 * Vergleicht Monat/Jahr (nicht Uhrzeit), damit „Gültig bis 30.09.2024“ den ganzen September umfasst.
 */
export function isEmployeeE0NInPeriod(
  employee: Employee,
  year: number,
  month: number
): boolean {
  if (!employee.quellensteuerE0N) return false;
  const from = employee.quellensteuerE0NFrom
    ? new Date(employee.quellensteuerE0NFrom)
    : null;
  const to = employee.quellensteuerE0NTo
    ? new Date(employee.quellensteuerE0NTo)
    : null;
  if (from) {
    const fromYear = from.getFullYear();
    const fromMonth = from.getMonth() + 1;
    if (year < fromYear || (year === fromYear && month < fromMonth))
      return false;
  }
  if (to) {
    const toYear = to.getFullYear();
    const toMonth = to.getMonth() + 1;
    if (year > toYear || (year === toYear && month > toMonth))
      return false;
  }
  return true;
}

/**
 * Berechnet die Lohnabrechnung basierend auf Stunden und Stundenlohn
 * @param employee - Der Mitarbeiter
 * @param hours - Anzahl Arbeitsstunden (vergütet)
 * @param month - Monat (1-12), optional für 13. Monatslohn im Dezember
 * @param year - Jahr (für E0N-Zeitraum und 13. Monatslohn)
 * @param yearEntries - Alle PayrollEntries des Jahres (optional, für 13. Monatslohn)
 * @param weekendHours - Am Wochenende geleistete Stunden (optional, 50 % Zuschlag)
 * @param customEntries - Zusätzliche Einträge (z. B. Krankheit) – vergütete werden zum Arbeitslohn addiert
 */
export const calculatePayroll = (
  employee: Employee,
  hours: number,
  month?: number,
  year?: number,
  yearEntries?: PayrollEntry[],
  weekendHours: number = 0,
  customEntries: PayrollCustomEntry[] = []
): Omit<PayrollEntry, "id" | "employeeId" | "period" | "createdAt" | "updatedAt"> => {
  const payrollYear = year ?? new Date().getFullYear();
  const hourlyWage = employee.hourlyWage;

  // Vergütete Zusatzstunden (z. B. Krankheit vergütet)
  const paidCustomHours = customEntries
    .filter((e) => e.paid && e.hours > 0)
    .reduce((sum, e) => sum + e.hours, 0);
  const totalPaidHours = hours + paidCustomHours;

  // Arbeitslohn (Arbeitsstunden + vergütete Zusatzstunden)
  const workingWage = hourlyWage * totalPaidHours;

  // Ferienzuschlag (pro MA konfigurierbar, Standard 8.33 %)
  const holidayRate =
    (employee.holidayAllowancePercent ?? DEFAULT_HOLIDAY_ALLOWANCE_PERCENT) / 100;
  const holidayAllowance = workingWage * holidayRate;

  // Wochenendzuschlag (50 % auf Wochenendstunden)
  const weekendAllowance =
    weekendHours > 0
      ? Math.round((weekendHours * hourlyWage * WEEKEND_ALLOWANCE_RATE) * 100) / 100
      : 0;

  // Basis-Bruttolohn (ohne 13. Monatslohn)
  const baseGrossWage = workingWage + holidayAllowance + weekendAllowance;

  // 13. Monatslohn = Durchschnitt Bruttolohn Januar bis Dezember (nur im Dezember)
  // Dezember zählt mit Basis-Brutto (ohne 13.), damit der 13. nicht doppelt reinkommt
  let thirteenthMonth = 0;
  if (month === 12) {
    const otherMonths = yearEntries?.filter(
      (e) => e.period.month !== 12 && e.period.year === payrollYear
    ) ?? [];
    const sumOtherGross = otherMonths.reduce((sum, entry) => sum + entry.grossWage, 0);
    const totalForAverage = sumOtherGross + baseGrossWage;
    const count = otherMonths.length + 1;
    thirteenthMonth = roundTo5Rappen(totalForAverage / count);
  }

  // Bruttolohn (inkl. 13. Monatslohn im Dezember)
  const grossWage = baseGrossWage + thirteenthMonth;

  // Abzüge (basierend auf dem gesamten Bruttolohn)
  const ahvDeduction = grossWage * PAYROLL_RATES.ahv;
  const alvDeduction = grossWage * PAYROLL_RATES.alv;
  const ktvDeduction = grossWage * PAYROLL_RATES.ktv;
  const nbuDeduction = grossWage * PAYROLL_RATES.nbu;

  // Total Abzüge
  const totalDeductions = ahvDeduction + alvDeduction + ktvDeduction + nbuDeduction;

  // Nettolohn (auf 5 Rappen gerundet)
  const netWage = roundTo5Rappen(grossWage - totalDeductions);

  // Quellensteuerabzug E0N 5 % vom Bruttolohn (wenn im Zeitraum gültig)
  const applyE0N =
    month !== undefined &&
    typeof month === "number" &&
    isEmployeeE0NInPeriod(employee, payrollYear, month);
  const withholdingTaxE0NDeduction =
    applyE0N ? roundTo5Rappen(grossWage * WITHHOLDING_TAX_E0N_RATE) : undefined;

  return {
    hours, // Arbeitsstunden (Basis) – vergütete Zusatzeinträge sind in customEntries
    ...(weekendHours > 0 && { weekendHours }),
    ...(customEntries.length > 0 && { customEntries }),
    workingWage: Math.round(workingWage * 100) / 100,
    holidayAllowance: Math.round(holidayAllowance * 100) / 100,
    ...(weekendAllowance > 0 && { weekendAllowance }),
    ...(month === 12 && { thirteenthMonth: Math.round(thirteenthMonth * 100) / 100 }),
    grossWage: Math.round(grossWage * 100) / 100,
    ahvDeduction: Math.round(ahvDeduction * 100) / 100,
    alvDeduction: Math.round(alvDeduction * 100) / 100,
    ktvDeduction: Math.round(ktvDeduction * 100) / 100,
    nbuDeduction: Math.round(nbuDeduction * 100) / 100,
    totalDeductions: Math.round(totalDeductions * 100) / 100,
    netWage,
    ...(withholdingTaxE0NDeduction !== undefined &&
      withholdingTaxE0NDeduction > 0 && { withholdingTaxE0NDeduction }),
    paid: false,
  };
};

/**
 * Effektiver Quellensteuerabzug E0N für Anzeige/PDF/PAIN.
 * Immer 5 % vom Bruttolohn (wenn im Zeitraum gültig), unabhängig von gespeicherten Werten.
 */
export function getEffectiveWithholdingTaxE0N(
  entry: Pick<PayrollEntry, "period" | "grossWage">,
  employee: Employee
): number {
  if (
    isEmployeeE0NInPeriod(employee, entry.period.year, entry.period.month)
  ) {
    return roundTo5Rappen(entry.grossWage * WITHHOLDING_TAX_E0N_RATE);
  }
  return 0;
}

/**
 * Berechnet den Durchschnitt der monatlichen Bruttolöhne (für Anzeige „Durchschnittlicher Monatslohn/13. Monatslohn“).
 * Dezember zählt ohne 13. Monatslohn (nur Basis-Brutto), damit der Durchschnitt nicht doppelt den 13. enthält.
 * Auf 5 Rappen gerundet.
 */
export const calculateThirteenthMonth = (
  payrollEntries: PayrollEntry[]
): number => {
  if (payrollEntries.length === 0) return 0;

  const totalBaseGross = payrollEntries.reduce((sum, entry) => {
    const gross = entry.period.month === 12 && (entry.thirteenthMonth ?? 0) > 0
      ? entry.grossWage - entry.thirteenthMonth!
      : entry.grossWage;
    return sum + gross;
  }, 0);
  const averageGrossWage = totalBaseGross / payrollEntries.length;

  return roundTo5Rappen(averageGrossWage);
};

/**
 * Rundet einen Betrag auf 5 Rappen (0.05 CHF):
 * - Rest 0, 1, 2 oder 2.4 Rappen (unter 2.5) → abrunden
 * - Rest 2.5, 3, 4 Rappen (2.5 und darüber) → aufrunden
 */
export const roundTo5Rappen = (amount: number): number => {
  const base = Math.floor(amount * 20) / 20; // nächstes 5-Rappen-Vielfache nach unten
  const remainder = amount - base; // Rest in CHF (0 … 0.05)
  const remainderRappen = remainder * 100; // Rest in Rappen (0 … 5)
  if (remainderRappen < 2.5) {
    return base; // abrunden
  }
  return base + 0.05; // aufrunden
};

/**
 * Formatiert Betrag als CHF
 */
export const formatCurrency = (amount: number): string => {
  return `CHF ${amount.toFixed(2)}`;
};

/**
 * Formatiert Abzugsbetrag mit Minuszeichen (z. B. CHF -10.00)
 */
export const formatCurrencyDeduction = (amount: number): string => {
  return `CHF -${Math.abs(amount).toFixed(2)}`;
};

/**
 * Monatsname auf Deutsch
 */
export const getMonthName = (month: number): string => {
  const months = [
    "Januar",
    "Februar",
    "März",
    "April",
    "Mai",
    "Juni",
    "Juli",
    "August",
    "September",
    "Oktober",
    "November",
    "Dezember",
  ];
  return months[month - 1] || "";
};

/** Toleranz für Plausibilitätsprüfung (Rundungsfehler): 10 Rappen */
const VALIDATION_TOLERANCE = 0.1;

export type PayrollValidationResult = {
  ok: boolean;
  errors: string[];
};

/**
 * Prüft eine Lohnabrechnung aus dem JSON auf Plausibilität (Doppelrechnung, Konsistenz).
 * Erkennt z. B. manuell geänderte oder inkonsistente Daten.
 */
export function validatePayrollEntry(entry: PayrollEntry): PayrollValidationResult {
  const errors: string[] = [];
  const { period } = entry;

  // Abzüge: totalDeductions = ahv + alv + ktv + nbu
  const expectedTotalDeductions =
    entry.ahvDeduction +
    entry.alvDeduction +
    (entry.ktvDeduction ?? 0) +
    (entry.nbuDeduction ?? 0);
  if (Math.abs(entry.totalDeductions - expectedTotalDeductions) > VALIDATION_TOLERANCE) {
    errors.push(
      `Abzüge passen nicht (Total ${entry.totalDeductions.toFixed(2)} ≠ Summe ${expectedTotalDeductions.toFixed(2)})`
    );
  }

  // Nettolohn: netWage = grossWage - totalDeductions
  const expectedNet = entry.grossWage - entry.totalDeductions;
  if (Math.abs(entry.netWage - expectedNet) > VALIDATION_TOLERANCE) {
    errors.push(
      `Nettolohn passen nicht (gespeichert ${entry.netWage.toFixed(2)} ≠ Brutto − Abzüge ${expectedNet.toFixed(2)})`
    );
  }

  // Bruttolohn: grossWage = workingWage + holidayAllowance + weekendAllowance + (13. nur Dezember)
  const baseGross =
    entry.workingWage +
    entry.holidayAllowance +
    (entry.weekendAllowance ?? 0);
  const expectedGross =
    period.month === 12
      ? baseGross + (entry.thirteenthMonth ?? 0)
      : baseGross;
  if (Math.abs(entry.grossWage - expectedGross) > VALIDATION_TOLERANCE) {
    errors.push(
      `Bruttolohn passen nicht (gespeichert ${entry.grossWage.toFixed(2)} ≠ erwartet ${expectedGross.toFixed(2)})`
    );
  }

  return {
    ok: errors.length === 0,
    errors,
  };
}

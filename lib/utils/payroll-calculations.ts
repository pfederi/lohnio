import { PAYROLL_RATES } from "@/lib/data/schema";
import type { Employee, PayrollEntry } from "@/lib/data/schema";

/** Wochenendzuschlag: 50 % auf die Wochenendstunden */
const WEEKEND_ALLOWANCE_RATE = 0.5;

/** Quellensteuer E0N: 5 % vom Bruttolohn */
const WITHHOLDING_TAX_E0N_RATE = 0.05;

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
 * @param hours - Anzahl Stunden
 * @param month - Monat (1-12), optional für 13. Monatslohn im Dezember
 * @param year - Jahr (für E0N-Zeitraum und 13. Monatslohn)
 * @param yearEntries - Alle PayrollEntries des Jahres (optional, für 13. Monatslohn)
 * @param weekendHours - Am Wochenende geleistete Stunden (optional, 50 % Zuschlag)
 */
export const calculatePayroll = (
  employee: Employee,
  hours: number,
  month?: number,
  year?: number,
  yearEntries?: PayrollEntry[],
  weekendHours: number = 0
): Omit<PayrollEntry, "id" | "employeeId" | "period" | "createdAt" | "updatedAt"> => {
  const payrollYear = year ?? new Date().getFullYear();
  const hourlyWage = employee.hourlyWage;

  // Arbeitslohn
  const workingWage = hourlyWage * hours;

  // Ferienzuschlag (8.33%)
  const holidayAllowance = workingWage * PAYROLL_RATES.holidayAllowance;

  // Wochenendzuschlag (50 % auf Wochenendstunden)
  const weekendAllowance =
    weekendHours > 0
      ? Math.round((weekendHours * hourlyWage * WEEKEND_ALLOWANCE_RATE) * 100) / 100
      : 0;

  // Basis-Bruttolohn (ohne 13. Monatslohn)
  const baseGrossWage = workingWage + holidayAllowance + weekendAllowance;

  // 13. Monatslohn berechnen (nur im Dezember), auf 5 Rappen gerundet
  let thirteenthMonth = 0;
  if (month === 12 && yearEntries && yearEntries.length > 0) {
    const otherMonths = yearEntries.filter(
      (e) => e.period.month !== 12 && e.period.year === payrollYear
    );
    if (otherMonths.length > 0) {
      const totalNetWage = otherMonths.reduce((sum, entry) => sum + entry.netWage, 0);
      thirteenthMonth = roundTo5Rappen(totalNetWage / otherMonths.length);
    }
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
    hours,
    ...(weekendHours > 0 && { weekendHours }),
    workingWage: Math.round(workingWage * 100) / 100,
    holidayAllowance: Math.round(holidayAllowance * 100) / 100,
    ...(weekendAllowance > 0 && { weekendAllowance }),
    ...(thirteenthMonth > 0 && { thirteenthMonth: Math.round(thirteenthMonth * 100) / 100 }),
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
 * Berechnet den 13. Monatslohn (Durchschnitt der monatlichen Nettolöhne), auf 5 Rappen gerundet
 */
export const calculateThirteenthMonth = (
  payrollEntries: PayrollEntry[]
): number => {
  if (payrollEntries.length === 0) return 0;

  const totalNetWage = payrollEntries.reduce((sum, entry) => sum + entry.netWage, 0);
  const averageNetWage = totalNetWage / payrollEntries.length;

  return roundTo5Rappen(averageNetWage);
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
 * Formatiert Prozent
 */
export const formatPercent = (value: number): string => {
  return `${(value * 100).toFixed(2)}%`;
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

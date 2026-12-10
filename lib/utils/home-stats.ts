import type { Employee, PayrollData, PayrollEntry } from "@/lib/data/schema";
import {
  getEffectiveWithholdingTaxE0N,
  roundTo5Rappen,
} from "@/lib/utils/payroll-calculations";

export interface MonthlyWage {
  /** Monat 1–12 */
  month: number;
  /** Summe der Nettolöhne (ausbezahlter Betrag) in diesem Monat – aktuelles Jahr */
  total: number;
  /** Summe der Nettolöhne im gleichen Monat – Vorjahr (alle 12 Monate) */
  previousTotal: number;
  /** Anzahl Lohnabrechnungen in diesem Monat (aktuelles Jahr) */
  count: number;
}

export interface HomeStats {
  employeeCount: number;
  /** Anzahl Abrechnungen im aktuellen Jahr (nicht gesamt) */
  payrollCountThisYear: number;
  currentYear: number;
  totalNetWage: number;
  previousYear: number;
  /** Anzahl + Summe im Vorjahreszeitraum (Jan–aktueller Monat) – fairer Vergleich */
  previousYearPayrollCount: number;
  previousYearNetWage: number;
  /** Nettolöhne pro Monat (aktuelles Jahr + Vorjahr) für das Chart */
  monthly: MonthlyWage[];
}

function emptyMonthly(): MonthlyWage[] {
  return Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    total: 0,
    previousTotal: 0,
    count: 0,
  }));
}

/** Ausbezahlter Betrag eines Eintrags (Nettolohn abzüglich Quellensteuer, falls vorhanden). */
function netWageOf(entry: PayrollEntry, employees: Employee[]): number {
  const employee = employees.find((em) => em.id === entry.employeeId);
  return entry.netWage - (employee ? getEffectiveWithholdingTaxE0N(entry, employee) : 0);
}

export function computeHomeStats(data: PayrollData | null): HomeStats {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const previousYear = currentYear - 1;

  if (!data) {
    return {
      employeeCount: 0,
      payrollCountThisYear: 0,
      currentYear,
      totalNetWage: 0,
      previousYear,
      previousYearPayrollCount: 0,
      previousYearNetWage: 0,
      monthly: emptyMonthly(),
    };
  }

  const employeeCount = data.employees.length;

  // Aktueller Jahr(es)-Raum: alle existierenden Einträge (i.d.R. = Year-to-date)
  const currentYearEntries = data.payrollEntries.filter((e) => e.period.year === currentYear);
  const payrollCountThisYear = currentYearEntries.length;
  const totalNetWage = currentYearEntries.reduce((sum, e) => sum + netWageOf(e, data.employees), 0);

  // Vorjahr – gleicher Monaterraum (Jan–aktueller Monat), damit der Vergleich fair ist
  const previousYearEntries = data.payrollEntries.filter(
    (e) => e.period.year === previousYear && e.period.month <= currentMonth
  );
  const previousYearNetWage = previousYearEntries.reduce((sum, e) => sum + netWageOf(e, data.employees), 0);

  const monthly = emptyMonthly();
  for (const e of currentYearEntries) {
    const slot = monthly[e.period.month - 1];
    if (slot) {
      slot.total += netWageOf(e, data.employees);
      slot.count += 1;
    }
  }
  // Chart: ganzes Vorjahr (alle 12 Monate) als Vergleichsbalken
  for (const e of data.payrollEntries) {
    if (e.period.year !== previousYear) continue;
    const slot = monthly[e.period.month - 1];
    if (slot) {
      slot.previousTotal += netWageOf(e, data.employees);
    }
  }

  return {
    employeeCount,
    payrollCountThisYear,
    currentYear,
    totalNetWage,
    previousYear,
    previousYearPayrollCount: previousYearEntries.length,
    previousYearNetWage,
    monthly: monthly.map((m) => ({
      ...m,
      total: roundTo5Rappen(m.total),
      previousTotal: roundTo5Rappen(m.previousTotal),
    })),
  };
}
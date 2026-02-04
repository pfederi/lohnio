import type { PayrollData } from "@/lib/data/schema";
import { getEffectiveWithholdingTaxE0N } from "@/lib/utils/payroll-calculations";

export interface HomeStats {
  employeeCount: number;
  /** Anzahl Abrechnungen im aktuellen Jahr (nicht gesamt) */
  payrollCountThisYear: number;
  currentYear: number;
  totalNetWage: number;
}

export function computeHomeStats(data: PayrollData | null): HomeStats {
  const currentYear = new Date().getFullYear();
  if (!data) {
    return { employeeCount: 0, payrollCountThisYear: 0, currentYear, totalNetWage: 0 };
  }
  const employeeCount = data.employees.length;
  const currentYearEntries = data.payrollEntries.filter((e) => e.period.year === currentYear);
  const payrollCountThisYear = currentYearEntries.length;
  const totalNetWage = currentYearEntries.reduce((sum, e) => {
    const employee = data.employees.find((em) => em.id === e.employeeId);
    return sum + e.netWage - (employee ? getEffectiveWithholdingTaxE0N(e, employee) : 0);
  }, 0);
  return { employeeCount, payrollCountThisYear, currentYear, totalNetWage };
}

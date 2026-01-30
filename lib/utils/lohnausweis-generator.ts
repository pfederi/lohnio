import type { PayrollEntry, Employee, Employer } from "@/lib/data/schema";
import { getEffectiveWithholdingTaxE0N, roundTo5Rappen } from "./payroll-calculations";

export type LohnausweisInput = {
  year: number;
  employee: Employee;
  employer: Employer;
  entries: PayrollEntry[];
};

/**
 * Jahressummen für Lohnausweis (Bruttolohn, Abzüge, Nettolohn inkl. E0N)
 */
export function aggregateYearTotals(
  entries: PayrollEntry[],
  employee: Employee
) {
  let totalGross = 0;
  let totalAhv = 0;
  let totalAlv = 0;
  let totalKtv = 0;
  let totalNbu = 0;
  let totalE0N = 0;
  let totalNet = 0;
  let thirteenthMonth = 0;

  for (const e of entries) {
    totalGross += e.grossWage;
    totalAhv += e.ahvDeduction;
    totalAlv += e.alvDeduction;
    totalKtv += e.ktvDeduction ?? 0;
    totalNbu += e.nbuDeduction ?? 0;
    totalE0N += getEffectiveWithholdingTaxE0N(e, employee);
    totalNet += e.netWage;
    if (e.thirteenthMonth && e.thirteenthMonth > 0) {
      thirteenthMonth += e.thirteenthMonth;
    }
  }

  const totalDeductions = totalAhv + totalAlv + totalKtv + totalNbu;
  const netAfterE0N = roundTo5Rappen(totalNet - totalE0N);

  return {
    totalGross,
    totalAhv,
    totalAlv,
    totalKtv,
    totalNbu,
    totalE0N,
    totalDeductions,
    totalNet,
    netAfterE0N,
    thirteenthMonth,
  };
}

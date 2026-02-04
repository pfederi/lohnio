import type { PayrollEntry } from "@/lib/data/schema";

/**
 * Liefert verfügbare Jahre für Jahr-Auswahl (aus Abrechnungen + aktuelles Jahr + Puffer).
 */
export function getAvailableYears(payrollEntries: PayrollEntry[]): number[] {
  const years = Array.from(new Set(payrollEntries.map((e) => e.period.year))).sort((a, b) => b - a);
  const currentYear = new Date().getFullYear();
  if (!years.includes(currentYear)) years.unshift(currentYear);
  const minYear = Math.min(...years, currentYear - 5);
  const maxYear = Math.max(...years, currentYear + 1);
  return Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i).reverse();
}

"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  calculateThirteenthMonth,
  formatCurrency,
  getEffectiveWithholdingTaxE0N,
  getMonthName,
  roundTo5Rappen,
} from "@/lib/utils/payroll-calculations";
import type { Employee, PayrollEntry } from "@/lib/data/schema";
import { usePayrollData } from "@/lib/hooks/use-payroll-data";
import { CheckCircle2 } from "lucide-react";

function YearlyPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data, loading } = usePayrollData();
  const currentYear = new Date().getFullYear();

  // Jahr nur aus URL ableiten (eine Quelle der Wahrheit, kein Loop)
  const yearFromUrl = searchParams.get("year");
  const selectedYear = yearFromUrl ? parseInt(yearFromUrl) : currentYear;
  const validYear = !isNaN(selectedYear) ? selectedYear : currentYear;

  // Beim ersten Laden: fehlenden Jahr-Parameter in URL schreiben
  const [hasInitialized, setHasInitialized] = useState(false);
  useEffect(() => {
    if (hasInitialized) return;
    setHasInitialized(true);
    if (!yearFromUrl) {
      router.replace(`/yearly?year=${currentYear}`, { scroll: false });
    }
  }, [yearFromUrl, currentYear, router, hasInitialized]);

  const handleYearChange = (value: string) => {
    const year = parseInt(value);
    if (!isNaN(year)) {
      router.replace(`/yearly?year=${year}`, { scroll: false });
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Laden...</div>;
  }

  if (!data) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Keine Daten gefunden</div>;
  }

  // Alle Jahre mit Abrechnungen finden, plus aktuelles und ausgewähltes Jahr
  const years = Array.from(
    new Set([
      ...data.payrollEntries.map((e) => e.period.year),
      currentYear,
      validYear,
    ])
  ).sort((a, b) => b - a);

  // Abrechnungen für das ausgewählte Jahr
  const yearEntries = data.payrollEntries.filter(
    (e) => e.period.year === validYear
  );

  // Gruppiert nach Person
  const entriesByEmployee = yearEntries.reduce(
    (acc, entry) => {
      if (!acc[entry.employeeId]) {
        acc[entry.employeeId] = [];
      }
      acc[entry.employeeId].push(entry);
      return acc;
    },
    {} as Record<string, PayrollEntry[]>
  );

  return (
    <div className="bg-background">
      <main className="container mx-auto max-w-6xl px-6 py-16 md:px-8 lg:px-12">
        {/* Header */}
        <section className="mb-16">
          <div className="inline-flex items-center gap-3 rounded-full border border-accent/30 bg-accent/5 px-5 py-2 mb-8">
            <span className="h-2 w-2 rounded-full bg-accent" />
            <span className="font-mono text-xs uppercase tracking-[0.15em] text-accent">
              Jahresübersicht
            </span>
          </div>
          <div className="flex items-center justify-between">
          <h1 className="text-4xl font-normal tracking-tight text-foreground md:text-5xl lg:text-6xl mb-6">
            Jahresübersicht
          </h1>
            <Select
              value={validYear.toString()}
              onValueChange={handleYearChange}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((year) => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>

        {yearEntries.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-base text-muted-foreground">
                Keine Lohnabrechnungen für {validYear} vorhanden.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-12">
            {Object.entries(entriesByEmployee).map(([employeeId, entries]) => {
              const employee = data.employees.find((e) => e.id === employeeId);
              if (!employee) return null;

              const totalNetWage = entries.reduce(
                (sum, e) =>
                  sum + (e.netWage - getEffectiveWithholdingTaxE0N(e, employee)),
                0
              );
              const averageNetWage = totalNetWage / entries.length;
              const thirteenthMonth = calculateThirteenthMonth(entries);

              // Monatliche Übersicht
              const monthlyData = Array.from({ length: 12 }, (_, i) => i + 1).map(
                (month) => {
                  const entry = entries.find((e) => e.period.month === month);
                  return {
                    month,
                    entry,
                  };
                }
              );

              return (
                <div key={employeeId} className="mb-12">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-2xl font-semibold">
                        {employee.firstName} {employee.lastName}
                      </CardTitle>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {entries.length} Lohnabrechnung{entries.length !== 1 ? "en" : ""} in {validYear}
                      </p>
                    </CardHeader>
                    <CardContent>
                      {/* Monatliche Übersicht */}
                      <div className="mb-8">
                        <h3 className="mb-4 text-lg font-semibold">
                          Monatliche Übersicht
                        </h3>
                        <div className="grid gap-16 text-sm md:grid-cols-3 lg:grid-cols-4">
                          {monthlyData.map(({ month, entry }) => (
                            <div
                              key={month}
                              className="border-b border-border pb-2"
                            >
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                  {getMonthName(month).slice(0, 3)}
                                </span>
                                {entry ? (
                                  <span className="font-mono font-medium">
                                    {formatCurrency(
                                      roundTo5Rappen(
                                        entry.netWage -
                                          getEffectiveWithholdingTaxE0N(entry, employee)
                                      )
                                    )}
                                  </span>
                                ) : (
                                  <span className="font-mono text-muted-foreground">
                                    -
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Zusammenfassung */}
                      <div className="mb-8 border-t border-border pt-8">
                        <div className="space-y-4 text-base">
                          <div className="flex justify-between">
                            <span>Nettolohn {validYear}</span>
                            <span className="font-mono font-medium">
                              {formatCurrency(roundTo5Rappen(totalNetWage))}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Durchschnittlicher Monatslohn/13. Monatslohn</span>
                            <span className="font-mono font-medium">
                              {formatCurrency(roundTo5Rappen(averageNetWage))}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Gesamt Nettolohn inkl. 13. Monatslohn */}
                      <div className="border-t-2 border-border pt-8">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-xl font-semibold">
                              Gesamt Nettolohn {validYear}
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                              Nettolohn inkl. 13. Monatslohn
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-3xl font-semibold">
                              {formatCurrency(roundTo5Rappen(totalNetWage + thirteenthMonth))}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Lohnabrechnungen Liste */}
                      <div className="mt-8 border-t border-border pt-8">
                        <h3 className="mb-4 text-lg font-semibold">
                          Lohnabrechnungen
                        </h3>
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-border text-left text-muted-foreground">
                              <th className="pb-2 font-medium">Monat</th>
                              <th className="pb-2 font-medium text-right pr-1">Stunden</th>
                              <th className="pb-2 font-medium text-right pl-1">Nettolohn</th>
                              <th className="pb-2 font-medium text-center">Bezahlt</th>
                              <th className="pb-2 w-24"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {entries
                              .sort(
                                (a, b) =>
                                  a.period.month - b.period.month ||
                                  a.period.year - b.period.year
                              )
                              .map((entry) => (
                                <tr key={entry.id} className="border-b border-border last:border-0">
                                  <td className="py-3 font-medium">
                                    {getMonthName(entry.period.month)} {entry.period.year}
                                  </td>
                                  <td className="py-3 font-mono text-right text-muted-foreground pr-1">
                                    {Number(entry.hours).toFixed(1)}h
                                  </td>
                                  <td className="py-3 font-mono text-right text-muted-foreground pl-1">
                                    {formatCurrency(
                                      roundTo5Rappen(
                                        entry.netWage -
                                          getEffectiveWithholdingTaxE0N(entry, employee)
                                      )
                                    )}
                                  </td>
                                  <td className="py-3 text-center">
                                    {entry.paid ? (
                                      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/10 px-2.5 py-0.5 text-xs font-medium text-green-700">
                                        <CheckCircle2 className="size-3" />
                                        Bezahlt
                                      </span>
                                    ) : (
                                      <span className="text-muted-foreground">—</span>
                                    )}
                                  </td>
                                  <td className="py-3">
                                    <Link href={`/payroll/${entry.id}`}>
                                      <Button variant="outline" size="sm">
                                        Anzeigen
                                      </Button>
                                    </Link>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default function YearlyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center">Laden...</div>}>
      <YearlyPageContent />
    </Suspense>
  );
}

"use client";

import { Suspense } from "react";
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
  formatCurrencyDeduction,
  getEffectiveWithholdingTaxE0N,
  getMonthName,
  roundTo5Rappen,
  validatePayrollEntry,
} from "@/lib/utils/payroll-calculations";
import { useYearly } from "@/lib/hooks/use-yearly";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { CheckCircle2, FileText } from "lucide-react";

function YearlyPageContent() {
  const {
    data,
    loading,
    validYear,
    years,
    yearEntries,
    entriesByEmployee,
    handleYearChange,
    handleOfficialFormFill,
    fillingOfficial,
  } = useYearly();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!data) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Keine Daten gefunden</div>;
  }

  return (
    <div className="bg-background">
      <main className="container mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 md:px-8 lg:px-12">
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

              const totalGrossWage = entries.reduce((s, e) => s + e.grossWage, 0);
              const totalDeductionsYear = entries.reduce(
                (s, e) => s + e.totalDeductions + getEffectiveWithholdingTaxE0N(e, employee),
                0
              );
              const totalNetWage = entries.reduce(
                (sum, e) =>
                  sum + (e.netWage - getEffectiveWithholdingTaxE0N(e, employee)),
                0
              );
              // 13. Monatslohn = Durchschnitt Brutto Jan–Dez (Dezember ohne 13.), gleiche Formel wie in Lohnabrechnung
              const thirteenthMonth = calculateThirteenthMonth(entries);

              const handleOfficialFormClick = () => handleOfficialFormFill(employee, entries);

              const validationFailures = entries
                .map((entry) => ({
                  entry,
                  result: validatePayrollEntry(entry),
                }))
                .filter(({ result }) => !result.ok);

              return (
                <div key={employeeId} className="mb-12">
                  <Card>
                    <CardHeader>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <CardTitle className="text-2xl font-semibold">
                            {employee.firstName} {employee.lastName}
                          </CardTitle>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {entries.length} Lohnabrechnung{entries.length !== 1 ? "en" : ""} in {validYear}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleOfficialFormClick}
                              disabled={fillingOfficial}
                            >
                              <FileText className="size-4" />
                              Lohnausweis erstellen
                            </Button>
                          </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {validationFailures.length > 0 && (
                        <div className="mb-6 rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
                          <p className="font-medium">Plausibilitätsprüfung: Abweichungen in den Daten</p>
                          <ul className="mt-2 list-inside list-disc space-y-1 text-muted-foreground">
                            {validationFailures.map(({ entry, result }) => (
                              <li key={entry.id}>
                                {getMonthName(entry.period.month)} {entry.period.year}: {result.errors.join("; ")}
                              </li>
                            ))}
                          </ul>
                          <p className="mt-2 text-xs">Bitte Abrechnung prüfen oder neu speichern.</p>
                        </div>
                      )}
                      {/* Zusammenfassung */}
                      <div className="mb-8 border-t border-border pt-8">
                        <div className="space-y-4 text-base">
                          <div className="flex justify-between">
                            <span>Lohn Total</span>
                            <span className="font-mono font-medium">
                              {formatCurrency(roundTo5Rappen(totalGrossWage - thirteenthMonth))}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>13. Monatslohn</span>
                            <span className="font-mono font-medium">
                              {formatCurrency(thirteenthMonth)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Bruttolohn Total</span>
                            <span className="font-mono font-medium">
                              {formatCurrency(roundTo5Rappen(totalGrossWage))}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Abzüge {validYear}</span>
                            <span className="font-mono font-medium">
                              {formatCurrencyDeduction(roundTo5Rappen(totalDeductionsYear))}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Nettolohn {validYear}</span>
                            <span className="font-mono font-medium">
                              {formatCurrency(roundTo5Rappen(totalGrossWage - totalDeductionsYear))}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Gesamt Nettolohn */}
                      <div className="border-t-2 border-border pt-8">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-xl font-semibold">
                              Gesamt Nettolohn {validYear}
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                              Bruttolohn − Abzüge
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-3xl font-semibold">
                              {formatCurrency(roundTo5Rappen(totalGrossWage - totalDeductionsYear))}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Lohnabrechnungen Liste */}
                      <div className="mt-8 border-t border-border pt-8">
                        <h3 className="mb-4 text-lg font-semibold">
                          Lohnabrechnungen
                        </h3>

                        {/* Mobile: Karten-Liste */}
                        <div className="md:hidden space-y-3">
                          {(() => {
                            const sorted = [...entries].sort(
                              (a, b) =>
                                a.period.month - b.period.month ||
                                a.period.year - b.period.year
                            );
                            return sorted.map((entry) => {
                              const e0n = getEffectiveWithholdingTaxE0N(entry, employee);
                              const deductions = roundTo5Rappen(entry.totalDeductions + e0n);
                              const net = roundTo5Rappen(entry.netWage - e0n);
                              return (
                                <div
                                  key={entry.id}
                                  className="rounded-lg border border-border bg-card p-4 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-medium">
                                      {getMonthName(entry.period.month)} {entry.period.year}
                                    </span>
                                    {entry.paid ? (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-700">
                                        <CheckCircle2 className="size-3" />
                                        Bezahlt
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                                    <span className="text-muted-foreground">Stunden</span>
                                    <span className="font-mono text-right">{Number(entry.hours).toFixed(1)}h</span>
                                    <span className="text-muted-foreground">Bruttolohn</span>
                                    <span className="font-mono text-right">{formatCurrency(entry.grossWage)}</span>
                                    <span className="text-muted-foreground">Abzüge</span>
                                    <span className="font-mono text-right text-muted-foreground">{formatCurrencyDeduction(deductions)}</span>
                                    <span className="text-muted-foreground">Nettolohn</span>
                                    <span className="font-mono text-right font-medium">{formatCurrency(net)}</span>
                                  </div>
                                  <div className="pt-2">
                                    <Link href={`/payroll/${entry.id}`}>
                                      <Button variant="outline" size="sm" className="w-full sm:w-auto">
                                        Anzeigen
                                      </Button>
                                    </Link>
                                  </div>
                                </div>
                              );
                            });
                          })()}
                          {/* Mobile: Total-Karte */}
                          {entries.length > 0 && (
                            <div className="rounded-lg border-2 border-border bg-muted/30 p-4 font-medium">
                              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                                <span>Total Stunden</span>
                                <span className="font-mono text-right">
                                  {entries.reduce((s, e) => s + e.hours, 0).toFixed(1)}h
                                </span>
                                <span>Total Bruttolohn</span>
                                <span className="font-mono text-right">
                                  {formatCurrency(roundTo5Rappen(entries.reduce((s, e) => s + e.grossWage, 0)))}
                                </span>
                                <span>Total Abzüge</span>
                                <span className="font-mono text-right">
                                  {formatCurrencyDeduction(
                                    roundTo5Rappen(
                                      entries.reduce(
                                        (s, e) => s + roundTo5Rappen(e.totalDeductions + getEffectiveWithholdingTaxE0N(e, employee)),
                                        0
                                      )
                                    )
                                  )}
                                </span>
                                <span>Total Nettolohn</span>
                                <span className="font-mono text-right">
                                  {formatCurrency(
                                    roundTo5Rappen(
                                      entries.reduce(
                                        (s, e) => s + roundTo5Rappen(e.netWage - getEffectiveWithholdingTaxE0N(e, employee)),
                                        0
                                      )
                                    )
                                  )}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Desktop: Tabelle */}
                        <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm min-w-[600px]">
                          <thead>
                            <tr className="border-b border-border text-left text-muted-foreground">
                              <th className="pb-2 font-medium">Monat</th>
                              <th className="pb-2 font-medium text-right pr-1">Stunden</th>
                              <th className="pb-2 font-medium text-right pr-1">Bruttolohn</th>
                              <th className="pb-2 font-medium text-right pr-1">Abzüge</th>
                              <th className="pb-2 font-medium text-right pl-1">Nettolohn</th>
                              <th className="pb-2 font-medium text-center">Bezahlt</th>
                              <th className="pb-2 w-24"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {(() => {
                              const sorted = [...entries].sort(
                                (a, b) =>
                                  a.period.month - b.period.month ||
                                  a.period.year - b.period.year
                              );
                              return sorted.map((entry) => {
                                const e0n = getEffectiveWithholdingTaxE0N(entry, employee);
                                const deductions = roundTo5Rappen(entry.totalDeductions + e0n);
                                return (
                                  <tr key={entry.id} className="border-b border-border last:border-0">
                                    <td className="py-3 font-medium">
                                      {getMonthName(entry.period.month)} {entry.period.year}
                                    </td>
                                    <td className="py-3 font-mono text-right text-muted-foreground pr-1">
                                      {Number(entry.hours).toFixed(1)}h
                                    </td>
                                    <td className="py-3 font-mono text-right pr-1">
                                      {formatCurrency(entry.grossWage)}
                                    </td>
                                    <td className="py-3 font-mono text-right text-muted-foreground pr-1">
                                      {formatCurrencyDeduction(deductions)}
                                    </td>
                                    <td className="py-3 font-mono text-right text-muted-foreground pl-1">
                                      {formatCurrency(
                                        roundTo5Rappen(entry.netWage - e0n)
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
                                );
                              });
                            })()}
                          </tbody>
                          <tfoot>
                            {(() => {
                              // Total = Summe der angezeigten Zeilen (jeweils auf 5 Rp. gerundet)
                              const deductionsColumnSum = entries.reduce(
                                (s, e) =>
                                  s +
                                  roundTo5Rappen(
                                    e.totalDeductions + getEffectiveWithholdingTaxE0N(e, employee)
                                  ),
                                0
                              );
                              const netColumnSum = entries.reduce(
                                (s, e) =>
                                  s + roundTo5Rappen(e.netWage - getEffectiveWithholdingTaxE0N(e, employee)),
                                0
                              );
                              return (
                                <tr className="border-t-2 border-border bg-muted/30 font-medium">
                                  <td className="py-3">Total</td>
                                  <td className="py-3 font-mono text-right pr-1">
                                    {entries.reduce((s, e) => s + e.hours, 0).toFixed(1)}h
                                  </td>
                                  <td className="py-3 font-mono text-right pr-1">
                                    {formatCurrency(
                                      roundTo5Rappen(entries.reduce((s, e) => s + e.grossWage, 0))
                                    )}
                                  </td>
                                  <td className="py-3 font-mono text-right pr-1">
                                    {formatCurrencyDeduction(roundTo5Rappen(deductionsColumnSum))}
                                  </td>
                                  <td className="py-3 font-mono text-right pl-1">
                                    {formatCurrency(roundTo5Rappen(netColumnSum))}
                                  </td>
                                  <td className="py-3 text-center"></td>
                                  <td className="py-3"></td>
                                </tr>
                              );
                            })()}
                          </tfoot>
                        </table>
                        </div>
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
    <Suspense fallback={<LoadingSpinner />}>
      <YearlyPageContent />
    </Suspense>
  );
}

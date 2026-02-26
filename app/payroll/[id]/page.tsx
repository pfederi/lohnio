"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatCurrency,
  formatCurrencyDeduction,
  getHolidayAllowancePercent,
  getMonthName,
} from "@/lib/utils/payroll-calculations";
import { usePayrollDetail } from "@/lib/hooks/use-payroll-detail";
import { useConfirm } from "@/components/confirm-provider";
import { ArrowLeft, Check, CheckCircle2, Download, Edit2, FileDown, Plus, Trash2, X } from "lucide-react";

export default function PayrollDetailPage() {
  const router = useRouter();
  const { confirm } = useConfirm();
  const detail = usePayrollDetail({
    onBicWarning: (message) =>
      confirm({
        title: "Warnung: BIC/SWIFT fehlt",
        description: message,
        confirmLabel: "Trotzdem fortfahren",
      }),
  });

  if (!detail.data || !detail.payrollEntry) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-base">Lohnabrechnung nicht gefunden</p>
      </div>
    );
  }

  if (!detail.employee) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-base">Person nicht gefunden</p>
      </div>
    );
  }

  const {
    data,
    payrollEntry,
    employee,
    isEditing,
    editHours,
    setEditHours,
    editWeekendHours,
    setEditWeekendHours,
    editCustomEntries,
    setEditCustomEntries,
    displayPayroll,
    displayHours,
    effectiveE0N,
    totalDeductionsInclE0N,
    totalDeductionRate,
    netPayrollAmount,
    canEdit,
    handleGeneratePDF,
    handleDownloadPain001,
    handleMarkAsPaid,
    handleDelete,
    handleSaveEdit,
    handleCancelEdit,
    setIsEditing,
  } = detail;

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-17 z-40 bg-background/95 backdrop-blur-sm border-b border-border print:hidden">
        <div className="container mx-auto max-w-6xl px-6 py-4 md:px-8 lg:px-12">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => router.back()}>
                <ArrowLeft className="size-4" />
                Zurück
              </Button>
              <Button variant="outline" size="sm" onClick={handleGeneratePDF}>
                <FileDown className="size-4" />
                PDF erstellen
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadPain001}>
                <Download className="size-4" />
                Zahlungsdatei herunterladen
              </Button>
            </div>
            <div className="flex items-center gap-4">
              {payrollEntry.paid && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="size-4 text-green-600" />
                  <span>Bezahlt {payrollEntry.paidAt ? new Date(payrollEntry.paidAt).toLocaleDateString("de-CH") : ""}</span>
                </div>
              )}
              {canEdit && (
                <>
                  {isEditing ? (
                    <>
                      <Button variant="outline" size="sm" onClick={handleCancelEdit}>
                        <X className="size-4" />
                        Abbrechen
                      </Button>
                      <Button size="sm" onClick={handleSaveEdit}>
                        <Check className="size-4" />
                        Speichern
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                        <Edit2 className="size-4" />
                        Bearbeiten
                      </Button>
                      <Button size="sm" onClick={handleMarkAsPaid}>
                        <CheckCircle2 className="size-4" />
                        Als bezahlt markieren
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={async () => {
                          const ok = await confirm({
                            title: "Lohnabrechnung löschen?",
                            description:
                              "Diese Lohnabrechnung wirklich löschen? Dieser Vorgang kann nicht rückgängig gemacht werden.",
                            variant: "destructive",
                            confirmLabel: "Löschen",
                          });
                          if (ok) handleDelete();
                        }}
                      >
                        <Trash2 className="size-4" />
                        Löschen
                      </Button>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <main className="container mx-auto max-w-4xl px-6 py-12 md:px-8 lg:px-12 print:py-8">
        <Card className="border-2 border-border">
          <CardContent className="p-6 md:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-normal tracking-tight text-foreground md:text-3xl">
                Lohnabrechnung {getMonthName(payrollEntry.period.month)} {payrollEntry.period.year}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                {data!.employer.city}, {new Date(payrollEntry.createdAt).toLocaleDateString("de-CH")}
              </p>
            </div>

            <div className="mb-6 grid gap-6 border-t-2 border-border pt-4 md:grid-cols-2">
              <div>
                <h2 className="mb-2 text-sm font-semibold text-foreground">
                  {data!.employer.gender === "female" ? "Arbeitgeberin" : "Arbeitgeber"}
                </h2>
                <div className="text-xs leading-relaxed">
                  <p>{data!.employer.firstName} {data!.employer.lastName}</p>
                  <p>{data!.employer.street}</p>
                  <p>{data!.employer.zipCode} {data!.employer.city}</p>
                </div>
              </div>
              <div>
                <h2 className="mb-2 text-sm font-semibold text-foreground">
                  {employee.gender === "female" ? "Arbeitnehmerin" : "Arbeitnehmer"}
                </h2>
                <div className="text-xs leading-relaxed">
                  <p>{employee.firstName} {employee.lastName}</p>
                  <p>{employee.street}</p>
                  <p>{employee.zipCode} {employee.city}</p>
                  <p className="mt-1 text-xs">AHV-Nummer: {employee.ahvNumber}</p>
                </div>
              </div>
            </div>

            <div className="mb-6 border-t-2 border-border pt-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Grundlagen</h2>
              <div className="grid gap-3 text-xs md:grid-cols-2">
                <div>
                  <span className="text-muted-foreground">Kanton</span>
                  <p className="font-medium">{employee.canton}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Abrechnungsverfahren</span>
                  <p className="font-medium capitalize">{employee.procedure}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Stundenlohn</span>
                  <p className="font-mono font-medium">{formatCurrency(employee.hourlyWage)}</p>
                </div>
                {(payrollEntry.customEntries?.length ?? 0) > 0 && !isEditing ? (
                  <div className="md:col-span-2 space-y-1">
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Arbeitsstunden</span>
                      <span className="font-mono font-medium">{payrollEntry.hours}</span>
                    </div>
                    {(payrollEntry.customEntries ?? []).map((e) => (
                      <div key={e.id} className="flex justify-between gap-4">
                        <span className="text-muted-foreground">
                          {e.label}{e.paid ? " (vergütet)" : " (nicht vergütet)"}
                        </span>
                        <span className="font-mono font-medium">{e.hours}</span>
                      </div>
                    ))}
                    <div className="flex justify-between gap-4 border-t border-border pt-2">
                      <span className="font-semibold text-foreground">Total Stunden</span>
                      <span className="font-mono font-semibold">
                        {payrollEntry.hours +
                          (payrollEntry.customEntries ?? []).filter((e) => e.paid).reduce((s, e) => s + e.hours, 0)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="hours" className={isEditing ? "" : "mb-0"}>
                      Arbeitsstunden
                    </Label>
                    {isEditing ? (
                      <Input
                        id="hours"
                        type="number"
                        step="0.1"
                        value={editHours}
                        onChange={(e) => setEditHours(e.target.value)}
                        className="mt-2"
                      />
                    ) : (
                      <p className="font-mono font-medium">{payrollEntry.hours}</p>
                    )}
                  </div>
                )}
                {(isEditing || (payrollEntry.weekendHours ?? 0) > 0) && (
                  <div>
                    <Label htmlFor="weekendHours" className={isEditing ? "" : "mb-0"}>
                      Wochenendstunden (50 % Zuschlag)
                    </Label>
                    {isEditing ? (
                      <Input
                        id="weekendHours"
                        type="number"
                        step="0.1"
                        min="0"
                        value={editWeekendHours}
                        onChange={(e) => setEditWeekendHours(e.target.value)}
                        className="mt-2 max-w-[8rem]"
                      />
                    ) : (
                      <p className="font-mono font-medium">{payrollEntry.weekendHours ?? 0}</p>
                    )}
                  </div>
                )}
                {isEditing && (
                  <div className="md:col-span-2">
                    <span className="text-muted-foreground block mb-2">Zusätzliche Einträge</span>
                    <div className="space-y-3">
                      {editCustomEntries.map((entry) => (
                          <div key={entry.id} className="flex flex-wrap items-center gap-2">
                            <Input
                              type="text"
                              value={entry.label}
                              onChange={(e) =>
                                setEditCustomEntries((prev) =>
                                  prev.map((p) =>
                                    p.id === entry.id ? { ...p, label: e.target.value } : p
                                  )
                                )
                              }
                              placeholder="z. B. Krankheit vergütet"
                              className="flex-1 min-w-[8rem]"
                            />
                            <Input
                              type="number"
                              step="0.1"
                              min="0"
                              value={entry.hours || ""}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                setEditCustomEntries((prev) =>
                                  prev.map((p) =>
                                    p.id === entry.id
                                      ? { ...p, hours: isNaN(v) ? 0 : v }
                                      : p
                                  )
                                );
                              }}
                              className="w-20"
                            />
                            <span className="text-xs text-muted-foreground">h</span>
                            <label className="flex items-center gap-1.5 text-xs">
                              <input
                                type="checkbox"
                                checked={entry.paid}
                                onChange={(e) =>
                                  setEditCustomEntries((prev) =>
                                    prev.map((p) =>
                                      p.id === entry.id ? { ...p, paid: e.target.checked } : p
                                    )
                                  )
                                }
                                className="rounded border-border accent-accent"
                              />
                              Vergütet
                            </label>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() =>
                                setEditCustomEntries((prev) => prev.filter((p) => p.id !== entry.id))
                              }
                              aria-label="Entfernen"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        ))}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setEditCustomEntries((prev) => [
                              ...prev,
                              {
                                id: crypto.randomUUID(),
                                label: "",
                                hours: 0,
                                paid: false,
                              },
                            ])
                          }
                        >
                          <Plus className="size-4 mr-1" />
                          Eintrag hinzufügen
                        </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mb-6 border-t-2 border-border pt-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Lohn</h2>
              <div className="space-y-2">
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-b border-border pb-1 text-xs">
                  <span className="text-muted-foreground">Sätze</span>
                  <span className="text-muted-foreground text-right">Pro Stunde</span>
                  <span className="text-muted-foreground text-right">Pro Monat</span>
                </div>
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                  <span>Arbeitslohn</span>
                  <span className="font-mono text-right">{formatCurrency(employee.hourlyWage)}</span>
                  <span className="font-mono text-right">{formatCurrency(displayPayroll!.workingWage)}</span>
                </div>
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                  <span>Ferienzuschlag {getHolidayAllowancePercent(employee).toFixed(2)}%</span>
                  <span className="font-mono text-right">
                    {formatCurrency(displayPayroll!.holidayAllowance / (displayHours || 1))}
                  </span>
                  <span className="font-mono text-right">{formatCurrency(displayPayroll!.holidayAllowance)}</span>
                </div>
                {displayPayroll!.thirteenthMonth != null && displayPayroll!.thirteenthMonth > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>13. Monatslohn</span>
                    <span></span>
                    <span className="font-mono text-right">{formatCurrency(displayPayroll!.thirteenthMonth)}</span>
                  </div>
                )}
                {displayPayroll!.weekendAllowance != null && displayPayroll!.weekendAllowance > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>Wochenendzuschlag 50%</span>
                    <span></span>
                    <span className="font-mono text-right">{formatCurrency(displayPayroll!.weekendAllowance)}</span>
                  </div>
                )}
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-t-2 border-border pt-1 text-xs font-medium">
                  <span>Bruttolohn</span>
                  <span className="font-mono text-right">
                    {formatCurrency(displayPayroll!.grossWage / (displayHours || 1))}
                  </span>
                  <span className="font-mono text-right">{formatCurrency(displayPayroll!.grossWage)}</span>
                </div>
              </div>
            </div>

            <div className="mb-6 border-t-2 border-border pt-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Abzüge</h2>
              <div className="space-y-2">
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-b border-border pb-1 text-xs">
                  <span className="text-muted-foreground">Sätze</span>
                  <span className="text-muted-foreground text-right">Pro Stunde</span>
                  <span className="text-muted-foreground text-right">Pro Monat</span>
                </div>
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                  <span>AHV/IV/EO 5.300%</span>
                  <span className="font-mono text-right">
                    {formatCurrencyDeduction(displayPayroll!.ahvDeduction / (displayHours || 1))}
                  </span>
                  <span className="font-mono text-right">{formatCurrencyDeduction(displayPayroll!.ahvDeduction)}</span>
                </div>
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                  <span>ALV 1.10%</span>
                  <span className="font-mono text-right">
                    {formatCurrencyDeduction(displayPayroll!.alvDeduction / (displayHours || 1))}
                  </span>
                  <span className="font-mono text-right">{formatCurrencyDeduction(displayPayroll!.alvDeduction)}</span>
                </div>
                {effectiveE0N > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>Quellensteuerabzug E0N (5 %)</span>
                    <span className="font-mono text-right">
                      {formatCurrencyDeduction(effectiveE0N / (displayHours || 1))}
                    </span>
                    <span className="font-mono text-right">{formatCurrencyDeduction(effectiveE0N)}</span>
                  </div>
                )}
                {displayPayroll!.ktvDeduction > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>KTV</span>
                    <span className="font-mono text-right">
                      {formatCurrencyDeduction(displayPayroll!.ktvDeduction / (displayHours || 1))}
                    </span>
                    <span className="font-mono text-right">{formatCurrencyDeduction(displayPayroll!.ktvDeduction)}</span>
                  </div>
                )}
                {displayPayroll!.nbuDeduction > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>NBU</span>
                    <span className="font-mono text-right">
                      {formatCurrencyDeduction(displayPayroll!.nbuDeduction / (displayHours || 1))}
                    </span>
                    <span className="font-mono text-right">{formatCurrencyDeduction(displayPayroll!.nbuDeduction)}</span>
                  </div>
                )}
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-t-2 border-border pt-1 text-xs font-medium">
                  <span>Total Abzüge {totalDeductionRate.toFixed(2)}%</span>
                  <span className="font-mono text-right">
                    {formatCurrencyDeduction(totalDeductionsInclE0N / (displayHours || 1))}
                  </span>
                  <span className="font-mono text-right">{formatCurrencyDeduction(totalDeductionsInclE0N)}</span>
                </div>
              </div>
            </div>

            <div className="border-t-2 border-border pt-3">
              <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 text-sm font-semibold">
                <span>Nettolohn</span>
                <span></span>
                <span className="font-mono text-xs text-right">{formatCurrency(netPayrollAmount)}</span>
                <span></span>
              </div>
            </div>

            <div className="mt-8 border-t border-border pt-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Überweisung</h2>
              <div className="grid grid-cols-[minmax(0,9rem)_1fr_1fr] gap-1 text-xs">
                <div>
                  <p className="text-muted-foreground font-medium">Betrag</p>
                  <p className="font-mono mt-0.5">{formatCurrency(netPayrollAmount)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">IBAN</p>
                  <p className="font-mono mt-0.5 break-all">{employee.iban ?? "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">Name</p>
                  <p className="font-mono mt-0.5">{employee.firstName} {employee.lastName}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

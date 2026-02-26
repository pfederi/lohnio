"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  formatCurrency,
  formatCurrencyDeduction,
  getEffectiveWithholdingTaxE0N,
  getHolidayAllowancePercent,
  getMonthName,
  roundTo5Rappen,
} from "@/lib/utils/payroll-calculations";
import { usePayrollForm } from "@/lib/hooks/use-payroll-form";
import { useHourSubmissions } from "@/lib/hooks/use-hour-submissions";
import { useConfirm } from "@/components/confirm-provider";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";

export default function PayrollPage() {
  const router = useRouter();
  const { confirm } = useConfirm();
  const { submissions: hourSubmissions, refetch: refetchHourSubmissions } = useHourSubmissions();
  const form = usePayrollForm({
    confirmOverwrite: () =>
      confirm({
        title: "Abrechnung überschreiben?",
        description:
          "Es existiert bereits eine Abrechnung für diesen Monat. Überschreiben?",
        confirmLabel: "Überschreiben",
      }),
  });

  const {
    data,
    selectedEmployeeId,
    setSelectedEmployeeId,
    month,
    setMonth,
    year,
    setYear,
    hours,
    setHours,
    weekendZuschlag,
    setWeekendZuschlag,
    weekendHours,
    setWeekendHours,
    customEntries,
    setCustomEntries,
    calculatedPayroll,
    handleSave,
    handleDelete,
    selectedEmployee,
    currentMonthEntries,
    yearOptions,
    singleEmployee,
  } = form;

  useEffect(() => {
    if (!form.loading && form.data) {
      refetchHourSubmissions();
    }
  }, [form.loading, form.data, refetchHourSubmissions, selectedEmployeeId, month, year]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && !form.loading && form.data) {
        refetchHourSubmissions();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [form.loading, form.data, refetchHourSubmissions]);

  if (form.loading || !form.data) {
    return <LoadingSpinner />;
  }

  const matchingSubmission = selectedEmployeeId && hourSubmissions.find(
    (s) =>
      s.employeeId === selectedEmployeeId &&
      s.period.month === month &&
      s.period.year === year
  );
  /** Nur ausgewählter Mitarbeiter und ausgewählter Monat/Jahr. */
  const submissionsForSelected =
    selectedEmployeeId &&
    hourSubmissions.filter(
      (s) =>
        s.employeeId === selectedEmployeeId &&
        s.period.month === month &&
        s.period.year === year
    );

  return (
    <div className="bg-background">
      <main className="container mx-auto max-w-6xl px-8 py-10 sm:px-6 sm:py-16 md:px-8 lg:px-12">
        <section className="mb-16">
          <div className="inline-flex items-center gap-3 rounded-full border border-accent/30 bg-accent/5 px-5 py-2 mb-8">
            <span className="h-2 w-2 rounded-full bg-accent" />
            <span className="font-mono text-xs uppercase tracking-[0.15em] text-accent">
              Neue Abrechnung
            </span>
          </div>
          <h1 className="text-4xl font-normal tracking-tight text-foreground md:text-5xl lg:text-6xl mb-6">
            Lohnabrechnung erstellen
          </h1>
        </section>

        <div className="grid gap-0 lg:gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card className="mb-6 lg:mb-8">
              <CardHeader>
                <CardTitle className="text-2xl font-semibold">
                  Neue Lohnabrechnung
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSave();
                  }}
                  className="space-y-6"
                >
                  {singleEmployee ? (
                    <div>
                      <Label htmlFor="employee">Person</Label>
                      <div className="mt-2 p-3 border border-border rounded-lg bg-muted/50">
                        <p className="text-sm font-medium">
                          {data!.employees[0].firstName} {data!.employees[0].lastName}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <Label htmlFor="employee">Person</Label>
                      <Select
                        value={selectedEmployeeId}
                        onValueChange={setSelectedEmployeeId}
                        required
                      >
                        <SelectTrigger id="employee" className="w-full">
                          <SelectValue placeholder="Person wählen" />
                        </SelectTrigger>
                        <SelectContent>
                          {data!.employees.map((employee) => (
                            <SelectItem key={employee.id} value={employee.id}>
                              {employee.firstName} {employee.lastName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <Label htmlFor="month">Monat</Label>
                      <Select
                        value={month.toString()}
                        onValueChange={(v) => setMonth(parseInt(v))}
                        required
                      >
                        <SelectTrigger id="month" className="w-full">
                          <SelectValue placeholder={getMonthName(month)}>
                            {getMonthName(month)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                            <SelectItem key={m} value={m.toString()}>
                              {getMonthName(m)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="year">Jahr</Label>
                      <Select
                        value={year.toString()}
                        onValueChange={(v) => setYear(parseInt(v))}
                        required
                      >
                        <SelectTrigger id="year" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {yearOptions.map((y) => (
                            <SelectItem key={y} value={y.toString()}>
                              {y}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {matchingSubmission && (
                    <div className="rounded-lg border border-accent/30 bg-accent/5 p-4">
                      <p className="text-sm font-medium text-foreground">
                        Von Mitarbeiter gemeldet (kumuliert): {matchingSubmission.totalHours} h
                        {matchingSubmission.totalWeekendHours > 0 &&
                          `, davon ${matchingSubmission.totalWeekendHours} h Wochenendstunden`}
                        {matchingSubmission.submissionCount > 1 &&
                          ` (${matchingSubmission.submissionCount} Meldungen)`}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Zuletzt gemeldet am{" "}
                        {new Date(matchingSubmission.lastSubmittedAt).toLocaleDateString("de-CH")}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => {
                          setHours(String(matchingSubmission.totalHours));
                          const wh = matchingSubmission.totalWeekendHours;
                          if (wh > 0) {
                            setWeekendZuschlag(true);
                            setWeekendHours(String(wh));
                          } else {
                            setWeekendZuschlag(false);
                            setWeekendHours("");
                          }
                        }}
                      >
                        Kumulierte Stunden übernehmen
                      </Button>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="hours">Anzahl Stunden</Label>
                    <Input
                      id="hours"
                      type="number"
                      step="0.1"
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      required
                      min="0"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="weekendZuschlag"
                      checked={weekendZuschlag}
                      onChange={(e) => {
                        setWeekendZuschlag(e.target.checked);
                        if (!e.target.checked) form.setWeekendHours("");
                      }}
                      className="-mt-1 h-4 w-4 shrink-0 rounded border-border accent-accent"
                    />
                    <Label htmlFor="weekendZuschlag" className="mb-0 cursor-pointer font-normal leading-normal">
                      Wochenendzuschlag (50 % auf Wochenendstunden)
                    </Label>
                  </div>
                  {weekendZuschlag && (
                    <div>
                      <Label htmlFor="weekendHours">Am Wochenende geleistete Stunden</Label>
                      <Input
                        id="weekendHours"
                        type="number"
                        step="0.1"
                        min="0"
                        value={weekendHours}
                        onChange={(e) => form.setWeekendHours(e.target.value)}
                        placeholder="z.B. 3"
                        className="mt-2 max-w-[12rem]"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Label>Zusätzliche Einträge (optional)</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCustomEntries((prev) => [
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
                        <Plus className="size-4" />
                        Eintrag hinzufügen
                      </Button>
                    </div>
                    <p className="mb-3 text-xs text-muted-foreground">
                      z. B. Krankheit vergütet/nicht vergütet, Ferien – frei wählbarer Text
                    </p>
                    {customEntries.length > 0 && (
                      <div className="space-y-3 rounded-lg border border-border p-4">
                        {customEntries.map((entry, idx) => (
                          <div
                            key={entry.id}
                            className="flex flex-wrap items-end gap-3 gap-y-2"
                          >
                            <div className="min-w-0 flex-1">
                              <Label htmlFor={`custom-label-${entry.id}`} className="text-xs">
                                Bezeichnung
                              </Label>
                              <Input
                                id={`custom-label-${entry.id}`}
                                type="text"
                                value={entry.label}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setCustomEntries((prev) =>
                                    prev.map((p) =>
                                      p.id === entry.id ? { ...p, label: v } : p
                                    )
                                  );
                                }}
                                placeholder="z. B. Krankheit vergütet"
                                className="mt-1"
                              />
                            </div>
                            <div className="w-24">
                              <Label htmlFor={`custom-hours-${entry.id}`} className="text-xs">
                                Stunden
                              </Label>
                              <Input
                                id={`custom-hours-${entry.id}`}
                                type="number"
                                step="0.1"
                                min="0"
                                value={entry.hours || ""}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  setCustomEntries((prev) =>
                                    prev.map((p) =>
                                      p.id === entry.id
                                        ? { ...p, hours: isNaN(v) ? 0 : v }
                                        : p
                                    )
                                  );
                                }}
                                className="mt-1"
                              />
                            </div>
                            <div className="flex items-center gap-2 pb-2">
                              <input
                                type="checkbox"
                                id={`custom-paid-${entry.id}`}
                                checked={entry.paid}
                                onChange={(e) =>
                                  setCustomEntries((prev) =>
                                    prev.map((p) =>
                                      p.id === entry.id
                                        ? { ...p, paid: e.target.checked }
                                        : p
                                    )
                                  )
                                }
                                className="h-4 w-4 rounded border-border accent-accent"
                              />
                              <Label
                                htmlFor={`custom-paid-${entry.id}`}
                                className="cursor-pointer text-xs font-normal"
                              >
                                Vergütet
                              </Label>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              className="shrink-0 text-destructive hover:text-destructive"
                              onClick={() =>
                                setCustomEntries((prev) =>
                                  prev.filter((p) => p.id !== entry.id)
                                )
                              }
                              aria-label="Eintrag entfernen"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {selectedEmployee && (
                    <div className="border-t border-border pt-6">
                      <p className="text-sm text-muted-foreground">
                        Stundenlohn: {formatCurrency(selectedEmployee.hourlyWage)}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                    <Button type="submit" disabled={!calculatedPayroll} className="w-full sm:w-auto">
                      Lohnabrechnung speichern
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.push("/")}
                      className="w-full sm:w-auto"
                    >
                      Abbrechen
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {calculatedPayroll && selectedEmployee && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl font-semibold">
                    Berechnung
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 text-base">
                    <div className="flex justify-between border-b border-border pb-2">
                      <span>Arbeitslohn</span>
                      <span className="font-mono">{formatCurrency(calculatedPayroll.workingWage)}</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-2">
                      <span>Ferienzuschlag ({getHolidayAllowancePercent(selectedEmployee).toFixed(2)}%)</span>
                      <span className="font-mono">{formatCurrency(calculatedPayroll.holidayAllowance)}</span>
                    </div>
                    {month === 12 && calculatedPayroll.thirteenthMonth != null && calculatedPayroll.thirteenthMonth > 0 && (
                      <div className="flex justify-between border-b border-border pb-2">
                        <span>13. Monatslohn</span>
                        <span className="font-mono">{formatCurrency(calculatedPayroll.thirteenthMonth)}</span>
                      </div>
                    )}
                    {calculatedPayroll.weekendAllowance != null && calculatedPayroll.weekendAllowance > 0 && (
                      <div className="flex justify-between border-b border-border pb-2">
                        <span>Wochenendzuschlag (50%)</span>
                        <span className="font-mono">{formatCurrency(calculatedPayroll.weekendAllowance)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-border pt-2 font-medium">
                      <span>Bruttolohn</span>
                      <span className="font-mono">{formatCurrency(calculatedPayroll.grossWage)}</span>
                    </div>
                    <div className="space-y-2 pt-4">
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>AHV/IV/EO (5.300%)</span>
                        <span className="font-mono">{formatCurrencyDeduction(calculatedPayroll.ahvDeduction)}</span>
                      </div>
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>ALV (1.10%)</span>
                        <span className="font-mono">{formatCurrencyDeduction(calculatedPayroll.alvDeduction)}</span>
                      </div>
                      <div className="flex justify-between border-t border-border pt-2 text-sm">
                        <span>Total Abzüge</span>
                        <span className="font-mono">{formatCurrencyDeduction(calculatedPayroll.totalDeductions)}</span>
                      </div>
                    </div>
                    <div className="flex justify-between border-t-2 border-border pt-4 text-xl font-medium">
                      <span>Nettolohn</span>
                      <span className="font-mono">
                        {formatCurrency(
                          roundTo5Rappen(
                            calculatedPayroll.netWage -
                              (selectedEmployee
                                ? getEffectiveWithholdingTaxE0N(
                                    { period: { month, year }, grossWage: calculatedPayroll.grossWage },
                                    selectedEmployee
                                  )
                                : 0)
                          )
                        )}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            {selectedEmployeeId &&
              submissionsForSelected &&
              submissionsForSelected.length > 0 && (
              <Card className="gap-2">
                <CardHeader className="pb-0">
                  <CardTitle className="text-xl font-semibold">
                    Übersicht Stundeneingaben
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {selectedEmployee
                      ? `Stundeneingaben von ${selectedEmployee.firstName} ${selectedEmployee.lastName} für ${getMonthName(month)} ${year}.`
                      : null}
                  </p>
                </CardHeader>
                <CardContent className="pt-0">
                  {submissionsForSelected.map((s) => (
                    <div key={s.id} className="space-y-3 text-sm">
                      <ul className="list-none space-y-2 border-t border-border pt-3 text-muted-foreground">
                        {(Array.isArray(s.entries) ? s.entries : []).map((e, i) => (
                          <li key={i}>
                            Gemeldet am{" "}
                            {new Date(e.submittedAt).toLocaleDateString("de-CH", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            })}
                            : {e.hours} h
                            {e.weekendHours > 0 && `, ${e.weekendHours} h Wochenende`}
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs text-muted-foreground">
                        Total: {s.totalHours} h
                        {s.totalWeekendHours > 0 && `, davon ${s.totalWeekendHours} h Wochenende`}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setHours(String(s.totalHours));
                          const wh = s.totalWeekendHours;
                          if (wh > 0) {
                            setWeekendZuschlag(true);
                            setWeekendHours(String(wh));
                          } else {
                            setWeekendZuschlag(false);
                            setWeekendHours("");
                          }
                        }}
                      >
                        Stunden übernehmen
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
            <Card className="gap-2">
              <CardHeader className="pb-0">
                <CardTitle className="text-xl font-semibold">
                  {getMonthName(month)} {year}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {currentMonthEntries.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Noch keine Abrechnungen für diesen Monat.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {currentMonthEntries.map((entry) => {
                      const employee = data!.employees.find((e) => e.id === entry.employeeId);
                      const netPayroll =
                        employee != null
                          ? roundTo5Rappen(
                              entry.netWage - getEffectiveWithholdingTaxE0N(entry, employee)
                            )
                          : roundTo5Rappen(entry.netWage);
                      return (
                        <div
                          key={entry.id}
                          className="border-b border-border pb-4 last:border-0"
                        >
                          {entry.paid && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/10 px-2.5 py-0.5 text-xs font-medium text-green-700 mb-2">
                              <CheckCircle2 className="size-3" />
                              Bezahlt
                            </span>
                          )}
                          <p className="text-sm font-medium">
                            {employee?.firstName} {employee?.lastName}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground mt-1">
                            {entry.hours}h · {formatCurrency(netPayroll)}
                          </p>
                          <div className="mt-5 flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/payroll/${entry.id}`)}
                            >
                              Anzeigen
                            </Button>
                            {!entry.paid && (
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
                                  if (ok) handleDelete(entry);
                                }}
                              >
                                <Trash2 className="size-4" />
                                Löschen
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

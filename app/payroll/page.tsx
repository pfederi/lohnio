"use client";

import { useEffect, useState } from "react";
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
import { saveData } from "@/lib/utils/data-storage";
import { calculatePayroll, formatCurrency, formatCurrencyDeduction, getEffectiveWithholdingTaxE0N, getHolidayAllowancePercent, getMonthName, roundTo5Rappen } from "@/lib/utils/payroll-calculations";
import type { PayrollData, PayrollEntry } from "@/lib/data/schema";
import { ArrowLeft, CheckCircle2, Trash2 } from "lucide-react";
import { usePayrollData } from "@/lib/hooks/use-payroll-data";
import { showError, showSuccess } from "@/lib/utils/toast";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

export default function PayrollPage() {
  const router = useRouter();
  const { data, setData, loading } = usePayrollData();
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [month, setMonth] = useState<number>(new Date().getMonth() + 1);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [hours, setHours] = useState<string>("");
  const [weekendZuschlag, setWeekendZuschlag] = useState(false);
  const [weekendHours, setWeekendHours] = useState<string>("");
  const [calculatedPayroll, setCalculatedPayroll] = useState<ReturnType<typeof calculatePayroll> | null>(null);

  useEffect(() => {
    if (data && data.employees.length === 1) {
      setSelectedEmployeeId(data.employees[0].id);
    }
  }, [data]);

  useEffect(() => {
    if (selectedEmployeeId && hours && parseFloat(hours) > 0 && data) {
      const employee = data.employees.find((e) => e.id === selectedEmployeeId);
      if (employee) {
        const yearEntries = month === 12
          ? data.payrollEntries.filter(
              (e) => e.employeeId === selectedEmployeeId && e.period.year === year
            )
          : undefined;
        const wHours = weekendZuschlag && weekendHours ? parseFloat(weekendHours) : 0;
        const payroll = calculatePayroll(employee, parseFloat(hours), month, year, yearEntries, wHours >= 0 ? wHours : 0);
        setCalculatedPayroll(payroll);
      }
    } else {
      setCalculatedPayroll(null);
    }
  }, [selectedEmployeeId, hours, month, year, data, weekendZuschlag, weekendHours]);

  const handleSave = async () => {
    if (!data || !selectedEmployeeId || !hours || !calculatedPayroll) return;

    // Prüfen ob bereits eine Abrechnung für diesen Monat existiert
    const existingEntry = data.payrollEntries.find(
      (e) =>
        e.employeeId === selectedEmployeeId &&
        e.period.month === month &&
        e.period.year === year
    );

    if (existingEntry) {
      if (!confirm("Es existiert bereits eine Abrechnung für diesen Monat. Überschreiben?")) {
        return;
      }
    }

    const newEntry: PayrollEntry = {
      id: existingEntry?.id || `payroll-${Date.now()}`,
      employeeId: selectedEmployeeId,
      period: {
        month,
        year,
      },
      ...calculatedPayroll,
      paid: existingEntry?.paid || false,
      paidAt: existingEntry?.paidAt,
      createdAt: existingEntry?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedData: PayrollData = {
      ...data,
      payrollEntries: existingEntry
        ? data.payrollEntries.map((e) => (e.id === existingEntry.id ? newEntry : e))
        : [...data.payrollEntries, newEntry],
    };

    try {
      await saveData(updatedData);
      setData(updatedData);
      showSuccess("Lohnabrechnung erstellt");
      router.push(`/payroll/${newEntry.id}`);
    } catch (error) {
      showError("Fehler beim Speichern der Lohnabrechnung", error);
    }
  };

  const handleLoadExisting = (entry: PayrollEntry) => {
    setSelectedEmployeeId(entry.employeeId);
    setMonth(entry.period.month);
    setYear(entry.period.year);
    setHours(entry.hours.toString());
    setWeekendZuschlag((entry.weekendHours ?? 0) > 0);
    setWeekendHours((entry.weekendHours ?? 0).toString());
  };

  const handleDelete = async (entry: PayrollEntry) => {
    if (!data) return;
    if (entry.paid) {
      showError("Bezahlte Lohnabrechnungen können nicht gelöscht werden.");
      return;
    }
    if (!confirm("Diese Lohnabrechnung wirklich löschen? Dieser Vorgang kann nicht rückgängig gemacht werden.")) {
      return;
    }

    const updatedData: PayrollData = {
      ...data,
      payrollEntries: data.payrollEntries.filter((e) => e.id !== entry.id),
    };

    try {
      await saveData(updatedData);
      setData(updatedData);
      showSuccess("Lohnabrechnung gelöscht");
    } catch (error) {
      showError("Fehler beim Löschen", error);
    }
  };

  if (loading || !data) {
    return <LoadingSpinner />;
  }

  const selectedEmployee = data.employees.find((e) => e.id === selectedEmployeeId);
  const currentYearEntries = data.payrollEntries.filter((e) => e.period.year === year);
  const currentMonthEntries = currentYearEntries.filter((e) => e.period.month === month);

  return (
    <div className="bg-background">
      <main className="container mx-auto max-w-6xl px-6 py-16 md:px-8 lg:px-12">
        {/* Header */}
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

        <div className="grid gap-12 lg:grid-cols-3">
          {/* Formular */}
          <div className="lg:col-span-2">
            <Card className="mb-8">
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
                  {data.employees.length === 1 ? (
                    <div>
                      <Label htmlFor="employee">Person</Label>
                      <div className="mt-2 p-3 border border-border rounded-lg bg-muted/50">
                        <p className="text-sm font-medium">
                          {data.employees[0].firstName} {data.employees[0].lastName}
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
                          {data.employees.map((employee) => (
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
                          {(() => {
                            // Alle Jahre aus PayrollEntries extrahieren
                            const years = data
                              ? Array.from(
                                  new Set(data.payrollEntries.map((e) => e.period.year))
                                ).sort((a, b) => b - a)
                              : [];
                            // Aktuelles Jahr hinzufügen, falls nicht vorhanden
                            const currentYear = new Date().getFullYear();
                            if (!years.includes(currentYear)) {
                              years.unshift(currentYear);
                            }
                            // Mindestens 5 Jahre zurück und 2 Jahre voraus
                            const minYear = Math.min(...years, currentYear - 5);
                            const maxYear = Math.max(...years, currentYear + 1);
                            const allYears = Array.from(
                              { length: maxYear - minYear + 1 },
                              (_, i) => minYear + i
                            ).reverse();
                            return allYears.map((y) => (
                              <SelectItem key={y} value={y.toString()}>
                                {y}
                              </SelectItem>
                            ));
                          })()}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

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
                        if (!e.target.checked) setWeekendHours("");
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
                        onChange={(e) => setWeekendHours(e.target.value)}
                        placeholder="z.B. 3"
                        className="mt-2 max-w-[12rem]"
                      />
                    </div>
                  )}

                  {selectedEmployee && (
                    <div className="border-t border-border pt-6">
                      <p className="text-sm text-muted-foreground">
                        Stundenlohn: {formatCurrency(selectedEmployee.hourlyWage)}
                      </p>
                    </div>
                  )}

                  <div className="flex gap-4">
                    <Button type="submit" disabled={!calculatedPayroll}>
                      Lohnabrechnung speichern
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.push("/")}
                    >
                      Abbrechen
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Berechnung Vorschau */}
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
                        {(() => {
                          const emp = data?.employees.find((e) => e.id === selectedEmployeeId);
                          const e0n = emp
                            ? getEffectiveWithholdingTaxE0N(
                                {
                                  period: { month, year },
                                  grossWage: calculatedPayroll.grossWage,
                                },
                                emp
                              )
                            : 0;
                          return formatCurrency(
                            roundTo5Rappen(
                              calculatedPayroll.netWage - e0n
                            )
                          );
                        })()}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Bestehende Abrechnungen */}
          <div>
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
                      const employee = data.employees.find((e) => e.id === entry.employeeId);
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
                                onClick={() => handleDelete(entry)}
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

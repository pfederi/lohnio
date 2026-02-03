"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { calculatePayroll, formatCurrency, formatCurrencyDeduction, getMonthName, getEffectiveWithholdingTaxE0N, getHolidayAllowancePercent, roundTo5Rappen } from "@/lib/utils/payroll-calculations";
import type { PayrollData, PayrollEntry } from "@/lib/data/schema";
import { ArrowLeft, FileDown, Edit2, Check, X, CheckCircle2, Download, Trash2 } from "lucide-react";
import { generatePayrollPDF } from "@/lib/utils/pdf-generator";
import { downloadPain001XML } from "@/lib/utils/pain001-generator";
import { usePayrollData } from "@/lib/hooks/use-payroll-data";
import { showError, showSuccess } from "@/lib/utils/toast";

export default function PayrollDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { data, setData, loading } = usePayrollData();
  const [payrollEntry, setPayrollEntry] = useState<PayrollEntry | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editHours, setEditHours] = useState<string>("");
  const [editWeekendHours, setEditWeekendHours] = useState<string>("");
  const [previewPayroll, setPreviewPayroll] = useState<ReturnType<typeof calculatePayroll> | null>(null);

  useEffect(() => {
    if (data && params.id) {
      const entry = data.payrollEntries.find((e) => e.id === params.id);
      if (entry) {
        setPayrollEntry(entry);
        setEditHours(entry.hours.toString());
        setEditWeekendHours((entry.weekendHours ?? 0).toString());
        setPreviewPayroll(null);
      }
    }
  }, [data, params.id]);

  // Automatische Neuberechnung beim Ändern der Stunden im Bearbeitungsmodus
  useEffect(() => {
    if (isEditing && data && payrollEntry && editHours) {
      const employee = data.employees.find((e) => e.id === payrollEntry.employeeId);
      if (employee) {
        const newHours = parseFloat(editHours);
        if (!isNaN(newHours) && newHours > 0) {
          // Für Dezember: Berechne 13. Monatslohn aus anderen Monaten des Jahres
          const yearEntries = payrollEntry.period.month === 12
            ? data.payrollEntries.filter(
                (e) => e.employeeId === payrollEntry.employeeId && 
                       e.period.year === payrollEntry.period.year &&
                       e.id !== payrollEntry.id // Aktuellen Eintrag ausschließen
              )
            : undefined;
          
          const wHours = parseFloat(editWeekendHours);
          const weekendHoursVal = !isNaN(wHours) && wHours > 0 ? wHours : 0;
          const calculated = calculatePayroll(
            employee,
            newHours,
            payrollEntry.period.month,
            payrollEntry.period.year,
            yearEntries,
            weekendHoursVal
          );
          setPreviewPayroll(calculated);
        } else {
          setPreviewPayroll(null);
        }
      }
    } else {
      setPreviewPayroll(null);
    }
  }, [isEditing, editHours, editWeekendHours, data, payrollEntry]);

  const handleGeneratePDF = () => {
    if (!data || !payrollEntry || !employee) return;
    generatePayrollPDF(payrollEntry, employee, data.employer);
  };

  const handleDownloadPain001 = () => {
    if (!data || !payrollEntry || !employee) return;
    downloadPain001XML(payrollEntry, employee, data.employer);
  };

  const handleMarkAsPaid = async () => {
    if (!data || !payrollEntry) return;

    const updatedEntry: PayrollEntry = {
      ...payrollEntry,
      paid: true,
      paidAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedData: PayrollData = {
      ...data,
      payrollEntries: data.payrollEntries.map((e) =>
        e.id === payrollEntry.id ? updatedEntry : e
      ),
    };

    try {
      await saveData(updatedData);
      setData(updatedData);
      setPayrollEntry(updatedEntry);
      showSuccess("Als bezahlt markiert");
    } catch (error) {
      showError("Fehler beim Speichern", error);
    }
  };

  const handleDelete = async () => {
    if (!data || !payrollEntry) return;
    if (payrollEntry.paid) {
      showError("Bezahlte Lohnabrechnungen können nicht gelöscht werden.");
      return;
    }
    if (!confirm("Diese Lohnabrechnung wirklich löschen? Dieser Vorgang kann nicht rückgängig gemacht werden.")) {
      return;
    }

    const updatedData: PayrollData = {
      ...data,
      payrollEntries: data.payrollEntries.filter((e) => e.id !== payrollEntry.id),
    };

    try {
      await saveData(updatedData);
      setData(updatedData);
      showSuccess("Lohnabrechnung gelöscht");
      router.push("/payroll");
    } catch (error) {
      showError("Fehler beim Löschen", error);
    }
  };

  const handleSaveEdit = async () => {
    if (!data || !payrollEntry || !editHours) return;

    const employee = data.employees.find((e) => e.id === payrollEntry.employeeId);
    if (!employee) return;

    const newHours = parseFloat(editHours);
    if (isNaN(newHours) || newHours <= 0) {
      showError("Bitte geben Sie eine gültige Anzahl Stunden ein");
      return;
    }

    // Für Dezember: Berechne 13. Monatslohn aus anderen Monaten des Jahres
    const yearEntries = payrollEntry.period.month === 12
      ? data.payrollEntries.filter(
          (e) => e.employeeId === payrollEntry.employeeId && 
                 e.period.year === payrollEntry.period.year &&
                 e.id !== payrollEntry.id // Aktuellen Eintrag ausschließen
        )
      : undefined;

    const wHours = parseFloat(editWeekendHours);
    const weekendHoursVal = !isNaN(wHours) && wHours > 0 ? wHours : 0;
    const calculatedPayroll = calculatePayroll(
      employee,
      newHours,
      payrollEntry.period.month,
      payrollEntry.period.year,
      yearEntries,
      weekendHoursVal
    );

    const updatedEntry: PayrollEntry = {
      ...payrollEntry,
      ...calculatedPayroll,
      updatedAt: new Date().toISOString(),
    };

    const updatedData: PayrollData = {
      ...data,
      payrollEntries: data.payrollEntries.map((e) =>
        e.id === payrollEntry.id ? updatedEntry : e
      ),
    };

    try {
      await saveData(updatedData);
      setData(updatedData);
      setPayrollEntry(updatedEntry);
      setIsEditing(false);
      showSuccess("Lohnabrechnung aktualisiert");
    } catch (error) {
      showError("Fehler beim Speichern", error);
    }
  };

  const handleCancelEdit = () => {
    if (payrollEntry) {
      setEditHours(payrollEntry.hours.toString());
    }
    setIsEditing(false);
  };

  if (!data || !payrollEntry) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-base">Lohnabrechnung nicht gefunden</p>
      </div>
    );
  }

  const employee = data.employees.find((e) => e.id === payrollEntry.employeeId);
  if (!employee) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-base">Person nicht gefunden</p>
      </div>
    );
  }

  // Verwende Preview-Werte wenn im Bearbeitungsmodus, sonst Original-Werte
  const displayPayroll = previewPayroll || payrollEntry;
  const displayHours = previewPayroll ? parseFloat(editHours) : payrollEntry.hours;

  const effectiveE0N =
    employee != null
      ? getEffectiveWithholdingTaxE0N(
          { period: payrollEntry.period, grossWage: displayPayroll.grossWage },
          employee
        )
      : 0;

  const totalDeductionsInclE0N = displayPayroll.totalDeductions + effectiveE0N;
  const totalDeductionRate =
    (totalDeductionsInclE0N / displayPayroll.grossWage) * 100;
  const netPayrollAmount = roundTo5Rappen(displayPayroll.netWage - effectiveE0N);

  const canEdit = !payrollEntry.paid;

  return (
    <div className="min-h-screen bg-background">
      {/* Action Bar - nicht im Druck, sticky unter Navigation */}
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
                    <Button variant="outline" size="sm" onClick={handleDelete} className="text-destructive hover:text-destructive">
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

      {/* Lohnabrechnung */}
      <main className="container mx-auto max-w-4xl px-6 py-12 md:px-8 lg:px-12 print:py-8">
        <Card className="border-2 border-border">
          <CardContent className="p-6 md:p-8">
            {/* Header */}
            <div className="mb-6">
              <h1 className="text-2xl font-normal tracking-tight text-foreground md:text-3xl">
                Lohnabrechnung {getMonthName(payrollEntry.period.month)} {payrollEntry.period.year}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.employer.city}, {new Date(payrollEntry.createdAt).toLocaleDateString("de-CH")}
              </p>
            </div>

            {/* Arbeitgeber & Arbeitnehmer */}
            <div className="mb-6 grid gap-6 border-t-2 border-border pt-4 md:grid-cols-2">
              <div>
                <h2 className="mb-2 text-sm font-semibold text-foreground">
                  {data.employer.gender === "female" ? "Arbeitgeberin" : "Arbeitgeber"}
                </h2>
                <div className="text-xs leading-relaxed">
                  <p>{data.employer.firstName} {data.employer.lastName}</p>
                  <p>{data.employer.street}</p>
                  <p>
                    {data.employer.zipCode} {data.employer.city}
                  </p>
                </div>
              </div>
              <div>
                <h2 className="mb-2 text-sm font-semibold text-foreground">
                  {employee.gender === "female" ? "Arbeitnehmerin" : "Arbeitnehmer"}
                </h2>
                <div className="text-xs leading-relaxed">
                  <p>{employee.firstName} {employee.lastName}</p>
                  <p>{employee.street}</p>
                  <p>
                    {employee.zipCode} {employee.city}
                  </p>
                  <p className="mt-1 text-xs">
                    AHV-Nummer: {employee.ahvNumber}
                  </p>
                </div>
              </div>
            </div>

            {/* Grundlagen */}
            <div className="mb-6 border-t-2 border-border pt-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Grundlagen
              </h2>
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
                <div>
                  <Label htmlFor="hours" className={isEditing ? "" : "mb-0"}>
                    Anzahl Stunden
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
                    <p className="font-mono font-medium">{displayHours}</p>
                  )}
                </div>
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
              </div>
            </div>

            {/* Lohnberechnung */}
            <div className="mb-6 border-t-2 border-border pt-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Lohn
              </h2>
              <div className="space-y-2">
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-b border-border pb-1 text-xs">
                  <span className="text-muted-foreground">Sätze</span>
                  <span className="text-muted-foreground text-right">Pro Stunde</span>
                  <span className="text-muted-foreground text-right">Pro Monat</span>
                </div>
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                  <span>Arbeitslohn</span>
                  <span className="font-mono text-right">{formatCurrency(employee.hourlyWage)}</span>
                  <span className="font-mono text-right">{formatCurrency(displayPayroll.workingWage)}</span>
                </div>
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                  <span>Ferienzuschlag {getHolidayAllowancePercent(employee).toFixed(2)}%</span>
                  <span className="font-mono text-right">
                    {formatCurrency((displayPayroll.holidayAllowance / displayHours))}
                  </span>
                  <span className="font-mono text-right">{formatCurrency(displayPayroll.holidayAllowance)}</span>
                </div>
                {displayPayroll.thirteenthMonth != null && displayPayroll.thirteenthMonth > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>13. Monatslohn</span>
                    <span></span>
                    <span className="font-mono text-right">{formatCurrency(displayPayroll.thirteenthMonth)}</span>
                  </div>
                )}
                {displayPayroll.weekendAllowance != null && displayPayroll.weekendAllowance > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>Wochenendzuschlag 50%</span>
                    <span></span>
                    <span className="font-mono text-right">{formatCurrency(displayPayroll.weekendAllowance)}</span>
                  </div>
                )}
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-t-2 border-border pt-1 text-xs font-medium">
                  <span>Bruttolohn</span>
                  <span className="font-mono text-right">
                    {formatCurrency((displayPayroll.grossWage / displayHours))}
                  </span>
                  <span className="font-mono text-right">{formatCurrency(displayPayroll.grossWage)}</span>
                </div>
              </div>
            </div>

            {/* Abzüge */}
            <div className="mb-6 border-t-2 border-border pt-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Abzüge
              </h2>
              <div className="space-y-2">
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-b border-border pb-1 text-xs">
                  <span className="text-muted-foreground">Sätze</span>
                  <span className="text-muted-foreground text-right">Pro Stunde</span>
                  <span className="text-muted-foreground text-right">Pro Monat</span>
                </div>
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                  <span>AHV/IV/EO 5.300%</span>
                  <span className="font-mono text-right">
                    {formatCurrencyDeduction(displayPayroll.ahvDeduction / displayHours)}
                  </span>
                  <span className="font-mono text-right">{formatCurrencyDeduction(displayPayroll.ahvDeduction)}</span>
                </div>
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                  <span>ALV 1.10%</span>
                  <span className="font-mono text-right">
                    {formatCurrencyDeduction(displayPayroll.alvDeduction / displayHours)}
                  </span>
                  <span className="font-mono text-right">{formatCurrencyDeduction(displayPayroll.alvDeduction)}</span>
                </div>
                {effectiveE0N > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>Quellensteuerabzug E0N (5 %)</span>
                    <span className="font-mono text-right">
                      {formatCurrencyDeduction(effectiveE0N / displayHours)}
                    </span>
                    <span className="font-mono text-right">{formatCurrencyDeduction(effectiveE0N)}</span>
                  </div>
                )}
                {displayPayroll.ktvDeduction > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>KTV</span>
                    <span className="font-mono text-right">
                      {formatCurrencyDeduction(displayPayroll.ktvDeduction / displayHours)}
                    </span>
                    <span className="font-mono text-right">{formatCurrencyDeduction(displayPayroll.ktvDeduction)}</span>
                  </div>
                )}
                {displayPayroll.nbuDeduction > 0 && (
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 pb-1 text-xs">
                    <span>NBU</span>
                    <span className="font-mono text-right">
                      {formatCurrencyDeduction(displayPayroll.nbuDeduction / displayHours)}
                    </span>
                    <span className="font-mono text-right">{formatCurrencyDeduction(displayPayroll.nbuDeduction)}</span>
                  </div>
                )}
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-t-2 border-border pt-1 text-xs font-medium">
                  <span>Total Abzüge {totalDeductionRate.toFixed(2)}%</span>
                  <span className="font-mono text-right">
                    {formatCurrencyDeduction(totalDeductionsInclE0N / displayHours)}
                  </span>
                  <span className="font-mono text-right">{formatCurrencyDeduction(totalDeductionsInclE0N)}</span>
                </div>
              </div>
            </div>

            {/* Nettolohn (bereits minus Quellensteuer bei E0N) */}
            <div className="border-t-2 border-border pt-3">
              <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 text-sm font-semibold">
                <span>Nettolohn</span>
                <span></span>
                <span className="font-mono text-xs text-right">{formatCurrency(netPayrollAmount)}</span>
                <span></span>
              </div>
            </div>

            {/* Fusszeile: Überweisung */}
            <div className="mt-8 border-t border-border pt-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Überweisung</h2>
              <div className="grid grid-cols-[minmax(0,9rem)_1fr_1fr] gap-1 text-xs">
                <div>
                  <p className="text-muted-foreground font-medium">Betrag</p>
                  <p className="font-mono mt-0.5">{formatCurrency(netPayrollAmount)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">IBAN</p>
                  <p className="font-mono mt-0.5 break-all">{employee?.iban ?? "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">Name</p>
                  <p className="font-mono mt-0.5">{employee ? `${employee.firstName} ${employee.lastName}` : "—"}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

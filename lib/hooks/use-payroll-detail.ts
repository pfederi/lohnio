"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  calculatePayroll,
  getEffectiveWithholdingTaxE0N,
  roundTo5Rappen,
} from "@/lib/utils/payroll-calculations";
import type { PayrollData, PayrollEntry, PayrollCustomEntry } from "@/lib/data/schema";
import { saveData } from "@/lib/utils/data-storage";
import { usePayrollData } from "@/lib/hooks/use-payroll-data";
import { showError, showSuccess } from "@/lib/utils/toast";
import { generatePayrollPDF } from "@/lib/utils/pdf-generator";
import { downloadPain001XML } from "@/lib/utils/pain001-generator";

export type UsePayrollDetailOptions = {
  onBicWarning?: (message: string) => Promise<boolean>;
};

export function usePayrollDetail(options?: UsePayrollDetailOptions) {
  const router = useRouter();
  const params = useParams();
  const { data, setData } = usePayrollData();
  const [payrollEntry, setPayrollEntry] = useState<PayrollEntry | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editHours, setEditHours] = useState("");
  const [editWeekendHours, setEditWeekendHours] = useState("");
  const [editCustomEntries, setEditCustomEntries] = useState<PayrollCustomEntry[]>([]);
  const [previewPayroll, setPreviewPayroll] = useState<ReturnType<typeof calculatePayroll> | null>(null);

  useEffect(() => {
    if (data && params.id) {
      const entry = data.payrollEntries.find((e) => e.id === params.id);
      if (entry) {
        setPayrollEntry(entry);
        setEditHours(entry.hours.toString());
        setEditWeekendHours((entry.weekendHours ?? 0).toString());
        setEditCustomEntries(entry.customEntries ?? []);
        setPreviewPayroll(null);
      }
    }
  }, [data, params.id]);

  useEffect(() => {
    if (!isEditing || !data || !payrollEntry || !editHours) {
      setPreviewPayroll(null);
      return;
    }
    const employee = data.employees.find((e) => e.id === payrollEntry.employeeId);
    if (!employee) return;
    const newHours = parseFloat(editHours);
    if (isNaN(newHours) || newHours <= 0) {
      setPreviewPayroll(null);
      return;
    }
    const yearEntries =
      payrollEntry.period.month === 12
        ? data.payrollEntries.filter(
            (e) =>
              e.employeeId === payrollEntry.employeeId &&
              e.period.year === payrollEntry.period.year &&
              e.id !== payrollEntry.id
          )
        : undefined;
    const wHours = parseFloat(editWeekendHours);
    const weekendHoursVal = !isNaN(wHours) && wHours > 0 ? wHours : 0;
    const validEntries = editCustomEntries.filter((e) => e.label.trim() !== "" && e.hours > 0);
    const calculated = calculatePayroll(
      employee,
      newHours,
      payrollEntry.period.month,
      payrollEntry.period.year,
      yearEntries,
      weekendHoursVal,
      validEntries
    );
    setPreviewPayroll(calculated);
  }, [isEditing, editHours, editWeekendHours, editCustomEntries, data, payrollEntry]);

  const handleGeneratePDF = () => {
    if (!data || !payrollEntry) return;
    const emp = data.employees.find((e) => e.id === payrollEntry.employeeId);
    if (!emp) return;
    generatePayrollPDF(payrollEntry, emp, data.employer);
  };

  const handleDownloadPain001 = async () => {
    if (!data || !payrollEntry) return;
    const emp = data.employees.find((e) => e.id === payrollEntry.employeeId);
    if (!emp) return;
    await downloadPain001XML(
      payrollEntry,
      emp,
      data.employer,
      options?.onBicWarning
    );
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
    const yearEntries =
      payrollEntry.period.month === 12
        ? data.payrollEntries.filter(
            (e) =>
              e.employeeId === payrollEntry.employeeId &&
              e.period.year === payrollEntry.period.year &&
              e.id !== payrollEntry.id
          )
        : undefined;
    const wHours = parseFloat(editWeekendHours);
    const weekendHoursVal = !isNaN(wHours) && wHours > 0 ? wHours : 0;
    const validEntries = editCustomEntries.filter((e) => e.label.trim() !== "" && e.hours > 0);
    const calculatedPayroll = calculatePayroll(
      employee,
      newHours,
      payrollEntry.period.month,
      payrollEntry.period.year,
      yearEntries,
      weekendHoursVal,
      validEntries
    );
    const updatedEntry: PayrollEntry = {
      ...payrollEntry,
      ...calculatedPayroll,
      customEntries: validEntries.length > 0 ? validEntries : undefined,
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
      setEditWeekendHours((payrollEntry.weekendHours ?? 0).toString());
      setEditCustomEntries(payrollEntry.customEntries ?? []);
    }
    setIsEditing(false);
  };

  const employee = data?.employees.find((e) => e.id === payrollEntry?.employeeId) ?? null;

  const displayPayroll = previewPayroll ?? payrollEntry;
  const displayHours = previewPayroll ? parseFloat(editHours) : (payrollEntry?.hours ?? 0);
  const effectiveE0N =
    employee && payrollEntry && displayPayroll
      ? getEffectiveWithholdingTaxE0N(
          { period: payrollEntry.period, grossWage: displayPayroll.grossWage },
          employee
        )
      : 0;
  const totalDeductionsInclE0N =
    displayPayroll ? displayPayroll.totalDeductions + effectiveE0N : 0;
  const totalDeductionRate =
    displayPayroll && displayPayroll.grossWage > 0
      ? (totalDeductionsInclE0N / displayPayroll.grossWage) * 100
      : 0;
  const netPayrollAmount =
    displayPayroll ? roundTo5Rappen(displayPayroll.netWage - effectiveE0N) : 0;
  const canEdit = payrollEntry ? !payrollEntry.paid : false;

  return {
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
    previewPayroll,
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
  };
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { calculatePayroll } from "@/lib/utils/payroll-calculations";
import type { PayrollData, PayrollEntry, PayrollCustomEntry } from "@/lib/data/schema";
import { saveData } from "@/lib/utils/data-storage";
import { usePayrollData } from "@/lib/hooks/use-payroll-data";
import { showError, showSuccess } from "@/lib/utils/toast";
import { getAvailableYears } from "@/lib/utils/payroll-years";

export type UsePayrollFormOptions = {
  confirmOverwrite?: () => Promise<boolean>;
};

export function usePayrollForm(options?: UsePayrollFormOptions) {
  const router = useRouter();
  const { data, setData, loading } = usePayrollData();
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [month, setMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [hours, setHours] = useState<string>("");
  const [weekendZuschlag, setWeekendZuschlag] = useState(false);
  const [weekendHours, setWeekendHours] = useState<string>("");
  const [customEntries, setCustomEntries] = useState<PayrollCustomEntry[]>([]);
  const [calculatedPayroll, setCalculatedPayroll] = useState<ReturnType<typeof calculatePayroll> | null>(null);

  useEffect(() => {
    if (data?.employees.length === 1) {
      setSelectedEmployeeId(data.employees[0].id);
    }
  }, [data]);

  useEffect(() => {
    if (!selectedEmployeeId || !hours || parseFloat(hours) <= 0 || !data) {
      setCalculatedPayroll(null);
      return;
    }
    const employee = data.employees.find((e) => e.id === selectedEmployeeId);
    if (!employee) {
      setCalculatedPayroll(null);
      return;
    }
    const yearEntries =
      month === 12
        ? data.payrollEntries.filter(
            (e) => e.employeeId === selectedEmployeeId && e.period.year === year
          )
        : undefined;
    const wHours = weekendZuschlag && weekendHours ? parseFloat(weekendHours) : 0;
    const validEntries = customEntries.filter((e) => e.label.trim() !== "" && e.hours > 0);
    const payroll = calculatePayroll(
      employee,
      parseFloat(hours),
      month,
      year,
      yearEntries,
      wHours >= 0 ? wHours : 0,
      validEntries
    );
    setCalculatedPayroll(payroll);
  }, [selectedEmployeeId, hours, month, year, data, weekendZuschlag, weekendHours, customEntries]);

  const handleSave = async () => {
    if (!data || !selectedEmployeeId || !hours || !calculatedPayroll) return;
    const existingEntry = data.payrollEntries.find(
      (e) =>
        e.employeeId === selectedEmployeeId &&
        e.period.month === month &&
        e.period.year === year
    );
    if (existingEntry) {
      const ok = options?.confirmOverwrite
        ? await options.confirmOverwrite()
        : false;
      if (!ok) return;
    }
    const validEntries = customEntries.filter((e) => e.label.trim() !== "" && e.hours > 0);
    const newEntry: PayrollEntry = {
      id: existingEntry?.id ?? `payroll-${Date.now()}`,
      employeeId: selectedEmployeeId,
      period: { month, year },
      ...calculatedPayroll,
      ...(validEntries.length > 0 && { customEntries: validEntries }),
      paid: existingEntry?.paid ?? false,
      paidAt: existingEntry?.paidAt,
      createdAt: existingEntry?.createdAt ?? new Date().toISOString(),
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
    setCustomEntries(entry.customEntries ?? []);
  };

  const handleDelete = async (entry: PayrollEntry) => {
    if (!data) return;
    if (entry.paid) {
      showError("Bezahlte Lohnabrechnungen können nicht gelöscht werden.");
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

  const selectedEmployee = data?.employees.find((e) => e.id === selectedEmployeeId) ?? null;
  const currentYearEntries = data?.payrollEntries.filter((e) => e.period.year === year) ?? [];
  const currentMonthEntries = currentYearEntries.filter((e) => e.period.month === month);
  const yearOptions = data ? getAvailableYears(data.payrollEntries) : [];
  const singleEmployee = (data?.employees.length ?? 0) === 1;

  return {
    data,
    loading,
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
    handleLoadExisting,
    handleDelete,
    selectedEmployee,
    currentMonthEntries,
    yearOptions,
    singleEmployee,
  };
}

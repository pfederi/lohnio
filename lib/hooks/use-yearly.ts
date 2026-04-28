"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Employee, PayrollEntry } from "@/lib/data/schema";
import { fillLohnausweisForm } from "@/lib/utils/lohnausweis-fill-form";
import { usePayrollData } from "@/lib/hooks/use-payroll-data";
import { showError } from "@/lib/utils/toast";

const LOHNAUSWEIS_TEMPLATE_URL = "/dbst-form-11lohna-rechts-dfi-de.pdf";

export function useYearly() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data, loading } = usePayrollData();
  const currentYear = new Date().getFullYear();

  const yearFromUrl = searchParams.get("year");
  const selectedYear = yearFromUrl ? parseInt(yearFromUrl) : currentYear;
  const validYear = !isNaN(selectedYear) ? selectedYear : currentYear;

  const [hasInitialized, setHasInitialized] = useState(false);
  const [fillingOfficial, setFillingOfficial] = useState(false);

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

  const handleOfficialFormFill = async (employee: Employee, entries: PayrollEntry[]) => {
    if (!data) return;
    setFillingOfficial(true);
    try {
      const res = await fetch(LOHNAUSWEIS_TEMPLATE_URL);
      if (!res.ok)
        throw new Error(
          "Template nicht gefunden. Bitte lege das leere Lohnausweis-PDF unter public/dbst-form-11lohna-rechts-dfi-de.pdf ab."
        );
      const bytes = await res.arrayBuffer();
      const filled = await fillLohnausweisForm(bytes, {
        year: validYear,
        employee,
        employer: data.employer,
        entries,
      });
      const blob = new Blob([new Uint8Array(filled)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Lohnausweis_${validYear}_${employee.lastName}_ESTV.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      showError("Lohnausweis konnte nicht erstellt werden", err);
    } finally {
      setFillingOfficial(false);
    }
  };

  const years = data
    ? Array.from(
        new Set([
          ...data.payrollEntries.map((e) => e.period.year),
          currentYear,
          validYear,
        ])
      ).sort((a, b) => b - a)
    : [];

  const yearEntries = data?.payrollEntries.filter((e) => e.period.year === validYear) ?? [];

  const entriesByEmployee = yearEntries.reduce(
    (acc, entry) => {
      if (!acc[entry.employeeId]) acc[entry.employeeId] = [];
      acc[entry.employeeId].push(entry);
      return acc;
    },
    {} as Record<string, PayrollEntry[]>
  );

  return {
    data,
    loading,
    validYear,
    years,
    yearEntries,
    entriesByEmployee,
    handleYearChange,
    handleOfficialFormFill,
    fillingOfficial,
  };
}

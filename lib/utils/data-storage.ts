import { createClient } from "@/lib/supabase/client";
import { fetchPayrollData, savePayrollData } from "@/lib/supabase/payroll-db";
import type { PayrollData } from "@/lib/data/schema";

/**
 * Lädt Daten aus Supabase (nach Auth)
 */
export const loadData = async (): Promise<PayrollData | null> => {
  try {
    const supabase = createClient();
    return await fetchPayrollData(supabase);
  } catch (error) {
    console.error("Error loading data:", error);
    return null;
  }
};

/**
 * Speichert Daten in Supabase
 */
export const saveData = async (data: PayrollData): Promise<void> => {
  const supabase = createClient();
  await savePayrollData(supabase, data);
};

/**
 * Initialisiert leere Datenstruktur
 */
export const initializeData = (): PayrollData => {
  return {
    employer: {
      id: "employer-1",
      firstName: "",
      lastName: "",
      street: "",
      zipCode: "",
      city: "",
      country: "Schweiz",
      gender: "male",
    },
    employees: [],
    payrollEntries: [],
  };
};

/**
 * Lädt Daten oder gibt initiale Struktur zurück
 */
export const getData = async (): Promise<PayrollData> => {
  const loaded = await loadData();
  if (loaded) return loaded;
  return initializeData();
};

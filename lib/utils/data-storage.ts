import type { PayrollData } from "@/lib/data/schema";

/**
 * Lädt Daten aus der JSON-Datei über API
 */
export const loadData = async (): Promise<PayrollData | null> => {
  try {
    const response = await fetch("/api/payroll", {
      method: "GET",
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to load data");
    }

    const data = (await response.json()) as PayrollData;
    return data;
  } catch (error) {
    console.error("Error loading data:", error);
    return null;
  }
};

/**
 * Speichert Daten in die JSON-Datei über API
 */
export const saveData = async (data: PayrollData): Promise<void> => {
  try {
    const response = await fetch("/api/payroll", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error("Failed to save data");
    }
  } catch (error) {
    console.error("Error saving data:", error);
    throw error;
  }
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
 * Wrapper für einfachere Verwendung in Client-Komponenten
 */
export const getData = async (): Promise<PayrollData> => {
  const loaded = await loadData();
  if (loaded) return loaded;
  return initializeData();
};

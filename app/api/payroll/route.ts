import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import type { PayrollData } from "@/lib/data/schema";

const DATA_FILE_PATH = path.join(process.cwd(), "lib/data/payroll-data.json");

/**
 * GET - Lädt die Lohnabrechnungs-Daten
 */
export async function GET() {
  try {
    const fileContents = await fs.readFile(DATA_FILE_PATH, "utf8");
    const data = JSON.parse(fileContents) as PayrollData;
    
    // Migrieren: Füge `paid` Feld hinzu, falls es fehlt
    data.payrollEntries = data.payrollEntries.map((entry) => ({
      ...entry,
      paid: entry.paid ?? false,
    }));
    
    // Migrieren: Füge `gender` Feld hinzu, falls es fehlt
    if (!data.employer.gender) {
      data.employer.gender = "male";
    }
    data.employees = data.employees.map((employee) => ({
      ...employee,
      gender: employee.gender ?? "male",
      quellensteuerE0N: employee.quellensteuerE0N ?? false,
      quellensteuerE0NFrom: employee.quellensteuerE0NFrom ?? undefined,
      quellensteuerE0NTo: employee.quellensteuerE0NTo ?? undefined,
    }));
    
    return NextResponse.json(data);
  } catch (error) {
    // Wenn Datei nicht existiert, initiale Struktur zurückgeben
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      const initialData: PayrollData = {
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
      return NextResponse.json(initialData);
    }
    console.error("Error reading payroll data:", error);
    return NextResponse.json(
      { error: "Failed to read data" },
      { status: 500 }
    );
  }
}

/**
 * POST - Speichert die Lohnabrechnungs-Daten
 */
export async function POST(request: NextRequest) {
  try {
    const data = (await request.json()) as PayrollData;
    
    // Validierung der Datenstruktur
    if (!data.employer || !data.employees || !data.payrollEntries) {
      return NextResponse.json(
        { error: "Invalid data structure" },
        { status: 400 }
      );
    }

    // Daten in Datei schreiben
    await fs.writeFile(DATA_FILE_PATH, JSON.stringify(data, null, 2), "utf8");
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error saving payroll data:", error);
    return NextResponse.json(
      { error: "Failed to save data" },
      { status: 500 }
    );
  }
}

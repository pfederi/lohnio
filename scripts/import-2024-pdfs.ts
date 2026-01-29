/**
 * Import 2024 payroll: Liest geleistete Stunden aus den 2024-Lohnabrechnungs-PDFs
 * und fügt die Abrechnungen zu payroll-data.json hinzu.
 *
 * Ausführung: npm run import-2024  (oder npx tsx scripts/import-2024-pdfs.ts)
 *
 * Hinweis: Okt/Nov 2024 liefern in den vorliegenden PDFs keinen Text (z. B. Bild-PDFs).
 * Diese Monate können in der App manuell angelegt werden.
 */

import { PDFParse } from "pdf-parse";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import type { PayrollData, PayrollEntry } from "../lib/data/schema";
import { calculatePayroll } from "../lib/utils/payroll-calculations";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const dataPath = path.join(projectRoot, "lib/data/payroll-data.json");

const PDF_PATHS_2024 = [
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-01.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-02.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-03.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-04.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-05.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-06.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-07.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-08.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-09.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-10.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-11.pdf",
  "/Users/federi/Library/CloudStorage/Dropbox/Familienbereich/Wohnen/Haushaltshilfe/Maria/Lohnabrechnungen/2024/Lohnabrechnung_2024-12.pdf",
];

/** Liest geleistete Stunden aus dem PDF-Text. */
function parseHoursFromPdfText(text: string): number | null {
  // Format 1: "Stundenlohn 31.00 10.00 310.00" → Basis, Menge (Stunden), Betrag
  let match = text.match(/Stundenlohn\s+[\d.]+\s+([\d.]+)\s+[\d.]+/i);
  if (match) {
    const hours = parseFloat(match[1]);
    if (Number.isFinite(hours) && hours > 0) return hours;
  }
  // Format 2 (z. B. Dezember): "Arbeitslohn CHF 31.00 CHF 217.00" → Stunden = Betrag / Stundenlohn
  match = text.match(/Arbeitslohn\s+CHF\s+([\d.]+)\s+CHF\s+([\d.]+)/i);
  if (match) {
    const hourly = parseFloat(match[1]);
    const amount = parseFloat(match[2]);
    if (Number.isFinite(hourly) && hourly > 0 && Number.isFinite(amount) && amount >= 0) {
      const hours = Math.round((amount / hourly) * 100) / 100;
      if (hours > 0) return hours;
    }
  }
  // Format 3: "Anzahl Stunden" gefolgt von einer Zahl (z. B. "7")
  match = text.match(/Anzahl\s+Stunden\s*[\s\S]*?(\d+(?:[.,]\d+)?)/i);
  if (match) {
    const hours = parseFloat(match[1].replace(",", "."));
    if (Number.isFinite(hours) && hours > 0 && hours <= 200) return hours;
  }
  return null;
}

async function extractHoursFromPdf(pdfPath: string): Promise<number | null> {
  const buffer = await fs.readFile(pdfPath);
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return parseHoursFromPdfText(result.text);
  } finally {
    await parser.destroy();
  }
}

async function main() {
  console.log("Lese Stunden aus 2024-PDFs…");
  const hoursByMonth: Record<number, number> = {};
  for (let month = 1; month <= 12; month++) {
    const pdfPath = PDF_PATHS_2024[month - 1];
    try {
      const hours = await extractHoursFromPdf(pdfPath);
      if (hours != null) {
        hoursByMonth[month] = hours;
        console.log(`  ${month}/2024: ${hours} h`);
      } else {
        console.log(`  ${month}/2024: keine Stunden gefunden`);
      }
    } catch (err) {
      console.error(`  ${month}/2024: Fehler –`, err);
    }
  }

  const dataRaw = await fs.readFile(dataPath, "utf8");
  const data = JSON.parse(dataRaw) as PayrollData;
  const employee = data.employees[0];
  if (!employee) {
    console.error("Kein Arbeitnehmer in payroll-data.json gefunden.");
    process.exit(1);
  }

  const existingKeys = new Set(
    data.payrollEntries.map((e) => `${e.employeeId}-${e.period.year}-${e.period.month}`)
  );
  const newEntries: PayrollEntry[] = [];
  const year = 2024;

  for (let month = 1; month <= 12; month++) {
    const hours = hoursByMonth[month];
    if (hours == null) continue;
    const key = `${employee.id}-${year}-${month}`;
    if (existingKeys.has(key)) {
      console.log(`  Überspringe ${month}/${year} (existiert bereits).`);
      continue;
    }
    const calculated = calculatePayroll(employee, hours, month, year, undefined, 0);
    const entry: PayrollEntry = {
      id: `payroll-2024-${month}-${Date.now()}`,
      employeeId: employee.id,
      period: { month, year },
      ...calculated,
      paid: true,
      paidAt: new Date(`${year}-${String(month).padStart(2, "0")}-01`).toISOString(),
      createdAt: new Date(`${year}-${String(month).padStart(2, "0")}-01`).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    newEntries.push(entry);
  }

  if (newEntries.length === 0) {
    console.log("Keine neuen Abrechnungen zum Hinzufügen.");
    return;
  }

  data.payrollEntries = [...data.payrollEntries, ...newEntries];
  data.payrollEntries.sort((a, b) => {
    if (a.period.year !== b.period.year) return b.period.year - a.period.year;
    return b.period.month - a.period.month;
  });

  await fs.writeFile(dataPath, JSON.stringify(data, null, 2), "utf8");
  console.log(`${newEntries.length} Abrechnungen für 2024 importiert.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

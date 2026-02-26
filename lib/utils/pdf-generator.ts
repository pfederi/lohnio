import jsPDF from "jspdf";
import type { PayrollEntry, Employee, Employer } from "@/lib/data/schema";
import { formatCurrency, formatCurrencyDeduction, getMonthName, getEffectiveWithholdingTaxE0N, getHolidayAllowancePercent, roundTo5Rappen } from "./payroll-calculations";

export const generatePayrollPDF = (
  payrollEntry: PayrollEntry,
  employee: Employee,
  employer: Employer
): void => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  let yPos = margin;

  // Helper function to add text
  const addText = (text: string, x: number, y: number, options?: { fontSize?: number; fontStyle?: string; align?: "left" | "center" | "right" }) => {
    doc.setFontSize(options?.fontSize || 11);
    if (options?.fontStyle) {
      doc.setFont("helvetica", options.fontStyle);
    }
    doc.text(text, x, y, { align: options?.align || "left" });
  };

  // Helper function to add line
  const addLine = (y: number, width?: number, thickness?: number) => {
    const lineWidth = width || (pageWidth - 2 * margin);
    doc.setLineWidth(thickness || 0.25);
    doc.line(margin, y, margin + lineWidth, y);
  };

  // Header
  addText(
    `Lohnabrechnung ${getMonthName(payrollEntry.period.month)} ${payrollEntry.period.year}`,
    margin,
    yPos,
    { fontSize: 18, fontStyle: "bold" }
  );
  yPos += 7;
  addText(
    `${employer.city}, ${new Date(payrollEntry.createdAt).toLocaleDateString("de-CH")}`,
    margin,
    yPos,
    { fontSize: 12 }
  );
  yPos += 7;

  // Arbeitgeber & Arbeitnehmer
  addLine(yPos, pageWidth - 2 * margin, 0.1
  );
  yPos += 10;
  
  const colWidth = (pageWidth - 2 * margin) / 2;
  
  // Arbeitgeber
  addText(employer.gender === "female" ? "Arbeitgeberin" : "Arbeitgeber", margin, yPos, { fontSize: 12, fontStyle: "bold" });
  yPos += 8;
  addText(`${employer.firstName} ${employer.lastName}`, margin, yPos, { fontSize: 10 });
  yPos += 6;
  addText(employer.street, margin, yPos, { fontSize: 10 });
  yPos += 6;
  addText(`${employer.zipCode} ${employer.city}`, margin, yPos, { fontSize: 10 });
  
  // Arbeitnehmer
  yPos -= 20;
  addText(employee.gender === "female" ? "Arbeitnehmerin" : "Arbeitnehmer", margin + colWidth, yPos, { fontSize: 12, fontStyle: "bold" });
  yPos += 8;
  addText(`${employee.firstName} ${employee.lastName}`, margin + colWidth, yPos, { fontSize: 10 });
  yPos += 6;
  addText(employee.street, margin + colWidth, yPos, { fontSize: 10 });
  yPos += 6;
  addText(`${employee.zipCode} ${employee.city}`, margin + colWidth, yPos, { fontSize: 10 });
  yPos += 6;
  addText(`AHV-Nummer: ${employee.ahvNumber}`, margin + colWidth, yPos, { fontSize: 10 });
  yPos += 10;

  // Grundlagen
  addLine(yPos, pageWidth - 2 * margin, 0.1);
  yPos += 8;
  addText("Grundlagen", margin, yPos, { fontSize: 12, fontStyle: "bold" });
  yPos += 8;
  
  const labelWidth = 75;
  addText("Kanton:", margin, yPos, { fontSize: 10 });
  addText(employee.canton, margin + labelWidth, yPos, { fontSize: 10 });
  yPos += 6;
  addText("Abrechnungsverfahren:", margin, yPos, { fontSize: 10 });
  addText(employee.procedure.charAt(0).toUpperCase() + employee.procedure.slice(1), margin + labelWidth, yPos, { fontSize: 10 });
  yPos += 6;
  addText("Stundenlohn:", margin, yPos, { fontSize: 10 });
  addText(formatCurrency(employee.hourlyWage), margin + labelWidth, yPos, { fontSize: 10 });
  yPos += 6;
  const customEntries = (payrollEntry.customEntries ?? []).filter((e) => e.label.trim() && e.hours > 0);
  const paidCustomHours = customEntries.filter((e) => e.paid).reduce((s, e) => s + e.hours, 0);
  const totalPaidHours = payrollEntry.hours + paidCustomHours;

  const smallFont = customEntries.length > 0 ? 9 : 10;
  const mainFont = 10;

  const lineHeight = customEntries.length > 0 ? 4 : 6;
  addText("Arbeitsstunden:", margin, yPos, { fontSize: smallFont });
  addText(payrollEntry.hours.toString(), margin + labelWidth, yPos, { fontSize: smallFont });
  yPos += lineHeight;
  if (customEntries.length > 0) {
    for (const e of customEntries) {
      const labelSuffix = e.paid ? " (vergütet)" : " (nicht vergütet)";
      const label = (e.label.endsWith(":") ? e.label.slice(0, -1) : e.label) + labelSuffix + ":";
      addText(label, margin, yPos, { fontSize: smallFont });
      addText(e.hours.toString(), margin + labelWidth, yPos, { fontSize: smallFont });
      yPos += lineHeight;
    }
    yPos += 3;
    addText("Total Stunden:", margin, yPos, { fontSize: mainFont, fontStyle: "bold" });
    addText(totalPaidHours.toString(), margin + labelWidth, yPos, { fontSize: mainFont, fontStyle: "bold" });
    yPos += 6;
  }
  yPos += 4;

  // Lohn
  addLine(yPos, pageWidth - 2 * margin, 0.1);
  yPos += 8;
  addText("Lohn", margin, yPos, { fontSize: 12, fontStyle: "bold" });
  yPos += 7;

  const col1 = margin;
  const col2 = margin + 75;
  const col3 = margin + 145;

  // Header row
  addText("Sätze", col1, yPos, { fontSize: 9 });
  addText("Pro Stunde", col2, yPos, { fontSize: 9, align: "right" });
  addText("Pro Monat", col3, yPos, { fontSize: 9, align: "right" });
  yPos += 3;
  addLine(yPos, pageWidth - 2 * margin, 0.1);
  yPos += 7;

  // Arbeitslohn
  addText("Arbeitslohn", col1, yPos, { fontSize: 10 });
  addText(formatCurrency(employee.hourlyWage), col2, yPos, { fontSize: 10, align: "right" });
  addText(formatCurrency(payrollEntry.workingWage), col3, yPos, { fontSize: 10, align: "right" });
  yPos += 7;

  // Ferienzuschlag (pro MA konfigurierbar)
  addText(`Ferienzuschlag ${getHolidayAllowancePercent(employee).toFixed(2)}%`, col1, yPos, { fontSize: 10 });
  addText(formatCurrency(payrollEntry.holidayAllowance / (totalPaidHours || 1)), col2, yPos, { fontSize: 10, align: "right" });
  addText(formatCurrency(payrollEntry.holidayAllowance), col3, yPos, { fontSize: 10, align: "right" });
  yPos += 7;

  // 13. Monatslohn (nur wenn vorhanden, z.B. im Dezember)
  if (payrollEntry.thirteenthMonth != null && payrollEntry.thirteenthMonth > 0) {
    addText("13. Monatslohn", col1, yPos, { fontSize: 10 });
    addText("", col2, yPos, { fontSize: 10, align: "right" });
    addText(formatCurrency(payrollEntry.thirteenthMonth), col3, yPos, { fontSize: 10, align: "right" });
    yPos += 7;
  }

  // Wochenendzuschlag 50 % (nur wenn vorhanden)
  if (payrollEntry.weekendAllowance != null && payrollEntry.weekendAllowance > 0) {
    addText("Wochenendzuschlag 50%", col1, yPos, { fontSize: 10 });
    addText("", col2, yPos, { fontSize: 10, align: "right" });
    addText(formatCurrency(payrollEntry.weekendAllowance), col3, yPos, { fontSize: 10, align: "right" });
    yPos += 7;
  }

  // Bruttolohn - DIREKT FETTE LINIE
  addLine(yPos, pageWidth - 2 * margin, 0.3);
  yPos += 7;
  addText("Bruttolohn", col1, yPos, { fontSize: 10, fontStyle: "bold" });
  addText(formatCurrency(payrollEntry.grossWage / (totalPaidHours || 1)), col2, yPos, { fontSize: 10, align: "right" });
  addText(formatCurrency(payrollEntry.grossWage), col3, yPos, { fontSize: 10, align: "right" });
  yPos += 10;

  // Abzüge
  addLine(yPos, pageWidth - 2 * margin, 0.1);
  yPos += 10;
  addText("Abzüge", margin, yPos, { fontSize: 12, fontStyle: "bold" });
  yPos += 7;

  // Header row
  addText("Sätze", col1, yPos, { fontSize: 9 });
  addText("Pro Stunde", col2, yPos, { fontSize: 9, align: "right" });
  addText("Pro Monat", col3, yPos, { fontSize: 9, align: "right" });
  yPos += 3;
  addLine(yPos, pageWidth - 2 * margin, 0.1);
  yPos += 7;

  // AHV/IV/EO
  addText("AHV/IV/EO 5.300%", col1, yPos, { fontSize: 10 });
  addText(formatCurrencyDeduction(payrollEntry.ahvDeduction / (totalPaidHours || 1)), col2, yPos, { fontSize: 10, align: "right" });
  addText(formatCurrencyDeduction(payrollEntry.ahvDeduction), col3, yPos, { fontSize: 10, align: "right" });
  yPos += 7;

  // ALV - KEINE LINIE DANACH, direkt fette Linie
  addText("ALV 1.10%", col1, yPos, { fontSize: 10 });
  addText(formatCurrencyDeduction(payrollEntry.alvDeduction / (totalPaidHours || 1)), col2, yPos, { fontSize: 10, align: "right" });
  addText(formatCurrencyDeduction(payrollEntry.alvDeduction), col3, yPos, { fontSize: 10, align: "right" });
  yPos += 7;

  // Quellensteuerabzug E0N (5 % vom Bruttolohn), wenn anwendbar
  const e0nDeductionPdf = getEffectiveWithholdingTaxE0N(payrollEntry, employee);
  if (e0nDeductionPdf > 0) {
    addText("Quellensteuerabzug E0N (5 %)", col1, yPos, { fontSize: 10 });
    addText(formatCurrencyDeduction(e0nDeductionPdf / (totalPaidHours || 1)), col2, yPos, { fontSize: 10, align: "right" });
    addText(formatCurrencyDeduction(roundTo5Rappen(e0nDeductionPdf)), col3, yPos, { fontSize: 10, align: "right" });
    yPos += 7;
  }

  // KTV (wenn vorhanden)
  if (payrollEntry.ktvDeduction > 0) {
    addText("KTV", col1, yPos, { fontSize: 10 });
    addText(formatCurrencyDeduction(payrollEntry.ktvDeduction / (totalPaidHours || 1)), col2, yPos, { fontSize: 10, align: "right" });
    addText(formatCurrencyDeduction(payrollEntry.ktvDeduction), col3, yPos, { fontSize: 10, align: "right" });
    yPos += 7;
  }

  // NBU (wenn vorhanden)
  if (payrollEntry.nbuDeduction > 0) {
    addText("NBU", col1, yPos, { fontSize: 10 });
    addText(formatCurrencyDeduction(payrollEntry.nbuDeduction / (totalPaidHours || 1)), col2, yPos, { fontSize: 10, align: "right" });
    addText(formatCurrencyDeduction(payrollEntry.nbuDeduction), col3, yPos, { fontSize: 10, align: "right" });
    yPos += 7;
  }

  // Total Abzüge (inkl. Quellensteuer E0N wenn anwendbar)
  addLine(yPos, pageWidth - 2 * margin, 0.3);
  yPos += 8;
  const totalDeductionsInclE0N =
    payrollEntry.totalDeductions + e0nDeductionPdf;
  const totalDeductionRatePdf =
    (totalDeductionsInclE0N / payrollEntry.grossWage) * 100;
  addText(`Total Abzüge ${totalDeductionRatePdf.toFixed(2)}%`, col1, yPos, { fontSize: 10, fontStyle: "bold" });
  addText(formatCurrencyDeduction(totalDeductionsInclE0N / (totalPaidHours || 1)), col2, yPos, { fontSize: 10, align: "right" });
  addText(formatCurrencyDeduction(totalDeductionsInclE0N), col3, yPos, { fontSize: 10, align: "right" });
  yPos += 10;

  // Nettolohn (bereits minus Quellensteuer bei E0N)
  const payoutAmount = roundTo5Rappen(payrollEntry.netWage - e0nDeductionPdf);
  addLine(yPos, pageWidth - 2 * margin, 0.4);
  yPos += 10;
  addText("Nettolohn", col1, yPos, { fontSize: 12, fontStyle: "bold" });
  addText(formatCurrency(payoutAmount), col3, yPos, { fontSize: 12, fontStyle: "bold", align: "right" });

  // Fusszeile: Überweisung (h2) und Tabelle
  const footerY = pageHeight - 30;
  addText("Überweisung", margin, footerY, { fontSize: 12, fontStyle: "bold" });
  addLine(footerY + 4, pageWidth - 2 * margin, 0.1);
  const tableY = footerY + 8;
  // Spalten wie im Rest des Dokuments: Betrag schmal, IBAN und Name breiter
  const fCol1 = margin;           // Betrag (schmal)
  const fCol2 = margin + 42;      // IBAN
  const fCol3 = margin + 115;     // Name
  const fCol1Width = 40;
  const fCol2Width = 70;
  addText("Betrag", fCol1, tableY, { fontSize: 9 });
  addText("IBAN", fCol2, tableY, { fontSize: 9 });
  addText("Name", fCol3, tableY, { fontSize: 9 });
  addLine(tableY + 2, pageWidth - 2 * margin, 0.05);
  const netStr = formatCurrency(payoutAmount);
  const ibanStr = (employee.iban || "—").replace(/\s/g, " ");
  const nameStr = `${employee.firstName} ${employee.lastName}`.trim() || "—";
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  addText(netStr, fCol1, tableY + 7, { fontSize: 9 });
  doc.text(ibanStr, fCol2, tableY + 7, { maxWidth: fCol2Width });
  doc.text(nameStr, fCol3, tableY + 7);

  // PDF herunterladen
  const filename = `Lohnabrechnung_${payrollEntry.period.year}-${String(payrollEntry.period.month).padStart(2, "0")}_${employee.lastName}.pdf`;
  doc.save(filename);
};

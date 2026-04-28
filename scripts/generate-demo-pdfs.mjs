/**
 * Generiert Demo-PDFs (Lohnabrechnung + Lohnausweis) mit anonymisierten Daten.
 * Aufruf: node scripts/generate-demo-pdfs.mjs
 */
import { writeFileSync, readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import jsPDFModule from "jspdf";
const jsPDF = jsPDFModule.jsPDF ?? jsPDFModule.default ?? jsPDFModule;
import { PDFDocument } from "pdf-lib";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../docs/pdfs");
const FORM_PDF = join(__dirname, "../public/dbst-form-11lohna-rechts-dfi-de.pdf");

// ── Anonymisierte Demo-Daten ──────────────────────────────────────────────────

const employer = {
  firstName: "Maria",
  lastName: "Muster",
  street: "Musterstrasse 12",
  zipCode: "8001",
  city: "Zürich",
  gender: "female",
  iban: "CH56 0483 5012 3456 7800 9",
};

const employee = {
  firstName: "Anna",
  lastName: "Beispiel",
  street: "Beispielgasse 5",
  zipCode: "8032",
  city: "Zürich",
  ahvNumber: "756.1234.5678.97",
  dateOfBirth: "1985-06-15",
  hourlyWage: 28.0,
  holidayAllowancePercent: 8.33,
  canton: "Zürich",
  procedure: "vereinfacht",
  gender: "female",
  iban: "CH93 0076 2011 6238 5295 7",
  quellensteuerE0N: false,
};

// März 2025: 72 Stunden
const payroll = {
  hours: 72,
  workingWage: 2016.0,
  holidayAllowance: 167.93,
  grossWage: 2183.93,
  ahvDeduction: 115.75,
  alvDeduction: 24.02,
  ktvDeduction: 0,
  nbuDeduction: 0,
  totalDeductions: 139.77,
  netWage: 2044.15,
  period: { month: 3, year: 2025 },
  createdAt: "2025-04-01T10:00:00Z",
};

// Jahresabrechnungen für Lohnausweis
const yearEntries = [
  { month: "Januar",  gross: 2069.40, ahv: 109.68, alv: 22.76, net: 1936.90 },
  { month: "Februar", gross: 1946.56, ahv: 103.17, alv: 21.41, net: 1821.95 },
  { month: "März",    gross: 2183.93, ahv: 115.75, alv: 24.02, net: 2044.15 },
  { month: "April",   gross: 2121.80, ahv: 112.45, alv: 23.34, net: 1985.05 },
  { month: "Mai",     gross: 2183.93, ahv: 115.75, alv: 24.02, net: 2044.15 },
  { month: "Juni",    gross: 2006.90, ahv: 106.37, alv: 22.08, net: 1878.45 },
  { month: "Juli",    gross: 2183.93, ahv: 115.75, alv: 24.02, net: 2044.15 },
  { month: "August",  gross: 2121.80, ahv: 112.45, alv: 23.34, net: 1985.05 },
  { month: "September", gross: 2006.90, ahv: 106.37, alv: 22.08, net: 1878.45 },
  { month: "Oktober", gross: 2183.93, ahv: 115.75, alv: 24.02, net: 2044.15 },
  { month: "November", gross: 2121.80, ahv: 112.45, alv: 23.34, net: 1985.05 },
  { month: "Dezember", gross: 2183.93, ahv: 115.75, alv: 24.02, net: 2044.15, thirteenth: 2085.85 },
];

// ── Lohnabrechnung PDF ────────────────────────────────────────────────────────

function generatePayrollPDF() {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  let y = margin;

  const text = (t, x, yp, opts = {}) => {
    doc.setFontSize(opts.fontSize ?? 11);
    doc.setFont("helvetica", opts.fontStyle ?? "normal");
    doc.text(t, x, yp, { align: opts.align ?? "left" });
  };
  const line = (yp, thick = 0.25) => {
    doc.setLineWidth(thick);
    doc.line(margin, yp, pageWidth - margin, yp);
  };

  const months = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
  const monthName = months[payroll.period.month - 1];

  // Header
  text(`Lohnabrechnung ${monthName} ${payroll.period.year}`, margin, y, { fontSize: 18, fontStyle: "bold" });
  y += 7;
  text(`${employer.city}, 01.04.2025`, margin, y, { fontSize: 12 });
  y += 7;

  line(y, 0.1); y += 10;

  const colW = (pageWidth - 2 * margin) / 2;

  // Arbeitgeber
  text("Arbeitgeberin", margin, y, { fontSize: 12, fontStyle: "bold" }); y += 8;
  text(`${employer.firstName} ${employer.lastName}`, margin, y, { fontSize: 10 }); y += 6;
  text(employer.street, margin, y, { fontSize: 10 }); y += 6;
  text(`${employer.zipCode} ${employer.city}`, margin, y, { fontSize: 10 });

  // Arbeitnehmer (rechts)
  y -= 20;
  text("Arbeitnehmerin", margin + colW, y, { fontSize: 12, fontStyle: "bold" }); y += 8;
  text(`${employee.firstName} ${employee.lastName}`, margin + colW, y, { fontSize: 10 }); y += 6;
  text(employee.street, margin + colW, y, { fontSize: 10 }); y += 6;
  text(`${employee.zipCode} ${employee.city}`, margin + colW, y, { fontSize: 10 }); y += 6;
  text(`AHV-Nummer: ${employee.ahvNumber}`, margin + colW, y, { fontSize: 10 });
  y += 10;

  // Grundlagen
  line(y, 0.1); y += 8;
  text("Grundlagen", margin, y, { fontSize: 12, fontStyle: "bold" }); y += 8;
  const lw = 75;
  text("Kanton:", margin, y, { fontSize: 10 });
  text(employee.canton, margin + lw, y, { fontSize: 10 }); y += 6;
  text("Abrechnungsverfahren:", margin, y, { fontSize: 10 });
  text("Vereinfacht", margin + lw, y, { fontSize: 10 }); y += 6;
  text("Stundenlohn:", margin, y, { fontSize: 10 });
  text(`CHF ${employee.hourlyWage.toFixed(2)}`, margin + lw, y, { fontSize: 10 }); y += 6;
  text("Arbeitsstunden:", margin, y, { fontSize: 10 });
  text(String(payroll.hours), margin + lw, y, { fontSize: 10 });
  y += 10;

  // Lohn
  const c1 = margin, c2 = margin + 75, c3 = margin + 145;
  line(y, 0.1); y += 8;
  text("Lohn", margin, y, { fontSize: 12, fontStyle: "bold" }); y += 7;
  text("Sätze", c1, y, { fontSize: 9 });
  text("Pro Stunde", c2, y, { fontSize: 9, align: "right" });
  text("Pro Monat", c3, y, { fontSize: 9, align: "right" });
  y += 3; line(y, 0.1); y += 7;

  text("Arbeitslohn", c1, y, { fontSize: 10 });
  text(`CHF ${employee.hourlyWage.toFixed(2)}`, c2, y, { fontSize: 10, align: "right" });
  text(`CHF ${payroll.workingWage.toFixed(2)}`, c3, y, { fontSize: 10, align: "right" }); y += 7;

  const perH = payroll.holidayAllowance / payroll.hours;
  text("Ferienzuschlag 8.33%", c1, y, { fontSize: 10 });
  text(`CHF ${perH.toFixed(2)}`, c2, y, { fontSize: 10, align: "right" });
  text(`CHF ${payroll.holidayAllowance.toFixed(2)}`, c3, y, { fontSize: 10, align: "right" }); y += 7;

  line(y, 0.3); y += 7;
  const grossPerH = payroll.grossWage / payroll.hours;
  text("Bruttolohn", c1, y, { fontSize: 10, fontStyle: "bold" });
  text(`CHF ${grossPerH.toFixed(2)}`, c2, y, { fontSize: 10, align: "right" });
  text(`CHF ${payroll.grossWage.toFixed(2)}`, c3, y, { fontSize: 10, align: "right" }); y += 10;

  // Abzüge
  line(y, 0.1); y += 10;
  text("Abzüge", margin, y, { fontSize: 12, fontStyle: "bold" }); y += 7;
  text("Sätze", c1, y, { fontSize: 9 });
  text("Pro Stunde", c2, y, { fontSize: 9, align: "right" });
  text("Pro Monat", c3, y, { fontSize: 9, align: "right" });
  y += 3; line(y, 0.1); y += 7;

  text("AHV/IV/EO 5.300%", c1, y, { fontSize: 10 });
  text(`CHF -${(payroll.ahvDeduction / payroll.hours).toFixed(2)}`, c2, y, { fontSize: 10, align: "right" });
  text(`CHF -${payroll.ahvDeduction.toFixed(2)}`, c3, y, { fontSize: 10, align: "right" }); y += 7;

  text("ALV 1.10%", c1, y, { fontSize: 10 });
  text(`CHF -${(payroll.alvDeduction / payroll.hours).toFixed(2)}`, c2, y, { fontSize: 10, align: "right" });
  text(`CHF -${payroll.alvDeduction.toFixed(2)}`, c3, y, { fontSize: 10, align: "right" }); y += 7;

  line(y, 0.3); y += 8;
  const totalRate = ((payroll.totalDeductions / payroll.grossWage) * 100).toFixed(2);
  text(`Total Abzüge ${totalRate}%`, c1, y, { fontSize: 10, fontStyle: "bold" });
  text(`CHF -${(payroll.totalDeductions / payroll.hours).toFixed(2)}`, c2, y, { fontSize: 10, align: "right" });
  text(`CHF -${payroll.totalDeductions.toFixed(2)}`, c3, y, { fontSize: 10, align: "right" }); y += 10;

  // Nettolohn
  line(y, 0.4); y += 10;
  text("Nettolohn", c1, y, { fontSize: 12, fontStyle: "bold" });
  text(`CHF ${payroll.netWage.toFixed(2)}`, c3, y, { fontSize: 12, fontStyle: "bold", align: "right" });

  // Fusszeile
  const footerY = pageHeight - 30;
  text("Überweisung", margin, footerY, { fontSize: 12, fontStyle: "bold" });
  line(footerY + 4, 0.1);
  const tY = footerY + 8;
  const fc1 = margin, fc2 = margin + 42, fc3 = margin + 115;
  text("Betrag", fc1, tY, { fontSize: 9 });
  text("IBAN", fc2, tY, { fontSize: 9 });
  text("Name", fc3, tY, { fontSize: 9 });
  line(tY + 2, 0.05);
  text(`CHF ${payroll.netWage.toFixed(2)}`, fc1, tY + 7, { fontSize: 9 });
  doc.setFontSize(9);
  doc.text(employee.iban, fc2, tY + 7, { maxWidth: 70 });
  doc.text(`${employee.firstName} ${employee.lastName}`, fc3, tY + 7);

  const out = join(OUT, "Lohnabrechnung_Maerz_2025_Demo.pdf");
  const buf = Buffer.from(doc.output("arraybuffer"));
  writeFileSync(out, buf);
  console.log(`✓ Lohnabrechnung PDF → ${out}`);
}

// ── Lohnausweis PDF ───────────────────────────────────────────────────────────

async function generateLohnausweisP() {
  const pdfBytes = readFileSync(FORM_PDF);
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const form = pdfDoc.getForm();

  const set = (name, val) => {
    try { form.getTextField(name).setText(String(val ?? "")); } catch {}
  };
  const setNum = (name, val) => {
    set(name, val === 0 ? "" : String(Math.round(val)));
  };
  const setCheck = (name, checked) => {
    try {
      const f = form.getCheckBox(name);
      checked ? f.check() : f.uncheck();
      if (checked) form.markFieldAsClean(f.ref);
    } catch {}
  };

  // Totale berechnen
  const totGross = yearEntries.reduce((s, e) => s + e.gross, 0);
  const totAhv = yearEntries.reduce((s, e) => s + e.ahv, 0);
  const totAlv = yearEntries.reduce((s, e) => s + e.alv, 0);
  const totDeductions = totAhv + totAlv;
  const tot13 = yearEntries.find(e => e.thirteenth)?.thirteenth ?? 0;
  const grossWithout13 = totGross - tot13;

  set("TextLinks_D", "2025");

  const empfaenger = `${employee.firstName} ${employee.lastName}\n${employee.street}\n${employee.zipCode} ${employee.city}`;
  set("TextMehrzeiligLinks_Empfaenger", empfaenger);

  set("AHVLinks_C", employee.ahvNumber);
  set("TextLinks_C-GebDatum", "15.06.1985");
  set("TextLinks_E-von", "01.01.2025");
  set("TextLinks_E-bis", "31.12.2025");

  setCheck("OptionKreuzOhneRahmen_A", true);
  setCheck("OptionKreuzOhneRahmen_B", false);
  setCheck("OptionKreuzOhneRahmen_F", false);
  setCheck("OptionKreuzOhneRahmen_G", false);

  setNum("DezZahlNull_1", grossWithout13);
  setNum("DezZahlNull_2_1", 0);
  setNum("DezZahlNull_2_2", 0);
  set("TextLinks_2_3-Art", "");
  setNum("DezZahlNull_2_3", 0);
  set("TextLinks_3-Art", "13. Monatslohn");
  setNum("DezZahlNull_3", tot13);
  set("TextLinks_4-Art", "");
  setNum("DezZahlNull_4", 0);
  setNum("DezZahlNull_5", 0);
  setNum("DezZahlNull_6", 0);
  set("TextLinks_7-Art", "");
  setNum("DezZahlNull_7", 0);
  setNum("DezZahlNull_8", totGross);
  setNum("DezZahlNull_9", totDeductions);
  setNum("DezZahlNull_10_1", 0);
  setNum("DezZahlNull_10_2", 0);
  setNum("DezZahlNull_11", Math.round(totGross - totDeductions));
  setNum("DezZahlNull_12", 0);

  setCheck("OptionKreuzOhneRahmen_13_1_1", false);
  setNum("DezZahlNull_13_1_1", 0);
  set("TextLinks_13_1_2-Art", "");
  setNum("DezZahlNull_13_1_2", 0);
  setNum("DezZahlNull_13_2_1", 0);
  setNum("DezZahlNull_13_2_2", 0);
  set("TextLinks_13_2_3-Art", "");
  setNum("DezZahlNull_13_2_3", 0);
  setNum("DezZahlNull_13_3", 0);
  set("TextLinks_14_1", "");
  set("TextLinks_14_2", "");
  set("TextLinks_15_1", "");
  set("TextLinks_15_2", "");

  set("TextLinks_I", `Zürich, 28.04.2025`);
  const absender = `${employer.firstName} ${employer.lastName}\n${employer.street}\n${employer.zipCode} ${employer.city}`;
  set("TextMehrzeiligLinks_Bestaetigung", absender);

  form.updateFieldAppearances();

  const out = join(OUT, "Lohnausweis_2025_Demo.pdf");
  writeFileSync(out, await pdfDoc.save());
  console.log(`✓ Lohnausweis PDF   → ${out}`);
}

// ── Ausführen ─────────────────────────────────────────────────────────────────

console.log("Generiere Demo-PDFs mit anonymisierten Daten...\n");
generatePayrollPDF();
await generateLohnausweisP();
console.log("\nFertig!");

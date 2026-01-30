import { PDFDocument } from "pdf-lib";
import { aggregateYearTotals } from "./lohnausweis-generator";
import type { LohnausweisInput } from "./lohnausweis-generator";
import { roundTo5Rappen } from "./payroll-calculations";

/** Zahl für PDF-Formular: 2 Dezimalstellen, Punkt (z.B. 1234.50) */
function formatNumber(value: number): string {
  return value.toFixed(2);
}
/** ESTV-Formular: nur ganze Frankenbeträge (z.B. 1234) */
function formatNumberWhole(value: number): string {
  return String(Math.round(roundTo5Rappen(value)));
}
/** Datum für Formular: DD.MM.YYYY */
function formatDateDE(year: number, month: number, day: number): string {
  const d = new Date(year, month - 1, day);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

/** ISO-Datum (YYYY-MM-DD) → DD.MM.YYYY für Formular */
function formatDateFromISO(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  return formatDateDE(y, m, d);
}

/**
 * Befüllt das offizielle ESTV-Lohnausweis-PDF (Formular 11) mit den Jahressummen.
 * Feldnamen basieren auf dbst-form-11lohna (dump-lohnausweis-pdf-fields.ts).
 *
 * @param pdfBytes - Rohdaten des leeren PDF-Formulars (z.B. aus Datei-Upload)
 * @param input - Jahr, Mitarbeiter, Arbeitgeber, Lohnabrechnungen
 * @returns Befülltes PDF als Uint8Array (zum Download)
 */
export async function fillLohnausweisForm(
  pdfBytes: ArrayBuffer,
  input: LohnausweisInput
): Promise<Uint8Array> {
  const { year, employee, employer, entries } = input;
  if (entries.length === 0) {
    throw new Error(`Keine Lohnabrechnungen für ${year} vorhanden.`);
  }

  const totals = aggregateYearTotals(entries, employee);

  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const form = doc.getForm();

  const setText = (name: string, value: string) => {
    try {
      const field = form.getTextField(name);
      field.setText(value ?? "");
    } catch {
      // Feld existiert nicht oder ist anderer Typ
    }
  };

  const setNumber = (name: string, value: number) => {
    setText(name, formatNumber(roundTo5Rappen(value)));
  };
  /** Für ESTV-Formular: Beträge als ganze Franken; bei 0 Feld leer lassen */
  const setNumberWhole = (name: string, value: number) => {
    setText(name, value === 0 ? "" : formatNumberWhole(value));
  };

  const setCheck = (name: string, checked: boolean) => {
    try {
      const field = form.getCheckBox(name);
      if (checked) {
        field.check();
        // ESTV-Checkboxen haben den On-Wert „Ja / Oui / Sì“ (DE/FR/IT) mit eigener Kreuz-Darstellung.
        // Als clean markieren, damit updateFieldAppearances() die Checkbox nicht überschreibt.
        form.markFieldAsClean(field.ref);
      } else {
        field.uncheck();
      }
    } catch {
      // Feld existiert nicht
    }
  };

  // D = Jahr
  setText("TextLinks_D", String(year));

  // Arbeitnehmer / Empfänger (mehrzeilig: Name, Strasse, PLZ Ort)
  const empfaenger = [
    `${employee.firstName} ${employee.lastName}`,
    employee.street,
    `${employee.zipCode} ${employee.city}`,
  ].join("\n");
  setText("TextMehrzeiligLinks_Empfaenger", empfaenger);

  // AHV-Nummer (Feld C links)
  setText("AHVLinks_C", employee.ahvNumber ?? "");

  // C Geburtsdatum – Geburtsdatum der Mitarbeiterin (Format DD.MM.YYYY)
  setText("TextLinks_C-GebDatum", employee.dateOfBirth ? formatDateFromISO(employee.dateOfBirth) : "");

  // Zeitraum
  setText("TextLinks_E-von", formatDateDE(year, 1, 1));
  setText("TextLinks_E-bis", formatDateDE(year, 12, 31));

  // A = Lohnausweis (Exportwert „Ja / Oui / Sì“) – Checkbox muss gesetzt werden, da Lohnausweis ausgefüllt wird
  setCheck("OptionKreuzOhneRahmen_A", true);
  setCheck("OptionKreuzOhneRahmen_B", false);
  setCheck("OptionKreuzOhneRahmen_F", false);
  setCheck("OptionKreuzOhneRahmen_G", false);

  // ESTV-Formular: Feld 8 = Summe 1 bis 7. Damit 1+3 nicht doppelt: 1 = Lohn ohne 13., 3 = 13. Monatslohn.
  const grossWithout13 = Math.max(0, totals.totalGross - totals.thirteenthMonth);

  // 1. Lohn/Rente – Bruttolohn ohne 13. Monatslohn (damit 1 + 3 = totalGross)
  setNumberWhole("DezZahlNull_1", grossWithout13);

  // 2. Gehaltsnebenleistungen – haben wir nicht (Verpflegung, Geschäftswagen, Andere)
  setNumberWhole("DezZahlNull_2_1", 0);
  setNumberWhole("DezZahlNull_2_2", 0);
  setText("TextLinks_2_3-Art", "");
  setNumberWhole("DezZahlNull_2_3", 0);

  // 3. Durchschnittlicher Monatslohn/13. Monatslohn – aus gespeicherten Abrechnungen (JSON)
  setText("TextLinks_3-Art", "13. Monatslohn");
  setNumberWhole("DezZahlNull_3", totals.thirteenthMonth);

  // 4. Kapitalleistungen – Text + Betrag (haben wir nicht)
  setText("TextLinks_4-Art", "");
  setNumberWhole("DezZahlNull_4", 0);

  // 5. Beteiligungsrechte gemäss Beiblatt, 6. Verwaltungsratsentschädigungen (haben wir nicht)
  setNumberWhole("DezZahlNull_5", 0);
  setNumberWhole("DezZahlNull_6", 0);

  // 7. Andere Leistungen – Text + Betrag (z. B. NBU)
  setText("TextLinks_7-Art", totals.totalNbu > 0 ? "NBU" : "");
  setNumberWhole("DezZahlNull_7", totals.totalNbu);

  // 8. Bruttolohn total / Rente = Summe von 1 bis 7 = (1+3)+7 = totalGross + totalNbu
  const sum1to7 = totals.totalGross + totals.totalNbu;
  setNumberWhole("DezZahlNull_8", sum1to7);

  // 9. Beiträge AHV/IV/EO/ALV/NBUV (Abzüge aus der Lohnabrechnung)
  setNumberWhole("DezZahlNull_9", totals.totalDeductions);

  // 10.1 Ordentliche Beiträge, 10.2 Beiträge für den Einkauf (haben wir nicht)
  setNumberWhole("DezZahlNull_10_1", 0);
  setNumberWhole("DezZahlNull_10_2", 0);

  // 11. Nettolohn/Rente = 8 minus (9 + 10_1 + 10_2)
  const netBeforeTax = Math.max(0, Math.round(sum1to7 - totals.totalDeductions));
  setNumberWhole("DezZahlNull_11", netBeforeTax);

  // 12. Quellensteuerabzug
  setNumberWhole("DezZahlNull_12", totals.totalE0N);

  // 13. Spesenvergütungen / Pauschalspesen / Weiterbildung (haben wir nicht)
  setCheck("OptionKreuzOhneRahmen_13_1_1", false);
  setNumberWhole("DezZahlNull_13_1_1", 0);   // 13.1.1 Reise, Verpflegung, Übernachtung
  setText("TextLinks_13_1_2-Art", "");       // Effektive Spesen übrige
  setNumberWhole("DezZahlNull_13_1_2", 0);
  setNumberWhole("DezZahlNull_13_2_1", 0);   // Spesen Repräsentation
  setNumberWhole("DezZahlNull_13_2_2", 0);   // Spesen Auto
  setText("TextLinks_13_2_3-Art", "");       // Pauschalspesen übrige
  setNumberWhole("DezZahlNull_13_2_3", 0);
  setNumberWhole("DezZahlNull_13_3", 0);     // Beiträge an die Weiterbildung

  // 14.1 Weitere Gehaltsnebenleistungen (haben wir nicht)
  setText("TextLinks_14_1", "");
  setText("TextLinks_14_2", "");

  // 15. Bemerkungen
  setText("TextLinks_15_1", "");
  setText("TextLinks_15_2", "");

  // I Ort und Datum = Ort des Arbeitgebers + Erstellungsdatum des Dokuments
  const today = new Date();
  setText("TextLinks_I", `${employer.city ?? ""}, ${formatDateDE(today.getFullYear(), today.getMonth() + 1, today.getDate())}`);

  // Bestätigung: Name und Adresse des Arbeitgebers
  const absender = [
    `${employer.firstName} ${employer.lastName}`,
    employer.street,
    `${employer.zipCode} ${employer.city}`,
  ].join("\n");
  setText("TextMehrzeiligLinks_Bestaetigung", absender);

  form.updateFieldAppearances();

  return doc.save();
}

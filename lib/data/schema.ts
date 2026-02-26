/**
 * Datenstruktur für Schweizer Lohnabrechnung (Mitarbeiter auf Stundenbasis: Haushaltshilfen, Betreuungspersonen)
 */

export interface Employer {
  id: string;
  firstName: string;
  lastName: string;
  street: string;
  zipCode: string;
  city: string;
  country?: string;
  gender: "male" | "female";
  iban?: string;
  bic?: string;
  bankName?: string;
}

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  street: string;
  zipCode: string;
  city: string;
  country?: string;
  ahvNumber: string;
  /** Geburtsdatum ISO (YYYY-MM-DD), für Lohnausweis Formular 11 */
  dateOfBirth?: string;
  hourlyWage: number; // Stundenlohn in CHF
  /** Ferienzuschlag in Prozent (z. B. 8.33 für 4 Wochen, 10.64 für 5 Wochen). Standard 8.33 %. */
  holidayAllowancePercent?: number;
  canton: string; // z.B. "Zürich"
  procedure: "vereinfacht" | "ordentlich"; // Abrechnungsverfahren
  gender: "male" | "female";
  iban?: string;
  bic?: string;
  bankName?: string;
  /** Quellensteuerabzug E0N pflichtig – 5 % Abzug vom Bruttolohn */
  quellensteuerE0N?: boolean;
  /** Gültig von (ISO-Datum YYYY-MM-DD), optional */
  quellensteuerE0NFrom?: string;
  /** Gültig bis (ISO-Datum YYYY-MM-DD), optional */
  quellensteuerE0NTo?: string;
  /** Einmaliger Token für Stundeneingabe ohne Login (Link an Mitarbeiter senden). */
  hoursSubmitToken?: string;
  createdAt: string;
  updatedAt: string;
}

/** Zusätzlicher Eintrag auf der Lohnabrechnung (z. B. Krankheit, Ferien) – Label, Stunden, ob vergütet. */
export interface PayrollCustomEntry {
  id: string;
  label: string; // z. B. "Krankheit vergütet", "Krankheit nicht vergütet"
  hours: number;
  paid: boolean; // true = vergütet (Stunden × Stundenlohn), false = nur Dokumentation
}

/** Von Mitarbeitenden eingereichte Stundeneingabe (ohne Login). */
export interface HourSubmission {
  id: string;
  employeeId: string;
  period: { month: number; year: number };
  hours: number;
  weekendHours?: number;
  submittedAt: string;
}

export interface PayrollEntry {
  id: string;
  employeeId: string;
  period: {
    month: number; // 1-12
    year: number;
  };
  hours: number; // Anzahl geleistete Stunden
  weekendHours?: number; // Am Wochenende geleistete Stunden (Ausnahme)
  /** Zusätzliche Einträge (z. B. Krankheit vergütet/nicht vergütet, Ferien) – frei wählbarer Text + Stunden + ob vergütet */
  customEntries?: PayrollCustomEntry[];
  // Berechnungen
  workingWage: number; // Arbeitslohn (Stundenlohn × Stunden)
  holidayAllowance: number; // Ferienzuschlag 8.33%
  weekendAllowance?: number; // Wochenendzuschlag 50% auf weekendHours
  thirteenthMonth?: number; // 13. Monatslohn (nur im Dezember)
  grossWage: number; // Bruttolohn (inkl. 13. Monatslohn im Dezember)
  // Abzüge
  ahvDeduction: number; // AHV/IV/EO 5.300%
  alvDeduction: number; // ALV 1.10%
  ktvDeduction: number; // KTV (optional)
  nbuDeduction: number; // NBU (optional)
  totalDeductions: number; // Total Abzüge
  netWage: number; // Nettolohn
  /** Quellensteuerabzug E0N 5 % (vom Bruttolohn), optional */
  withholdingTaxE0NDeduction?: number;
  paid: boolean; // Ob die Lohnabrechnung bereits bezahlt wurde
  paidAt?: string; // Datum wann bezahlt wurde
  createdAt: string;
  updatedAt: string;
}

export interface PayrollData {
  employer: Employer;
  employees: Employee[];
  payrollEntries: PayrollEntry[];
}

/** Standard-Ferienzuschlag in Prozent (4 Wochen Ferienanspruch). */
export const DEFAULT_HOLIDAY_ALLOWANCE_PERCENT = 8.33;

/**
 * Berechnungswerte für Schweizer Lohnabrechnung
 */
export const PAYROLL_RATES = {
  holidayAllowance: 0.0833, // 8.33% (Fallback, wenn kein MA-Wert)
  ahv: 0.053, // 5.300%
  alv: 0.011, // 1.10%
  ktv: 0, // Optional
  nbu: 0, // Optional
} as const;

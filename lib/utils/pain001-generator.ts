import type { PayrollEntry, Employee, Employer } from "@/lib/data/schema";
import { getMonthName, getEffectiveWithholdingTaxE0N, roundTo5Rappen } from "./payroll-calculations";
import { showError } from "./toast";

/**
 * Generiert eine ISO 20022 PAIN.001 XML-Datei für Kreditübertragung
 * Konform mit ISO 20022 Standard (Customer Credit Transfer Initiation)
 */
export const generatePain001XML = (
  payrollEntry: PayrollEntry,
  employee: Employee,
  employer: Employer
): string => {
  // Validierung: IBANs müssen vorhanden sein
  if (!employer.iban || !employee.iban) {
    throw new Error("IBAN für Arbeitgeber und Arbeitnehmer muss vorhanden sein");
  }
  
  // Validierung: BIC wird von Raiffeisen Bank Schweiz empfohlen/benötigt
  if (!employer.bic || !employee.bic) {
    console.warn("BIC/SWIFT fehlt - die Datei könnte abgelehnt werden");
  }

  // Eindeutige Message ID generieren (max. 35 Zeichen, alphanumerisch)
  const timestamp = Date.now();
  const messageId = `MSG${timestamp}${payrollEntry.id.slice(-10)}`.replace(/[^A-Z0-9]/gi, "").substring(0, 35);
  const creationDateTime = new Date().toISOString();
  
  // Zahlungsreferenz (max. 35 Zeichen)
  const paymentInfoId = `PMT${timestamp}`.substring(0, 35);
  const instructionId = `E2E${timestamp}${payrollEntry.id.slice(-10)}`.replace(/[^A-Z0-9]/gi, "").substring(0, 35);
  
  // Betrag: Auszahlung (Nettolohn minus Quellensteuer E0N falls anwendbar)
  const payoutAmount = roundTo5Rappen(
    payrollEntry.netWage - getEffectiveWithholdingTaxE0N(payrollEntry, employee)
  );
  const amount = payoutAmount.toFixed(2);

  // Mitteilung / Verwendungszweck: "Lohn Monat Jahr", bei Dezember mit 13. Monatslohn ergänzt
  const isDecember = payrollEntry.period.month === 12 && (payrollEntry.thirteenthMonth ?? 0) > 0;
  const remittanceInfo = isDecember
    ? `Lohn ${getMonthName(payrollEntry.period.month)} ${payrollEntry.period.year} inkl. 13. Monatslohn`
    : `Lohn ${getMonthName(payrollEntry.period.month)} ${payrollEntry.period.year}`;
  
  // Name des Zahlungsempfängers (max. 70 Zeichen, keine Sonderzeichen)
  const creditorName = `${employee.firstName} ${employee.lastName}`
    .replace(/[^a-zA-Z0-9\s\-\.]/g, "")
    .substring(0, 70)
    .trim();
  
  // Name des Zahlungspflichtigen (max. 70 Zeichen, keine Sonderzeichen)
  const debtorName = `${employer.firstName} ${employer.lastName}`
    .replace(/[^a-zA-Z0-9\s\-\.]/g, "")
    .substring(0, 70)
    .trim();
  
  // IBANs ohne Leerzeichen und in Großbuchstaben
  const creditorIBAN = employee.iban.replace(/\s/g, "").toUpperCase();
  const debtorIBAN = employer.iban.replace(/\s/g, "").toUpperCase();
  
  // BIC validieren und in Großbuchstaben (8 oder 11 Zeichen)
  const creditorBIC = employee.bic ? employee.bic.replace(/\s/g, "").toUpperCase() : "";
  const debtorBIC = employer.bic ? employer.bic.replace(/\s/g, "").toUpperCase() : "";
  
  // Ausführungsdatum (heute oder in der Zukunft)
  const executionDate = new Date();
  executionDate.setDate(executionDate.getDate() + 1); // Mindestens 1 Tag in der Zukunft
  const executionDateStr = executionDate.toISOString().split('T')[0];

  // ISO 20022 PAIN.001.001.03.ch.02 XML-Struktur für Schweizer Banken (SIX Standard)
  // Spezifische Schweizer Variante, die von Raiffeisen Bank Schweiz verwendet wird
  // Konform mit Swiss Payment Standards (SPS) und SIX Interbank Clearing
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Document xsi:schemaLocation="urn:iso:std:iso:20022:tech:xsd:pain.001.001.03.ch.02 pain.001.001.03.ch.02.xsd" xmlns="http://www.six-interbank-clearing.com/de/pain.001.001.03.ch.02.xsd" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<CstmrCdtTrfInitn>
<GrpHdr>
<MsgId>${escapeXml(messageId)}</MsgId>
<CreDtTm>${creationDateTime}</CreDtTm>
<NbOfTxs>1</NbOfTxs>
<CtrlSum>${amount}</CtrlSum>
<InitgPty>
<Nm>${escapeXml(debtorName)}</Nm>
</InitgPty>
</GrpHdr>
<PmtInf>
<PmtInfId>${escapeXml(paymentInfoId)}</PmtInfId>
<PmtMtd>TRF</PmtMtd>
<BtchBookg>false</BtchBookg>
<NbOfTxs>1</NbOfTxs>
<CtrlSum>${amount}</CtrlSum>
<ReqdExctnDt>${executionDateStr}</ReqdExctnDt>
<Dbtr>
<Nm>${escapeXml(debtorName)}</Nm>
</Dbtr>
<DbtrAcct>
<Id>
<IBAN>${debtorIBAN}</IBAN>
</Id>
</DbtrAcct>
<DbtrAgt>
<FinInstnId>
${debtorBIC ? `<BIC>${debtorBIC}</BIC>` : `<Othr><Id>NOTPROVIDED</Id></Othr>`}
</FinInstnId>
</DbtrAgt>
<CdtTrfTxInf>
<PmtId>
<EndToEndId>${escapeXml(instructionId)}</EndToEndId>
</PmtId>
<Amt>
<InstdAmt Ccy="CHF">${amount}</InstdAmt>
</Amt>
<CdtrAgt>
<FinInstnId>
${creditorBIC ? `<BIC>${creditorBIC}</BIC>` : `<Othr><Id>NOTPROVIDED</Id></Othr>`}
</FinInstnId>
</CdtrAgt>
<Cdtr>
<Nm>${escapeXml(creditorName)}</Nm>
</Cdtr>
<CdtrAcct>
<Id>
<IBAN>${creditorIBAN}</IBAN>
</Id>
</CdtrAcct>
<RmtInf>
<Ustrd>${escapeXml(remittanceInfo)}</Ustrd>
</RmtInf>
</CdtTrfTxInf>
</PmtInf>
</CstmrCdtTrfInitn>
</Document>`;

  return xml;
};

/**
 * Lädt eine PAIN.001 XML-Datei herunter.
 * Optional: onBicWarning wird aufgerufen, wenn BIC fehlt; bei false wird abgebrochen.
 */
export async function downloadPain001XML(
  payrollEntry: PayrollEntry,
  employee: Employee,
  employer: Employer,
  onBicWarning?: (message: string) => Promise<boolean>
): Promise<void> {
  try {
    if (!employee.bic || !employer.bic) {
      const missing: string[] = [];
      if (!employee.bic) missing.push("Arbeitnehmer");
      if (!employer.bic) missing.push("Arbeitgeber");
      const message = `BIC/SWIFT fehlt für ${missing.join(" und ")}. Die Datei könnte von Ihrer Bank abgelehnt werden. Trotzdem fortfahren?`;
      if (onBicWarning) {
        const ok = await onBicWarning(message);
        if (!ok) return;
      } else if (!confirm(message)) {
        return;
      }
    }

    const xml = generatePain001XML(payrollEntry, employee, employer);
    
    // Debug: XML in Konsole ausgeben
    console.log("Generated PAIN.001 XML:", xml);
    
    // UTF-8 ohne BOM für maximale Kompatibilität
    // Wichtig: Kein BOM (Byte Order Mark), da manche Banken dies nicht akzeptieren
    const encoder = new TextEncoder();
    const xmlBytes = encoder.encode(xml);
    const blob = new Blob([xmlBytes], { type: "application/xml" });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pain001_${payrollEntry.period.year}-${String(payrollEntry.period.month).padStart(2, "0")}_${employee.lastName}.xml`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    showError("Fehler beim Erstellen der Zahlungsdatei", error);
  }
}

/**
 * Escaped XML-Sonderzeichen
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

import Link from "next/link";

export const metadata = {
  title: "Release Notes | Lohnio",
  description: "Versionshinweise und Änderungen an Lohnio",
};

export default function ReleaseNotesPage() {
  return (
    <div className="container mx-auto max-w-2xl px-4 py-12 md:px-8 lg:px-12">
      <h1 className="text-2xl font-semibold mb-6">Was ist neu?</h1>
      <p className="text-muted-foreground mb-8">
        Hier findest du die wichtigsten Funktionen und Änderungen an Lohnio.
      </p>
      <div className="prose prose-sm text-muted-foreground max-w-none">
        <section className="mb-8">
          <h2 className="text-lg font-medium text-foreground mb-2">Version 1.2</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Anmeldung mit Passkey</strong> – Melde dich per Face ID, Touch ID, Fingerabdruck oder Geräte-PIN an. Passkeys richtest du unter Einstellungen → „Passkeys“ ein; dein Passwort bleibt zusätzlich gültig.</li>
            <li><strong>Stundenlink mit Erklärtext</strong> – Beim Versenden des Stundenlinks wählst du die Sprache der Person. Lohnio erstellt eine Nachricht mit kurzer Anleitung in 14 Sprachen, die du direkt teilen, per WhatsApp senden oder kopieren kannst. Die Stundenseite öffnet sich in der gewählten Sprache.</li>
            <li><strong>Stundenlinks bleiben gültig</strong> – Ein bereits versendeter Link funktioniert weiter. Einen neuen Link erstellst du nur bei Bedarf, dann wird der alte ungültig.</li>
            <li><strong>Lohnkosten-Verlauf mit Vorjahr</strong> – Die Übersicht zeigt die Nettolöhne pro Monat im Vergleich zum Vorjahr, inklusive Durchschnitt und Veränderung in Prozent.</li>
            <li><strong>Dunkles Design</strong> – Lohnio gibt es jetzt auch dunkel. Der Schalter in der Navigation wechselt zwischen System, Hell und Dunkel.</li>
            <li><strong>13. Monatslohn korrigiert</strong> – Der 13. Monatslohn wird neu als Jahresbrutto / 12 berechnet. Bei einem unvollständigen Jahr wird damit der anteilige Betrag ausbezahlt. Die Jahresübersicht zeigt den effektiv ausbezahlten 13. Monatslohn.</li>
          </ul>
        </section>
        <section className="mb-8">
          <h2 className="text-lg font-medium text-foreground mb-2">Version 1.1</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Link zum Erfassen der Stunden</strong> – Du kannst pro Mitarbeiter einen persönlichen Link versenden (z. B. per Nachricht oder WhatsApp). Der Mitarbeiter öffnet den Link und trägt seine Stunden ein – ohne sich anmelden zu müssen.</li>
            <li><strong>Stunden übernehmen</strong> – Beim Erstellen einer Lohnabrechnung siehst du die gemeldeten Stunden des gewählten Mitarbeitenden und kannst sie mit einem Klick in die Abrechnung übernehmen.</li>
            <li><strong>Übersicht & Live-Updates</strong> – Die gemeldeten Einträge werden pro Monat/Jahr angezeigt. Neue Meldungen erscheinen sofort auf der Lohnabrechnung-Seite. Einzelne Einträge kannst du als Mitarbeiter in deiner Stundeneingabe-Liste löschen.</li>
            <li><strong>Mobile Optimierung</strong> – Lohnio ist auf Smartphones und Tablets besser nutzbar (Layout, Bedienung, Lesbarkeit).</li>
            <li><strong>Barrierefreiheit</strong> – Verbesserter Kontrast, Fokus und Bedienung für alle Nutzer (WCAG-orientiert).</li>
          </ul>
        </section>
        <section className="mb-8">
          <h2 className="text-lg font-medium text-foreground mb-2">Version 1.0</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Lohnabrechnungen</strong> – Erfasse Arbeitgeber und Mitarbeiter auf Stundenbasis, erstelle Lohnabrechnungen für Haushaltshilfen und Betreuungspersonen (AHV, ALV, Ferien, 13. Monatslohn).</li>
            <li><strong>Anmeldung & Daten</strong> – Melde dich mit E-Mail und Passwort an. Deine Daten werden sicher gespeichert und sind nur für dich sichtbar.</li>
            <li><strong>Konto teilen</strong> – Du kannst eine weitere Person einladen (z. B. deine Partnerin oder deinen Partner), die denselben Datenbestand sieht und bearbeiten kann. Unter Einstellungen → „Weitere Person einladen“.</li>
            <li><strong>Einstellungen</strong> – E-Mail-Adresse und Passwort ändern, eingeladene Personen anzeigen und Zugriff wieder entziehen.</li>
            <li><strong>Passwort</strong> – Mindestens 8 Zeichen mit Buchstaben und Ziffern.</li>
            <li><strong>Jahresübersicht</strong> – Alle Lohnabrechnungen eines Jahres auf einen Blick, Summen und Abzüge.</li>
            <li><strong>Lohnausweis</strong> – Offizielles ESTV-Formular mit den Jahressummen befüllen.</li>
            <li><strong>PDF & Überweisung</strong> – Lohnabrechnung als PDF drucken bzw. herunterladen, SEPA-Überweisungsdatei erzeugen.</li>
          </ul>
        </section>
      </div>
      <p className="mt-8">
        <Link href="/" className="text-sm text-muted-foreground underline hover:no-underline hover:text-foreground">
          ← Zurück zur Übersicht
        </Link>
      </p>
    </div>
  );
}

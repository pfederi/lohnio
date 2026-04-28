# Lohnio

Lohnio ist ein kostenloses, selbst gehostetes Web-Tool für die monatliche Lohnabrechnung von Haushaltshilfen und Betreuungspersonen in der Schweiz. Du gibst die Stunden ein – Lohnio berechnet Brutto, Abzüge und Netto automatisch und erstellt ein professionelles PDF.

**Funktionen:**
- Lohnabrechnung als PDF (AHV/IV/EO, ALV, Ferienzuschlag, Wochenendzuschlag, 13. Monatslohn)
- Offizieller Lohnausweis ESTV Formular 11 – automatisch befüllt
- PAIN.001 XML für den direkten Import ins E-Banking
- Mitarbeitende melden ihre Stunden selbst per Link – ohne Account
- Jahresübersicht und geteiltes Konto (z. B. mit Partner)
- Funktioniert auf dem Smartphone (installierbar als App)

---

## Inhaltsverzeichnis

1. [Was du brauchst](#1-was-du-brauchst)
2. [Schritt 1: Datenbank einrichten](#2-schritt-1-datenbank-einrichten)
3. [Schritt 2: Code herunterladen](#3-schritt-2-code-herunterladen)
4. [Schritt 3: App konfigurieren](#4-schritt-3-app-konfigurieren)
5. [Schritt 4: App starten](#5-schritt-4-app-starten)
6. [App im Internet betreiben](#6-app-im-internet-betreiben)
7. [Für Entwickler](#7-für-entwickler)

---

## 1. Was du brauchst

| Was | Wozu | Link |
|-----|------|------|
| **Node.js** | Führt die App aus | [nodejs.org](https://nodejs.org) → LTS Version herunterladen |
| **Git** | Lädt den Code herunter | [git-scm.com](https://git-scm.com) (auf Mac oft schon installiert) |
| **Datenbank-Service** | Speichert Daten & verwaltet Logins | Wir empfehlen [Supabase](https://supabase.com) – kostenloser Plan reicht für den privaten Einsatz |

**Node.js installiert?** Terminal öffnen (Mac: `Cmd+Leertaste` → „Terminal" eingeben), dann:
```
node --version
```
Wenn eine Versionsnummer erscheint (z. B. `v20.x.x`), ist alles bereit.

---

## 2. Schritt 1: Datenbank einrichten

Lohnio braucht eine Postgres-Datenbank mit Authentifizierung und Row-Level Security. Das Datenbankschema liegt fertig in `supabase/migrations/init_schema.sql`.

**2.1 Projekt anlegen**

1. Beim gewählten Datenbankdienst ein neues Projekt erstellen
2. Warte bis das Projekt bereit ist (ca. 1 Minute)

**2.2 Schema einspielen**

1. Den SQL-Editor des Dienstes öffnen
2. Den gesamten Inhalt von `supabase/migrations/init_schema.sql` einfügen
3. Ausführen – alle Tabellen, Sicherheitsregeln und Funktionen werden automatisch angelegt

**2.3 Login-URL eintragen**

In den Auth-Einstellungen des Dienstes die lokale Adresse als erlaubte Redirect-URL eintragen:
```
http://localhost:9999
http://localhost:9999/**
```

**2.4 Zugangsdaten notieren**

Du brauchst für den nächsten Schritt:
- Die **Projekt-URL** (z. B. `https://xxxx.example.co`)
- Den **öffentlichen API-Key** (anonymer Schlüssel für den Client)

Diese findest du in den Einstellungen des Dienstes unter „API".

---

## 3. Schritt 2: Code herunterladen

Terminal öffnen und nacheinander eingeben:

```bash
git clone https://github.com/dein-username/lohnio.git
cd lohnio
npm install
```

> `npm install` lädt alle Abhängigkeiten herunter. Das dauert ca. 1–2 Minuten.

---

## 4. Schritt 3: App konfigurieren

Im Projektordner die Beispieldatei kopieren:

**Mac/Linux:**
```bash
cp .env.local.example .env.local
```

**Windows:**
```bash
copy .env.local.example .env.local
```

Die Datei `.env.local` in einem Texteditor öffnen und die Zugangsdaten aus Schritt 2.4 eintragen:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.example.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=dein-oeffentlicher-schluessel
```

Datei speichern.

---

## 5. Schritt 4: App starten

```bash
npm run dev
```

Nach ca. 10–20 Sekunden erscheint:
```
✓ Ready on http://localhost:9999
```

Browser öffnen → **[http://localhost:9999](http://localhost:9999)** – Lohnio läuft.

Beim ersten Besuch ein Konto erstellen (**Sign up**) und loslegen.

> Die App läuft nur, solange das Terminal offen ist. Für dauerhaften Betrieb → [Schritt 6](#6-app-im-internet-betreiben).

---

## 6. App im Internet betreiben

Für dauerhaften Zugriff – auch vom Handy – kann Lohnio auf jedem Hosting-Dienst betrieben werden, der Next.js unterstützt.

**Empfehlung: [Vercel](https://vercel.com)** – kostenloser Plan, direkte GitHub-Integration, keine Serverkonfiguration nötig.

1. Repo auf GitHub pushen
2. Auf [vercel.com](https://vercel.com) anmelden → **New Project** → Repo auswählen → **Deploy**
3. Umgebungsvariablen in den Vercel-Projekteinstellungen eintragen (siehe Tabelle unten)
4. In den Auth-Einstellungen von Supabase die Vercel-Domain als erlaubte URL eintragen

**Umgebungsvariablen** eintragen:

| Variable | Wert |
|----------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Projekt-URL des Datenbankdienstes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Öffentlicher API-Key |
| `SUPABASE_SERVICE_ROLE_KEY` | Service-Role-Key *(nur für Admin-Seite)* |
| `NEXT_PUBLIC_ADMIN_EMAIL` | Deine E-Mail-Adresse *(nur für Admin-Seite)* |

**Build- und Startbefehl:**
```bash
npm run build
next start        # Port 3000
```

In den Auth-Einstellungen des Datenbankdienstes die echte Domain als erlaubte URL eintragen (z. B. `https://lohnio.meinedomain.ch`).

**Als App auf dem Handy installieren:**

Im Browser auf die Adresse gehen → „Zum Home-Bildschirm hinzufügen".

---

## 7. Für Entwickler

### Tech Stack

- **Framework**: Next.js 16 (App Router) + TypeScript
- **Styling**: TailwindCSS v4 + Shadcn UI
- **Daten & Auth**: Supabase (Postgres, RLS, Realtime)
- **PDF**: jsPDF (Lohnabrechnung) + pdf-lib (ESTV Formular 11)

### Projektstruktur

```
lohnio/
├── app/                   # Next.js Routen
│   ├── payroll/           # Lohnabrechnungen
│   ├── employees/         # Mitarbeiterverwaltung
│   ├── yearly/            # Jahresübersicht + Lohnausweis
│   ├── stunden/           # Öffentliche Stundeneingabe (kein Login)
│   ├── settings/          # Einstellungen, Konto teilen
│   └── auth/              # Login, Signup
├── lib/
│   ├── data/schema.ts     # TypeScript-Typen
│   ├── hooks/             # React Hooks
│   ├── supabase/          # DB-Clients (Browser, Server, Admin)
│   └── utils/             # Berechnungen, PDF, PAIN.001, etc.
├── supabase/migrations/   # init_schema.sql (einmaliges Setup)
└── public/                # ESTV Lohnausweis-Formular (PDF)
```

### Scripts

```bash
npm run dev        # Entwicklungsserver auf Port 9999
npm run build      # Production-Build
npm run start      # Production-Server auf Port 3000
npm run lint       # ESLint
```

### Code Guidelines

- Early Returns für Lesbarkeit
- Keine unnötigen Abstraktionen
- Accessibility: Skip-Link, ARIA, semantisches HTML
- TypeScript strict mode

---

## Lizenz

MIT License – frei nutzbar, adaptierbar und erweiterbar.

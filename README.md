# Lohnio

Ein einfaches Tool für Lohnbearbeitung, gebaut mit Next.js, TypeScript, TailwindCSS und Shadcn UI.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Sprache**: TypeScript
- **Styling**: TailwindCSS v4
- **UI**: Shadcn UI
- **Deployment**: Vercel
- **Daten**: JSON (lokal)
- **PWA**: Web App Manifest, installierbar im Browser

## Design System

- **Schriften**: Calistoga (Display), Source Sans 3 (Sans), JetBrains Mono (Mono)
- **Akzentfarbe**: #0052FF (Electric Blue)
- **Icon/Favicon**: SVG (L-Logo), PWA-Icons

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Oder **`lohnio.command`** / **`start.command`** doppelklicken (macOS: Terminal + Browser öffnen).

Die App läuft auf **[http://localhost:9999](http://localhost:9999)**.  
**Hinweis:** Terminal-Fenster offen lassen; sonst erscheint „Verbindung abgelehnt“.

**Bei EPERM / „operation not permitted“ / uv_cwd (Projekt in Dropbox):**

- **Option A – Terminal Zugriff erlauben:**  
  **Systemeinstellungen** → **Datenschutz & Sicherheit** → **Vollzugriff auf Datenträger** → **Terminal** (bzw. „Terminal“) hinzufügen und Haken setzen. Terminal neu starten, danach `lohnio.command` erneut ausführen.
- **Option B – Projekt außerhalb von Dropbox:**  
  Projekt z. B. nach `~/Projekte/lohnio` kopieren und von dort aus `npm run dev` oder `./lohnio.command` starten.

### Build

```bash
npm run build
```

### Production

```bash
npm start
```

(Port Standard 3000.)

**Production auf Port 9999:**

```bash
npm run build && npm run start:9999
```

## Weitere Scripts

- `npm run start:9999` – Production-Server auf Port 9999 (nach `npm run build`)
- `npm run lint` – ESLint
- `npm run import-2024` – PDF-Import (2024)

## Projektstruktur

```
lohnio/
├── app/
│   ├── layout.tsx          # Root Layout, Fonts, PWA-Metadaten
│   ├── page.tsx            # Startseite
│   ├── globals.css
│   ├── icon.svg            # App-Icon / Favicon
│   ├── favicon.ico
│   ├── manifest.ts         # PWA Web App Manifest
│   ├── api/
│   │   └── payroll/        # API Route (GET/POST Payroll)
│   ├── employees/          # Mitarbeiterverwaltung
│   ├── payroll/            # Lohnabrechnungen (Liste + [id])
│   └── yearly/             # Jahresübersicht
├── components/
│   ├── layout/
│   │   └── nav.tsx
│   └── ui/                 # Shadcn UI
├── lib/
│   ├── constants/          # z. B. Kantone
│   ├── data/
│   │   ├── schema.ts       # TypeScript-Interfaces
│   │   ├── initial-data.json
│   │   └── payroll-data.json
│   ├── hooks/
│   │   └── use-payroll-data.ts
│   └── utils/
│       ├── data-storage.ts
│       ├── form-helpers.ts
│       ├── payroll-calculations.ts
│       ├── pdf-generator.ts
│       ├── pain001-generator.ts
│       └── toast.ts
├── public/                 # Statische Dateien
│   └── dbst-form-11lohna-rechts-dfi-de.pdf   # Leeres ESTV-Lohnausweis Formular 11
└── scripts/                # z. B. import-2024-pdfs
```

**Lohnausweis (offizielles Formular):** Das leere PDF liegt als **`public/dbst-form-11lohna-rechts-dfi-de.pdf`** vor. Der Button „Offizielles Formular befüllen“ auf der Jahresübersicht befüllt dieses Template mit den Jahressummen.

## PWA

Lohnio ist als PWA installierbar (Chrome/Edge: „App installieren“; iOS: „Zum Home-Bildschirm hinzufügen“). Manifest: `app/manifest.ts`.

## Code Guidelines

- **Early Returns** für bessere Lesbarkeit
- **Tailwind** für Styling
- **Naming:** beschreibend, Event-Handler mit „handle“-Prefix
- **Accessibility:** aria-labels, tabindex wo nötig
- **TypeScript:** Typen konsequent nutzen

## Deployment (Vercel)

Repository mit Vercel verbinden und deployen. Build-Befehl: `npm run build`, Output: Next.js Standard.

## Datenstruktur

Lohndaten liegen in JSON (`lib/data/`). Zentrale Typen in `lib/data/schema.ts`:

- **Employee** – Mitarbeiter (inkl. E0N Quellensteuer, Gültig von/bis)
- **PayrollEntry** – Lohnabrechnungen
- **PayrollData** – Gesamtstruktur

## Lizenz

Privates Projekt.

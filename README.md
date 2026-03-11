# Lohnio

Einfaches Tool für Lohnbearbeitung – professionelle Lohnabrechnungen für Mitarbeiter auf Stundenbasis (Haushaltshilfen, Betreuungspersonen). Gebaut mit Next.js, TypeScript, TailwindCSS und Shadcn UI.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Sprache**: TypeScript
- **Styling**: TailwindCSS v4
- **UI**: Shadcn UI
- **Daten & Auth**: Supabase (Postgres, Auth)
- **Deployment**: Coolify
- **PWA**: Web App Manifest, installierbar im Browser

## Design System

- **Schriften**: Source Sans 3 (Sans), JetBrains Mono (Mono)
- **Akzentfarbe**: #0052FF (Electric Blue)
- **Icon/Favicon**: SVG (L-Logo), PWA-Icons

## Getting Started

### Voraussetzungen

- Node.js >= 20.9
- Supabase-Projekt (Dashboard: [supabase.com](https://supabase.com))

### Installation

```bash
npm install
```

Umgebungsvariablen anlegen (z. B. `.env.local`), siehe `.env.local.example`:

- `NEXT_PUBLIC_SUPABASE_URL` – Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` – Supabase Anon/Public Key

Optional (Admin-Seite, User-Liste, Bestätigungsmail erneut senden):

- `SUPABASE_SERVICE_ROLE_KEY` – Service Role Key (niemals im Client verwenden)
- `NEXT_PUBLIC_ADMIN_EMAIL` – E-Mail des Admins (z. B. für `/admin`)

### Entwicklung

```bash
npm run dev
```

App: [http://localhost:9999](http://localhost:9999).

### Build

```bash
npm run build
```

## Scripts

- `npm run dev` – Entwicklungsserver (Port 9999)
- `npm run build` – Production-Build
- `npm run start` – Production-Server (z. B. nach Build, Port 3000)
- `npm run lint` – ESLint
- `npm run lohnausweis-felder` – PDF-Felder für Lohnausweis ausgeben

## Projektstruktur

```
lohnio/
├── app/
│   ├── layout.tsx, page.tsx, globals.css
│   ├── auth/           # Login, Signup, Callback
│   ├── admin/          # Admin (Usermanagement, nur für Admin-E-Mail)
│   ├── settings/       # Einstellungen, Konto teilen
│   ├── invite/         # Einladung annehmen
│   ├── employees/      # Mitarbeiterverwaltung
│   ├── payroll/        # Lohnabrechnungen (Liste + Detail)
│   ├── yearly/         # Jahresübersicht, Lohnausweis
│   ├── stunden/        # Stundeneingabe durch Mitarbeitende (ohne Login)
│   └── release-notes/
├── components/
│   ├── layout/         # Nav, Footer
│   └── ui/              # Shadcn UI
├── lib/
│   ├── data/schema.ts   # Typen (Employer, Employee, PayrollEntry)
│   ├── supabase/        # Client, Server, Admin, payroll-db
│   ├── hooks/
│   └── utils/           # Berechnungen, PDF, PAIN, Toast, etc.
├── supabase/
│   └── migrations/      # SQL-Migrationen (in Supabase ausführen)
└── public/              # Statische Dateien, Lohnausweis-PDF
```

**Lohnausweis:** Das leere ESTV-Formular 11 liegt unter `public/`. Die Jahresübersicht bietet „Offizielles Formular befüllen“.

## Daten & Supabase

- **Auth**: E-Mail/Passwort, Session per Cookies (SSR).
- **Daten**: `employer`, `employees`, `payroll_entries` (mit RLS). Account-Members für geteiltes Konto.
- **Migrationen**: SQL-Dateien in `supabase/migrations/` im Supabase SQL Editor ausführen. **Wichtig:** `get_my_account_id` (Migration `20260205000000_get_my_account_id.sql`) wird für Lohnabrechnungen und Stundeneingaben-Übersicht benötigt – ohne diese RPC liefert die API „Kein Konto“ und die Stundeneingaben werden nicht geladen.

**Stundeneingabe ohne Login:** Mitarbeitende können ihre Stunden selbst eintragen, ohne sich anzumelden. Auf der Seite **Personen** bei jeder Person auf **Stunden-Link** klicken – der Link wird kopiert und kann per Nachricht/WhatsApp an die Person geschickt werden. Sie öffnet `/stunden?token=...`, trägt Monat, Jahr und Stunden ein und sendet ab. Dafür muss die Migration `supabase/migrations/20260204000000_hours_submit.sql` in Supabase ausgeführt werden (Spalte `hours_submit_token` in `employees`, Tabelle `hour_submissions`). Eingegangene Meldungen werden in der Card «Übersicht Stundeneingaben» auf der Seite **Lohnabrechnung erstellen** angezeigt und können übernommen werden. **Live-Updates:** Nach Ausführen von `supabase/migrations/20260206000000_hour_submissions_realtime.sql` erscheinen neue Stundeneingaben sofort auf der Lohnabrechnung-Seite (Supabase Realtime). **Zusätzliche Einträge:** Bei der Lohnabrechnung können manuell weitere Einträge hinzugefügt werden (z. B. Krankheit vergütet/nicht vergütet, Ferien) – mit frei wählbarem Text, Stunden und Vergütungs-Option (Migration `20260207000000_payroll_sickness_hours.sql`).

Typen und Konstanten in `lib/data/schema.ts`.

## Deployment (Coolify)

1. Projekt in Coolify als **Next.js** (oder Docker) anlegen, Repo verbinden.
2. **Build Command**: `npm run build`
3. **Start Command**: `npm run start` oder `next start`
4. Umgebungsvariablen setzen:
   - `NEXT_PUBLIC_SUPABASE_URL` (HTTPS)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Admin-Seite:** `NEXT_PUBLIC_ADMIN_EMAIL` und `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API → service_role)
5. In Supabase: **Auth → URL Configuration** – Site URL und Redirect URLs für die Production-Domain eintragen.

## PWA

Lohnio ist als PWA installierbar (Manifest: `app/manifest.ts`).

## Code Guidelines

- **Early Returns** für Lesbarkeit
- **Tailwind** für Styling
- **Accessibility**: WCAG-orientiert (Skip-Link, Fokus, ARIA, semantische Struktur)
- **TypeScript**: Typen konsequent nutzen

## Lizenz

Privates Projekt.

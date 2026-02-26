# Lohnio

Einfaches Tool für Lohnbearbeitung – professionelle Lohnabrechnungen für Mitarbeiter auf Stundenbasis (Haushaltshilfen, Betreuungspersonen). Gebaut mit Next.js, TypeScript, TailwindCSS und Shadcn UI.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Sprache**: TypeScript
- **Styling**: TailwindCSS v4
- **UI**: Shadcn UI
- **Daten & Auth**: Supabase (Postgres, Auth)
- **Deployment**: Vercel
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

## Deployment (Vercel)

1. Repo mit Vercel verbinden, Build: `npm run build`.
2. Umgebungsvariablen setzen:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Admin-Seite (Usermanagement):** `NEXT_PUBLIC_ADMIN_EMAIL` (z. B. deine E-Mail) und `SUPABASE_SERVICE_ROLE_KEY` (Supabase Dashboard → Project Settings → API → service_role). Ohne diese beiden zeigt die Admin-Seite „Kein Zugriff“ bzw. „Admin nicht konfiguriert“.
3. In Supabase: **Auth → URL Configuration** – Site URL und Redirect URLs für Production eintragen.

### Warnung: "Configuration Settings in Production differ from Project Settings"

Wenn unter **Build & Deployment** steht, dass die **Production** mit `npm run dev` statt `npm run build` gebaut wurde:

1. **Vercel Dashboard** → dein Projekt → **Settings** → **Build & Development Settings**.
2. **Build Command** explizit auf **`npm run build`** setzen (nicht `npm run dev`).  
   - **Framework Preset**: Next.js beibehalten.  
   - **Build Command**: `npm run build` (oder leer lassen = Next.js-Standard).
3. **Save** klicken.
4. **Deployments** → bei der letzten Production **„Redeploy“** → **„Use existing Build Cache“** deaktivieren, dann **Redeploy**.  
   Oder einen neuen Commit pushen – der nächste Build nutzt dann die aktuellen Project Settings.

Damit baut Production mit `npm run build` (Next.js Output), nicht mit dem Dev-Server.

### Automatisches Deploy nach Git Push funktioniert nicht

Im **Vercel Dashboard** prüfen:

1. **Project → Settings → Git**
   - **Connected Git Repository**: Repo ist verbunden (GitHub/GitLab/Bitbucket). Wenn „Not connected“ → **Connect** und Repo erneut auswählen.
   - **Production Branch**: z. B. `main` oder `master` – Pushes auf diesen Branch lösen Production-Deploys aus.

2. **Project → Settings → General**
   - **Ignored Build Step**: leer lassen oder Befehl so wählen, dass für normale Pushes ein Build ausgeführt wird (nicht immer `exit 0` / „skip“).

3. **Git-Provider**
   - Auf GitHub: **Settings → Applications → Vercel** – Berechtigung für das Repo prüfen („Repository access“).
   - Repo umgezogen/umbenannt? In Vercel unter Git das richtige Repo neu verbinden.

4. **Manueller Deploy**
   - **Deployments** → **Redeploy** bei der letzten Deployment-Version, oder neuen Commit pushen und unter **Deployments** prüfen, ob ein neuer Build gestartet wurde.

5. **Deploy Hook (Fallback)**  
   Unter **Settings → Git → Deploy Hooks** einen Hook anlegen und z. B. nach Push per Script aufrufen oder in GitHub Actions einbinden, falls die automatische Erkennung weiter ausfällt.

## PWA

Lohnio ist als PWA installierbar (Manifest: `app/manifest.ts`).

## Code Guidelines

- **Early Returns** für Lesbarkeit
- **Tailwind** für Styling
- **Accessibility**: WCAG-orientiert (Skip-Link, Fokus, ARIA, semantische Struktur)
- **TypeScript**: Typen konsequent nutzen

## Lizenz

Privates Projekt.

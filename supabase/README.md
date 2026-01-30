# Supabase Setup für Lohnio

## 1. Umgebungsvariablen

Kopiere `.env.local.example` nach `.env.local` und trage deine Supabase-Daten ein:

- **NEXT_PUBLIC_SUPABASE_URL**: Projekt-URL (Dashboard → Project Settings → API)
- **NEXT_PUBLIC_SUPABASE_ANON_KEY**: Anon/Public Key (oder Publishable Key)

## 2. Datenbank-Migration ausführen

Die Tabellen `employer`, `employees` und `payroll_entries` mit RLS anlegen:

- Im **Supabase Dashboard** → **SQL Editor** die Datei `migrations/20260129000000_initial.sql` öffnen und ausführen, **oder**
- Mit Supabase CLI: `supabase db push` (wenn das Projekt verknüpft ist)

## 3. Auth

- **E-Mail/Passwort** ist in der App unter `/auth/login` und `/auth/signup` aktiv.
- In Supabase Dashboard → **Authentication** → **Providers** „Email“ aktivieren.
- Optional: E-Mail-Bestätigung unter **Auth** → **Settings** anpassen.

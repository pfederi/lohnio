# Lohnio

Ein einfaches Tool für Lohnbearbeitung, gebaut mit Next.js, TypeScript, TailwindCSS und Shadcn UI.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS v4
- **UI Components**: Shadcn UI
- **Deployment**: Vercel
- **Data Storage**: JSON

## Design System

Das Projekt verwendet ein **Minimalist Monochrome** Design System:
- Reine Schwarz-Weiß Palette
- Serif Typografie (Playfair Display, Source Serif 4)
- Scharfe, geometrische Formen (0px border-radius)
- Linienbasierte visuelle Elemente
- Dramatische Typografie-Skala
- Instant Transitions (100ms max)

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Öffnen Sie [http://localhost:9999](http://localhost:9999) im Browser.

### Build

```bash
npm run build
```

### Production

```bash
npm start
```

## Projektstruktur

```
lohnio/
├── app/                    # Next.js App Router
│   ├── layout.tsx         # Root Layout mit Fonts
│   ├── page.tsx           # Startseite
│   └── globals.css        # Design System Tokens
├── components/
│   └── ui/                # Shadcn UI Komponenten
│       ├── button.tsx
│       ├── card.tsx
│       └── input.tsx
├── lib/
│   ├── data/              # Datenstrukturen
│   │   ├── schema.ts      # TypeScript Interfaces
│   │   └── initial-data.json
│   └── utils.ts           # Utility Funktionen
└── public/                # Statische Assets
```

## Code Guidelines

- **Early Returns**: Verwenden Sie frühe Returns für bessere Lesbarkeit
- **Tailwind Classes**: Nur Tailwind für Styling, kein CSS
- **Naming**: Beschreibende Namen, Event-Handler mit "handle" Prefix
- **Accessibility**: Alle interaktiven Elemente mit aria-labels, tabindex, etc.
- **Const statt Function**: `const handleClick = () => {}` statt `function handleClick() {}`
- **Types**: Immer TypeScript Types definieren

## Deployment auf Vercel

Das Projekt ist für Vercel konfiguriert. Einfach das Repository mit Vercel verbinden und deployen.

## Datenstruktur

Die Lohnbearbeitungs-Daten werden in JSON gespeichert. Die Struktur ist in `lib/data/schema.ts` definiert:

- **Employee**: Mitarbeiterdaten
- **PayrollEntry**: Lohnabrechnungen
- **PayrollData**: Gesamte Datenstruktur

## License

Private Projekt

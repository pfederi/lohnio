"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, FileText, Wallet, CheckCircle2 } from "lucide-react";

const DEMO_STATS = {
  employeeCount: 2,
  payrollCountThisYear: 8,
  currentYear: 2025,
  totalNetWage: 4821.35,
};

const DEMO_PAYROLL_CALC = {
  employee: "Anna Meier",
  hourlyWage: 28.0,
  hours: 72,
  workingWage: 2016.0,
  holidayAllowance: 167.93,
  grossWage: 2183.93,
  ahvDeduction: 115.75,
  alvDeduction: 24.02,
  totalDeductions: 139.77,
  netWage: 2044.15,
  month: "März",
  year: 2025,
};

const DEMO_YEARLY = [
  { month: "Januar", hours: 68, gross: 2069.40, net: 1936.90 },
  { month: "Februar", hours: 64, gross: 1946.56, net: 1821.95 },
  { month: "März", hours: 72, gross: 2183.93, net: 2044.15 },
  { month: "April", hours: 70, gross: 2121.80, net: 1985.05 },
];

const DEMO_EMPLOYEES = [
  { name: "Anna Meier", hourlyWage: 28.0, canton: "Zürich", procedure: "vereinfacht" },
  { name: "Maria Schneider", hourlyWage: 25.5, canton: "Bern", procedure: "vereinfacht" },
];

type DemoView = "dashboard" | "payroll" | "yearly" | "employees" | "stunden";

export default function DemoPage() {
  const view = (typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("view") ?? "dashboard"
    : "dashboard") as DemoView;

  if (view === "stunden") {
    return <StundenView />;
  }

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 md:px-8 lg:px-12">
        {view === "dashboard" && <DashboardView />}
        {view === "payroll" && <PayrollView />}
        {view === "yearly" && <YearlyView />}
        {view === "employees" && <EmployeesView />}
      </div>
    </div>
  );
}

function DashboardView() {
  return (
    <>
      <section className="mb-12 md:mb-16">
        <div className="inline-flex items-center gap-3 rounded-full border border-accent/30 bg-accent/5 px-5 py-2 mb-6 md:mb-8">
          <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
          <span className="font-mono text-xs uppercase tracking-[0.15em] text-accent">
            Lohnbearbeitung
          </span>
        </div>
        <h1 className="text-3xl font-normal tracking-tight leading-[1.1] text-foreground sm:text-4xl md:text-6xl lg:text-[5.25rem] mb-4 md:mb-6">
          Lohnio
        </h1>
        <p className="text-base sm:text-lg md:text-xl lg:text-2xl leading-relaxed text-muted-foreground max-w-2xl">
          Einfaches Tool für Lohnbearbeitung. Erstelle professionelle Lohnabrechnungen in wenigen Minuten – für Mitarbeiter auf Stundenbasis wie Haushaltshilfen und Betreuungspersonen.
        </p>
      </section>

      <section className="mb-12 md:mb-16">
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-3">
          <Card className="group border-border/80 transition-colors hover:border-accent/30">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-base font-medium text-muted-foreground">
                Mitarbeitende
              </CardTitle>
              <Users className="size-5 text-muted-foreground/70" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                {DEMO_STATS.employeeCount}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Personen im System</p>
            </CardContent>
          </Card>
          <Card className="group border-border/80 transition-colors hover:border-accent/30">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-base font-medium text-muted-foreground">
                Abrechnungen {DEMO_STATS.currentYear}
              </CardTitle>
              <FileText className="size-5 text-muted-foreground/70" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                {DEMO_STATS.payrollCountThisYear}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Lohnabrechnungen dieses Jahr</p>
            </CardContent>
          </Card>
          <Card className="group border-accent/20 bg-accent/5 transition-colors hover:border-accent/40 hover:bg-accent/10">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-base font-medium text-muted-foreground">
                Nettolohn {DEMO_STATS.currentYear}
              </CardTitle>
              <Wallet className="size-5 text-accent/80" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tracking-tight text-accent sm:text-4xl">
                CHF {DEMO_STATS.totalNetWage.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Ausgezahlt (nach Abzügen)</p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Button size="lg" variant="default" className="w-full sm:w-auto">
            Neue Lohnabrechnung
          </Button>
          <Button size="lg" variant="outline" className="w-full sm:w-auto">
            Personen verwalten
          </Button>
          <Button size="lg" variant="outline" className="w-full sm:w-auto">
            Jahresübersicht
          </Button>
        </div>
      </section>
    </>
  );
}

function PayrollView() {
  const p = DEMO_PAYROLL_CALC;
  return (
    <>
      <section className="mb-16">
        <div className="inline-flex items-center gap-3 rounded-full border border-accent/30 bg-accent/5 px-5 py-2 mb-8">
          <span className="h-2 w-2 rounded-full bg-accent" />
          <span className="font-mono text-xs uppercase tracking-[0.15em] text-accent">
            Neue Abrechnung
          </span>
        </div>
        <h1 className="text-4xl font-normal tracking-tight text-foreground md:text-5xl lg:text-6xl mb-6">
          Lohnabrechnung erstellen
        </h1>
      </section>

      <div className="grid gap-8 lg:gap-12 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl font-semibold">Neue Lohnabrechnung</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="text-sm font-medium leading-none mb-2 block">Person</label>
                <div className="mt-2 p-3 border border-border rounded-lg bg-muted/50">
                  <p className="text-sm font-medium">{p.employee}</p>
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium leading-none mb-2 block">Monat</label>
                  <div className="mt-2 p-3 border border-border rounded-lg bg-muted/50 text-sm">{p.month}</div>
                </div>
                <div>
                  <label className="text-sm font-medium leading-none mb-2 block">Jahr</label>
                  <div className="mt-2 p-3 border border-border rounded-lg bg-muted/50 text-sm">{p.year}</div>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium leading-none mb-2 block">Anzahl Stunden</label>
                <div className="mt-2 p-3 border border-border rounded-lg bg-muted/50 text-sm font-mono">{p.hours}</div>
              </div>
              <div className="border-t border-border pt-6">
                <p className="text-sm text-muted-foreground">
                  Stundenlohn: CHF {p.hourlyWage.toFixed(2)}
                </p>
              </div>
              <div className="flex gap-3">
                <Button>Lohnabrechnung speichern</Button>
                <Button variant="outline">Abbrechen</Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl font-semibold">Berechnung</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-base">
                <div className="flex justify-between border-b border-border pb-2">
                  <span>Arbeitslohn</span>
                  <span className="font-mono">CHF {p.workingWage.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span>Ferienzuschlag (8.33%)</span>
                  <span className="font-mono">CHF {p.holidayAllowance.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 font-medium">
                  <span>Bruttolohn</span>
                  <span className="font-mono">CHF {p.grossWage.toFixed(2)}</span>
                </div>
                <div className="space-y-2 pt-4">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>AHV/IV/EO (5.300%)</span>
                    <span className="font-mono">CHF -{p.ahvDeduction.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>ALV (1.10%)</span>
                    <span className="font-mono">CHF -{p.alvDeduction.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 text-sm">
                    <span>Total Abzüge</span>
                    <span className="font-mono">CHF -{p.totalDeductions.toFixed(2)}</span>
                  </div>
                </div>
                <div className="flex justify-between border-t-2 border-border pt-4 text-xl font-medium">
                  <span>Nettolohn</span>
                  <span className="font-mono">CHF {p.netWage.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader className="pb-0">
              <CardTitle className="text-xl font-semibold">März 2025</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-1">
                <div className="border-b border-border pb-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/10 px-2.5 py-0.5 text-xs font-medium text-green-700 mb-2">
                    <CheckCircle2 className="size-3" />
                    Bezahlt
                  </span>
                  <p className="text-sm font-medium">Maria Schneider</p>
                  <p className="font-mono text-xs text-muted-foreground mt-1">64h · CHF 1'821.95</p>
                  <div className="mt-5 flex gap-2">
                    <Button variant="outline" size="sm">Anzeigen</Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function YearlyView() {
  return (
    <>
      <section className="mb-12">
        <div className="inline-flex items-center gap-3 rounded-full border border-accent/30 bg-accent/5 px-5 py-2 mb-8">
          <span className="h-2 w-2 rounded-full bg-accent" />
          <span className="font-mono text-xs uppercase tracking-[0.15em] text-accent">Jahresübersicht</span>
        </div>
        <h1 className="text-4xl font-normal tracking-tight text-foreground md:text-5xl lg:text-6xl mb-6">
          Übersicht 2025
        </h1>
      </section>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-2xl font-semibold">Anna Meier</CardTitle>
          <Button variant="outline" size="sm">Lohnausweis erstellen</Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="text-left py-3 pr-4 font-medium">Monat</th>
                  <th className="text-right py-3 px-4 font-medium">Stunden</th>
                  <th className="text-right py-3 px-4 font-medium">Bruttolohn</th>
                  <th className="text-right py-3 pl-4 font-medium">Nettolohn</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_YEARLY.map((row, i) => (
                  <tr key={i} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-4">{row.month}</td>
                    <td className="text-right py-3 px-4 font-mono">{row.hours}</td>
                    <td className="text-right py-3 px-4 font-mono">CHF {row.gross.toFixed(2)}</td>
                    <td className="text-right py-3 pl-4 font-mono font-medium">CHF {row.net.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border font-semibold">
                  <td className="py-3 pr-4">Total</td>
                  <td className="text-right py-3 px-4 font-mono">274</td>
                  <td className="text-right py-3 px-4 font-mono">CHF 8'321.69</td>
                  <td className="text-right py-3 pl-4 font-mono text-accent">CHF 7'788.05</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function StundenView() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-start px-4 py-8 sm:py-12">
        <div className="w-full max-w-md">
          {/* Language selector */}
          <div className="flex justify-end mb-6">
            <select className="text-xs border border-border rounded px-2 py-1 bg-background text-muted-foreground">
              <option>Deutsch</option>
            </select>
          </div>

          {/* Header */}
          <div className="mb-8">
            <p className="text-sm text-muted-foreground mb-1">Arbeitgeberin</p>
            <p className="text-base font-medium text-foreground">Maria Muster</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl font-semibold">
                Hallo, Anna Beispiel
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Hier kannst du deine Arbeitsstunden melden.
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-2">Monat</label>
                  <div className="border border-border rounded-md px-3 py-2 text-sm bg-muted/30">März</div>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-2">Jahr</label>
                  <div className="border border-border rounded-md px-3 py-2 text-sm bg-muted/30">2025</div>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium block mb-2">Arbeitsstunden</label>
                <div className="border border-border rounded-md px-3 py-2 text-sm font-mono bg-muted/30">72</div>
                <p className="text-xs text-muted-foreground mt-1">z. B. 42 oder 38.5</p>
              </div>

              <div>
                <label className="text-sm font-medium block mb-2">
                  Davon am Wochenende <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <div className="border border-border rounded-md px-3 py-2 text-sm bg-muted/30 text-muted-foreground">—</div>
              </div>

              <Button className="w-full">Stunden melden</Button>

              {/* Previously submitted */}
              <div className="border-t border-border pt-4 mt-2">
                <p className="text-xs text-muted-foreground mb-2">Bereits gemeldet für Februar 2025:</p>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-mono text-foreground">64 h</span>
                  <span className="text-xs text-muted-foreground">Gemeldet am 28.02.2025</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-muted-foreground mt-8">
            Lohnio · Stundeneingabe
          </p>
        </div>
      </div>
    </div>
  );
}

function EmployeesView() {
  return (
    <>
      <section className="mb-12">
        <div className="inline-flex items-center gap-3 rounded-full border border-accent/30 bg-accent/5 px-5 py-2 mb-8">
          <span className="h-2 w-2 rounded-full bg-accent" />
          <span className="font-mono text-xs uppercase tracking-[0.15em] text-accent">Personen</span>
        </div>
        <h1 className="text-4xl font-normal tracking-tight text-foreground md:text-5xl lg:text-6xl mb-6">
          Mitarbeitende
        </h1>
      </section>

      <div className="space-y-4">
        {DEMO_EMPLOYEES.map((emp, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-lg font-semibold">{emp.name}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    CHF {emp.hourlyWage.toFixed(2)} / Stunde · {emp.canton} · {emp.procedure}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">Bearbeiten</Button>
                  <Button variant="outline" size="sm">Stundenlink senden</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        <Button className="mt-4">Person hinzufügen</Button>
      </div>
    </>
  );
}

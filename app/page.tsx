"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MonthlyWagesChart } from "@/components/monthly-wages-chart";
import { formatCurrency, roundTo5Rappen } from "@/lib/utils/payroll-calculations";
import { useHomeStats } from "@/lib/hooks/use-home-stats";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Users, FileText, Wallet, Github, TrendingUp } from "lucide-react";

export default function Home() {
  const { loading, data: stats, hasData } = useHomeStats();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!hasData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Keine Daten gefunden</p>
      </div>
    );
  }

  const { employeeCount, payrollCountThisYear, currentYear, previousYear, totalNetWage, monthly } = stats!;

  return (
    <div className="bg-background">
      <div className="container mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 md:px-8 md:py-16 lg:px-12">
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

        <section className="mb-12 md:mb-16" aria-label="Übersicht Kennzahlen">
          <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-3">
            <Card className="group border-border/80 transition-colors hover:border-accent/30">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-base font-medium text-muted-foreground">
                  Mitarbeitende
                </CardTitle>
                <Users className="size-5 text-muted-foreground/70" aria-hidden />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {employeeCount}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Personen im System</p>
              </CardContent>
            </Card>
            <Card className="group border-border/80 transition-colors hover:border-accent/30">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-base font-medium text-muted-foreground">
                  Abrechnungen {currentYear}
                </CardTitle>
                <FileText className="size-5 text-muted-foreground/70" aria-hidden />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {payrollCountThisYear}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Lohnabrechnungen dieses Jahr</p>
              </CardContent>
            </Card>
            <Card className="group border-accent/20 bg-accent/5 transition-colors hover:border-accent/40 hover:bg-accent/10">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-base font-medium text-muted-foreground">
                  Nettolohn {currentYear}
                </CardTitle>
                <Wallet className="size-5 text-accent/80" aria-hidden />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tracking-tight text-accent sm:text-4xl">
                  {formatCurrency(roundTo5Rappen(totalNetWage))}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Ausgezahlt (nach Abzügen)</p>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="mb-12 md:mb-16" aria-label="Lohnkosten-Verlauf">
          <Card className="border-border/80">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <div>
                <CardTitle className="text-base font-medium text-muted-foreground">
                  Lohnkosten-Verlauf
                </CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Nettolohn pro Monat {currentYear} im Vergleich zu {previousYear}
                </p>
              </div>
              <TrendingUp className="size-5 text-muted-foreground/70" aria-hidden />
            </CardHeader>
            <CardContent>
              <MonthlyWagesChart months={monthly} currentYear={currentYear} previousYear={previousYear} />
            </CardContent>
          </Card>
        </section>

        <section>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Link href="/payroll">
              <Button size="lg" variant="default" className="w-full sm:w-auto">
                Neue Lohnabrechnung
              </Button>
            </Link>
            <Link href="/employees">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Personen verwalten
              </Button>
            </Link>
            <Link href="/yearly">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Jahresübersicht
              </Button>
            </Link>
          </div>
          <div className="mt-6">
            <a
              href="https://github.com/pfederi/lohnio"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <Github className="size-4" />
              Open Source auf GitHub
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, getEffectiveWithholdingTaxE0N, roundTo5Rappen } from "@/lib/utils/payroll-calculations";
import { usePayrollData } from "@/lib/hooks/use-payroll-data";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

export default function Home() {
  const { data, loading } = usePayrollData();

  const employeeCount = data?.employees.length || 0;
  const payrollCount = data?.payrollEntries.length || 0;
  const currentYear = new Date().getFullYear();
  const currentYearEntries =
    data?.payrollEntries.filter((e) => e.period.year === currentYear) || [];
  const totalNetWage =
    data != null
      ? currentYearEntries.reduce((sum, e) => {
          const employee = data.employees.find((em) => em.id === e.employeeId);
          return (
            sum +
            e.netWage -
            (employee ? getEffectiveWithholdingTaxE0N(e, employee) : 0)
          );
        }, 0)
      : 0;

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Keine Daten gefunden</p>
      </div>
    );
  }

  return (
    <div className="bg-background">
      <div className="container mx-auto max-w-6xl px-6 py-16 md:px-8 lg:px-12">
        {/* Hero Section */}
        <section className="mb-16">
          <div className="inline-flex items-center gap-3 rounded-full border border-accent/30 bg-accent/5 px-5 py-2 mb-8">
            <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-[0.15em] text-accent">
              Lohnbearbeitung
            </span>
          </div>
          <h1 className="text-[2.75rem] font-normal tracking-tight leading-[1.05] text-foreground md:text-6xl lg:text-[5.25rem] mb-6">
            Lohnio
          </h1>
          <p className="text-lg md:text-xl lg:text-2xl leading-relaxed text-muted-foreground max-w-2xl">
            Einfaches Tool für Lohnbearbeitung. Erstelle professionelle Lohnabrechnungen in wenigen Minuten – für Mitarbeiter auf Stundenbasis wie Haushaltshilfen und Betreuungspersonen.
          </p>
        </section>

        {/* Stats Section */}
        <section className="mb-16">
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="group">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-muted-foreground">
                  Personen
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-semibold tracking-tight text-foreground">
                  {employeeCount}
                </p>
              </CardContent>
            </Card>

            <Card className="group">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-muted-foreground">
                  Lohnabrechnungen
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-semibold tracking-tight text-foreground">
                  {payrollCount}
                </p>
              </CardContent>
            </Card>

            <Card className="group">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-muted-foreground">
                  Gesamt {currentYear}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-semibold tracking-tight text-foreground">
                  {formatCurrency(roundTo5Rappen(totalNetWage))}
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Quick Actions */}
        <section>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Link href="/employees">
              <Button size="lg" variant="default" className="w-full sm:w-auto">
                Personen verwalten
              </Button>
            </Link>
            <Link href="/payroll">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Neue Lohnabrechnung
              </Button>
            </Link>
            <Link href="/yearly">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Jahresübersicht
              </Button>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

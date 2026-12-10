"use client";

import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/payroll-calculations";
import type { MonthlyWage } from "@/lib/utils/home-stats";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mär",
  "Apr",
  "Mai",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Okt",
  "Nov",
  "Dez",
];

interface MonthlyWagesChartProps {
  months: MonthlyWage[];
  currentYear: number;
  previousYear: number;
  className?: string;
}

function average(values: number[]): number {
  const withData = values.filter((v) => v > 0);
  if (withData.length === 0) return 0;
  return Math.round((withData.reduce((sum, v) => sum + v, 0) / withData.length) * 100) / 100;
}

/**
 * Balkendiagramm der Lohnkosten pro Monat: aktuelles Jahr im Vergleich zum Vorjahr.
 *
 * - Pro Monat zwei Balken: Vorjahr (dezent) und aktuelles Jahr (Akzentfarbe)
 * - Gemeinsame Skala über beide Jahre
 * - Aktueller Monat ist hervorgehoben (akzentfarbiger Verlauf)
 * - Leere Monate zeigen nur eine dezente Markerlinie
 * - Tooltips (title) zeigen die exakten Beträge beider Jahre
 */
export function MonthlyWagesChart({
  months,
  currentYear,
  previousYear,
  className,
}: MonthlyWagesChartProps) {
  const max = Math.max(...months.flatMap((m) => [m.total, m.previousTotal]), 0);
  const thisMonth = new Date().getMonth() + 1;

  const monthsWithData = months.filter((m) => m.total > 0).length;
  const avg = average(months.map((m) => m.total));
  const prevAvg = average(months.map((m) => m.previousTotal));
  const hasPrevious = months.some((m) => m.previousTotal > 0);
  const changePct = hasPrevious && prevAvg > 0 && avg > 0 ? ((avg - prevAvg) / prevAvg) * 100 : null;

  const ariaLabel =
    months.length > 0
      ? `Lohnkosten pro Monat ${currentYear} im Vergleich zu ${previousYear}: ${months
          .map(
            (m) =>
              `${MONTH_LABELS[m.month - 1]} ${formatCurrency(m.total)} (Vorjahr ${formatCurrency(m.previousTotal)})`
          )
          .join(", ")}`
      : `Keine Lohn Daten für ${currentYear}`;

  const barHeight = (value: number) => `${Math.max(max > 0 ? (value / max) * 100 : 0, 8)}%`;

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {/* Legende */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-muted-foreground/30" aria-hidden />
          {previousYear}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-accent/70" aria-hidden />
          {currentYear}
        </span>
      </div>

      {/* Chart */}
      <div className="flex items-end gap-1 sm:gap-1.5" role="img" aria-label={ariaLabel}>
        {months.map((m) => {
          const isCurrentMonth = m.month === thisMonth;

          return (
            <div
              key={m.month}
              className="flex flex-1 flex-col items-center gap-2"
              title={`${MONTH_LABELS[m.month - 1]} ${currentYear}: ${formatCurrency(m.total)}\n${MONTH_LABELS[m.month - 1]} ${previousYear}: ${formatCurrency(m.previousTotal)}`}
            >
              {/* Balken: Vorjahr + aktuelles Jahr */}
              <div className="flex h-32 sm:h-40 w-full items-end gap-px sm:gap-0.5">
                {m.previousTotal > 0 ? (
                  <div
                    className="flex-1 rounded-t-md bg-muted-foreground/30 transition-all"
                    style={{ height: barHeight(m.previousTotal) }}
                  />
                ) : (
                  <div className="flex-1 h-0.5 bg-muted" />
                )}
                {m.total > 0 ? (
                  <div
                    className={cn(
                      "flex-1 rounded-t-md transition-all",
                      isCurrentMonth ? "bg-gradient-accent-diagonal" : "bg-accent/70 hover:bg-accent"
                    )}
                    style={{ height: barHeight(m.total) }}
                  />
                ) : (
                  <div className="flex-1 h-0.5 bg-muted" />
                )}
              </div>
              {/* Monats-Label */}
              <span
                className={cn(
                  "text-[10px] sm:text-xs font-mono",
                  isCurrentMonth ? "text-accent font-medium" : "text-muted-foreground"
                )}
              >
                {MONTH_LABELS[m.month - 1]}
              </span>
            </div>
          );
        })}
      </div>

      {/* Zusammenfassung */}
      <div className="flex items-center justify-between gap-4 pt-2 border-t border-border">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">Ø pro Monat {currentYear}</span>
          <span className="text-sm font-semibold text-foreground">
            {formatCurrency(avg)}
            {changePct !== null && (
              <span
                className={cn(
                  "ml-2 text-xs font-medium",
                  changePct >= 0 ? "text-accent" : "text-muted-foreground"
                )}
              >
                {changePct >= 0 ? "+" : "−"}
                {Math.abs(changePct).toFixed(1)} %
              </span>
            )}
          </span>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <span className="text-xs text-muted-foreground">Ø pro Monat {previousYear}</span>
          <span className="text-sm font-semibold text-muted-foreground">
            {hasPrevious ? formatCurrency(prevAvg) : "Keine Daten"}
          </span>
        </div>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        {monthsWithData > 0
          ? `${monthsWithData} ${monthsWithData === 1 ? "Monat" : "Monate"} mit Daten in ${currentYear}`
          : `Noch keine Daten in ${currentYear}`}
      </p>
    </div>
  );
}

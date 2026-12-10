"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useConfirm } from "@/components/confirm-provider";
import { Trash2 } from "lucide-react";
import {
  type StundenLocale,
  type StundenStrings,
  STUNDEN_LOCALE_STORAGE_KEY,
  STUNDEN_LOCALES_SORTED,
  STUNDEN_LOCALE_NAMES,
  getStundenLocaleFromBrowser,
  getStundenStrings,
  getStundenMonthName,
} from "@/lib/i18n/stunden";

type SubmissionItem = {
  id: string;
  periodMonth: number;
  periodYear: number;
  hours: number;
  weekendHours: number;
  submittedAt: string;
};

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

function isStundenLocale(value: string | null): value is StundenLocale {
  return !!value && STUNDEN_LOCALES_SORTED.includes(value as StundenLocale);
}

/**
 * Reihenfolge: eigene Wahl auf diesem Gerät → Sprache aus dem Link (?lang=, vom Arbeitgeber gewählt)
 * → Browsersprache.
 */
function getInitialLocale(linkLocale: string | null): StundenLocale {
  if (typeof window === "undefined") return "de";
  const stored = localStorage.getItem(STUNDEN_LOCALE_STORAGE_KEY);
  if (isStundenLocale(stored)) return stored;
  if (isStundenLocale(linkLocale)) return linkLocale;
  return getStundenLocaleFromBrowser();
}

function StundenPageContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const linkLocale = searchParams.get("lang");
  const [locale, setLocale] = useState<StundenLocale>(() =>
    typeof window !== "undefined" ? getInitialLocale(linkLocale) : "de"
  );
  const [name, setName] = useState<string | null>(null);
  const [employer, setEmployer] = useState<string | null>(null);
  const [periodSummaries, setPeriodSummaries] = useState<
    { month: number; year: number; totalHours: number; totalWeekendHours: number; submissionCount: number }[]
  >([]);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitState, setSubmitState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [hours, setHours] = useState("");
  const [weekendHours, setWeekendHours] = useState("");

  const t: StundenStrings = getStundenStrings(locale);
  const { confirm } = useConfirm();

  const setLocaleAndPersist = useCallback((newLocale: StundenLocale) => {
    setLocale(newLocale);
    if (typeof window !== "undefined") {
      localStorage.setItem(STUNDEN_LOCALE_STORAGE_KEY, newLocale);
    }
  }, []);

  const loadName = useCallback(async () => {
    if (!token.trim()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/hours-submit?token=${encodeURIComponent(token)}`);
      if (res.ok) {
        const data = await res.json();
        setName(data.name ?? null);
        setEmployer(data.employer ?? null);
        setPeriodSummaries(Array.isArray(data.periodSummaries) ? data.periodSummaries : []);
        setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
      } else {
        setName(null);
        setEmployer(null);
        setPeriodSummaries([]);
        setSubmissions([]);
      }
    } catch {
      setName(null);
      setEmployer(null);
      setPeriodSummaries([]);
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadName();
  }, [loadName]);

  const handleDeleteSubmission = useCallback(
    async (submissionId: string) => {
      const ok = await confirm({
        title: t.deleteSubmissionConfirmTitle,
        description: t.deleteSubmissionConfirmDesc,
        variant: "destructive",
        cancelLabel: t.deleteDialogCancel,
        confirmLabel: t.deleteDialogConfirm,
      });
      if (!ok) return;
      try {
        const res = await fetch("/api/hours-submit", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: token.trim(), submissionId }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success) {
          loadName();
        }
      } catch {
        // silent; list will refresh on next load
      }
    },
    [confirm, token, t.deleteSubmissionConfirmTitle, t.deleteSubmissionConfirmDesc, t.deleteDialogCancel, t.deleteDialogConfirm, loadName]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = parseFloat(hours.replace(",", "."));
    if (!Number.isFinite(h) || h <= 0) {
      setErrorMessage(t.errorInvalidHours);
      return;
    }
    setSubmitState("sending");
    setErrorMessage("");
    try {
      const res = await fetch("/api/hours-submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: token.trim(),
          month,
          year,
          hours: h,
          weekendHours:
            weekendHours.trim() === ""
              ? undefined
              : parseFloat(weekendHours.replace(",", ".")) || 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setSubmitState("done");
        setHours("");
        setWeekendHours("");
        loadName();
      } else {
        setSubmitState("error");
        setErrorMessage(data.error || t.errorGeneric);
      }
    } catch {
      setSubmitState("error");
      setErrorMessage(t.errorNetwork);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background" lang={locale}>
        <div className="container mx-auto max-w-lg px-4 pt-8 pb-12">
          <p className="text-muted-foreground">{t.loading}</p>
        </div>
      </div>
    );
  }

  if (!token.trim() || !name) {
    return (
      <div className="min-h-screen bg-background" lang={locale}>
        <div className="container mx-auto max-w-lg px-4 pt-8 pb-12">
          <Card className="w-full">
            <CardHeader>
              <CardTitle className="text-foreground">{t.invalidLinkTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground leading-relaxed">
                {t.invalidLinkDescription}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" lang={locale}>
      <div className="container mx-auto max-w-lg px-4 pt-8 pb-12">
        <Card className="w-full">
          <CardHeader className="space-y-3">
            <div className="max-w-[12rem]">
              <Label htmlFor="stunden-locale" className="sr-only">
                {t.languageLabel}
              </Label>
              <Select
                value={locale}
                onValueChange={(v) => setLocaleAndPersist(v as StundenLocale)}
              >
                <SelectTrigger
                  id="stunden-locale"
                  className="w-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-label={t.languageLabel}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STUNDEN_LOCALES_SORTED.map((code) => (
                    <SelectItem key={code} value={code}>
                      {STUNDEN_LOCALE_NAMES[code]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <CardTitle className="text-foreground">{t.reportHoursTitle}</CardTitle>
            {employer && (
              <p className="text-sm text-muted-foreground">
                {t.employerLabel}: {employer}
              </p>
            )}
            <p className="text-sm text-muted-foreground leading-relaxed">
              {name}, {t.helloIntro}
            </p>
          </CardHeader>
          <CardContent>
            {submitState === "done" ? (
              <div
                className="rounded-lg border border-green-200 bg-green-50 dark:bg-green-950/30 dark:border-green-800 p-4 text-center"
                role="status"
                aria-live="polite"
              >
                <p className="font-medium text-green-800 dark:text-green-200">
                  {t.submitSuccessTitle}
                </p>
                <p className="mt-1 text-sm text-green-700 dark:text-green-300 leading-relaxed">
                  {t.submitSuccessAgain}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  onClick={() => setSubmitState("idle")}
                >
                  {t.submitAgainButton}
                </Button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-6"
                noValidate
                aria-describedby={errorMessage ? "stunden-error" : undefined}
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <Label htmlFor="month" className="text-foreground">
                      {t.monthLabel}
                    </Label>
                    <Select value={String(month)} onValueChange={(v) => setMonth(parseInt(v, 10))}>
                      <SelectTrigger id="month" className="mt-1 w-full">
                        <SelectValue aria-label={getStundenMonthName(t, month)} />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTHS.map((m) => (
                          <SelectItem key={m} value={String(m)}>
                            {getStundenMonthName(t, m)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-0">
                    <Label htmlFor="year" className="text-foreground">
                      {t.yearLabel}
                    </Label>
                    <Select
                      value={String(year)}
                      onValueChange={(v) => setYear(parseInt(v, 10))}
                    >
                      <SelectTrigger id="year" className="mt-1 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[year, year - 1, year + 1].map((y) => (
                          <SelectItem key={y} value={String(y)}>
                            {y}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {(() => {
                  const summary = periodSummaries.find((s) => s.month === month && s.year === year);
                  const periodSubmissions = submissions.filter(
                    (s) => s.periodMonth === month && s.periodYear === year
                  );
                  return (
                    <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground space-y-3">
                      {summary ? (
                        <>
                          <p className="leading-relaxed">
                            {t.periodSummaryAlready}{" "}
                            {t.periodSummaryHours.replace("{hours}", String(summary.totalHours))}
                            {summary.totalWeekendHours > 0 &&
                              t.periodSummaryWeekend.replace("{weekend}", String(summary.totalWeekendHours))}{" "}
                            {t.periodSummaryCount.replace("{count}", String(summary.submissionCount))}
                          </p>
                          {periodSubmissions.length > 0 && (
                            <ul className="list-none space-y-2 pt-2 border-t border-border">
                              {periodSubmissions.map((s) => (
                                <li
                                  key={s.id}
                                  className="flex flex-wrap items-center justify-between gap-2"
                                >
                                  <span>
                                    {t.submissionDateLabel}{" "}
                                    {new Date(s.submittedAt).toLocaleDateString(locale, {
                                      day: "2-digit",
                                      month: "2-digit",
                                      year: "numeric",
                                    })}
                                    : {s.hours} h
                                    {s.weekendHours > 0 && `, ${s.weekendHours} h`}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="destructive"
                                    size="icon-sm"
                                    className="shrink-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                    onClick={() => handleDeleteSubmission(s.id)}
                                    aria-label={t.deleteSubmissionButton}
                                  >
                                    <Trash2 className="size-4" />
                                  </Button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </>
                      ) : (
                        <p>{t.noReportForPeriod}</p>
                      )}
                    </div>
                  );
                })()}
                <div>
                  <Label htmlFor="hours" className="text-foreground">
                    {t.hoursLabel}
                  </Label>
                  <Input
                    id="hours"
                    type="text"
                    inputMode="decimal"
                    placeholder={t.hoursPlaceholder}
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    required
                    className="mt-1"
                    aria-required="true"
                    aria-invalid={!!(errorMessage && submitState === "error")}
                  />
                </div>
                <div>
                  <Label htmlFor="weekend" className="text-foreground">
                    {t.weekendLabel}
                  </Label>
                  <Input
                    id="weekend"
                    type="text"
                    inputMode="decimal"
                    placeholder={t.weekendPlaceholder}
                    value={weekendHours}
                    onChange={(e) => setWeekendHours(e.target.value)}
                    className="mt-1"
                  />
                </div>
                {errorMessage && (
                  <p
                    id="stunden-error"
                    className="text-sm text-destructive font-medium"
                    role="alert"
                  >
                    {errorMessage}
                  </p>
                )}
                <Button
                  type="submit"
                  className="w-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  disabled={submitState === "sending"}
                  aria-busy={submitState === "sending"}
                >
                  {submitState === "sending" ? t.submitSending : t.submitButton}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function StundenPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <div className="container mx-auto max-w-lg px-4 pt-8 pb-12">
            <p className="text-muted-foreground">Lädt...</p>
          </div>
        </div>
      }
    >
      <StundenPageContent />
    </Suspense>
  );
}

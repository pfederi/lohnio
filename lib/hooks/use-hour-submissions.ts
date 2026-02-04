"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Einzeleintrag einer Stundeneingabe (für Auflistung). */
export type HourSubmissionEntry = {
  submittedAt: string;
  hours: number;
  weekendHours: number;
};

/** Pro (Mitarbeiter, Monat, Jahr) kumulierte Stundeneingaben für Arbeitgeber. */
export type HourSubmissionWithName = {
  id: string;
  employeeId: string;
  employeeFirstName: string;
  employeeLastName: string;
  period: { month: number; year: number };
  totalHours: number;
  totalWeekendHours: number;
  submissionCount: number;
  lastSubmittedAt: string;
  entries: HourSubmissionEntry[];
};

type HourSubmissionsResponse = {
  withNames?: HourSubmissionWithName[];
  error?: string;
};

/**
 * Lädt die vom Mitarbeiter eingereichten Stundeneingaben (kumuliert pro Monat).
 * refetch: erneut laden (z. B. nachdem Auth/Formular bereit ist).
 * Realtime: bei INSERT/UPDATE/DELETE auf hour_submissions wird automatisch neu geladen
 * (sobald die Migration 20260206000000_hour_submissions_realtime.sql ausgeführt wurde).
 */
export function useHourSubmissions() {
  const [submissions, setSubmissions] = useState<HourSubmissionWithName[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/hour-submissions", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) {
        setSubmissions([]);
        return;
      }
      const data: HourSubmissionsResponse = await res.json();
      setSubmissions(data.withNames ?? []);
    } catch {
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("hour_submissions_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "hour_submissions" },
        () => {
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  return { submissions, loading, refetch: fetchData };
}

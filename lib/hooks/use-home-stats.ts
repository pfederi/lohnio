"use client";

import { usePayrollData } from "@/lib/hooks/use-payroll-data";
import { computeHomeStats, type HomeStats } from "@/lib/utils/home-stats";

export function useHomeStats(): {
  loading: boolean;
  data: HomeStats | null;
  hasData: boolean;
} {
  const { data, loading } = usePayrollData();
  const stats = data ? computeHomeStats(data) : null;
  return {
    loading,
    data: stats,
    hasData: data != null,
  };
}

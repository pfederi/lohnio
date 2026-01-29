import { useEffect, useState } from "react";
import { loadData } from "@/lib/utils/data-storage";
import type { PayrollData } from "@/lib/data/schema";

/**
 * Custom Hook für das Laden von Payroll-Daten
 */
export function usePayrollData() {
  const [data, setData] = useState<PayrollData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const loaded = await loadData();
        if (loaded) {
          setData(loaded);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Fehler beim Laden der Daten"));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return { data, setData, loading, error };
}

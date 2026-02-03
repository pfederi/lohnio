import type { Employer, Employee } from "@/lib/data/schema";

/**
 * Extrahiert Employer-Daten aus FormData
 */
export function extractEmployerFromFormData(
  formData: FormData,
  existingId: string
): Employer {
  return {
    id: existingId,
    firstName: formData.get("firstName") as string,
    lastName: formData.get("lastName") as string,
    street: formData.get("street") as string,
    zipCode: formData.get("zipCode") as string,
    city: formData.get("city") as string,
    country: (formData.get("country") as string) || "Schweiz",
    gender: (formData.get("gender") as "male" | "female") || "male",
    iban: (formData.get("iban") as string) || undefined,
    bic: (formData.get("bic") as string) || undefined,
    bankName: (formData.get("bankName") as string) || undefined,
  };
}

/**
 * Extrahiert Employee-Daten aus FormData
 */
export function extractEmployeeFromFormData(
  formData: FormData
): Omit<Employee, "id" | "createdAt" | "updatedAt"> {
  const quellensteuerE0NFrom = (formData.get("quellensteuerE0NFrom") as string)?.trim();
  const quellensteuerE0NTo = (formData.get("quellensteuerE0NTo") as string)?.trim();
  const holidayPercentRaw = (formData.get("holidayAllowancePercent") as string)?.trim();
  const holidayAllowancePercent =
    holidayPercentRaw !== "" && holidayPercentRaw != null
      ? parseFloat(holidayPercentRaw)
      : undefined;

  return {
    firstName: formData.get("firstName") as string,
    lastName: formData.get("lastName") as string,
    street: formData.get("street") as string,
    zipCode: formData.get("zipCode") as string,
    city: formData.get("city") as string,
    country: (formData.get("country") as string) || "Schweiz",
    ahvNumber: formData.get("ahvNumber") as string,
    dateOfBirth: (formData.get("dateOfBirth") as string)?.trim() || undefined,
    hourlyWage: parseFloat(formData.get("hourlyWage") as string),
    holidayAllowancePercent,
    canton: formData.get("canton") as string,
    procedure: (formData.get("procedure") as "vereinfacht" | "ordentlich") || "vereinfacht",
    gender: (formData.get("gender") as "male" | "female") || "male",
    iban: (formData.get("iban") as string) || undefined,
    bic: (formData.get("bic") as string) || undefined,
    bankName: (formData.get("bankName") as string) || undefined,
    quellensteuerE0N: formData.get("quellensteuerE0N") === "on",
    quellensteuerE0NFrom: quellensteuerE0NFrom || undefined,
    quellensteuerE0NTo: quellensteuerE0NTo || undefined,
  };
}

// showError wurde nach lib/utils/toast.ts verschoben

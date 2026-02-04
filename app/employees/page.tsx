"use client";

import { useState } from "react";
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
import type { Employee } from "@/lib/data/schema";
import { Trash2, Edit2, Plus, Link2 } from "lucide-react";
import { SWISS_CANTONS } from "@/lib/constants/swiss-cantons";
import { useEmployees } from "@/lib/hooks/use-employees";
import { getHolidayAllowancePercent } from "@/lib/utils/payroll-calculations";
import { showSuccess, showError } from "@/lib/utils/toast";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { EmployeeDeleteDialog } from "@/components/employee-delete-dialog";

export default function EmployeesPage() {
  const {
    data,
    loading,
    editingEmployee,
    setEditingEmployee,
    editingEmployer,
    setEditingEmployer,
    showEmployeeForm,
    setShowEmployeeForm,
    handleSaveEmployer,
    handleSaveEmployee,
    handleDeleteEmployee,
    handleEditEmployee,
    handleNewEmployee,
  } = useEmployees();

  const [hoursLinkLoading, setHoursLinkLoading] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const deleted = await handleDeleteEmployee(deleteTarget.id);
      if (deleted) {
        setDeleteTarget(null);
        setShowEmployeeForm(false);
        setEditingEmployee(null);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyHoursLink = async (employeeId: string) => {
    setHoursLinkLoading(employeeId);
    try {
      const res = await fetch("/api/employees/hours-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error || "Link konnte nicht erstellt werden");
        return;
      }
      if (data.link) {
        await navigator.clipboard.writeText(data.link);
        showSuccess("Link kopiert. An die Person senden – sie kann damit ohne Login ihre Stunden eintragen.");
      }
    } catch {
      showError("Fehler beim Erstellen des Links");
    } finally {
      setHoursLinkLoading(null);
    }
  };

  if (loading || !data) {
    return <LoadingSpinner />;
  }

  return (
    <div className="bg-background">
      <main className="container mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 md:px-8 lg:px-12">
        {/* Header */}
        <section className="mb-16">
          <div className="inline-flex items-center gap-3 rounded-full border border-accent/30 bg-accent/5 px-5 py-2 mb-8">
            <span className="h-2 w-2 rounded-full bg-accent" />
            <span className="font-mono text-xs uppercase tracking-[0.15em] text-accent">
              Verwaltung
            </span>
          </div>
          <h1 className="text-4xl font-normal tracking-tight text-foreground md:text-5xl lg:text-6xl mb-6">
            Personen verwalten
          </h1>
        </section>

        {/* Arbeitgeber */}
        <section className="mb-16">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-semibold">
                  Arbeitgeber
                </CardTitle>
                {!editingEmployer && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingEmployer(true)}
                  >
                    <Edit2 className="size-4" />
                    Bearbeiten
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {editingEmployer ? (
                <form
                  action={handleSaveEmployer}
                  className="space-y-6"
                >
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <Label htmlFor="emp-firstName">Vorname</Label>
                      <Input
                        id="emp-firstName"
                        name="firstName"
                        defaultValue={data.employer.firstName}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="emp-lastName">Name</Label>
                      <Input
                        id="emp-lastName"
                        name="lastName"
                        defaultValue={data.employer.lastName}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="emp-street">Strasse</Label>
                      <Input
                        id="emp-street"
                        name="street"
                        defaultValue={data.employer.street}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="emp-zipCode">PLZ</Label>
                      <Input
                        id="emp-zipCode"
                        name="zipCode"
                        defaultValue={data.employer.zipCode}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="emp-city">Ort</Label>
                      <Input
                        id="emp-city"
                        name="city"
                        defaultValue={data.employer.city}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="emp-country">Land</Label>
                      <Input
                        id="emp-country"
                        name="country"
                        defaultValue={data.employer.country || "Schweiz"}
                      />
                    </div>
                    <div>
                      <Label htmlFor="emp-gender">Geschlecht</Label>
                      <Select
                        name="gender"
                        defaultValue={data.employer.gender || "male"}
                        required
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Geschlecht wählen" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Mann</SelectItem>
                          <SelectItem value="female">Frau</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  {/* Bankdaten */}
                  <div className="border-t border-border pt-6">
                    <h3 className="mb-4 text-lg font-semibold">Bankdaten</h3>
                    <div className="grid gap-6 md:grid-cols-2">
                      <div>
                        <Label htmlFor="emp-iban">IBAN</Label>
                        <Input
                          id="emp-iban"
                          name="iban"
                          defaultValue={data.employer.iban}
                          placeholder="CH12 3456 7890 1234 5678 9"
                        />
                      </div>
                      <div>
                        <Label htmlFor="emp-bic">BIC/SWIFT</Label>
                        <Input
                          id="emp-bic"
                          name="bic"
                          defaultValue={data.employer.bic}
                          placeholder="UBSWCHZH80A"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label htmlFor="emp-bankName">Bankname</Label>
                        <Input
                          id="emp-bankName"
                          name="bankName"
                          defaultValue={data.employer.bankName}
                          placeholder="UBS AG"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <Button type="submit">Speichern</Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setEditingEmployer(false)}
                    >
                      Abbrechen
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="text-base">
                  <p>
                    {data.employer.firstName} {data.employer.lastName}
                  </p>
                  <p>{data.employer.street}</p>
                  <p>
                    {data.employer.zipCode} {data.employer.city}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Arbeitnehmer */}
        <section>
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-3xl font-normal tracking-tight text-foreground">
              Arbeitnehmer
            </h2>
            {!showEmployeeForm && (
              <Button onClick={handleNewEmployee}>
                <Plus className="size-4" />
                Neue Person
              </Button>
            )}
          </div>

          {showEmployeeForm && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="text-2xl font-semibold">
                  {editingEmployee ? "Person bearbeiten" : "Neue Person hinzufügen"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form action={handleSaveEmployee} className="space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <Label htmlFor="firstName">Vorname</Label>
                      <Input
                        id="firstName"
                        name="firstName"
                        defaultValue={editingEmployee?.firstName}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName">Name</Label>
                      <Input
                        id="lastName"
                        name="lastName"
                        defaultValue={editingEmployee?.lastName}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="street">Strasse</Label>
                      <Input
                        id="street"
                        name="street"
                        defaultValue={editingEmployee?.street}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="zipCode">PLZ</Label>
                      <Input
                        id="zipCode"
                        name="zipCode"
                        defaultValue={editingEmployee?.zipCode}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="city">Ort</Label>
                      <Input
                        id="city"
                        name="city"
                        defaultValue={editingEmployee?.city}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="country">Land</Label>
                      <Input
                        id="country"
                        name="country"
                        defaultValue={editingEmployee?.country || "Schweiz"}
                      />
                    </div>
                    <div>
                      <Label htmlFor="gender">Geschlecht</Label>
                      <Select
                        name="gender"
                        defaultValue={editingEmployee?.gender || "male"}
                        required
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Geschlecht wählen" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Mann</SelectItem>
                          <SelectItem value="female">Frau</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="ahvNumber">AHV-Nummer</Label>
                      <Input
                        id="ahvNumber"
                        name="ahvNumber"
                        defaultValue={editingEmployee?.ahvNumber}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="dateOfBirth">Geburtsdatum</Label>
                      <Input
                        id="dateOfBirth"
                        name="dateOfBirth"
                        type="date"
                        defaultValue={editingEmployee?.dateOfBirth}
                      />
                    </div>
                    <div>
                      <Label htmlFor="hourlyWage">Stundenlohn (CHF)</Label>
                      <Input
                        id="hourlyWage"
                        name="hourlyWage"
                        type="number"
                        step="0.01"
                        defaultValue={editingEmployee?.hourlyWage}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="holidayAllowancePercent">Ferienzuschlag (%)</Label>
                      <Input
                        id="holidayAllowancePercent"
                        name="holidayAllowancePercent"
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        placeholder="8.33"
                        defaultValue={
                          editingEmployee?.holidayAllowancePercent ?? 8.33
                        }
                        className="mt-1"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        Standard 8,33% (4 Wochen). 5 Wochen: 10,64%. 6 Wochen: 13,04%.
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="canton">Kanton</Label>
                      <Select
                        name="canton"
                        defaultValue={editingEmployee?.canton}
                        required
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Kanton wählen" />
                        </SelectTrigger>
                        <SelectContent>
                          {SWISS_CANTONS.map((canton) => (
                            <SelectItem key={canton} value={canton}>
                              {canton}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="procedure">Abrechnungsverfahren</Label>
                      <Select
                        name="procedure"
                        defaultValue={editingEmployee?.procedure || "vereinfacht"}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="vereinfacht">Vereinfacht</SelectItem>
                          <SelectItem value="ordentlich">Ordentlich</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="md:col-span-2 space-y-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="quellensteuerE0N"
                          name="quellensteuerE0N"
                          defaultChecked={editingEmployee?.quellensteuerE0N}
                          className="h-4 w-4 rounded border-border"
                        />
                        <Label htmlFor="quellensteuerE0N" className="font-normal cursor-pointer">
                          Quellensteuerabzug E0N pflichtig (5 % vom Bruttolohn)
                        </Label>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2 pl-6 border-l-2 border-border">
                        <div>
                          <Label htmlFor="quellensteuerE0NFrom" className="text-muted-foreground text-sm">Gültig von</Label>
                          <Input
                            id="quellensteuerE0NFrom"
                            name="quellensteuerE0NFrom"
                            type="date"
                            defaultValue={editingEmployee?.quellensteuerE0NFrom}
                          />
                        </div>
                        <div>
                          <Label htmlFor="quellensteuerE0NTo" className="text-muted-foreground text-sm">Gültig bis</Label>
                          <Input
                            id="quellensteuerE0NTo"
                            name="quellensteuerE0NTo"
                            type="date"
                            defaultValue={editingEmployee?.quellensteuerE0NTo}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Bankdaten */}
                  <div className="border-t border-border pt-6">
                    <h3 className="mb-4 text-lg font-semibold">Bankdaten</h3>
                    <div className="grid gap-6 md:grid-cols-2">
                      <div>
                        <Label htmlFor="iban">IBAN</Label>
                        <Input
                          id="iban"
                          name="iban"
                          defaultValue={editingEmployee?.iban}
                          placeholder="CH12 3456 7890 1234 5678 9"
                        />
                      </div>
                      <div>
                        <Label htmlFor="bic">BIC/SWIFT</Label>
                        <Input
                          id="bic"
                          name="bic"
                          defaultValue={editingEmployee?.bic}
                          placeholder="UBSWCHZH80A"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label htmlFor="bankName">Bankname</Label>
                        <Input
                          id="bankName"
                          name="bankName"
                          defaultValue={editingEmployee?.bankName}
                          placeholder="UBS AG"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4">
                    <Button type="submit">Speichern</Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowEmployeeForm(false);
                        setEditingEmployee(null);
                      }}
                    >
                      Abbrechen
                    </Button>
                    {editingEmployee && (
                      <Button
                        type="button"
                        variant="outline"
                        className="ml-auto text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(editingEmployee)}
                      >
                        <Trash2 className="size-4 shrink-0 mr-1" />
                        Löschen
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {data.employees.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-base text-muted-foreground">
                  Noch keine Personen erfasst. Klicken Sie auf "Neue Person" um zu beginnen.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {data.employees.map((employee) => (
                <Card key={employee.id}>
                  <CardHeader className="pr-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <CardTitle className="text-xl font-semibold">
                          {employee.firstName} {employee.lastName}
                        </CardTitle>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {employee.street}, {employee.zipCode} {employee.city}
                        </p>
                        <p className="mt-1 font-mono text-xs text-muted-foreground">
                          AHV: {employee.ahvNumber}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          CHF {employee.hourlyWage.toFixed(2)}/h · Ferien {getHolidayAllowancePercent(employee).toFixed(1)}% · {employee.canton}
                        </p>
                        {employee.quellensteuerE0N && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            Quellensteuer E0N
                            {(employee.quellensteuerE0NFrom || employee.quellensteuerE0NTo) && (
                              <>{" "}
                                {employee.quellensteuerE0NFrom && <>von {new Date(employee.quellensteuerE0NFrom).toLocaleDateString("de-CH")}</>}
                                {employee.quellensteuerE0NFrom && employee.quellensteuerE0NTo && " "}
                                {employee.quellensteuerE0NTo && <>bis {new Date(employee.quellensteuerE0NTo).toLocaleDateString("de-CH")}</>}
                              </>
                            )}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 w-full min-w-[10rem] sm:w-auto sm:min-w-0">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full gap-1 justify-center"
                          disabled={hoursLinkLoading === employee.id}
                          onClick={() => handleCopyHoursLink(employee.id)}
                          title="Link für Stundeneingabe (ohne Login) kopieren"
                        >
                          <Link2 className="size-4 shrink-0" />
                          {hoursLinkLoading === employee.id ? "…" : "Stunden-Link"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full gap-1 justify-center"
                          onClick={() => handleEditEmployee(employee)}
                        >
                          <Edit2 className="size-4 shrink-0" />
                          Bearbeiten
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </section>

        <EmployeeDeleteDialog
          employee={deleteTarget}
          open={!!deleteTarget}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
          isDeleting={isDeleting}
        />
      </main>
    </div>
  );
}

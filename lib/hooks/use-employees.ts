"use client";

import { useState } from "react";
import type { Employee, PayrollData } from "@/lib/data/schema";
import { saveData } from "@/lib/utils/data-storage";
import { extractEmployerFromFormData, extractEmployeeFromFormData } from "@/lib/utils/form-helpers";
import { usePayrollData } from "@/lib/hooks/use-payroll-data";
import { showError, showSuccess } from "@/lib/utils/toast";

export function useEmployees() {
  const { data, setData, loading } = usePayrollData();
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [editingEmployer, setEditingEmployer] = useState(false);
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);

  const handleSaveEmployer = async (formData: FormData) => {
    if (!data) return;
    const updatedData: PayrollData = {
      ...data,
      employer: extractEmployerFromFormData(formData, data.employer.id),
    };
    try {
      await saveData(updatedData);
      setData(updatedData);
      setEditingEmployer(false);
      showSuccess("Arbeitgeber-Daten gespeichert");
    } catch (error) {
      showError("Fehler beim Speichern der Daten", error);
    }
  };

  const handleSaveEmployee = async (formData: FormData) => {
    if (!data) return;
    const employeeData = extractEmployeeFromFormData(formData);
    let updatedData: PayrollData;
    if (editingEmployee) {
      updatedData = {
        ...data,
        employees: data.employees.map((emp) =>
          emp.id === editingEmployee.id
            ? { ...emp, ...employeeData, updatedAt: new Date().toISOString() }
            : emp
        ),
      };
    } else {
      const newEmployee: Employee = {
        ...employeeData,
        id: `employee-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      updatedData = { ...data, employees: [...data.employees, newEmployee] };
    }
    try {
      await saveData(updatedData);
      setData(updatedData);
      setEditingEmployee(null);
      setShowEmployeeForm(false);
      showSuccess(editingEmployee ? "Person aktualisiert" : "Person hinzugefügt");
    } catch (error) {
      showError("Fehler beim Speichern der Person", error);
    }
  };

  const handleDeleteEmployee = async (id: string): Promise<boolean> => {
    if (!data) return false;
    const updatedData: PayrollData = {
      ...data,
      employees: data.employees.filter((emp) => emp.id !== id),
      payrollEntries: data.payrollEntries.filter((entry) => entry.employeeId !== id),
    };
    try {
      await saveData(updatedData);
      setData(updatedData);
      showSuccess("Person gelöscht");
      return true;
    } catch (error) {
      showError("Fehler beim Löschen der Person", error);
      return false;
    }
  };

  const handleEditEmployee = (employee: Employee) => {
    setEditingEmployee(employee);
    setShowEmployeeForm(true);
  };

  const handleNewEmployee = () => {
    setEditingEmployee(null);
    setShowEmployeeForm(true);
  };

  return {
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
  };
}

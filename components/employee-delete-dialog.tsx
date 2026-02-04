"use client";

import { useState, useEffect, useId } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Employee } from "@/lib/data/schema";

type EmployeeDeleteDialogProps = {
  employee: Employee | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  isDeleting?: boolean;
};

const fullName = (e: Employee) => `${e.firstName} ${e.lastName}`.trim();

export function EmployeeDeleteDialog({
  employee,
  open,
  onOpenChange,
  onConfirm,
  isDeleting = false,
}: EmployeeDeleteDialogProps) {
  const [typedName, setTypedName] = useState("");
  const expectedName = employee ? fullName(employee) : "";
  const nameMatches = expectedName.length > 0 && typedName.trim() === expectedName;
  const descriptionId = useId();
  const inputId = "delete-confirm-name";

  useEffect(() => {
    if (open) {
      setTypedName("");
    }
  }, [open]);

  const handleConfirm = async () => {
    if (!nameMatches) return;
    await onConfirm();
    onOpenChange(false);
  };

  if (!employee) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Person endgültig löschen?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div id={descriptionId} className="space-y-2 text-left">
              <p>
                Diese Aktion kann nicht rückgängig gemacht werden. Es werden
                unwiderruflich gelöscht:
              </p>
              <ul className="list-inside list-disc text-muted-foreground">
                <li>alle Lohnabrechnungen dieser Person</li>
                <li>alle Stundeneingaben (über den Stunden-Link erfasst)</li>
                <li>alle zugehörigen Daten</li>
              </ul>
              <p className="pt-2">
                Geben Sie zum Bestätigen den vollständigen Namen ein:{" "}
                <strong className="text-foreground">{expectedName}</strong>
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="py-2">
          <Label htmlFor={inputId} className="sr-only">
            Namen zur Bestätigung eingeben
          </Label>
          <Input
            id={inputId}
            type="text"
            placeholder={expectedName}
            value={typedName}
            onChange={(e) => setTypedName(e.target.value)}
            className="font-mono"
            autoComplete="off"
            disabled={isDeleting}
            aria-invalid={typedName.length > 0 && !nameMatches}
            aria-describedby={descriptionId}
          />
        </div>
        <AlertDialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
            className="focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Abbrechen
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={!nameMatches || isDeleting}
            className="focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {isDeleting ? "Wird gelöscht…" : "Endgültig löschen"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

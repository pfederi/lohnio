"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Kapselt next-themes:
 * - attribute="class" → setzt die .dark-Klasse auf <html> (passiert zur
 *   @custom-variant dark (&:is(.dark *)) in globals.css)
 * - enableSystem + defaultTheme="system" → folgt zuerst dem Betriebssystem
 * - storageKey "lohnio-theme" → Wahl bleibt über Sessions hinweg erhalten
 * - disableTransitionOnChange → kein weißes Aufblitzen beim Wechsel
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey="lohnio-theme"
    >
      {children}
    </NextThemesProvider>
  );
}
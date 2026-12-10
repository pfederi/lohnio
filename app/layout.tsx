import type { Metadata, Viewport } from "next";
// Schriften aus npm (fontsource) statt next/font/google: kein Google-Abruf beim Build.
// Google liefert dem Build-Server teils /l/font?kit=…-URLs, an denen Turbopack scheitert.
import "@fontsource-variable/source-sans-3";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ConditionalLayout } from "@/components/layout/conditional-layout";
import { ThemeProvider } from "@/components/theme-provider";

export const viewport: Viewport = {
  themeColor: "#0052FF",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Lohnio - Lohnbearbeitung",
  description: "Einfaches Tool für Lohnbearbeitung. Professionelle Lohnabrechnungen für Mitarbeiter auf Stundenbasis – Haushaltshilfen und Betreuungspersonen. In wenigen Minuten erstellt.",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Lohnio",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" suppressHydrationWarning>
      <body
        className="flex min-h-screen flex-col antialiased"
      >
        <ThemeProvider>
          <ConditionalLayout>{children}</ConditionalLayout>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

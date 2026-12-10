import type { Metadata, Viewport } from "next";
import { Calistoga, Source_Sans_3, JetBrains_Mono } from "next/font/google";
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

const calistoga = Calistoga({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
  weight: "400",
});

const sourceSans3 = Source_Sans_3({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500"],
});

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
        className={`${calistoga.variable} ${sourceSans3.variable} ${jetbrainsMono.variable} flex min-h-screen flex-col antialiased`}
      >
        <ThemeProvider>
          <ConditionalLayout>{children}</ConditionalLayout>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

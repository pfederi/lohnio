import type { Metadata, Viewport } from "next";
import { Calistoga, Source_Sans_3, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/layout/nav";
import { Toaster } from "@/components/ui/sonner";

export const viewport: Viewport = {
  themeColor: "#0052FF",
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
  description: "Einfaches Tool für Lohnbearbeitung",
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
    <html lang="de">
      <body
        className={`${calistoga.variable} ${sourceSans3.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <Nav />
        {children}
        <Toaster />
      </body>
    </html>
  );
}

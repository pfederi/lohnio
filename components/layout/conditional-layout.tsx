"use client";

import { usePathname } from "next/navigation";
import { Nav } from "@/components/layout/nav";
import { Footer } from "@/components/layout/footer";
import { ConfirmProvider } from "@/components/confirm-provider";

export function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname?.startsWith("/auth");

  if (isAuthPage) {
    return (
      <ConfirmProvider>
        <main className="flex-1" tabIndex={-1}>
          {children}
        </main>
      </ConfirmProvider>
    );
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-foreground focus:outline-none focus:ring-2 focus:ring-white"
      >
        Zum Inhalt springen
      </a>
      <Nav />
      <ConfirmProvider>
        <main id="main-content" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </ConfirmProvider>
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Übersicht", href: "/" },
  { name: "Lohnabrechnungen", href: "/payroll" },
  { name: "Jahresübersicht", href: "/yearly" },
  { name: "Personen", href: "/employees" },
];

export const Nav = () => {
  const pathname = usePathname();

  return (
    <nav className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto max-w-6xl px-6 md:px-8 lg:px-12">
        <div className="flex h-16 items-center gap-8">
          <Link
            href="/"
            className="font-display text-2xl font-normal tracking-tight text-foreground transition-colors hover:text-accent"
          >
            Lohnio
          </Link>
          <div className="flex gap-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200",
                    isActive
                      ? "bg-accent/10 text-accent"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

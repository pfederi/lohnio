"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { ChevronDown, LogOut, Settings, Shield } from "lucide-react";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL;

const navigation = [
  { name: "Übersicht", href: "/" },
  { name: "Lohnabrechnungen", href: "/payroll" },
  { name: "Jahresübersicht", href: "/yearly" },
  { name: "Personen", href: "/employees" },
];

export const Nav = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data: { user } }) => setUserEmail(user?.email ?? null));
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setUserEmail(session?.user?.email ?? null);
      });
      return () => subscription.unsubscribe();
    } catch {
      setUserEmail(null);
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDropdownOpen(false);
    };
    if (dropdownOpen) {
      document.addEventListener("click", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [dropdownOpen]);

  const handleSignOut = async () => {
    setDropdownOpen(false);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/auth/login");
      router.refresh();
    }
  };

  const signedIn = userEmail !== null;

  return (
    <nav className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50" aria-label="Hauptnavigation">
      <div className="container mx-auto max-w-6xl px-6 md:px-8 lg:px-12">
        <div className="flex h-16 items-center justify-between gap-8">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="font-display text-2xl font-normal tracking-tight text-foreground transition-colors hover:text-accent"
              aria-label="Lohnio – Startseite"
            >
              Lohnio
            </Link>
            {signedIn && (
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
            )}
          </div>
          {signedIn && (
            <div className="relative" ref={dropdownRef}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDropdownOpen((o) => !o)}
                className="gap-2 text-muted-foreground hover:text-foreground min-w-0 max-w-[220px] sm:max-w-[280px]"
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                aria-label={`Profilmenü: ${userEmail ?? "eingeloggt"}. Menü öffnen`}
                aria-controls="user-menu"
                id="user-menu-button"
              >
                <span className="truncate">{userEmail}</span>
                <ChevronDown className={cn("size-4 shrink-0", dropdownOpen && "rotate-180")} aria-hidden />
              </Button>
              {dropdownOpen && (
                <div
                  id="user-menu"
                  className="absolute right-0 top-full mt-1 min-w-[180px] rounded-lg border border-border bg-white py-1 shadow-md"
                  role="menu"
                  aria-label="Profilmenü"
                >
                  {ADMIN_EMAIL && userEmail === ADMIN_EMAIL && (
                    <Link
                      href="/admin"
                      role="menuitem"
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-accent/10 hover:text-accent"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <Shield className="size-4" />
                      Admin
                    </Link>
                  )}
                  <Link
                    href="/settings"
                    role="menuitem"
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-accent/10 hover:text-accent"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <Settings className="size-4" />
                    Einstellungen
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-destructive/10 hover:text-destructive"
                    onClick={handleSignOut}
                  >
                    <LogOut className="size-4" />
                    Abmelden
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

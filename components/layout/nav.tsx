"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { ChevronDown, LogOut, Menu, Monitor, Moon, Settings, Shield, Sun, X } from "lucide-react";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL;

type ThemeChoice = "system" | "light" | "dark";

/** Reihenfolge beim Umschalten: System → Hell → Dunkel → System */
const THEME_OPTIONS: Record<ThemeChoice, { label: string; next: ThemeChoice; Icon: typeof Sun }> = {
  system: { label: "System", next: "light", Icon: Monitor },
  light: { label: "Hell", next: "dark", Icon: Sun },
  dark: { label: "Dunkel", next: "system", Icon: Moon },
};

const navigation = [
  { name: "Übersicht", href: "/" },
  { name: "Lohnabrechnungen", href: "/payroll" },
  { name: "Jahresübersicht", href: "/yearly" },
  { name: "Personen", href: "/employees" },
];

export const Nav = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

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
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    if (dropdownOpen || mobileMenuOpen) {
      document.addEventListener("click", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [dropdownOpen, mobileMenuOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
  }, [mobileMenuOpen]);

  const handleSignOut = async () => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/auth/login");
      router.refresh();
    }
  };

  const closeMobile = () => setMobileMenuOpen(false);

  const signedIn = userEmail !== null;
  const themeChoice: ThemeChoice =
    theme === "light" || theme === "dark" ? theme : "system";
  const currentTheme = THEME_OPTIONS[themeChoice];
  const nextTheme = THEME_OPTIONS[currentTheme.next];
  const ThemeIcon = currentTheme.Icon;
  const cycleTheme = () => setTheme(currentTheme.next);
  const themeAriaLabel = `Design: ${currentTheme.label}. Wechseln zu ${nextTheme.label}`;

  const themeMenuItem = (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label={mounted ? themeAriaLabel : "Design wechseln"}
      className="flex min-h-[48px] w-full items-center gap-3 rounded-lg px-4 text-base font-medium text-foreground hover:bg-muted active:bg-muted touch-manipulation"
    >
      {mounted ? <ThemeIcon className="size-5 shrink-0" aria-hidden /> : <span className="size-5 shrink-0" aria-hidden />}
      Design: {mounted ? currentTheme.label : ""}
    </button>
  );

  const mobileMenuContent = signedIn && (
    <>
      <div className="flex flex-col gap-1">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={closeMobile}
              className={cn(
                "flex min-h-[48px] items-center rounded-lg px-4 text-base font-medium transition-colors touch-manipulation",
                isActive
                  ? "bg-accent/10 text-accent"
                  : "text-foreground hover:bg-muted active:bg-muted"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {item.name}
            </Link>
          );
        })}
      </div>
      <div className="my-2 border-t border-border" />
      <div className="flex flex-col gap-1">
        {ADMIN_EMAIL && userEmail === ADMIN_EMAIL && (
          <Link
            href="/admin"
            onClick={closeMobile}
            className="flex min-h-[48px] items-center gap-3 rounded-lg px-4 text-base font-medium text-foreground hover:bg-muted active:bg-muted touch-manipulation"
          >
            <Shield className="size-5 shrink-0" aria-hidden />
            Admin
          </Link>
        )}
        <Link
          href="/settings"
          onClick={closeMobile}
          className="flex min-h-[48px] items-center gap-3 rounded-lg px-4 text-base font-medium text-foreground hover:bg-muted active:bg-muted touch-manipulation"
        >
          <Settings className="size-5 shrink-0" aria-hidden />
          Einstellungen
        </Link>
        {themeMenuItem}
        <button
          type="button"
          onClick={() => {
            closeMobile();
            handleSignOut();
          }}
          className="flex min-h-[48px] w-full items-center gap-3 rounded-lg px-4 text-left text-base font-medium text-destructive hover:bg-destructive/10 active:bg-destructive/10 touch-manipulation"
        >
          <LogOut className="size-5 shrink-0" aria-hidden />
          Abmelden
        </button>
      </div>
      <p className="mt-4 truncate px-4 text-sm text-muted-foreground" title={userEmail ?? undefined}>
        {userEmail}
      </p>
    </>
  );

  return (
    <nav className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50" aria-label="Hauptnavigation">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6 md:px-8 lg:px-12">
        <div className="flex h-14 min-h-[44px] sm:h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="font-display text-xl sm:text-2xl font-normal tracking-tight text-foreground transition-colors hover:text-accent min-h-[44px] flex items-center"
            aria-label="Lohnio – Startseite"
          >
            Lohnio
          </Link>

          {/* Desktop: Nav-Links + Theme-Toggle + Profil-Dropdown */}
          {signedIn && (
            <>
              <div className="hidden md:flex items-center gap-1">
                {navigation.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={cn(
                        "px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 min-h-[44px] flex items-center",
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
              <div className="hidden md:flex items-center gap-1 ml-auto">
                <button
                  type="button"
                  onClick={cycleTheme}
                  className="inline-flex size-11 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:text-foreground hover:bg-muted"
                  aria-label={mounted ? themeAriaLabel : "Design wechseln"}
                  title={mounted ? themeAriaLabel : undefined}
                >
                  {mounted ? (
                    <ThemeIcon className="size-5" aria-hidden />
                  ) : (
                    <span className="size-5" aria-hidden />
                  )}
                </button>
                <div className="relative" ref={dropdownRef}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDropdownOpen((o) => !o)}
                    className="gap-2 text-muted-foreground hover:text-foreground min-w-0 max-w-[220px] lg:max-w-[280px] min-h-[44px]"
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
                      className="absolute right-0 top-full mt-1 min-w-[180px] rounded-lg border border-border bg-popover py-1 shadow-md"
                      role="menu"
                      aria-label="Profilmenü"
                    >
                      {ADMIN_EMAIL && userEmail === ADMIN_EMAIL && (
                        <Link
                          href="/admin"
                          role="menuitem"
                          className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-accent/10 hover:text-accent min-h-[44px]"
                          onClick={() => setDropdownOpen(false)}
                        >
                          <Shield className="size-4" />
                          Admin
                        </Link>
                      )}
                      <Link
                        href="/settings"
                        role="menuitem"
                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-accent/10 hover:text-accent min-h-[44px]"
                        onClick={() => setDropdownOpen(false)}
                      >
                        <Settings className="size-4" />
                        Einstellungen
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-destructive/10 hover:text-destructive min-h-[44px]"
                        onClick={handleSignOut}
                      >
                        <LogOut className="size-4" />
                        Abmelden
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Mobile: Hamburger */}
          {signedIn && (
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden min-h-[44px] min-w-[44px] touch-manipulation"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Menü schließen" : "Menü öffnen"}
            >
              {mobileMenuOpen ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Menu Overlay – Portal in body, damit es immer sichtbar ist */}
      {mobileMenuOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="md:hidden"
            style={{
              position: "fixed",
              inset: 0,
              top: "3.5rem",
              zIndex: 9998,
              pointerEvents: "auto",
            }}
            aria-modal="true"
            role="dialog"
            aria-label="Navigation"
          >
            <div
              className="absolute inset-0"
              style={{ background: "rgba(0,0,0,0.5)" }}
              onClick={closeMobile}
              aria-hidden
            />
            <div
              className="absolute right-0 top-0 bottom-0 w-[min(320px,85vw)] max-w-full overflow-y-auto border-l shadow-2xl pb-safe"
              style={{
                background: "var(--card, #fff)",
                color: "var(--card-foreground, #111)",
                zIndex: 9999,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-6">
                {mobileMenuContent}
              </div>
            </div>
          </div>,
          document.body
        )}
    </nav>
  );
};
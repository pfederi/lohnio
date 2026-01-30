"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

const navigation = [
  { name: "Übersicht", href: "/" },
  { name: "Lohnabrechnungen", href: "/payroll" },
  { name: "Jahresübersicht", href: "/yearly" },
  { name: "Personen", href: "/employees" },
];

export const Nav = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data: { user } }) => setSignedIn(!!user));
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setSignedIn(!!session?.user);
      });
      return () => subscription.unsubscribe();
    } catch {
      setSignedIn(false);
    }
  }, []);

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/auth/login");
      router.refresh();
    }
  };

  return (
    <nav className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto max-w-6xl px-6 md:px-8 lg:px-12">
        <div className="flex h-16 items-center justify-between gap-8">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="font-display text-2xl font-normal tracking-tight text-foreground transition-colors hover:text-accent"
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
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-2">
              <LogOut className="size-4" />
              Abmelden
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
};

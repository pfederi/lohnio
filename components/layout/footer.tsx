import Link from "next/link";

export const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card/50 mt-auto" aria-label="Seitenfuß">
      <div className="container mx-auto max-w-6xl px-4 py-4 sm:px-6 md:px-8 lg:px-12 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex flex-col items-center justify-between gap-2 sm:flex-row sm:items-center">
          <p className="text-sm text-muted-foreground">
            © {year}{" "}
            <Link
              href="https://lakeshorestudios.ch/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:no-underline hover:text-foreground"
              aria-label="Lakeshore Studios (öffnet in neuem Fenster)"
            >
              Lakeshore Studios
            </Link>
          </p>
          <Link
            href="/release-notes"
            className="text-sm text-muted-foreground underline hover:text-foreground hover:no-underline"
          >
            Release Notes
          </Link>
        </div>
      </div>
    </footer>
  );
};

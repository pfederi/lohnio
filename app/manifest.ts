import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lohnio - Lohnbearbeitung",
    short_name: "Lohnio",
    description: "Einfaches Tool für Lohnbearbeitung",
    start_url: "/",
    display: "standalone",
    background_color: "#0052FF",
    theme_color: "#0052FF",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}

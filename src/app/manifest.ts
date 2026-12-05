import type { MetadataRoute } from "next";

// PWA manifest (installability is planned for after Phase 01 stabilises; see DEVELOPMENT_PLAN.md).
// Icons are derived from the ORIGINAL site favicon. A 512px icon is intentionally absent:
// the largest original frame is 256px and upscaling would degrade the mark (KNOWN_ISSUES.md KI-002).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nedal Elabid",
    short_name: "Nedal",
    description: "نظام إدارة وتشغيل الأعمال",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/original/favicon-256.png", sizes: "256x256", type: "image/png" },
    ],
  };
}

import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-arabic/300.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Nedal Elabid — نظام الإدارة",
    template: "%s · Nedal Elabid",
  },
  description: "نظام إدارة وتشغيل الأعمال الخاص بـ Nedal Elabid.",
  applicationName: "Nedal Elabid",
  // Private application: never index. This is NOT access control.
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}

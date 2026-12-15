import type { Metadata } from "next";
import { connection } from "next/server";
import type { CSSProperties } from "react";
import { appearanceVars, GOOGLE_FONTS_HREF } from "@/lib/appearance";
import { getSettings } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Swipe File",
  description: "Your weekly marketing news, as cards, every Wednesday",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const settings = await getSettings();
  // Appearance is applied on the server, so the page never flashes the default style.
  const style = appearanceVars(settings.appearance) as CSSProperties;
  return (
    <html lang="en-GB" style={style} data-style={settings.appearance.style}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      </head>
      <body>{children}</body>
    </html>
  );
}

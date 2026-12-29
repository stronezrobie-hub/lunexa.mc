import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lunexa — Minecraft, on your terms",
  description: "A local-first Minecraft: Java Edition launcher for Windows and Linux.",
  metadataBase: new URL("https://lunexa-mc.vercel.app")
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

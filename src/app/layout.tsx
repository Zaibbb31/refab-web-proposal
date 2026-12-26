import type { Metadata, Viewport } from "next";
import { Anek_Latin, Shrikhand } from "next/font/google";
import "./globals.css";

// Both faces were drawn by Indian foundries. Shrikhand comes from hand-painted signs.
const anek = Anek_Latin({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-anek" });
const shrikhand = Shrikhand({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--font-shrikhand" });

export const metadata: Metadata = {
  title: "ReFab website proposal by DesignnCode",
  description: "Cut up a shirt and turn it into a wall. A website proposal for ReFab Materials.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#9ed6f8" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anek.variable} ${shrikhand.variable}`}>
      <body>{children}</body>
    </html>
  );
}

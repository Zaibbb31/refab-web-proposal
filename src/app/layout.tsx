import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter is the only typeface here. The opsz axis gives headlines its display cut.
const inter = Inter({ subsets: ["latin", "latin-ext"], axes: ["opsz"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "ReFab website proposal",
  description: "A website proposal for ReFab Materials, which presses waste fabric into wall panels.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#E3BC78" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}

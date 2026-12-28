import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter is the only typeface here. The opsz axis gives headlines its display cut.
const inter = Inter({ subsets: ["latin", "latin-ext"], axes: ["opsz"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "ReFab website proposal by DesignnCode",
  description: "Cut up a shirt and turn it into a wall. A website proposal for ReFab Materials.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#9ed6f8" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}

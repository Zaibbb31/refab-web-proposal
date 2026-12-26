import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-mona" });

export const metadata: Metadata = {
  title: "ReFab website proposal by DesignnCode",
  description: "A website for walls made of waste fabric. Proposal for ReFab Materials.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#eff1ed" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={mona.variable}>
      <body>{children}</body>
    </html>
  );
}

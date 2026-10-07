import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Noto_Sans_Devanagari, Source_Serif_4 } from "next/font/google";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "block" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif4", display: "block", weight: ["400", "600", "700"], style: ["normal", "italic"] });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jbmono", display: "block", weight: ["400", "500", "700"] });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva", display: "block", weight: ["400", "500"] });

export const metadata: Metadata = {
  title: `${BRAND.product}, ${BRAND.tagline.replace(/\.$/, "").toLowerCase()}`,
  description: "Reads a tender clause the way a supplier will, and rewrites it with tracked changes that cite their source clauses.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable} ${mono.variable} ${deva.variable}`}>
      <body>{children}</body>
    </html>
  );
}

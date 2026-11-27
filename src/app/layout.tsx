import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AuthProvider } from "@/components/auth/AuthProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#FAF8F5",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://fitly.fashion"),
  title: {
    default: "FITLY — Universal Clothing Size & Fit Recommendation Platform",
    template: "%s | FITLY",
  },
  description:
    "One body. Every brand. The right fit. Stop guessing your size. Create your universal body profile once and discover the exact clothing size across Zara, H&M, Nike, Uniqlo, and premier retailers.",
  keywords: [
    "clothing size calculator",
    "universal size chart",
    "fashion technology",
    "Zara size guide",
    "apparel fit recommendation",
    "body measurement sizing",
    "FITLY",
  ],
  authors: [{ name: "FITLY Technologies" }],
  creator: "FITLY Technologies",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://fitly.fashion",
    siteName: "FITLY",
    title: "FITLY — Universal Clothing Size & Fit Recommendation Platform",
    description: "One body. Every brand. The right fit. Discover exact clothing sizes across major fashion brands.",
  },
  twitter: {
    card: "summary_large_image",
    title: "FITLY — Universal Clothing Size & Fit Recommendation Platform",
    description: "One body. Every brand. The right fit.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${playfair.variable} scroll-smooth`}
    >
      <body className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#141413] antialiased selection:bg-[#1C1917] selection:text-[#FAF8F5]">
        <AuthProvider>
          <Suspense fallback={<div className="h-20 bg-[#FAF8F5]/80" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Suspense fallback={null}>
            <Footer />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}

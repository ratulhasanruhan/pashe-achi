import type { Metadata } from "next";
import { Hind_Siliguri, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/context";
import { Navbar } from "@/components/Navbar";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const hind = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  variable: "--font-hind",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "PasheAchi — Verified Community Trust",
  description:
    "Provable community service, transparent skills, and verifiable credentials.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${hind.variable}`}>
      <body className="min-h-screen flex flex-col antialiased">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-slate-200/80 bg-white mt-16">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">PasheAchi</span>
                <span>·</span>
                <span>Verified community service &amp; portable credentials</span>
              </div>
              <div className="flex items-center gap-4">
                <a
                  href="/.well-known/jwks.json"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#006A4E] transition-colors"
                >
                  JWKS
                </a>
                <a href="/verify" className="hover:text-[#006A4E] transition-colors">
                  Verify
                </a>
                <a href="/onboarding" className="hover:text-[#006A4E] transition-colors">
                  Join
                </a>
              </div>
            </div>
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}

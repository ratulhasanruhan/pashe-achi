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
  title: "PasheAchi — Volunteer Passport & Trust System",
  description:
    "Make community service provable, skills transparent, and recognition portable with signed Open Badges 3.0 / W3C VC 2.0 credentials.",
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
          <footer className="border-t border-[#DCE8E2] bg-white mt-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#006A4E]">PasheAchi</span>
                <span>·</span>
                <span>Make trust inspectable. Open Badges 3.0 / W3C VC 2.0 aligned prototype.</span>
              </div>
              <div className="flex items-center gap-4">
                <a href="/.well-known/jwks.json" target="_blank" rel="noreferrer" className="hover:text-[#006A4E] underline">
                  Public Issuer JWKS
                </a>
                <a href="/verify" className="hover:text-[#006A4E] underline">
                  Credential Verifier
                </a>
              </div>
            </div>
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}

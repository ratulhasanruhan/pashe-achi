"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Globe, LogOut } from "lucide-react";
import { useApp } from "@/lib/context";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t, user, logout } = useApp();

  const navItems: { href: string; label: string }[] = [
    { href: "/requests", label: t("Help Board", "সহায়তা বোর্ড") },
    { href: "/communities", label: t("Communities", "কমিউনিটি") },
  ];
  if (user) {
    navItems.push({ href: "/dashboard", label: t("My Passport", "আমার পাসপোর্ট") });
    if (user.public_slug) {
      navItems.push({ href: `/v/${user.public_slug}`, label: t("Public QR", "পাবলিক QR") });
    }
  }
  navItems.push(
    { href: "/badges", label: t("Badges", "ব্যাজ") },
    { href: "/verify", label: t("Verify", "যাচাই") }
  );
  if (user?.role === "reviewer" || user?.role === "org_verifier") {
    navItems.push({ href: "/reviewer", label: t("Review", "পর্যালোচনা") });
  }
  if (user?.role === "admin") {
    navItems.push({ href: "/admin", label: t("Admin", "অ্যাডমিন") });
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const handleSignOut = () => {
    logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 shrink-0 focus:outline-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/pasheachi-logo.png"
            alt="PasheAchi"
            className="h-8 w-auto object-contain"
          />
          <span className="text-sm font-bold tracking-tight text-slate-900 hidden sm:inline">
            {t("PasheAchi", "পাশে আছি")}
          </span>
        </Link>

        {/* Primary Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                isActive(item.href)
                  ? "bg-slate-100 text-slate-900 font-semibold"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls: Auth + Language */}
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden sm:inline text-xs font-medium text-slate-600 max-w-[140px] truncate">
                {user.display_name}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>{t("Sign Out", "সাইন আউট")}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                {t("Sign In", "সাইন ইন")}
              </Link>
              <Link
                href="/onboarding"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#006A4E] hover:bg-[#00523C] text-white transition-colors"
              >
                {t("Join", "যুক্ত হোন")}
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "bn" : "en")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
            aria-label="Toggle language"
          >
            <Globe className="w-3.5 h-3.5 text-[#006A4E]" aria-hidden="true" />
            <span>{lang === "en" ? "বাংলা" : "EN"}</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="md:hidden border-t border-slate-100 px-3 py-1.5 flex items-center gap-1 overflow-x-auto">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`px-2.5 py-1 rounded-md text-xs shrink-0 ${
              isActive(item.href)
                ? "bg-slate-100 text-slate-900 font-semibold"
                : "text-slate-600 font-medium"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </header>
  );
}

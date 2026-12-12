"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Globe } from "lucide-react";
import { useApp } from "@/lib/context";

export function Navbar() {
  const pathname = usePathname();
  const { lang, setLang, t, user, personas, switchPersona } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const primaryNav = [
    { href: "/dashboard", label: t("Passport", "পাসপোর্ট") },
    { href: "/badges", label: t("Badges", "ব্যাজ") },
    { href: "/verify", label: t("Verify", "যাচাই") },
  ];

  // Surface contextual staff link when switched to Reviewer / Partner / Admin
  if (user?.role === "reviewer" || user?.role === "org_verifier") {
    primaryNav.push({ href: "/reviewer", label: t("Review", "পর্যালোচনা") });
  } else if (user?.role === "admin") {
    primaryNav.push({ href: "/admin", label: t("Admin", "অ্যাডমিন") });
  }

  const secondaryNav = [
    { href: "/v/vol_7f29a8c1", label: t("Public Profile", "পাবলিক প্রোফাইল") },
    { href: "/reviewer", label: t("Reviewer & Partner", "পর্যালোচক ও অংশীদার") },
    { href: "/admin", label: t("Admin Console", "অ্যাডমিন কনসোল") },
    { href: "/onboarding", label: t("Create Account", "নতুন অ্যাকাউন্ট") },
  ];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2 shrink-0 focus:outline-none"
        >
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

        {/* Minimal Primary Nav */}
        <nav
          className="hidden md:flex items-center gap-1"
          aria-label="Main navigation"
        >
          {primaryNav.map((item) => (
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

          {/* Clean More Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer transition-colors"
            >
              <span>{t("More", "আরও")}</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {moreOpen && (
              <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-50">
                {secondaryNav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`block px-3.5 py-2 text-xs font-medium transition-colors ${
                      isActive(item.href)
                        ? "bg-[#E8F4F0] text-[#00523C] font-semibold"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Right Controls: Role Switcher + Language */}
        <div className="flex items-center gap-2">
          {personas.length > 0 && (
            <select
              aria-label={t("Switch Role", "ভূমিকা পরিবর্তন করুন")}
              value={user?.id || ""}
              onChange={(e) => {
                if (e.target.value) switchPersona(e.target.value);
              }}
              className="text-xs font-medium bg-slate-50 border border-slate-200 text-slate-800 rounded-lg px-2.5 py-1.5 max-w-[155px] sm:max-w-[190px] truncate cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
            >
              {personas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name} · {p.role}
                </option>
              ))}
            </select>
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
        {[
          { href: "/dashboard", label: t("Passport", "পাসপোর্ট") },
          { href: "/badges", label: t("Badges", "ব্যাজ") },
          { href: "/verify", label: t("Verify", "যাচাই") },
          { href: "/reviewer", label: t("Review", "পর্যালোচনা") },
          { href: "/admin", label: t("Admin", "অ্যাডমিন") },
          { href: "/onboarding", label: t("Join", "যুক্ত হোন") },
        ].map((item) => (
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

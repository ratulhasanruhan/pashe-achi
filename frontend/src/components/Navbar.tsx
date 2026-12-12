"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Globe, LayoutDashboard, QrCode, Shield, UserPlus, Users } from "lucide-react";
import { useApp } from "@/lib/context";

export function Navbar() {
  const pathname = usePathname();
  const { lang, setLang, t, user, personas, switchPersona } = useApp();

  const navItems = [
    { href: "/dashboard", label: t("Dashboard", "ড্যাশবোর্ড"), icon: LayoutDashboard },
    { href: "/badges", label: t("Badges", "ব্যাজসমূহ"), icon: Award },
    { href: "/verify", label: t("Verify QR", "যাচাই করুন"), icon: QrCode },
    { href: "/reviewer", label: t("Reviewer", "পর্যালোচক"), icon: Users },
    { href: "/admin", label: t("Admin", "অ্যাডমিন"), icon: Shield },
    { href: "/onboarding", label: t("Join", "যুক্ত হোন"), icon: UserPlus },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#DCE8E2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0 focus:outline-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/pasheachi-logo.png"
            alt="PasheAchi Logo"
            className="h-10 w-auto object-contain"
          />
          <div className="hidden sm:block leading-tight">
            <div className="text-sm font-extrabold tracking-tight text-[#006A4E]">
              {t("PasheAchi", "পাশে আছি")}
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              {t("Volunteer Passport", "ভলান্টিয়ার পাসপোর্ট")}
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#E6F3EF] text-[#00523C] font-semibold"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Demo Persona / Role Switcher */}
          {personas.length > 0 && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="persona-switcher" className="sr-only">
                {t("Switch Demo Role", "ডেমো ভূমিকা পরিবর্তন করুন")}
              </label>
              <select
                id="persona-switcher"
                value={user?.id || ""}
                onChange={(e) => {
                  if (e.target.value) switchPersona(e.target.value);
                }}
                className="text-xs font-semibold bg-[#F7FAF8] border border-[#CBE0D6] text-[#0F1F18] rounded-lg px-2.5 py-1.5 max-w-[180px] sm:max-w-[220px] truncate cursor-pointer focus:ring-2 focus:ring-[#006A4E]"
              >
                {personas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name} ({p.role})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Bangla / English Language Toggle */}
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "bn" : "en")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-[#CBE0D6] bg-white hover:bg-[#E6F3EF] text-[#006A4E] transition-colors cursor-pointer"
            aria-label="Toggle language between English and Bangla"
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === "en" ? "বাংলা" : "EN"}</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="md:hidden border-t border-[#E8F0EC] px-3 py-1.5 flex items-center gap-1 overflow-x-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium shrink-0 ${
                active ? "bg-[#E6F3EF] text-[#00523C] font-semibold" : "text-slate-600"
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </header>
  );
}

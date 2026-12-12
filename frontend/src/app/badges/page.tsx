"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, QrCode, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredentialStatusBadge } from "@/components/StatusBadge";

export default function BadgesCataloguePage() {
  const { user, lang, t } = useApp();
  const [badges, setBadges] = useState<any[]>([]);

  useEffect(() => {
    const endpoint = user?.role === "volunteer" ? "/api/v1/me/badges" : "/api/v1/badges";
    apiFetch<{ badges: any[] }>(endpoint, { auth: user?.role === "volunteer" })
      .then((res) => setBadges(res.badges || []))
      .catch(() => {});
  }, [user]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006A4E] bg-[#E6F3EF] px-3 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{t("Deterministic & Versioned Rules", "নিয়মভিত্তিক ও সংস্করণযুক্ত ব্যাজ")}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F1F18]">
          {t("PasheAchi Badge Catalogue", "পাশে আছি ব্যাজ ক্যাটালগ")}
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          {t(
            "Every badge has published, inspectable criteria and an explicit rule version. AI never decides whether a volunteer deserves a badge — only confirmed structured records do.",
            "প্রতিটি ব্যাজের স্বচ্ছ নিয়ম এবং সংস্করণ রয়েছে। এআই কখনোই ব্যাজ প্রদানের সিদ্ধান্ত নেয় না।"
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {badges.map((b) => {
          const isEarned = Boolean(b.earned);
          const prog = b.progress;
          let pct = isEarned ? 100 : 0;
          if (!isEarned && prog) {
            if (prog.required_tasks) pct = Math.min(100, Math.round((100 * prog.confirmed_tasks) / prog.required_tasks));
            else if (prog.required_pods) pct = Math.min(100, Math.round((100 * prog.completed_pods) / prog.required_pods));
            else if (prog.required_posts) pct = Math.min(100, Math.round((100 * prog.approved_posts) / prog.required_posts));
            else if (prog.required_category_tasks)
              pct = Math.min(100, Math.round((100 * prog.best_category_tasks) / prog.required_category_tasks));
          }

          return (
            <div
              key={b.slug}
              className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                isEarned ? "border-[#006A4E]/50 shadow-xs" : "border-[#DCE8E2]"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isEarned ? "bg-[#006A4E] text-white" : "bg-[#E6F3EF] text-[#006A4E]"
                    }`}
                  >
                    <Award className="w-5 h-5" />
                  </div>
                  <CredentialStatusBadge status={b.status || "NOT_EARNED"} />
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#006A4E]">{b.family}</div>
                  <h2 className="text-lg font-extrabold text-[#0F1F18]">
                    {lang === "bn" && b.name_bn ? b.name_bn : b.name}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {lang === "bn" && b.description_bn ? b.description_bn : b.description}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7FAF8] border border-[#E2ECE7] text-xs space-y-1">
                  <div className="font-bold text-[#0F1F18] flex items-center justify-between">
                    <span>{t("Published Criteria", "প্রকাশিত মানদণ্ড")}</span>
                    <span className="font-mono text-[11px] text-slate-500">v{b.rule_version}</span>
                  </div>
                  <p className="text-slate-600">
                    {lang === "bn" && b.criteria_text_bn ? b.criteria_text_bn : b.criteria_text}
                  </p>
                </div>

                {prog && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                      <span>{t("Progress", "অগ্রগতি")}</span>
                      <span className="font-mono text-[#006A4E]">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#006A4E] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#EDF3F0] flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[11px] text-slate-400">{b.slug}</span>
                {isEarned && b.volunteer_badge_id ? (
                  <Link
                    href={`/badges/${b.volunteer_badge_id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#006A4E] text-white font-bold hover:bg-[#00523C]"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{t("Credential & QR", "ক্রেডেনশিয়াল ও QR")}</span>
                  </Link>
                ) : (
                  <span className="text-[11px] text-slate-500">{t("Issuer:", "ইস্যুকারী:")} {b.issuer}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

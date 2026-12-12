"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, QrCode } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredentialStatusBadge } from "@/components/StatusBadge";

export default function BadgesCataloguePage() {
  const { user, lang, t } = useApp();
  const [badges, setBadges] = useState<any[]>([]);
  const [filter, setFilter] = useState<"all" | "earned" | "progress">("all");

  useEffect(() => {
    const endpoint = user?.role === "volunteer" ? "/api/v1/me/badges" : "/api/v1/badges";
    apiFetch<{ badges: any[] }>(endpoint, { auth: user?.role === "volunteer" })
      .then((res) => setBadges(res.badges || []))
      .catch(() => {});
  }, [user]);

  const filtered = badges.filter((b) => {
    if (filter === "earned") return Boolean(b.earned);
    if (filter === "progress") return !b.earned;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t("Badges", "ব্যাজসমূহ")}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {t(
              "Awarded strictly by published, versioned rules — never by AI.",
              "প্রকাশিত ও সংস্করণযুক্ত নিয়মে অর্জিত — কখনোই এআই দ্বারা নয়।"
            )}
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-medium self-start">
          {(
            [
              { key: "all", label: t("All", "সব") },
              { key: "earned", label: t("Earned", "অর্জিত") },
              { key: "progress", label: t("In progress", "চলমান") },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                filter === f.key ? "bg-white text-slate-900 font-semibold shadow-2xs" : "text-slate-600"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((b) => {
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
              className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isEarned ? "bg-[#006A4E] text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Award className="w-4 h-4" />
                  </div>
                  <CredentialStatusBadge status={b.status || "NOT_EARNED"} />
                </div>

                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {lang === "bn" && b.name_bn ? b.name_bn : b.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {lang === "bn" && b.criteria_text_bn ? b.criteria_text_bn : b.criteria_text}
                  </p>
                </div>

                {prog && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>{t("Progress", "অগ্রগতি")}</span>
                      <span className="font-mono font-semibold text-[#006A4E]">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#006A4E] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-mono text-[11px] text-slate-400">v{b.rule_version}</span>
                {isEarned && b.volunteer_badge_id ? (
                  <Link
                    href={`/badges/${b.volunteer_badge_id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white font-semibold"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{t("View QR", "QR দেখুন")}</span>
                  </Link>
                ) : (
                  <span className="text-[11px] text-slate-400">{b.family}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

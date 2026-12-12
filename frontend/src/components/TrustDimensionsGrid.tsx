"use client";

import React from "react";
import { Award, Check, HeartHandshake, ShieldCheck, UserCheck } from "lucide-react";
import { useApp } from "@/lib/context";

export interface TrustDimensions {
  identity_assurance: { labels: string[]; note: string };
  skill_assurance: { breakdown: Record<string, number>; note: string };
  service_assurance: { labels: string[]; note: string };
  conduct_and_safety: { status_label: string; note: string };
}

export function TrustDimensionsGrid({ dimensions }: { dimensions: TrustDimensions }) {
  const { t } = useApp();

  const skillEntries = Object.entries(dimensions.skill_assurance.breakdown || {});
  const skillLabelMap: Record<string, string> = {
    PARTNER_VERIFIED: t("Partner verified", "অংশীদার যাচাইকৃত"),
    PRACTICAL_DEMONSTRATED: t("Demonstrated", "ব্যবহারিক প্রমাণিত"),
    AI_ASSISTED_REVIEW: t("AI-assisted", "এআই-সহায়তায়"),
    EVIDENCE_SUBMITTED: t("Evidence submitted", "প্রমাণ জমা"),
    SELF_DECLARED: t("Self-declared", "স্ব-ঘোষিত"),
  };

  return (
    <section aria-label={t("Trust summary", "আস্থার সারসংক্ষেপ")} className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">
          {t("Trust Breakdown", "আস্থার চারটি মাত্রা")}
        </h2>
        <span className="text-xs text-slate-500">
          {t("4 separate dimensions · no opaque score", "৪টি আলাদা মাত্রা · কোনো অস্পষ্ট স্কোর নয়")}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <UserCheck className="w-3.5 h-3.5 text-[#006A4E]" aria-hidden="true" />
            <span>{t("Identity", "পরিচয়")}</span>
          </div>
          <ul className="space-y-1">
            {dimensions.identity_assurance.labels.map((lbl, idx) => (
              <li key={idx} className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
                <Check className="w-3.5 h-3.5 text-[#006A4E] shrink-0" aria-hidden="true" />
                <span>{lbl}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Award className="w-3.5 h-3.5 text-[#006A4E]" aria-hidden="true" />
            <span>{t("Skills", "দক্ষতা")}</span>
          </div>
          {skillEntries.length === 0 ? (
            <p className="text-xs text-slate-500">{t("None listed", "কিছু নেই")}</p>
          ) : (
            <ul className="space-y-1">
              {skillEntries.map(([k, count]) => (
                <li key={k} className="flex items-center justify-between text-xs text-slate-800">
                  <span>{skillLabelMap[k] || k}</span>
                  <span className="font-semibold text-[#006A4E]">{count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <HeartHandshake className="w-3.5 h-3.5 text-[#006A4E]" aria-hidden="true" />
            <span>{t("Service", "সেবা")}</span>
          </div>
          <ul className="space-y-1">
            {dimensions.service_assurance.labels.map((lbl, idx) => (
              <li key={idx} className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
                <Check className="w-3.5 h-3.5 text-[#006A4E] shrink-0" aria-hidden="true" />
                <span>{lbl}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-[#006A4E]" aria-hidden="true" />
            <span>{t("Conduct", "আচরণ")}</span>
          </div>
          <p className="text-xs font-semibold text-[#00523C]">
            {dimensions.conduct_and_safety.status_label}
          </p>
        </div>
      </div>
    </section>
  );
}

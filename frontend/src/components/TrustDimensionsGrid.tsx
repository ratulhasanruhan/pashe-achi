"use client";

import React from "react";
import { Award, CheckCircle2, HeartHandshake, ShieldCheck, UserCheck } from "lucide-react";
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
    <section aria-label={t("Four separate trust dimensions", "চারটি পৃথক আস্থার মাত্রা")}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-base font-bold text-[#0F1F18]">
          {t("Four Separate Trust Dimensions", "চারটি পৃথক আস্থার মাত্রা")}
        </h2>
        <span className="text-xs text-slate-600 bg-white border border-[#DCE8E2] px-2.5 py-1 rounded-full">
          {t(
            "Never collapsed into one opaque score",
            "কখনই একটি অস্পষ্ট স্কোরে সংকুচিত করা হয় না"
          )}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 1. Identity Assurance */}
        <div className="bg-white rounded-xl border border-[#DCE8E2] p-4 shadow-xs">
          <div className="flex items-center gap-2 text-[#006A4E] font-semibold text-sm mb-2">
            <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t("Identity Assurance", "পরিচয় নিশ্চয়তা")}</span>
          </div>
          <ul className="space-y-1.5 mb-2">
            {dimensions.identity_assurance.labels.map((lbl, idx) => (
              <li key={idx} className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#006A4E] shrink-0" aria-hidden="true" />
                <span>{lbl}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-500">{dimensions.identity_assurance.note}</p>
        </div>

        {/* 2. Skill Assurance */}
        <div className="bg-white rounded-xl border border-[#DCE8E2] p-4 shadow-xs">
          <div className="flex items-center gap-2 text-[#006A4E] font-semibold text-sm mb-2">
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t("Skill Assurance", "দক্ষতা নিশ্চয়তা")}</span>
          </div>
          {skillEntries.length === 0 ? (
            <p className="text-xs text-slate-600 mb-2">{t("No public skills listed", "কোনো পাবলিক দক্ষতা নেই")}</p>
          ) : (
            <ul className="space-y-1.5 mb-2">
              {skillEntries.map(([k, count]) => (
                <li key={k} className="flex items-center justify-between text-xs text-slate-800">
                  <span>{skillLabelMap[k] || k}</span>
                  <span className="font-bold text-[#006A4E] bg-[#E6F3EF] px-2 py-0.5 rounded-full">
                    {count}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-slate-500">{dimensions.skill_assurance.note}</p>
        </div>

        {/* 3. Service Assurance */}
        <div className="bg-white rounded-xl border border-[#DCE8E2] p-4 shadow-xs">
          <div className="flex items-center gap-2 text-[#006A4E] font-semibold text-sm mb-2">
            <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t("Service Assurance", "সেবা নিশ্চয়তা")}</span>
          </div>
          <ul className="space-y-1.5 mb-2">
            {dimensions.service_assurance.labels.map((lbl, idx) => (
              <li key={idx} className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#006A4E] shrink-0" aria-hidden="true" />
                <span>{lbl}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-500">{dimensions.service_assurance.note}</p>
        </div>

        {/* 4. Conduct & Safety */}
        <div className="bg-white rounded-xl border border-[#DCE8E2] p-4 shadow-xs">
          <div className="flex items-center gap-2 text-[#006A4E] font-semibold text-sm mb-2">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t("Conduct & Safety", "আচরণ ও নিরাপত্তা")}</span>
          </div>
          <p className="text-xs font-semibold text-[#00523C] bg-[#E6F3EF] rounded-lg px-2.5 py-2 mb-2">
            {dimensions.conduct_and_safety.status_label}
          </p>
          <p className="text-[11px] text-slate-500">{dimensions.conduct_and_safety.note}</p>
        </div>
      </div>
    </section>
  );
}

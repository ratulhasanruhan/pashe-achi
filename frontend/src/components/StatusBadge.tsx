"use client";

import React from "react";
import {
  AlertTriangle,
  Award,
  Bot,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useApp } from "@/lib/context";

export function SkillStatusBadge({
  status,
  orgName,
}: {
  status: string;
  orgName?: string | null;
}) {
  const { t } = useApp();

  const configs: Record<
    string,
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    SELF_DECLARED: {
      label: t("Self-declared", "স্ব-ঘোষিত"),
      cls: "bg-slate-100 text-slate-700 border-slate-300",
      icon: <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    EVIDENCE_SUBMITTED: {
      label: t("Evidence submitted", "প্রমাণ জমা দেওয়া হয়েছে"),
      cls: "bg-sky-50 text-sky-800 border-sky-200",
      icon: <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    AI_ASSISTED_REVIEW: {
      label: t("AI-assisted review", "এআই-সহায়তায় পর্যালোচনা"),
      cls: "bg-amber-50 text-amber-900 border-amber-300",
      icon: <Bot className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    PRACTICAL_DEMONSTRATED: {
      label: t("Demonstrated", "ব্যবহারিক প্রমাণিত"),
      cls: "bg-emerald-50 text-emerald-900 border-emerald-300",
      icon: <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    PARTNER_VERIFIED: {
      label: orgName
        ? t(`Partner verified · ${orgName}`, `অংশীদার যাচাইকৃত · ${orgName}`)
        : t("Partner verified", "অংশীদার যাচাইকৃত"),
      cls: "bg-[#E6F3EF] text-[#00523C] border-[#006A4E]/40",
      icon: <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    REJECTED: {
      label: t("Rejected", "প্রত্যাখ্যাত"),
      cls: "bg-red-50 text-red-800 border-red-200",
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    EXPIRED: {
      label: t("Expired", "মেয়াদোত্তীর্ণ"),
      cls: "bg-stone-100 text-stone-700 border-stone-300",
      icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    REVOKED: {
      label: t("Revoked", "বাতিলকৃত"),
      cls: "bg-red-50 text-red-900 border-red-300",
      icon: <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
  };

  const cfg = configs[status] || configs.SELF_DECLARED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.cls}`}
    >
      {cfg.icon}
      <span>{cfg.label}</span>
    </span>
  );
}

export function CredentialStatusBadge({ status }: { status: string }) {
  const { t } = useApp();

  const configs: Record<
    string,
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    ACTIVE: {
      label: t("Active & Valid", "সক্রিয় ও বৈধ"),
      cls: "bg-[#E6F3EF] text-[#00523C] border-[#006A4E]/40",
      icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    SUSPENDED: {
      label: t("Suspended", "স্থগিত"),
      cls: "bg-amber-50 text-amber-900 border-amber-300",
      icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    REVOKED: {
      label: t("Revoked", "বাতিলকৃত"),
      cls: "bg-red-50 text-red-800 border-red-300",
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    EXPIRED: {
      label: t("Expired", "মেয়াদোত্তীর্ণ"),
      cls: "bg-stone-100 text-stone-700 border-stone-300",
      icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    NOT_EARNED: {
      label: t("In progress", "চলমান"),
      cls: "bg-slate-100 text-slate-600 border-slate-200",
      icon: <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
  };

  const cfg = configs[status] || configs.NOT_EARNED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.cls}`}
    >
      {cfg.icon}
      <span>{cfg.label}</span>
    </span>
  );
}

export function RubricLevelBadge({ level }: { level: string }) {
  const { t } = useApp();
  const configs: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
    STRONG: {
      label: t("Strong", "শক্তিশালী"),
      cls: "bg-[#E6F3EF] text-[#00523C] border-[#006A4E]/40",
      icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    ADEQUATE: {
      label: t("Adequate", "পর্যাপ্ত"),
      cls: "bg-emerald-50 text-emerald-800 border-emerald-200",
      icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    PARTIAL: {
      label: t("Partial", "আংশিক"),
      cls: "bg-amber-50 text-amber-900 border-amber-300",
      icon: <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    NOT_SHOWN: {
      label: t("Not shown", "প্রমাণ নেই"),
      cls: "bg-red-50 text-red-800 border-red-200",
      icon: <XCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    },
  };
  const cfg = configs[level] || configs.NOT_SHOWN;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      {cfg.icon}
      <span>{cfg.label}</span>
    </span>
  );
}

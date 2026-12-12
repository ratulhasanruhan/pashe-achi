"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Check, ChevronDown, Copy, ExternalLink, QrCode } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredentialStatusBadge } from "@/components/StatusBadge";

export default function BadgeAwardDetailPage() {
  const params = useParams<{ id: string }>();
  const awardId = params?.id;
  const { lang, t } = useApp();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    if (!awardId) return;
    apiFetch(`/api/v1/badges/award/${awardId}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [awardId]);

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-3">
        <p className="text-sm text-red-700 font-medium">{error}</p>
        <Link href="/badges" className="text-xs font-semibold text-[#006A4E] hover:underline">
          ← {t("Back to Badges", "ব্যাজে ফিরুন")}
        </Link>
      </div>
    );
  }

  if (!data) {
    return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-slate-500">Loading...</div>;
  }

  const verifyUrl =
    typeof window !== "undefined" && data.credential
      ? `${window.location.origin}/verify/${data.credential.id}`
      : data.credential?.verify_url || "";

  const copyVerifyUrl = () => {
    navigator.clipboard?.writeText(verifyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link href="/badges" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t("Badges", "ব্যাজসমূহ")}</span>
      </Link>

      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-3 flex-1">
          <div className="flex items-center gap-2">
            <CredentialStatusBadge status={data.status} />
            <span className="text-xs font-mono text-slate-400">v{data.criteria_version}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {lang === "bn" && data.name_bn ? data.name_bn : data.name}
          </h1>
          <p className="text-sm text-slate-600">{data.criteria_text}</p>
          <p className="text-xs text-slate-400">
            {data.issuer} · {new Date(data.awarded_at).toLocaleDateString()}
          </p>

          {data.credential && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Link
                href={`/verify/${data.credential.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>{t("Open Verifier", "ভেরিফায়ার খুলুন")}</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
              <button
                type="button"
                onClick={copyVerifyUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#006A4E]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t("Copied", "কপি হয়েছে") : t("Copy Link", "লিঙ্ক কপি")}</span>
              </button>
            </div>
          )}
        </div>

        {data.credential && (
          <div className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 shrink-0">
            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
              <QRCodeSVG value={verifyUrl} size={140} fgColor="#006A4E" />
            </div>
            <span className="text-[11px] font-mono text-slate-500">{data.credential.id}</span>
          </div>
        )}
      </section>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDetails((s) => !s)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <span>{t("Evidence summary (JSON)", "প্রমাণের সারসংক্ষেপ (JSON)")}</span>
          <ChevronDown className={`w-4 h-4 transition-transform ${showDetails ? "rotate-180" : ""}`} />
        </button>
        {showDetails && (
          <pre className="px-5 pb-5 text-xs font-mono text-slate-600 overflow-x-auto">
            {JSON.stringify(data.evidence_summary, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}

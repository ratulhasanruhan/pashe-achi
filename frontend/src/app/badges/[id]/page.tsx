"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Award, Check, Copy, ExternalLink, QrCode } from "lucide-react";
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

  useEffect(() => {
    if (!awardId) return;
    apiFetch(`/api/v1/badges/award/${awardId}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [awardId]);

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-3">
        <p className="text-sm text-red-700 font-semibold">{error}</p>
        <Link href="/badges" className="text-sm font-bold text-[#006A4E] underline">
          ← {t("Back to Badges", "ব্যাজ ক্যাটালগে ফিরুন")}
        </Link>
      </div>
    );
  }

  if (!data) {
    return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-slate-500">Loading credential...</div>;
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
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link href="/badges" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006A4E] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t("Back to Badge Catalogue", "ব্যাজ ক্যাটালগে ফিরুন")}</span>
      </Link>

      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 sm:p-8 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#006A4E] text-white">
              <Award className="w-5 h-5" />
            </span>
            <CredentialStatusBadge status={data.status} />
            <span className="text-xs font-mono text-slate-500">
              {data.badge_slug} · v{data.criteria_version}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F1F18]">
            {lang === "bn" && data.name_bn ? data.name_bn : data.name}
          </h1>
          <p className="text-sm text-slate-600">{data.description}</p>
          <div className="p-3.5 rounded-xl bg-[#F7FAF8] border border-[#E2ECE7] text-xs space-y-1">
            <div className="font-bold text-[#0F1F18]">{t("Criteria Met", "পূরণকৃত মানদণ্ড")}</div>
            <p className="text-slate-600">{data.criteria_text}</p>
            <div className="text-slate-500 pt-1">
              {t("Issuer:", "ইস্যুকারী:")} <strong>{data.issuer}</strong> · {t("Earned:", "অর্জিত:")}{" "}
              {new Date(data.awarded_at).toLocaleString()}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {data.credential && (
              <>
                <Link
                  href={`/verify/${data.credential.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold"
                >
                  <QrCode className="w-4 h-4" />
                  <span>{t("Open Public Verify Page", "পাবলিক ভেরিফায়ার খুলুন")}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={copyVerifyUrl}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBE0D6] bg-white hover:bg-[#F7FAF8] text-xs font-bold text-[#0F1F18] cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[#006A4E]" /> : <Copy className="w-4 h-4 text-[#006A4E]" />}
                  <span>{copied ? t("Copied!", "কপি হয়েছে!") : t("Copy Share Link", "শেয়ার লিঙ্ক কপি")}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {data.credential && (
          <div className="md:col-span-4 flex flex-col items-center justify-center bg-[#F7FAF8] rounded-2xl border border-[#DCE8E2] p-5 text-center space-y-2.5">
            <div className="bg-white p-3 rounded-xl border border-[#DCE8E2]">
              <QRCodeSVG value={verifyUrl} size={156} fgColor="#006A4E" />
            </div>
            <div className="text-xs font-bold text-[#0F1F18]">{t("Scan to Verify", "যাচাই করতে স্ক্যান করুন")}</div>
            <div className="text-[11px] font-mono text-slate-500 break-all">{data.credential.id}</div>
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-3">
        <h2 className="text-sm font-bold text-[#0F1F18]">
          {t("Deterministic Evidence Summary", "নিয়মভিত্তিক প্রমাণের সারসংক্ষেপ")}
        </h2>
        <pre className="bg-[#F7FAF8] border border-[#E2ECE7] rounded-xl p-4 text-xs font-mono text-slate-700 overflow-x-auto">
          {JSON.stringify(data.evidence_summary, null, 2)}
        </pre>
      </section>
    </div>
  );
}

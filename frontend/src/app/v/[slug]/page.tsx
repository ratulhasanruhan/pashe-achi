"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Globe,
  Lock,
  MapPin,
  QrCode,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredentialStatusBadge, SkillStatusBadge } from "@/components/StatusBadge";
import { TrustDimensionsGrid } from "@/components/TrustDimensionsGrid";

export default function PublicPassportPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { lang, t } = useApp();

  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    if (!slug) return;
    apiFetch(`/api/v1/volunteers/${slug}`, { auth: false })
      .then(setData)
      .catch((err) => setError(err.message || "Public passport not found"));
  }, [slug]);

  const publicUrl =
    typeof window !== "undefined" ? `${window.location.origin}/v/${slug}` : `/v/${slug}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-3">
        <Lock className="w-7 h-7 text-slate-400 mx-auto" />
        <h1 className="text-lg font-bold text-slate-900">
          {t("Passport unavailable or private", "পাসপোর্ট পাওয়া যায়নি বা ব্যক্তিগত")}
        </h1>
        <p className="text-xs text-slate-500">{error}</p>
        <Link href="/" className="inline-block text-xs font-semibold text-[#006A4E] hover:underline">
          {t("Return home", "হোমে ফিরে যান")}
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        {t("Loading...", "লোড হচ্ছে...")}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Minimal Profile Header */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {data.display_name}
            </h1>
            {data.focus_area && (
              <p className="text-sm font-medium text-[#006A4E]">{data.focus_area}</p>
            )}
            {data.bio && <p className="text-sm text-slate-600 max-w-xl leading-relaxed">{data.bio}</p>}

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-500">
              {data.broad_region && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>{data.broad_region}</span>
                </span>
              )}
              {data.languages?.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>{data.languages.join(", ")}</span>
                </span>
              )}
              <span className="font-mono text-[11px] text-slate-400">{data.public_slug}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t("Copied", "কপি হয়েছে") : t("Share", "শেয়ার")}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQr((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold cursor-pointer transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>{showQr ? t("Hide QR", "QR লুকান") : "QR"}</span>
            </button>
          </div>
        </div>

        {showQr && (
          <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-4">
            <div className="bg-white p-2.5 rounded-xl border border-slate-200">
              <QRCodeSVG value={publicUrl} size={120} fgColor="#006A4E" />
            </div>
            <div className="text-xs text-slate-500 space-y-1">
              <div className="font-semibold text-slate-900">{t("Public Passport QR", "পাবলিক পাসপোর্ট QR")}</div>
              <p className="font-mono break-all text-[11px]">{publicUrl}</p>
            </div>
          </div>
        )}
      </section>

      {/* Four Separate Trust Dimensions */}
      <TrustDimensionsGrid dimensions={data.trust_dimensions} />

      {/* Aggregate Stats */}
      {data.contribution_stats && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: t("Confirmed tasks", "নিশ্চিত কাজ"), val: data.contribution_stats.confirmed_tasks },
            { label: t("Micro-Pods", "মাইক্রো-পড"), val: data.contribution_stats.hosted_micro_pods },
            { label: t("Knowledge posts", "জ্ঞান পোস্ট"), val: data.contribution_stats.approved_knowledge_posts },
            { label: t("Est. hours", "আনুমানিক ঘণ্টা"), val: `${data.contribution_stats.estimated_service_hours}h` },
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200/80 p-4">
              <div className="text-2xl font-bold text-slate-900">{stat.val}</div>
              <div className="text-xs text-slate-500 mt-0.5">{stat.label}</div>
            </div>
          ))}
        </section>
      )}

      {/* Skills */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">{t("Skills", "দক্ষতা")}</h2>
        {data.skills.length === 0 ? (
          <p className="text-xs text-slate-500">{t("No public skills shared.", "কোনো পাবলিক দক্ষতা নেই।")}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.skills.map((s: any) => (
              <div key={s.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm text-slate-900">
                    {lang === "bn" && s.skill_name_bn ? s.skill_name_bn : s.skill_name}
                  </div>
                  <div className="text-xs text-slate-500">{s.category}</div>
                </div>
                <SkillStatusBadge status={s.status} orgName={s.verified_org_name} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Signed Badges */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">{t("Signed Badges", "স্বাক্ষরিত ব্যাজ")}</h2>
        {data.badges.length === 0 ? (
          <p className="text-xs text-slate-500">{t("No public badges yet.", "এখনো কোনো পাবলিক ব্যাজ নেই।")}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.badges.map((b: any) => (
              <div
                key={b.id}
                className="rounded-xl border border-slate-200/80 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <CredentialStatusBadge status={b.status} />
                  <h3 className="font-semibold text-sm text-slate-900 pt-1">
                    {lang === "bn" && b.name_bn ? b.name_bn : b.name}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {lang === "bn" && b.criteria_summary_bn ? b.criteria_summary_bn : b.criteria_summary}
                  </p>
                </div>
                {b.credential_id && (
                  <Link
                    href={`/verify/${b.credential_id}`}
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-slate-50 hover:bg-[#E8F4F0] text-xs font-semibold text-[#006A4E] transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t("Verify", "যাচাই করুন")}</span>
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="text-xs text-slate-400 flex items-center gap-1.5">
        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{data.privacy_notice}</span>
      </p>
    </div>
  );
}

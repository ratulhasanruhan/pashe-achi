"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  Award,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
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
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-100 text-slate-500">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-[#0F1F18]">
          {t("Passport Unavailable or Private", "পাসপোর্ট পাওয়া যায়নি বা ব্যক্তিগত")}
        </h1>
        <p className="text-sm text-slate-600">{error}</p>
        <Link href="/" className="inline-block text-sm font-bold text-[#006A4E] underline">
          {t("Return Home", "হোমে ফিরে যান")}
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        {t("Loading public volunteer passport...", "পাবলিক পাসপোর্ট লোড হচ্ছে...")}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header Card */}
      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#006A4E] bg-[#E6F3EF] px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t("PasheAchi Public Volunteer Passport", "পাশে আছি পাবলিক ভলান্টিয়ার পাসপোর্ট")}</span>
            </div>
            <h1 className="text-3xl font-extrabold text-[#0F1F18]">{data.display_name}</h1>
            {data.focus_area && (
              <p className="text-sm font-semibold text-[#006A4E]">{data.focus_area}</p>
            )}
            {data.bio && <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">{data.bio}</p>}

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600">
              {data.broad_region && (
                <span className="inline-flex items-center gap-1 bg-[#F7FAF8] border border-[#DCE8E2] px-2.5 py-1 rounded-lg">
                  <MapPin className="w-3.5 h-3.5 text-[#006A4E]" aria-hidden="true" />
                  <span>{data.broad_region} ({t("broad area only", "বৃহত্তর অঞ্চল")})</span>
                </span>
              )}
              {data.languages?.length > 0 && (
                <span className="inline-flex items-center gap-1 bg-[#F7FAF8] border border-[#DCE8E2] px-2.5 py-1 rounded-lg">
                  <Globe className="w-3.5 h-3.5 text-[#006A4E]" aria-hidden="true" />
                  <span>{data.languages.join(", ")}</span>
                </span>
              )}
              <span className="font-mono text-[11px] text-slate-500">ID: {data.public_slug}</span>
            </div>
          </div>

          <div className="flex flex-wrap md:flex-col items-stretch gap-2 shrink-0">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t("Copied URL!", "লিঙ্ক কপি হয়েছে!") : t("Copy Public URL", "পাবলিক লিঙ্ক কপি")}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQr((s) => !s)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-[#F7FAF8] text-[#0F1F18] border border-[#CBE0D6] text-xs font-bold cursor-pointer transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 text-[#006A4E]" />
              <span>{showQr ? t("Hide QR", "QR লুকান") : t("Show Passport QR", "পাসপোর্ট QR দেখুন")}</span>
            </button>
          </div>
        </div>

        {showQr && (
          <div className="mt-5 pt-5 border-t border-[#EDF3F0] flex flex-col sm:flex-row items-center gap-4">
            <div className="bg-white p-3 rounded-xl border border-[#DCE8E2]">
              <QRCodeSVG value={publicUrl} size={136} fgColor="#006A4E" />
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <div className="font-bold text-[#0F1F18]">{t("Shareable Passport QR", "শেয়ারযোগ্য পাসপোর্ট QR")}</div>
              <p className="font-mono break-all text-[11px]">{publicUrl}</p>
              <p>{t("Contains only the opaque public URL — zero personal identifiers or private evidence.", "শুধু পাবলিক ইউআরএল রয়েছে — কোনো ব্যক্তিগত তথ্য নেই।")}</p>
            </div>
          </div>
        )}
      </section>

      {/* Four Separate Trust Dimensions */}
      <TrustDimensionsGrid dimensions={data.trust_dimensions} />

      {/* Contribution Statistics (Aggregate Only) */}
      {data.contribution_stats && (
        <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#0F1F18]">
              {t("Verified Contribution Record (Aggregate)", "যাচাইকৃত অবদান রেকর্ড")}
            </h2>
            <span className="text-[11px] text-slate-500">{data.contribution_stats.estimated_hours_note}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: t("Requester-Confirmed Tasks", "নিশ্চিতকৃত কাজ"), val: data.contribution_stats.confirmed_tasks },
              { label: t("Hosted Micro-Pods", "পরিচালিত মাইক্রো-পড"), val: data.contribution_stats.hosted_micro_pods },
              { label: t("Approved Knowledge Posts", "অনুমোদিত জ্ঞান পোস্ট"), val: data.contribution_stats.approved_knowledge_posts },
              { label: t("Estimated Service Hours", "আনুমানিক সেবা ঘণ্টা"), val: `${data.contribution_stats.estimated_service_hours}h` },
            ].map((stat, i) => (
              <div key={i} className="bg-[#F7FAF8] rounded-xl border border-[#E2ECE7] p-4">
                <div className="text-2xl font-extrabold text-[#006A4E]">{stat.val}</div>
                <div className="text-xs font-medium text-slate-600 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Skills with Separate Assurance Labels */}
      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0F1F18]">
            {t("Skills & Assurance Levels", "দক্ষতা ও নিশ্চয়তার স্তর")}
          </h2>
          <span className="text-xs text-slate-500">
            {t("AI-assisted review is not equivalent to partner verification.", "এআই-সহায়তায় পর্যালোচনা অংশীদার যাচাইয়ের সমতুল্য নয়।")}
          </span>
        </div>
        {data.skills.length === 0 ? (
          <p className="text-sm text-slate-500">{t("No public skills shared.", "কোনো পাবলিক দক্ষতা নেই।")}</p>
        ) : (
          <div className="divide-y divide-[#EDF3F0]">
            {data.skills.map((s: any) => (
              <div key={s.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-[#0F1F18]">
                    {lang === "bn" && s.skill_name_bn ? s.skill_name_bn : s.skill_name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {s.category} · {t("Rubric", "রুব্রিক")}: <span className="font-mono">{s.rubric_version}</span>
                    {s.assessed_at && ` · ${new Date(s.assessed_at).toLocaleDateString()}`}
                  </div>
                </div>
                <SkillStatusBadge status={s.status} orgName={s.verified_org_name} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Earned Public Badges */}
      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0F1F18]">
          {t("Signed Achievement Badges", "স্বাক্ষরিত অর্জন ব্যাজ")}
        </h2>
        {data.badges.length === 0 ? (
          <p className="text-sm text-slate-500">{t("No public badges yet.", "এখনো কোনো পাবলিক ব্যাজ নেই।")}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.badges.map((b: any) => (
              <div
                key={b.id}
                className="rounded-xl border border-[#DCE8E2] bg-[#F7FAF8] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#006A4E] text-white shrink-0">
                      <Award className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <CredentialStatusBadge status={b.status} />
                  </div>
                  <h3 className="font-bold text-sm text-[#0F1F18]">
                    {lang === "bn" && b.name_bn ? b.name_bn : b.name}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === "bn" && b.criteria_summary_bn ? b.criteria_summary_bn : b.criteria_summary}
                  </p>
                  <div className="text-[11px] text-slate-500">
                    {t("Issuer", "ইস্যুকারী")}: {b.issuer} · v{b.criteria_version} · {new Date(b.awarded_at).toLocaleDateString()}
                  </div>
                </div>
                {b.credential_id && (
                  <Link
                    href={`/verify/${b.credential_id}`}
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-white hover:bg-[#E6F3EF] border border-[#CBE0D6] text-xs font-bold text-[#006A4E] transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t("Verify Signed Credential", "স্বাক্ষরিত ক্রেডেনশিয়াল যাচাই করুন")}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="text-xs text-slate-500 bg-white rounded-xl border border-[#DCE8E2] p-4 flex items-center gap-2">
        <Lock className="w-4 h-4 text-[#006A4E] shrink-0" aria-hidden="true" />
        <span>{data.privacy_notice}</span>
      </div>
    </div>
  );
}

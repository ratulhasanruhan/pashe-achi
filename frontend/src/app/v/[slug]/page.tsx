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
  ShieldCheck,
} from "lucide-react";
import { LinkedInIcon } from "@/components/LinkedInIcon";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { buildLinkedInAddCertUrl, buildLinkedInShareUrl } from "@/lib/linkedin";
import { CredentialStatusBadge, SkillStatusBadge } from "@/components/StatusBadge";
import { TrustDimensionsGrid } from "@/components/TrustDimensionsGrid";
import { CredlyBadge } from "@/components/CredlyBadge";

export default function PublicPassportPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { lang, t } = useApp();

  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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
      {/* Profile Header with Single Permanent Passport URL & QR */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2 flex-1">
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
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 break-all">
              {publicUrl}
            </span>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t("Copied", "কপি হয়েছে") : t("Copy URL", "লিঙ্ক কপি")}</span>
            </button>
            <a
              href={buildLinkedInShareUrl(publicUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-semibold transition-colors"
            >
              <LinkedInIcon className="w-3.5 h-3.5" />
              <span>{t("Share on LinkedIn", "LinkedIn-এ শেয়ার")}</span>
            </a>
            <a
              href={buildLinkedInAddCertUrl({
                name: "PasheAchi Verified Community Volunteer Passport",
                certUrl: publicUrl,
                certId: slug,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0A66C2]/30 bg-white hover:bg-blue-50 text-[#0A66C2] text-xs font-semibold transition-colors"
            >
              <LinkedInIcon className="w-3.5 h-3.5" />
              <span>{t("Add to LinkedIn", "LinkedIn-এ যুক্ত করুন")}</span>
            </a>
          </div>
        </div>

        {/* Single Permanent QR Code for this User */}
        <div className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 shrink-0 self-center sm:self-auto">
          <div className="bg-white p-2 rounded-xl border border-slate-200/80">
            <QRCodeSVG value={publicUrl} size={112} fgColor="#006A4E" />
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {t("Passport QR", "পাসপোর্ট QR")}
          </span>
        </div>
      </section>

      {/* Credly-Style Earned Badges Showcase */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            {t("Earned Badges", "অর্জিত ব্যাজ")}
          </h2>
          <span className="text-xs text-slate-400">
            {data.badges.length} {t("verified", "যাচাইকৃত")}
          </span>
        </div>

        {data.badges.length === 0 ? (
          <p className="text-xs text-slate-500">
            {t("No public badges earned yet.", "এখনো কোনো পাবলিক ব্যাজ অর্জিত হয়নি।")}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.badges.map((b: any) => (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:shadow-xs transition-all p-5 flex flex-col items-center text-center justify-between gap-3"
              >
                <div className="flex flex-col items-center gap-2.5">
                  <CredlyBadge
                    slug={b.slug || b.badge_slug || "FIRST_HELPING_HAND"}
                    name={lang === "bn" && b.name_bn ? b.name_bn : b.name}
                    earned={b.status === "ACTIVE"}
                    size="md"
                  />
                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-slate-900">
                      {lang === "bn" && b.name_bn ? b.name_bn : b.name}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {t("Issued by PasheAchi", "প্রদানকারী: পাশে আছি")}
                    </p>
                  </div>
                  <CredentialStatusBadge status={b.status} />
                </div>

                {b.credential_id && (
                  <div className="w-full flex flex-col gap-1.5">
                    <Link
                      href={`/verify/${b.credential_id}`}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-white border border-slate-200 hover:border-[#006A4E]/40 hover:text-[#006A4E] text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#006A4E]" aria-hidden="true" />
                      <span>{t("Verify Signature", "স্বাক্ষর যাচাই")}</span>
                    </Link>
                    <a
                      href={buildLinkedInAddCertUrl({
                        name: b.name,
                        certUrl:
                          typeof window !== "undefined"
                            ? `${window.location.origin}/verify/${b.credential_id}`
                            : `/verify/${b.credential_id}`,
                        certId: b.credential_id,
                        issuedAt: b.awarded_at,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 rounded-xl bg-[#0A66C2]/10 hover:bg-[#0A66C2]/15 text-[#0A66C2] text-[11px] font-semibold transition-colors"
                    >
                      <LinkedInIcon className="w-3 h-3" aria-hidden="true" />
                      <span>{t("Add to LinkedIn", "LinkedIn-এ যুক্ত")}</span>
                    </a>
                  </div>
                )}
              </div>
            ))}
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

      <p className="text-xs text-slate-400 flex items-center gap-1.5">
        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{data.privacy_notice}</span>
      </p>
    </div>
  );
}

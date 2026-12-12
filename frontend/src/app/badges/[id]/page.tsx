"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ChevronDown, ExternalLink, ShieldCheck } from "lucide-react";
import { LinkedInIcon } from "@/components/LinkedInIcon";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { buildLinkedInAddCertUrl } from "@/lib/linkedin";
import { CredentialStatusBadge } from "@/components/StatusBadge";
import { CredlyBadge } from "@/components/CredlyBadge";

export default function BadgeAwardDetailPage() {
  const params = useParams<{ id: string }>();
  const awardId = params?.id;
  const { lang, t, user } = useApp();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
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

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link href="/badges" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t("Badges", "ব্যাজসমূহ")}</span>
      </Link>

      {/* Credly-style Badge Credential Card (No per-badge QR — user shares their single Passport URL & QR) */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-8">
        <div className="shrink-0">
          <CredlyBadge
            slug={data.slug || data.badge_slug || "FIRST_HELPING_HAND"}
            name={lang === "bn" && data.name_bn ? data.name_bn : data.name}
            earned={data.status === "ACTIVE"}
            size="lg"
          />
        </div>

        <div className="space-y-3 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <CredentialStatusBadge status={data.status} />
            <span className="text-xs font-mono text-slate-400">v{data.criteria_version}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {lang === "bn" && data.name_bn ? data.name_bn : data.name}
          </h1>
          <p className="text-xs font-semibold text-[#006A4E]">
            {t("Issued by", "প্রদানকারী:")} {data.issuer} · {new Date(data.awarded_at).toLocaleDateString()}
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">{data.criteria_text}</p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
            {data.credential && (
              <>
                <Link
                  href={`/verify/${data.credential.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t("Verify Cryptographic Proof", "ডিজিটাল স্বাক্ষর যাচাই")}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
                <a
                  href={buildLinkedInAddCertUrl({
                    name: data.name,
                    certUrl:
                      typeof window !== "undefined"
                        ? `${window.location.origin}/verify/${data.credential.id}`
                        : data.credential.verify_url,
                    certId: data.credential.id,
                    issuedAt: data.awarded_at,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-semibold"
                >
                  <LinkedInIcon className="w-3.5 h-3.5" />
                  <span>{t("Add to LinkedIn Profile", "LinkedIn-এ যুক্ত করুন")}</span>
                </a>
              </>
            )}
            {user?.public_slug && (
              <Link
                href={`/v/${user.public_slug}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                <span>{t("Share via My Passport QR", "আমার পাসপোর্ট QR দিয়ে শেয়ার")}</span>
              </Link>
            )}
          </div>
        </div>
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

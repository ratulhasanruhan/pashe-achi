"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, QrCode, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";

export default function VerifyIndexPage() {
  const router = useRouter();
  const { t } = useApp();
  const [credId, setCredId] = useState("");
  const [sampleBadges, setSampleBadges] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/api/v1/volunteers/vol_7f29a8c1", { auth: false })
      .then((d) => setSampleBadges(d.badges || []))
      .catch(() => {});
  }, []);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (credId.trim()) {
      router.push(`/verify/${encodeURIComponent(credId.trim())}`);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="bg-white rounded-2xl border border-[#DCE8E2] p-6 sm:p-8 shadow-xs space-y-5">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006A4E] bg-[#E6F3EF] px-3 py-1 rounded-full">
          <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t("Public Credential Verifier (No Login Required)", "পাবলিক ক্রেডেনশিয়াল যাচাইকারী")}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F1F18]">
          {t("Verify a PasheAchi Achievement Credential", "পাশে আছি অর্জন ক্রেডেনশিয়াল যাচাই করুন")}
        </h1>
        <p className="text-sm text-slate-600">
          {t(
            "Enter an opaque credential ID or scan a badge QR code to verify its Ed25519 digital signature, issuer key, criteria version, and live revocation status.",
            "যেকোনো ক্রেডেনশিয়াল আইডি লিখুন অথবা ব্যাজ QR কোড স্ক্যান করে Ed25519 স্বাক্ষর ও বর্তমান অবস্থা যাচাই করুন।"
          )}
        </p>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={credId}
            onChange={(e) => setCredId(e.target.value)}
            placeholder="e.g. cred_7f29a8c1..."
            className="flex-1 rounded-xl border border-[#CBE0D6] px-4 py-2.5 text-sm font-mono focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white font-bold text-sm cursor-pointer transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t("Verify Now", "যাচাই করুন")}</span>
          </button>
        </form>
      </div>

      {sampleBadges.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-3">
          <h2 className="text-sm font-bold text-[#0F1F18]">
            {t("Try Verifying Ayesha's Live Signed Credentials", "আয়েশার স্বাক্ষরিত ক্রেডেনশিয়াল যাচাই করে দেখুন")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sampleBadges.map((b) => (
              <Link
                key={b.id}
                href={`/verify/${b.credential_id}`}
                className="flex items-center justify-between p-3.5 rounded-xl border border-[#DCE8E2] bg-[#F7FAF8] hover:border-[#006A4E] transition-colors"
              >
                <div>
                  <div className="text-sm font-bold text-[#0F1F18]">{b.name}</div>
                  <div className="text-xs font-mono text-slate-500">{b.credential_id}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#006A4E]" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

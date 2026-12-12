"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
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
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t("Verify a Credential", "ক্রেডেনশিয়াল যাচাই করুন")}
          </h1>
          <p className="text-sm text-slate-500">
            {t(
              "Paste a credential ID or scan any PasheAchi badge QR code. No login needed.",
              "ক্রেডেনশিয়াল আইডি দিন অথবা যেকোনো ব্যাজ QR স্ক্যান করুন। লগইন প্রয়োজন নেই।"
            )}
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={credId}
            onChange={(e) => setCredId(e.target.value)}
            placeholder="cred_..."
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white font-semibold text-sm cursor-pointer transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t("Verify", "যাচাই")}</span>
          </button>
        </form>
      </div>

      {sampleBadges.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t("Sample live credentials", "নমুনা স্বাক্ষরিত ক্রেডেনশিয়াল")}
          </h2>
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
            {sampleBadges.map((b) => (
              <Link
                key={b.id}
                href={`/verify/${b.credential_id}`}
                className="group flex items-center justify-between p-4 hover:bg-slate-50 transition-colors first:rounded-t-2xl last:rounded-b-2xl"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 group-hover:text-[#006A4E]">
                    {b.name}
                  </div>
                  <div className="text-xs font-mono text-slate-400">{b.credential_id}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#006A4E]" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

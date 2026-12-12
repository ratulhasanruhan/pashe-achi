"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useApp } from "@/lib/context";

export default function VerifyIndexPage() {
  const router = useRouter();
  const { t } = useApp();
  const [query, setQuery] = useState("");

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    if (cleaned.startsWith("vol_")) {
      router.push(`/v/${encodeURIComponent(cleaned)}`);
    } else if (cleaned.includes("/v/")) {
      const slug = cleaned.split("/v/").pop()?.split(/[?#]/)[0];
      if (slug) router.push(`/v/${encodeURIComponent(slug)}`);
    } else if (cleaned.includes("/verify/")) {
      const cid = cleaned.split("/verify/").pop()?.split(/[?#]/)[0];
      if (cid) router.push(`/verify/${encodeURIComponent(cid)}`);
    } else {
      router.push(`/verify/${encodeURIComponent(cleaned)}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t("Verify a Passport or Credential", "পাসপোর্ট বা ক্রেডেনশিয়াল যাচাই করুন")}
          </h1>
          <p className="text-sm text-slate-500">
            {t(
              "Enter a volunteer Passport ID (vol_...), a credential ID (cred_...), or paste a PasheAchi link. No login required.",
              "ভলান্টিয়ার পাসপোর্ট আইডি (vol_...), ক্রেডেনশিয়াল আইডি (cred_...) অথবা লিঙ্ক দিন। লগইন প্রয়োজন নেই।"
            )}
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="vol_... or cred_..."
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
    </div>
  );
}

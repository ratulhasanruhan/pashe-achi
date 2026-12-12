"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";

export default function OnboardingPage() {
  const router = useRouter();
  const { t, loginWithToken } = useApp();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("volunteer123");
  const [broadRegion, setBroadRegion] = useState("Dhaka Division");
  const [focusArea, setFocusArea] = useState("Education and Digital Skills");
  const [languages, setLanguages] = useState("Bangla, English");
  const [publishPublicly, setPublishPublicly] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (publishPublicly && !consentChecked) {
      setError(
        t(
          "Please confirm consent before publishing your profile.",
          "প্রোফাইল প্রকাশের আগে সম্মতি নিশ্চিত করুন।"
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ access_token: string; user: any }>("/api/v1/auth/register", {
        method: "POST",
        auth: false,
        body: JSON.stringify({
          email,
          password,
          display_name: displayName,
          broad_region: broadRegion,
          focus_area: focusArea,
          languages: languages
            .split(",")
            .map((l) => l.trim())
            .filter(Boolean),
          publish_publicly: publishPublicly,
        }),
      });
      loginWithToken(res.access_token, res.user);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Could not create profile");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t("Create Account", "নতুন অ্যাকাউন্ট তৈরি করুন")}
          </h1>
          <p className="text-xs text-slate-500">
            {t(
              "Starts private by default. No National ID required.",
              "ডিফল্টভাবে ব্যক্তিগত থাকে। কোনো এনআইডি প্রয়োজন নেই।"
            )}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              {t("Display Name", "নাম")}
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Rafiqul Islam"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                {t("Email (private)", "ইমেইল (ব্যক্তিগত)")}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rafiq@example.com"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                {t("Password", "পাসওয়ার্ড")}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                {t("Region", "অঞ্চল")}
              </label>
              <select
                value={broadRegion}
                onChange={(e) => setBroadRegion(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
              >
                <option>Dhaka Division</option>
                <option>Chattogram Division</option>
                <option>Sylhet Division</option>
                <option>Rajshahi Division</option>
                <option>Khulna Division</option>
                <option>Barishal Division</option>
                <option>Rangpur Division</option>
                <option>Mymensingh Division</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                {t("Languages", "ভাষা")}
              </label>
              <input
                type="text"
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              {t("Focus Area", "আগ্রহের ক্ষেত্র")}
            </label>
            <input
              type="text"
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
            />
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
            <label className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={publishPublicly}
                onChange={(e) => setPublishPublicly(e.target.checked)}
                className="mt-0.5 accent-[#006A4E]"
              />
              <span>{t("Make my public passport link visible now", "এখনই পাবলিক পাসপোর্ট লিঙ্ক দৃশ্যমান করুন")}</span>
            </label>

            {publishPublicly && (
              <label className="flex items-start gap-2.5 text-xs text-slate-600 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 accent-[#006A4E]"
                />
                <span>
                  {t(
                    "I consent to show my display name, region, public skills, and public badges. Email and evidence stay private.",
                    "আমি আমার নাম, অঞ্চল, পাবলিক দক্ষতা এবং ব্যাজ প্রদর্শনে সম্মত। ইমেইল ও প্রমাণ ব্যক্তিগত থাকবে।"
                  )}
                </span>
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t("Creating...", "তৈরি হচ্ছে...") : t("Continue", "এগিয়ে যান")}
          </button>
        </form>

        <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>{t("Email, phone, and private evidence are never published.", "ইমেইল, ফোন ও ব্যক্তিগত প্রমাণ কখনোই প্রকাশ করা হয় না।")}</span>
        </p>
      </div>
    </div>
  );
}

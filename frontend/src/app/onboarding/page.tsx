"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lock, ShieldCheck, UserPlus } from "lucide-react";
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
          "Please confirm explicit consent before publishing your volunteer passport publicly.",
          "পাবলিক পাসপোর্ট প্রকাশের আগে আপনার স্পষ্ট সম্মতি নিশ্চিত করুন।"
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
      setError(err.message || "Could not create volunteer profile");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white rounded-2xl border border-[#DCE8E2] p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006A4E] bg-[#E6F3EF] px-2.5 py-1 rounded-full">
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t("Volunteer Onboarding", "ভলান্টিয়ার নিবন্ধন")}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#0F1F18]">
            {t("Create Your PasheAchi Volunteer Passport", "আপনার পাশে আছি ভলান্টিয়ার পাসপোর্ট তৈরি করুন")}
          </h1>
          <p className="text-sm text-slate-600">
            {t(
              "Your profile starts private by default. We never ask for your National ID or expose your email/phone on your public URL.",
              "আপনার প্রোফাইল ডিফল্টভাবে ব্যক্তিগত থাকে। আমরা কখনই জাতীয় পরিচয়পত্র চাই না বা ইমেইল/ফোন প্রকাশ করি না।"
            )}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t("Display Name", "প্রদর্শনের নাম")} *
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Rafiqul Islam"
                className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-sm focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t("Email (kept private)", "ইমেইল (ব্যক্তিগত থাকবে)")} *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rafiq@example.com"
                className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-sm focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t("Password", "পাসওয়ার্ড")} *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-sm focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t("Broad Region (no exact address)", "বৃহত্তর অঞ্চল (সঠিক ঠিকানা নয়)")}
              </label>
              <select
                value={broadRegion}
                onChange={(e) => setBroadRegion(e.target.value)}
                className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t("Focus Area", "আগ্রহের ক্ষেত্র")}
              </label>
              <input
                type="text"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-sm focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t("Languages (comma-separated)", "ভাষাসমূহ")}
              </label>
              <input
                type="text"
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-sm focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-[#F7FAF8] rounded-xl border border-[#DCE8E2] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#00523C]">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{t("Visibility & Explicit Consent", "দৃশ্যমানতা ও স্পষ্ট সম্মতি")}</span>
            </div>
            <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={publishPublicly}
                onChange={(e) => setPublishPublicly(e.target.checked)}
                className="mt-1 accent-[#006A4E]"
              />
              <span>
                {t(
                  "Publish my public passport URL immediately (I can hide it anytime from my dashboard).",
                  "আমার পাবলিক পাসপোর্ট ইউআরএল এখনই প্রকাশ করুন (যেকোনো সময় ড্যাশবোর্ড থেকে লুকানো যাবে)।"
                )}
              </span>
            </label>

            {publishPublicly && (
              <label className="flex items-start gap-2.5 text-xs text-slate-700 bg-white border border-[#CBE0D6] rounded-lg p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 accent-[#006A4E]"
                />
                <span>
                  {t(
                    "I explicitly consent to display my chosen display name, broad region, public skills, and public badges on my shareable PasheAchi passport URL. Private evidence and contact details will remain private.",
                    "আমি আমার নাম, বৃহত্তর অঞ্চল, পাবলিক দক্ষতা এবং পাবলিক ব্যাজ শেয়ারযোগ্য পাসপোর্টে প্রদর্শনের জন্য স্পষ্ট সম্মতি দিচ্ছি।"
                  )}
                </span>
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white font-bold text-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>
              {submitting
                ? t("Creating passport...", "পাসপোর্ট তৈরি হচ্ছে...")
                : t("Create Volunteer Passport", "ভলান্টিয়ার পাসপোর্ট তৈরি করুন")}
            </span>
          </button>
        </form>

        <div className="flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-[#EDF3F0]">
          <CheckCircle2 className="w-4 h-4 text-[#006A4E] shrink-0" aria-hidden="true" />
          <span>
            {t(
              "Data minimization enforced: no NID, exact home address, or requester identity is ever published.",
              "ডেটা সংক্ষিপ্তকরণ নীতি কার্যকর: কোনো এনআইডি বা ব্যক্তিগত ঠিকানা প্রকাশ করা হয় না।"
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

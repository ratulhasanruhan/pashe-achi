"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";

export default function OnboardingPage() {
  const { t, loginWithToken } = useApp();
  const router = useRouter();
  const [role, setRole] = useState<"volunteer" | "requester">("volunteer");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [region, setRegion] = useState("Dhaka Division");
  const [focusArea, setFocusArea] = useState("Education and Digital Skills");
  const [publishPublicly, setPublishPublicly] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ access_token: string; user: any }>("/api/v1/auth/register", {
        method: "POST",
        auth: false,
        body: JSON.stringify({
          display_name: displayName.trim(),
          email: email.trim(),
          password,
          role,
          broad_region: region,
          focus_area: focusArea,
          languages: ["Bangla", "English"],
          publish_publicly: publishPublicly,
        }),
      });
      loginWithToken(res.access_token, res.user);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("Create your PasheAchi account", "আপনার পাশে আছি অ্যাকাউন্ট তৈরি করুন")}
        </h1>
        <p className="text-sm text-slate-500">
          {t(
            "Volunteers get one permanent Passport URL & QR code for all verified skills and badges.",
            "স্বেচ্ছাসেবকরা তাদের সকল যাচাইকৃত দক্ষতা ও ব্যাজের জন্য একটি স্থায়ী পাসপোর্ট লিঙ্ক ও QR কোড পাবেন।"
          )}
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        {/* Account Type */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setRole("volunteer")}
            className={`py-2 rounded-lg transition-colors cursor-pointer ${
              role === "volunteer" ? "bg-white text-[#006A4E] shadow-2xs" : "text-slate-600"
            }`}
          >
            {t("Volunteer", "স্বেচ্ছাসেবক")}
          </button>
          <button
            type="button"
            onClick={() => setRole("requester")}
            className={`py-2 rounded-lg transition-colors cursor-pointer ${
              role === "requester" ? "bg-white text-[#006A4E] shadow-2xs" : "text-slate-600"
            }`}
          >
            {t("Help Requester", "সহায়তা অনুরোধকারী")}
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {t("Full name", "পূর্ণ নাম")}
          </label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g., Rafiqul Islam"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t("Email", "ইমেইল")}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t("Password", "পাসওয়ার্ড")}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
            />
          </div>
        </div>

        {role === "volunteer" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t("Region (broad only)", "অঞ্চল")}
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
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
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t("Focus area", "কাজের ক্ষেত্র")}
                </label>
                <input
                  type="text"
                  value={focusArea}
                  onChange={(e) => setFocusArea(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={publishPublicly}
                onChange={(e) => setPublishPublicly(e.target.checked)}
                className="mt-0.5 rounded"
              />
              <span>
                {t(
                  "Enable my public Passport URL & QR code (email, phone, and private evidence are never shared).",
                  "আমার পাবলিক পাসপোর্ট লিঙ্ক ও QR কোড সক্রিয় করুন (ইমেইল, ফোন ও ব্যক্তিগত প্রমাণ কখনোই শেয়ার হয় না)।"
                )}
              </span>
            </label>
          </>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
        >
          <span>{submitting ? t("Creating...", "তৈরি হচ্ছে...") : t("Create Account", "অ্যাকাউন্ট তৈরি করুন")}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-center text-xs text-slate-500 pt-1">
          {t("Already have an account?", "ইতিমধ্যে অ্যাকাউন্ট আছে?")}{" "}
          <Link href="/login" className="font-semibold text-[#006A4E] hover:underline">
            {t("Sign in", "সাইন ইন করুন")}
          </Link>
        </p>
      </form>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useApp } from "@/lib/context";

export default function LoginPage() {
  const { t, login } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedIn = await login(email.trim(), password);
      if (signedIn.role === "admin") {
        router.push("/admin");
      } else if (signedIn.role === "reviewer" || signedIn.role === "org_verifier") {
        router.push("/reviewer");
      } else {
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || t("Invalid email or password", "ইমেইল বা পাসওয়ার্ড সঠিক নয়"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14 space-y-6">
      <div className="text-center space-y-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/pasheachi-logo.png" alt="PasheAchi" className="h-12 w-auto mx-auto object-contain" />
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("Sign in to PasheAchi", "পাশে আছি-তে সাইন ইন করুন")}
        </h1>
        <p className="text-sm text-slate-500">
          {t("Access your passport, Credly-style badges, and tasks.", "আপনার পাসপোর্ট, ব্যাজ এবং কাজ পরিচালনা করুন।")}
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {t("Email", "ইমেইল")}
          </label>
          <input
            type="email"
            required
            autoComplete="email"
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
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
        >
          <span>{submitting ? t("Signing in...", "সাইন ইন হচ্ছে...") : t("Sign In", "সাইন ইন")}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-center text-xs text-slate-500 pt-1">
          {t("New to PasheAchi?", "পাশে আছি-তে নতুন?")}{" "}
          <Link href="/onboarding" className="font-semibold text-[#006A4E] hover:underline">
            {t("Create an account", "অ্যাকাউন্ট তৈরি করুন")}
          </Link>
        </p>
      </form>
    </div>
  );
}

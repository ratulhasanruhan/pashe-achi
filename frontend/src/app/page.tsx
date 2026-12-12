"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, QrCode, ShieldCheck } from "lucide-react";
import { useApp } from "@/lib/context";
import { CredlyBadge } from "@/components/CredlyBadge";

export default function HomePage() {
  const { t, user } = useApp();

  const steps = [
    {
      num: "1",
      title: t("One permanent Passport URL & QR", "একটি স্থায়ী পাসপোর্ট লিঙ্ক ও QR"),
      desc: t(
        "Every volunteer gets a single shareable link and QR code displaying their verified service, skills, and badges.",
        "প্রতিটি স্বেচ্ছাসেবক তাদের যাচাইকৃত সেবা, দক্ষতা ও ব্যাজের জন্য একটি স্থায়ী লিঙ্ক ও QR কোড পান।"
      ),
    },
    {
      num: "2",
      title: t("Requester-confirmed tasks & AI-assisted skill checks", "অনুরোধকারী-নিশ্চিত কাজ ও এআই-সহায়তা দক্ষতা যাচাই"),
      desc: t(
        "Complete community tasks confirmed via one-time 6-character codes, and upload private evidence for transparent rubric review.",
        "ওয়ান-টাইম ৬-অক্ষরের কোড দিয়ে কাজ নিশ্চিত করুন এবং স্বচ্ছ রুব্রিক পর্যালোচনার জন্য প্রমাণ জমা দিন।"
      ),
    },
    {
      num: "3",
      title: t("Credly-style cryptographically signed badges", "Credly-ধাঁচের স্বাক্ষরিত ব্যাজ"),
      desc: t(
        "Earned strictly by published deterministic rules and signed with Ed25519 so anyone can verify authenticity instantly.",
        "প্রকাশিত নিয়মে অর্জিত এবং Ed25519 দ্বারা স্বাক্ষরিত যাতে যে কেউ তাৎক্ষণিক যাচাই করতে পারেন।"
      ),
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-16">
      {/* Minimal Hero */}
      <section className="text-center space-y-6 max-w-2xl mx-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/pasheachi-logo.png"
          alt="PasheAchi"
          className="h-20 w-auto object-contain mx-auto"
        />

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
          {t("Community trust, ", "কমিউনিটি আস্থা, ")}
          <span className="text-[#006A4E]">{t("made provable.", "এখন প্রমাণযোগ্য।")}</span>
        </h1>

        <p className="text-base text-slate-600 leading-relaxed">
          {t(
            "One permanent URL and QR code for your verified volunteering record, transparent skills, and Credly-style signed badges.",
            "আপনার যাচাইকৃত স্বেচ্ছাসেবা, স্বচ্ছ দক্ষতা এবং স্বাক্ষরিত ব্যাজের জন্য একটি স্থায়ী লিঙ্ক ও QR কোড।"
          )}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {user ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white font-semibold text-sm transition-colors"
            >
              <span>{t("Open My Passport", "আমার পাসপোর্ট খুলুন")}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white font-semibold text-sm transition-colors"
              >
                <span>{t("Create Your Passport", "আপনার পাসপোর্ট তৈরি করুন")}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm border border-slate-200 transition-colors"
              >
                <span>{t("Sign In", "সাইন ইন")}</span>
              </Link>
            </>
          )}
          <Link
            href="/verify"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm border border-slate-200 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#006A4E]" aria-hidden="true" />
            <span>{t("Verify a Credential", "ক্রেডেনশিয়াল যাচাই")}</span>
          </Link>
        </div>

        {/* Credly-style Badge Preview Strip */}
        <div className="pt-6 flex flex-wrap items-center justify-center gap-4">
          <CredlyBadge slug="FIRST_HELPING_HAND" name="First Helping Hand" size="sm" />
          <CredlyBadge slug="COMMUNITY_BUILDER_10" name="Community Builder" size="sm" />
          <CredlyBadge slug="SKILL_MENTOR" name="Skill Mentor" size="sm" />
          <CredlyBadge slug="MICRO_POD_HOST" name="Micro-Pod Host" size="sm" />
          <CredlyBadge slug="COMMUNITY_CHAMPION_50" name="Community Champion" size="sm" />
        </div>
      </section>

      {/* How it works */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            {t("How PasheAchi works", "পাশে আছি যেভাবে কাজ করে")}
          </h2>
          <Link href="/badges" className="text-xs font-semibold text-[#006A4E] hover:underline">
            {t("Explore badges →", "ব্যাজ দেখুন →")}
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {steps.map((s) => (
            <div key={s.num} className="flex items-start gap-4 p-5">
              <span className="w-7 h-7 rounded-full bg-[#E8F4F0] text-[#006A4E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {s.num}
              </span>
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-slate-900">{s.title}</div>
                <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Single QR Banner */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E8F4F0] text-[#006A4E] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900">
              {t("One profile link. One QR code.", "একটি প্রোফাইল লিঙ্ক। একটি QR কোড।")}
            </div>
            <p className="text-xs text-slate-500">
              {t(
                "Add your PasheAchi link or QR to your CV, LinkedIn, or university application.",
                "আপনার সিভি, লিঙ্কডইন বা বিশ্ববিদ্যালয় আবেদনে পাশে আছি লিঙ্ক বা QR যুক্ত করুন।"
              )}
            </p>
          </div>
        </div>
        <Link
          href={user ? "/dashboard" : "/onboarding"}
          className="px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold shrink-0 transition-colors"
        >
          {user ? t("View My QR", "আমার QR দেখুন") : t("Get Started", "শুরু করুন")}
        </Link>
      </section>
    </div>
  );
}

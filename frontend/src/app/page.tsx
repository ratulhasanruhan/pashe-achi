"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, QrCode } from "lucide-react";
import { useApp } from "@/lib/context";

export default function HomePage() {
  const { t, switchPersona } = useApp();

  const steps = [
    {
      num: "1",
      title: t("View public passport", "পাবলিক পাসপোর্ট দেখুন"),
      desc: t(
        "See four separate trust dimensions and clear skill labels — never a hidden score.",
        "চারটি আলাদা আস্থার মাত্রা এবং স্পষ্ট দক্ষতা লেবেল দেখুন।"
      ),
      href: "/v/vol_7f29a8c1",
      cta: t("Open profile", "প্রোফাইল খুলুন"),
      onClick: undefined,
    },
    {
      num: "2",
      title: t("Confirm a task with a code", "কোড দিয়ে কাজ নিশ্চিত করুন"),
      desc: t(
        "Submit a completed task, get a one-time 6-character code, and confirm it as the requester to unlock a badge.",
        "কাজ জমা দিয়ে ওয়ান-টাইম কোড নিন এবং অনুরোধকারী হিসেবে নিশ্চিত করে ব্যাজ অর্জন করুন।"
      ),
      href: "/dashboard?tab=tasks",
      cta: t("Try task flow", "টাস্ক ফ্লো দেখুন"),
      onClick: () => switchPersona("user_ayesha"),
    },
    {
      num: "3",
      title: t("Review skill evidence with AI", "এআই দিয়ে দক্ষতার প্রমাণ যাচাই"),
      desc: t(
        "Upload private evidence and run an AI rubric check that cites evidence IDs and flags gaps for human reviewers.",
        "ব্যক্তিগত প্রমাণ জমা দিন এবং এআই রুব্রিক যাচাই চালান।"
      ),
      href: "/skills/claim_ayesha_flutter",
      cta: t("Review Flutter skill", "ফ্লাটার যাচাই করুন"),
      onClick: () => switchPersona("user_ayesha"),
    },
    {
      num: "4",
      title: t("Verify signed QR credentials", "স্বাক্ষরিত QR ক্রেডেনশিয়াল যাচাই"),
      desc: t(
        "Check any badge's Ed25519 signature, live revocation status, and tamper detection with no login required.",
        "লগইন ছাড়াই যেকোনো ব্যাজের ডিজিটাল স্বাক্ষর ও বর্তমান অবস্থা যাচাই করুন।"
      ),
      href: "/verify",
      cta: t("Open verifier", "ভেরিফায়ার খুলুন"),
      onClick: undefined,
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
            "Record requester-confirmed service, review skills transparently, and share cryptographically signed badges anyone can verify.",
            "অনুরোধকারী-নিশ্চিত স্বেচ্ছাসেবা রেকর্ড করুন, স্বচ্ছভাবে দক্ষতা যাচাই করুন এবং যাচাইযোগ্য ব্যাজ শেয়ার করুন।"
          )}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/dashboard"
            onClick={() => switchPersona("user_ayesha")}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white font-semibold text-sm transition-colors"
          >
            <span>{t("Open Passport", "পাসপোর্ট খুলুন")}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            href="/verify"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm border border-slate-200 transition-colors"
          >
            <QrCode className="w-4 h-4 text-[#006A4E]" aria-hidden="true" />
            <span>{t("Verify a Credential", "ক্রেডেনশিয়াল যাচাই")}</span>
          </Link>
        </div>
      </section>

      {/* Clean 4-Step Flow */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            {t("How it works", "কিভাবে কাজ করে")}
          </h2>
          <span className="text-xs text-slate-500">
            {t("Switch roles anytime in the top bar", "উপরের বার থেকে যেকোনো সময় ভূমিকা বদলান")}
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {steps.map((s) => (
            <Link
              key={s.num}
              href={s.href}
              onClick={s.onClick}
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 hover:bg-slate-50/80 transition-colors first:rounded-t-2xl last:rounded-b-2xl"
            >
              <div className="flex items-start gap-4">
                <span className="w-7 h-7 rounded-full bg-[#E8F4F0] text-[#006A4E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {s.num}
                </span>
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-slate-900 group-hover:text-[#006A4E] transition-colors">
                    {s.title}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#006A4E] shrink-0 pl-11 sm:pl-0">
                <span>{s.cta}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

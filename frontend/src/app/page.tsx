"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/lib/context";

export default function HomePage() {
  const { t, switchPersona } = useApp();

  const demoSteps = [
    {
      step: "01",
      time: "0:00–0:25",
      title: t("Meet Ayesha's Public Passport", "আয়েশার পাবলিক পাসপোর্ট দেখুন"),
      desc: t(
        "Inspect 4 separate trust dimensions and distinct skill assurance labels (Self-declared vs AI-assisted vs Demonstrated vs Partner-verified).",
        "চারটি পৃথক আস্থার মাত্রা এবং আলাদা দক্ষতা নিশ্চয়তা লেবেল দেখুন।"
      ),
      href: "/v/vol_7f29a8c1",
      cta: t("Open Public Passport", "পাবলিক পাসপোর্ট খুলুন"),
      icon: UserCheck,
    },
    {
      step: "02",
      time: "0:25–1:25",
      title: t("Complete & Confirm Task #10", "কাজ #১০ সম্পন্ন ও নিশ্চিত করুন"),
      desc: t(
        "Submit Task #10 as Ayesha to get a one-time 6-char code, then switch to Tanvir (Requester) to confirm it once.",
        "আয়েশা হিসেবে কাজ #১০ জমা দিন এবং তানভীর (অনুরোধকারী) হিসেবে ওয়ান-টাইম কোড দিয়ে নিশ্চিত করুন।"
      ),
      href: "/dashboard",
      cta: t("Go to Task Flow", "টাস্ক ফ্লোতে যান"),
      icon: KeyRound,
    },
    {
      step: "03",
      time: "1:25–1:55",
      title: t("Unlock Community Builder Deterministically", "নিয়মভিত্তিক কমিউনিটি নির্মাতা ব্যাজ অর্জন"),
      desc: t(
        "Confirming Task #10 hits 10/10 confirmed tasks and deterministically awards COMMUNITY_BUILDER_10 + signs an Ed25519 credential.",
        "১০ম কাজ নিশ্চিত হলেই নিয়মভিত্তিক ব্যাজ ইঞ্জিন স্বয়ংক্রিয়ভাবে স্বাক্ষরিত ক্রেডেনশিয়াল ইস্যু করে।"
      ),
      href: "/badges",
      cta: t("Explore Badge Rules", "ব্যাজ নিয়ম দেখুন"),
      icon: Award,
    },
    {
      step: "04",
      time: "1:55–2:25",
      title: t("Run AI-Assisted Flutter Rubric Review", "এআই-সহায়তায় ফ্লাটার রুব্রিক পর্যালোচনা"),
      desc: t(
        "Analyze Ayesha's private Flutter evidence pack — cites real evidence IDs, flags missing Firebase evidence, and routes to human review.",
        "আয়েশার ফ্লাটার প্রমাণ বিশ্লেষণ করুন — প্রমাণ আইডি উল্লেখ করে এবং অনুপস্থিত প্রমাণ সতর্কতা দেখায়।"
      ),
      href: "/skills/claim_ayesha_flutter",
      cta: t("Inspect Flutter Evidence", "ফ্লাটার প্রমাণ দেখুন"),
      icon: Bot,
    },
    {
      step: "05",
      time: "2:25–3:00",
      title: t("Verify Signed QR & Test Tampering", "স্বাক্ষরিত QR যাচাই ও টেম্পারিং পরীক্ষা"),
      desc: t(
        "Open the public verifier, inspect the Ed25519 signature, simulate a 1-byte tamper, or revoke a credential from Admin.",
        "পাবলিক ভেরিফায়ার খুলুন, Ed25519 স্বাক্ষর দেখুন এবং টেম্পারিং বা বাতিল অবস্থা পরীক্ষা করুন।"
      ),
      href: "/verify",
      cta: t("Open Public Verifier", "পাবলিক ভেরিফায়ার খুলুন"),
      icon: QrCode,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Hero */}
      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 sm:p-10 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#E6F3EF] rounded-full blur-3xl opacity-60 -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E6F3EF] text-[#00523C] text-xs font-bold border border-[#006A4E]/20">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t(
                  "Verified Micro-Volunteering & Community Response Network",
                  "যাচাইকৃত মাইক্রো-ভলান্টিয়ারিং ও কমিউনিটি নেটওয়ার্ক"
                )}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0F1F18] leading-tight">
              {t("Make community trust ", "কমিউনিটি আস্থাকে করুন ")}
              <span className="text-[#006A4E]">{t("inspectable", "যাচাইযোগ্য")}</span>
              {t(" and ", " এবং ")}
              <span className="text-[#E31E24]">{t("portable.", "বহনযোগ্য।")}</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              {t(
                "PasheAchi does not just count volunteers. It makes community service provable, skills transparent, and recognition portable with Ed25519-signed Open Badges 3.0 / W3C VC 2.0 credentials — while keeping AI inside accountable boundaries.",
                "পাশে আছি শুধু স্বেচ্ছাসেবক গণনা করে না। এটি স্বেচ্ছাসেবাকে প্রমাণযোগ্য, দক্ষতাকে স্বচ্ছ এবং স্বীকৃতিকে বহনযোগ্য করে তোলে — এবং এআই-কে জবাবদিহিতার মধ্যে রাখে।"
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/dashboard"
                onClick={() => switchPersona("user_ayesha")}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white font-semibold text-sm shadow-xs transition-colors"
              >
                <span>{t("Open Volunteer Dashboard", "ভলান্টিয়ার ড্যাশবোর্ড খুলুন")}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/v/vol_7f29a8c1"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-[#F7FAF8] text-[#0F1F18] font-semibold text-sm border border-[#CBE0D6] transition-colors"
              >
                <span>{t("View Ayesha's Public Passport", "আয়েশার পাবলিক পাসপোর্ট")}</span>
                <ExternalLink className="w-4 h-4 text-[#006A4E]" aria-hidden="true" />
              </Link>
              <Link
                href="/verify"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#FDEAEA] hover:bg-[#fbd7d7] text-[#B9151B] font-semibold text-sm transition-colors"
              >
                <QrCode className="w-4 h-4" aria-hidden="true" />
                <span>{t("Verify a Credential", "ক্রেডেনশিয়াল যাচাই")}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center justify-center bg-[#F7FAF8] rounded-2xl border border-[#DCE8E2] p-6 text-center space-y-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/pasheachi-logo.png"
              alt="PasheAchi Community Logo"
              className="h-28 w-auto object-contain"
            />
            <div className="grid grid-cols-2 gap-2.5 w-full text-left">
              {[
                { label: t("Signing Standard", "স্বাক্ষর মানদণ্ড"), val: "Ed25519 · OB 3.0 / VC 2.0" },
                { label: t("Badge Engine", "ব্যাজ ইঞ্জিন"), val: t("Deterministic & Versioned", "নিয়মভিত্তিক ও সংস্করণযুক্ত") },
                { label: t("AI Boundary", "এআই সীমারেখা"), val: t("Assistant Only · Human Review", "শুধু সহায়ক · মানব পর্যালোচনা") },
                { label: t("Privacy", "গোপনীয়তা"), val: t("Private Evidence · Opt-in Public", "ব্যক্তিগত প্রমাণ · অপ্ট-ইন পাবলিক") },
              ].map((item, i) => (
                <div key={i} className="bg-white rounded-xl border border-[#E2ECE7] p-3">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{item.label}</div>
                  <div className="text-xs font-bold text-[#0F1F18] mt-0.5">{item.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Guided 3-Minute Judging Demo Loop */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#006A4E] mb-1">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t("End-to-End Trust Loop", "সম্পূর্ণ আস্থার চক্র")}</span>
            </div>
            <h2 className="text-2xl font-extrabold text-[#0F1F18]">
              {t("Interactive 3-Minute Demo Flow", "ইন্টারেক্টিভ ৩-মিনিটের ডেমো ফ্লো")}
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            {t(
              "Use the role switcher in the top navbar anytime to switch between Volunteer, Requester, Reviewer, Partner, and Admin.",
              "উপরের ন্যাভবারের রোল সুইচার ব্যবহার করে যেকোনো সময় ভূমিকা পরিবর্তন করুন।"
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {demoSteps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.step}
                className="bg-white rounded-xl border border-[#DCE8E2] p-4 flex flex-col justify-between gap-4 hover:border-[#006A4E]/50 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#E6F3EF] text-[#006A4E]">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-slate-500">{s.time}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0F1F18] leading-snug">{s.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
                <Link
                  href={s.href}
                  className="inline-flex items-center justify-between text-xs font-bold text-[#006A4E] hover:text-[#00523C] pt-2 border-t border-[#EDF3F0]"
                >
                  <span>{s.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Architectural Guarantees */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: t("Requester Confirmation = Ground Truth", "অনুরোধকারীর নিশ্চিতকরণই মূল সত্য"),
            body: t(
              "A volunteer task only counts after the original requester enters a single-use, expiring 6-character code stored strictly as a salted hash.",
              "মূল অনুরোধকারী একবার ব্যবহারযোগ্য কোড দিয়ে নিশ্চিত না করা পর্যন্ত কোনো কাজ গণনা করা হয় না।"
            ),
          },
          {
            title: t("AI Assists, Rules Decide", "এআই সহায়তা করে, নিয়ম সিদ্ধান্ত নেয়"),
            body: t(
              "AI redacts PII, defends against prompt injection, and returns evidence-grounded rubric JSON — but deterministic versioned rules issue badges.",
              "এআই ব্যক্তিগত তথ্য গোপন রেখে রুব্রিক বিশ্লেষণ করে, কিন্তু সংস্করণযুক্ত নিয়মভিত্তিক ইঞ্জিন ব্যাজ প্রদান করে।"
            ),
          },
          {
            title: t("Fail-Closed Cryptographic Verification", "ক্রিপ্টোগ্রাফিক যাচাইকরণ"),
            body: t(
              "Every earned badge is signed with a server-side Ed25519 key published via JWKS. Any altered payload or revoked status fails verification immediately.",
              "প্রতিটি ব্যাজ Ed25519 কী দিয়ে স্বাক্ষরিত। কোনো পরিবর্তন বা বাতিল অবস্থা তাৎক্ষণিকভাবে ধরা পড়ে।"
            ),
          },
        ].map((card, i) => (
          <div key={i} className="bg-white rounded-xl border border-[#DCE8E2] p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#006A4E] font-bold text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{card.title}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{card.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

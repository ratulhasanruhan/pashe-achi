"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Code2,
  FileText,
  HandHeart,
  HeartPulse,
  Laptop,
  MapPin,
  QrCode,
  ShieldCheck,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredlyBadge } from "@/components/CredlyBadge";

export default function HomePage() {
  const { t, user } = useApp();
  const [openRequests, setOpenRequests] = useState<any[]>([]);

  useEffect(() => {
    apiFetch<{ requests: any[] }>("/api/v1/requests/open", { auth: false })
      .then((res) => setOpenRequests((res.requests || []).slice(0, 4)))
      .catch(() => {});
  }, []);

  const helpCategories = [
    {
      icon: FileText,
      category: "Career & CV",
      title: t("CV & Job Application Review", "সিভি ও চাকরির আবেদন পর্যালোচনা"),
      desc: t(
        "Get actionable feedback on your CV, scholarship essay, or interview prep.",
        "সিভি, স্কলারশিপ আবেদন বা ইন্টারভিউ প্রস্তুতিতে বাস্তব পরামর্শ পান।"
      ),
    },
    {
      icon: Laptop,
      category: "Digital Skills",
      title: t("Digital Literacy & Online Safety", "ডিজিটাল সাক্ষরতা ও অনলাইন নিরাপত্তা"),
      desc: t(
        "Help with everyday apps, online forms, spreadsheets, and staying safe from scams.",
        "অনলাইন ফর্ম, স্প্রেডশিট, ইমেইল এবং অনলাইন প্রতারণা থেকে সুরক্ষা।"
      ),
    },
    {
      icon: Code2,
      category: "Digital Skills",
      title: t("Coding & Tech Mentoring", "কোডিং ও টেক মেন্টরিং"),
      desc: t(
        "Beginner Python, Flutter, web debugging, and practical project guidance.",
        "পাইথন, ফ্লাটার, ওয়েব ডিবাগিং এবং প্রজেক্টে ব্যবহারিক সহায়তা।"
      ),
    },
    {
      icon: BookOpen,
      category: "Education",
      title: t("Study & Exam Support", "পড়াশোনা ও পরীক্ষা সহায়তা"),
      desc: t(
        "Short peer-to-peer tutoring sessions, notes review, and study plans.",
        "সংক্ষিপ্ত পিয়ার টিউটরিং, নোট পর্যালোচনা ও পড়াশোনার পরিকল্পনা।"
      ),
    },
    {
      icon: HeartPulse,
      category: "Health & Safety",
      title: t("Health & First-Aid Awareness", "স্বাস্থ্য ও প্রাথমিক চিকিৎসা সচেতনতা"),
      desc: t(
        "Community wellness guidance and authorized first-aid awareness sessions.",
        "কমিউনিটি স্বাস্থ্য সচেতনতা এবং অনুমোদিত প্রাথমিক চিকিৎসা তথ্য।"
      ),
    },
    {
      icon: Users,
      category: "Community Support",
      title: t("Local Community Support", "স্থানীয় কমিউনিটি সহায়তা"),
      desc: t(
        "Peer learning micro-pods, local event coordination, and neighborhood help.",
        "পিয়ার লার্নিং সেশন এবং স্থানীয় কমিউনিটি সহায়তা।"
      ),
    },
  ];

  const flowSteps = [
    {
      num: "1",
      title: t("One Account for Everything", "একটি অ্যাকাউন্টেই সবকিছু"),
      desc: t(
        "Sign up once. Every member can both request help when needed and volunteer to help others — no separate account types.",
        "একবার সাইন আপ করুন। প্রতিটি সদস্য প্রয়োজনে সহায়তা চাইতে এবং অন্যদের সাহায্য করতে পারবেন।"
      ),
    },
    {
      num: "2",
      title: t("Post a Request or Claim One", "অনুরোধ পোস্ট করুন বা সাহায্য করুন"),
      desc: t(
        "Post what you need on the Community Help Board, or pick an open request and help someone in ~30 minutes.",
        "কমিউনিটি বোর্ডে আপনার প্রয়োজন লিখুন, অথবা খোলা অনুরোধে মাত্র ৩০ মিনিটে কাউকে সাহায্য করুন।"
      ),
    },
    {
      num: "3",
      title: t("6-Character Handshake Confirmation", "৬-অক্ষরের কোডে নিশ্চিতকরণ"),
      desc: t(
        "When the session ends, the helper generates a one-time 6-character code and the requester enters it to confirm real help happened.",
        "কাজ শেষে সহায়ক একটি ওয়ান-টাইম ৬-অক্ষরের কোড দেন এবং অনুরোধকারী সেটি নিশ্চিত করেন।"
      ),
    },
    {
      num: "4",
      title: t("Credly-Style Badges on One URL & QR", "একটি লিঙ্ক ও QR-এ Credly ব্যাজ"),
      desc: t(
        "Confirmed service automatically unlocks cryptographically signed Credly-style badges on your single permanent Passport URL & QR.",
        "নিশ্চিত স্বেচ্ছাসেবা আপনার একটি স্থায়ী পাসপোর্ট লিঙ্ক ও QR-এ স্বাক্ষরিত ব্যাজ যুক্ত করে।"
      ),
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
      {/* Hero */}
      <section className="text-center space-y-6 max-w-2xl mx-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/pasheachi-logo.png"
          alt="PasheAchi"
          className="h-18 w-auto object-contain mx-auto"
        />

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
          {t("Ask for help. Help others. ", "সহায়তা চান। অন্যকে সাহায্য করুন। ")}
          <span className="text-[#006A4E]">{t("Prove your impact.", "অবদান প্রমাণ করুন।")}</span>
        </h1>

        <p className="text-base text-slate-600 leading-relaxed">
          {t(
            "PasheAchi is a community micro-volunteering platform. One account lets you request help, volunteer for neighbors, and carry one permanent Passport URL & QR with Credly-style verified badges.",
            "পাশে আছি একটি কমিউনিটি স্বেচ্ছাসেবা প্ল্যাটফর্ম। একটি অ্যাকাউন্টেই সহায়তা চান, অন্যকে সাহায্য করুন এবং একটি স্থায়ী পাসপোর্ট লিঙ্ক ও QR-এ যাচাইকৃত ব্যাজ সংরক্ষণ করুন।"
          )}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/requests?new=1"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white font-semibold text-sm transition-colors"
          >
            <HandHeart className="w-4 h-4" aria-hidden="true" />
            <span>{t("Request Help", "সহায়তা চান")}</span>
          </Link>
          <Link
            href="/requests"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-900 font-semibold text-sm border border-slate-200 transition-colors"
          >
            <span>{t("Volunteer Now", "স্বেচ্ছাসেবা করুন")}</span>
            <ArrowRight className="w-4 h-4 text-[#006A4E]" aria-hidden="true" />
          </Link>
          {!user && (
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-800 font-semibold text-sm transition-colors"
            >
              <span>{t("Join Free", "বিনামূল্যে যুক্ত হোন")}</span>
            </Link>
          )}
        </div>
      </section>

      {/* What Help You Can Get or Give */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {t("What help you can get — or offer", "যেসব সহায়তা পেতে বা দিতে পারবেন")}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t("Pick any category to request help or volunteer right away.", "যেকোনো বিভাগ বেছে নিয়ে এখনই সহায়তা চান বা সাহায্য করুন।")}
            </p>
          </div>
          <Link href="/requests" className="text-xs font-semibold text-[#006A4E] hover:underline shrink-0">
            {t("Open Help Board →", "সহায়তা বোর্ড →")}
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {helpCategories.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={`/requests?category=${encodeURIComponent(item.category)}`}
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-[#006A4E]/40 p-5 space-y-2.5 transition-all"
              >
                <div className="w-9 h-9 rounded-xl bg-[#E8F4F0] text-[#006A4E] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#006A4E]">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Clear 4-Step User Flow */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          {t("How the system works", "সিস্টেমটি যেভাবে কাজ করে")}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {flowSteps.map((s) => (
            <div
              key={s.num}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2.5"
            >
              <span className="w-7 h-7 rounded-full bg-[#006A4E] text-white text-xs font-bold flex items-center justify-center">
                {s.num}
              </span>
              <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Live Open Community Requests */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {t("Open Help Requests", "খোলা সহায়তার অনুরোধ")}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t("Real requests posted by community members right now.", "কমিউনিটি সদস্যদের সাম্প্রতিক অনুরোধসমূহ।")}
            </p>
          </div>
          <Link href="/requests?new=1" className="text-xs font-semibold text-[#006A4E] hover:underline shrink-0">
            + {t("Post a Request", "অনুরোধ পোস্ট করুন")}
          </Link>
        </div>

        {openRequests.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              {t(
                "No open requests at the moment. Need help with a CV, coding, or digital tools? Post one now!",
                "এই মুহূর্তে কোনো খোলা অনুরোধ নেই। সিভি, কোডিং বা ডিজিটাল সহায়তার প্রয়োজন হলে এখনই পোস্ট করুন!"
              )}
            </p>
            <Link
              href="/requests?new=1"
              className="px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold shrink-0"
            >
              {t("Request Help", "সহায়তা চান")}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {openRequests.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E8F4F0] text-[#006A4E]">
                    {r.category}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{r.description}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <MapPin className="w-3 h-3" />
                    {r.broad_region}
                  </span>
                  <Link
                    href="/requests"
                    className="font-semibold text-[#006A4E] hover:underline"
                  >
                    {t("Volunteer to Help →", "সহায়তা করুন →")}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Credly-Style Badges + One Permanent URL & QR Footer Banner */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-md text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E]">
            <QrCode className="w-4 h-4" />
            <span>{t("One Permanent URL & QR Code", "একটি স্থায়ী লিঙ্ক ও QR কোড")}</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {t("Earn Credly-style signed badges as you help", "সাহায্য করে Credly-ধাঁচের স্বাক্ষরিত ব্যাজ অর্জন করুন")}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {t(
              "Every confirmed help session builds your public Passport with Ed25519 cryptographically verifiable badges — shareable with one link or QR code.",
              "প্রতিটি নিশ্চিত সহায়তা আপনার পাসপোর্টে যাচাইযোগ্য ব্যাজ যুক্ত করে — যা একটি লিঙ্ক বা QR কোডেই শেয়ার করা যায়।"
            )}
          </p>
          <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-2">
            <Link
              href="/badges"
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-800 text-xs font-semibold"
            >
              {t("View All Badges", "সব ব্যাজ দেখুন")}
            </Link>
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#006A4E]" />
              <span>{t("Verify a Passport", "পাসপোর্ট যাচাই")}</span>
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 flex-wrap">
          <CredlyBadge slug="FIRST_HELPING_HAND" name="First Helping Hand" size="sm" />
          <CredlyBadge slug="COMMUNITY_BUILDER_10" name="Community Builder" size="sm" />
          <CredlyBadge slug="SKILL_MENTOR" name="Skill Mentor" size="sm" />
          <CredlyBadge slug="COMMUNITY_CHAMPION_50" name="Community Champion" size="sm" />
        </div>
      </section>
    </div>
  );
}

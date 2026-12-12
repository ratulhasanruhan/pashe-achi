"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  HandHeart,
  HeartHandshake,
  HeartPulse,
  Languages,
  Laptop,
  Leaf,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredlyBadge } from "@/components/CredlyBadge";

export default function HomePage() {
  const { t, user } = useApp();
  const [openRequests, setOpenRequests] = useState<any[]>([]);
  const [communities, setCommunities] = useState<any[]>([]);

  useEffect(() => {
    apiFetch<{ requests: any[] }>("/api/v1/requests/open", { auth: false })
      .then((res) => setOpenRequests((res.requests || []).slice(0, 6)))
      .catch(() => {});
    apiFetch<{ communities: any[] }>("/api/v1/communities", { auth: false })
      .then((res) => setCommunities((res.communities || []).slice(0, 4)))
      .catch(() => {});
  }, []);

  const helpFields = [
    {
      icon: BookOpen,
      category: "Education & Tutoring",
      title: t("Education & Tutoring", "শিক্ষা ও টিউটরিং"),
      desc: t("School/university tutoring, exam prep, notes review, and study plans.", "পরীক্ষার প্রস্তুতি, টিউটরিং, নোট ও পড়াশোনা সহায়তা।"),
    },
    {
      icon: HeartPulse,
      category: "Health & Emergency Relief",
      title: t("Health & Emergency Relief", "স্বাস্থ্য ও জরুরি ত্রাণ"),
      desc: t("Blood drives, flood relief checklists, clinic info, and first-aid awareness.", "রক্তদান, বন্যা ত্রাণ সমন্বয় ও প্রাথমিক স্বাস্থ্য সচেতনতা।"),
    },
    {
      icon: Leaf,
      category: "Environment & Sustainability",
      title: t("Environment & Climate", "পরিবেশ ও জলবায়ু"),
      desc: t("Tree planting, canal/park cleanups, recycling, and green drives.", "গাছ লাগানো, পরিচ্ছন্নতা অভিযান ও পরিবেশ সচেতনতা।"),
    },
    {
      icon: HeartHandshake,
      category: "Elder & Family Care",
      title: t("Elder & Family Support", "বয়স্ক ও পরিবার সহায়তা"),
      desc: t("Senior tech help, accessibility checks, reading, and neighborhood care.", "বয়স্কদের সহায়তা, সহজ প্রযুক্তি ব্যবহার ও পারিবারিক সাহায্য।"),
    },
    {
      icon: Languages,
      category: "Arts, Culture & Translation",
      title: t("Translation, Arts & Media", "অনুবাদ, শিল্প ও মিডিয়া"),
      desc: t("Bangla–English translation, posters, subtitles, and community storytelling.", "বাংলা–ইংরেজি অনুবাদ, ডিজাইন, সাবটাইটেল ও লেখালেখি।"),
    },
    {
      icon: Briefcase,
      category: "Career & Mentorship",
      title: t("Career & Mentorship", "ক্যারিয়ার ও মেন্টরিং"),
      desc: t("CV feedback, mock interviews, scholarship guidance, and micro-business tips.", "সিভি পর্যালোচনা, ইন্টারভিউ ও ক্ষুদ্র ব্যবসা পরামর্শ।"),
    },
    {
      icon: Laptop,
      category: "Technology & Digital",
      title: t("Tech & Digital Help", "প্রযুক্তি ও ডিজিটাল সহায়তা"),
      desc: t("Everyday digital tools, spreadsheets, online safety, and coding support.", "অনলাইন ফর্ম, স্প্রেডশিট, নিরাপত্তা ও কোডিং সহায়তা।"),
    },
    {
      icon: Users,
      category: "Civic & Community Action",
      title: t("Civic & Any Local Need", "কমিউনিটি ও যেকোনো প্রয়োজন"),
      desc: t("Winter clothes drives, event organizing, or any custom community help.", "শীতবস্ত্র সংগ্রহ, ইভেন্ট আয়োজন বা যেকোনো সামাজিক উদ্যোগ।"),
    },
  ];

  const flowSteps = [
    {
      num: "1",
      title: t("One Unified Account", "একটি সমন্বিত অ্যাকাউন্ট"),
      desc: t("Every member can both ask for help and volunteer to help others across any field.", "একই অ্যাকাউন্টে যেকোনো ক্ষেত্রে সহায়তা চাইতে এবং অন্যকে সাহায্য করতে পারবেন।"),
    },
    {
      num: "2",
      title: t("AI-Assisted Help Board", "AI-সহায়তাপ্রাপ্ত বোর্ড"),
      desc: t("Post any need (AI clarifies & checks privacy) or claim an open request to help.", "যেকোনো প্রয়োজন পোস্ট করুন অথবা খোলা অনুরোধে সাহায্য করুন।"),
    },
    {
      num: "3",
      title: t("6-Char Confirmation Code", "৬-অক্ষরের নিশ্চিতকরণ কোড"),
      desc: t("Helper generates a one-time code; requester enters it to confirm real help happened.", "কাজ শেষে সহায়ক কোড দেন এবং অনুরোধকারী সেটি নিশ্চিত করেন।"),
    },
    {
      num: "4",
      title: t("Credly Badges + LinkedIn", "Credly ব্যাজ ও LinkedIn"),
      desc: t("Earn 14 signed badges on your single permanent URL & QR, and add to LinkedIn in 1 click.", "একটি স্থায়ী লিঙ্ক ও QR-এ ১৪টি স্বাক্ষরিত ব্যাজ অর্জন ও ১-ক্লিকে LinkedIn-এ শেয়ার করুন।"),
    },
  ];

  const showcasePassports = [
    { slug: "vol_7f29a8c1", name: "Ayesha Rahman", region: "Dhaka Division", focus: "Education, Career & Relief" },
    { slug: "vol_3a91c4e2", name: "Mehedi Hasan", region: "Chattogram Division", focus: "Environment, Civic & Elder Care" },
    { slug: "vol_8d42b1f9", name: "Farhana Akter", region: "Sylhet Division", focus: "Health Awareness & Translation" },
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
          {t("Any field. Any neighbor. ", "যেকোনো ক্ষেত্র। যেকোনো প্রয়োজন। ")}
          <span className="text-[#006A4E]">{t("Verified community impact.", "যাচাইকৃত সামাজিক অবদান।")}</span>
        </h1>

        <p className="text-base text-slate-600 leading-relaxed">
          {t(
            "Ask for help or volunteer across education, health, environment, elder care, translation, career, and local community needs. Earn Credly-style signed badges on one permanent Passport URL & QR — shareable to LinkedIn in one click.",
            "শিক্ষা, স্বাস্থ্য, পরিবেশ, বয়স্ক সহায়তা, অনুবাদ, ক্যারিয়ার বা যেকোনো সামাজিক প্রয়োজনে সাহায্য চান বা স্বেচ্ছাসেবা করুন। একটি স্থায়ী লিঙ্ক ও QR-এ স্বাক্ষরিত ব্যাজ অর্জন করুন এবং ১-ক্লিকে LinkedIn-এ শেয়ার করুন।"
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

      {/* Open to Every Field */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {t("Help across every field of life", "জীবনের প্রতিটি ক্ষেত্রে সহায়তা")}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t("Not limited to any single sector — choose a field or post any custom community need.", "কোনো নির্দিষ্ট ক্ষেত্রের মধ্যে সীমাবদ্ধ নয় — যেকোনো বিষয়ে সহায়তা চান বা সাহায্য করুন।")}
            </p>
          </div>
          <Link href="/requests" className="text-xs font-semibold text-[#006A4E] hover:underline shrink-0">
            {t("Open Help Board →", "সহায়তা বোর্ড →")}
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {helpFields.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.category}
                href={`/requests?category=${encodeURIComponent(item.category)}`}
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-[#006A4E]/40 p-4 space-y-2 transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-[#E8F4F0] text-[#006A4E] flex items-center justify-center">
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

      {/* 4-Step User Flow */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            {t("How PasheAchi works", "পাশে আছি যেভাবে কাজ করে")}
          </h2>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E8F4F0] text-[#006A4E] text-[11px] font-semibold">
            <Sparkles className="w-3 h-3" />
            AI-Assisted
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {flowSteps.map((s) => (
            <div key={s.num} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2.5">
              <span className="w-7 h-7 rounded-full bg-[#006A4E] text-white text-xs font-bold flex items-center justify-center">
                {s.num}
              </span>
              <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Communities Open for Volunteers (e.g. Alor School for street children) */}
      {communities.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {t("Communities Open for Volunteers", "ভলান্টিয়ারদের জন্য উন্মুক্ত কমিউনিটি")}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  "Teach street children at Alor School, join a green drive, or open your own community hub.",
                  "আলোর স্কুলে পথশিশুদের পড়ান, পরিবেশ অভিযানে যুক্ত হোন, অথবা নিজের কমিউনিটি খুলুন।"
                )}
              </p>
            </div>
            <Link href="/communities?new=1" className="text-xs font-semibold text-[#006A4E] hover:underline shrink-0">
              + {t("Open a Community", "কমিউনিটি খুলুন")}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {communities.map((c) => (
              <Link
                key={c.id}
                href="/communities"
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-[#006A4E]/40 p-5 flex flex-col justify-between gap-3 transition-all"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E8F4F0] text-[#006A4E]">
                      {c.category}
                    </span>
                    <span className="text-[11px] text-slate-400">{c.broad_region}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-[#006A4E]">
                    {c.name}
                  </h3>
                  <p className="text-xs font-medium text-[#006A4E]">{c.volunteer_role}</p>
                  <p className="text-xs text-slate-500 line-clamp-2">{c.description}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-400">{c.schedule}</span>
                  <span className="font-semibold text-[#006A4E]">
                    {t("Volunteer Here →", "যুক্ত হোন →")}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Live Open Community Help Requests */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {t("Live Open Help Requests", "চলমান সহায়তার অনুরোধ")}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t("Pick any request to volunteer and start earning verified badges.", "যেকোনো অনুরোধ বেছে নিয়ে স্বেচ্ছাসেবা শুরু করুন।")}
            </p>
          </div>
          <Link href="/requests?new=1" className="text-xs font-semibold text-[#006A4E] hover:underline shrink-0">
            + {t("Post a Request", "অনুরোধ পোস্ট করুন")}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                <Link href="/requests" className="font-semibold text-[#006A4E] hover:underline">
                  {t("Help →", "সহায়তা →")}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Live Verified Community Passports (Demo Showcase) */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          {t("Verified Community Passports", "যাচাইকৃত কমিউনিটি পাসপোর্ট")}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {showcasePassports.map((p) => (
            <Link
              key={p.slug}
              href={`/v/${p.slug}`}
              className="group bg-white rounded-2xl border border-slate-200/80 hover:border-[#006A4E]/40 p-5 flex flex-col justify-between gap-3 transition-all"
            >
              <div className="space-y-1">
                <div className="text-sm font-bold text-slate-900 group-hover:text-[#006A4E]">{p.name}</div>
                <div className="text-xs text-[#006A4E] font-medium">{p.focus}</div>
                <div className="text-[11px] text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {p.region}
                </div>
              </div>
              <span className="text-xs font-semibold text-[#006A4E] inline-flex items-center gap-1">
                <span>{t("View Passport & QR", "পাসপোর্ট ও QR দেখুন")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 14 Credly-Style Badges + LinkedIn Banner */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-md text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E]">
            <QrCode className="w-4 h-4" />
            <span>{t("14 Credly-Style Badges · One URL & QR · LinkedIn Ready", "১৪টি Credly ব্যাজ · একটি লিঙ্ক ও QR · LinkedIn রেডি")}</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {t("Share verified impact directly to LinkedIn", "যাচাইকৃত অবদান সরাসরি LinkedIn-এ শেয়ার করুন")}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {t(
              "Add your PasheAchi Passport or individual Credly-style badges to LinkedIn Licenses & Certifications in one click.",
              "এক ক্লিকে আপনার পাশে আছি পাসপোর্ট বা অর্জিত ব্যাজ LinkedIn-এ যুক্ত করুন।"
            )}
          </p>
          <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-2">
            <Link
              href="/badges"
              className="px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold"
            >
              {t("Explore All 14 Badges", "সব ১৪টি ব্যাজ দেখুন")}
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

        <div className="flex items-center justify-center gap-2.5 flex-wrap max-w-sm">
          <CredlyBadge slug="FIRST_HELPING_HAND" name="First Helping Hand" size="sm" />
          <CredlyBadge slug="CROSS_FIELD_ALLY" name="Cross-Field Ally" size="sm" />
          <CredlyBadge slug="COMMUNITY_BRIDGE" name="Community Bridge" size="sm" />
          <CredlyBadge slug="COMMUNITY_BUILDER_10" name="Community Builder" size="sm" />
          <CredlyBadge slug="VERIFIED_SPECIALIST" name="Verified Specialist" size="sm" />
          <CredlyBadge slug="TRUST_STEWARD" name="Trust Steward" size="sm" />
        </div>
      </section>
    </div>
  );
}

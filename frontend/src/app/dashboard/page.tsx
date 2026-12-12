"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Plus,
  QrCode,
  Settings2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { LinkedInIcon } from "@/components/LinkedInIcon";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { buildLinkedInAddCertUrl, buildLinkedInShareUrl } from "@/lib/linkedin";
import { CredentialStatusBadge, SkillStatusBadge } from "@/components/StatusBadge";
import { TrustDimensionsGrid } from "@/components/TrustDimensionsGrid";
import { CredlyBadge } from "@/components/CredlyBadge";

type TabKey = "overview" | "tasks" | "skills" | "badges";

function DashboardContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabKey) || "overview";
  const { user, lang, t, loadingAuth } = useApp();

  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [passport, setPassport] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showPrivacy, setShowPrivacy] = useState(false);

  // Task flow state
  const [completionNotes, setCompletionNotes] = useState<Record<string, string>>({});
  const [generatedCodes, setGeneratedCodes] = useState<Record<string, { code: string; expires_at: string }>>({});
  const [confirmInputs, setConfirmInputs] = useState<Record<string, string>>({});
  const [newlyAwarded, setNewlyAwarded] = useState<any[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // New skill claim state
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [newSkillSlug, setNewSkillSlug] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState("intermediate");
  const [newSkillDesc, setNewSkillDesc] = useState("");

  // AI LinkedIn/CV Impact Summary state
  const [aiSummary, setAiSummary] = useState<{ linkedin_headline: string; impact_summary: string; provider: string } | null>(null);
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);

  const handleGenerateAiSummary = async () => {
    setAiSummaryLoading(true);
    try {
      const res = await apiFetch<{ linkedin_headline: string; impact_summary: string; provider: string }>(
        "/api/v1/ai/passport-summary",
        { method: "POST" }
      );
      setAiSummary(res);
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setAiSummaryLoading(false);
    }
  };

  useEffect(() => {
    const tabParam = searchParams.get("tab") as TabKey | null;
    if (tabParam && ["overview", "tasks", "skills", "badges"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [tasksRes, catRes] = await Promise.all([
        apiFetch<{ tasks: any[] }>("/api/v1/tasks"),
        apiFetch<{ skills: any[] }>("/api/v1/skills/catalog", { auth: false }),
      ]);
      setTasks(tasksRes.tasks || []);
      setCatalog(catRes.skills || []);

      if (user.role === "volunteer") {
        const p = await apiFetch("/api/v1/me/passport");
        setPassport(p);
      } else {
        setPassport(null);
      }
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateVisibility = async (patch: Record<string, any>) => {
    try {
      const updated = await apiFetch("/api/v1/me/passport", {
        method: "PATCH",
        body: JSON.stringify({ ...patch, explicit_publish_consent: true }),
      });
      setPassport(updated);
      setBanner({ type: "success", text: t("Privacy updated.", "গোপনীয়তা আপডেট হয়েছে।") });
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const toggleBadgeVisibility = async (vbId: string, current: string) => {
    const next = current === "public" ? "private" : "public";
    await apiFetch(`/api/v1/me/badges/${vbId}`, {
      method: "PATCH",
      body: JSON.stringify({ visibility: next }),
    });
    await loadData();
  };

  const handleCompleteTask = async (taskId: string) => {
    setBanner(null);
    try {
      const res = await apiFetch(`/api/v1/tasks/${taskId}/complete`, {
        method: "POST",
        body: JSON.stringify({
          completion_note:
            completionNotes[taskId] || "Completed help session and shared written checklist.",
          estimated_minutes: 30,
        }),
      });
      setGeneratedCodes((prev) => ({
        ...prev,
        [res.completion_id]: { code: res.one_time_confirmation_code, expires_at: res.expires_at },
      }));
      setBanner({
        type: "success",
        text: t(
          `One-time confirmation code generated: ${res.one_time_confirmation_code}. Share this code with the requester to confirm completion.`,
          `ওয়ান-টাইম কোড তৈরি হয়েছে: ${res.one_time_confirmation_code}। কাজ নিশ্চিত করতে অনুরোধকারীকে এই কোড দিন।`
        ),
      });
      await loadData();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handleConfirmTask = async (completionId: string, codeValue: string) => {
    setBanner(null);
    const code = codeValue.trim();
    if (!code) {
      setBanner({ type: "error", text: t("Enter the 6-character code.", "৬-অক্ষরের কোড দিন।") });
      return;
    }
    try {
      const res = await apiFetch(`/api/v1/completions/${completionId}/confirm`, {
        method: "POST",
        body: JSON.stringify({
          code,
          feedback_note: "Confirmed via one-time requester handshake.",
        }),
      });
      setNewlyAwarded(res.newly_awarded_badges || []);
      setBanner({
        type: "success",
        text:
          res.newly_awarded_badges?.length > 0
            ? t(
                `Confirmed! Unlocked: ${res.newly_awarded_badges.map((b: any) => b.badge_name).join(", ")}`,
                `নিশ্চিত হয়েছে! নতুন ব্যাজ: ${res.newly_awarded_badges.map((b: any) => b.badge_name).join(", ")}`
              )
            : t("Task confirmed.", "কাজ নিশ্চিত হয়েছে।"),
      });
      await loadData();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillSlug) return;
    try {
      await apiFetch("/api/v1/me/skills", {
        method: "POST",
        body: JSON.stringify({
          skill_slug: newSkillSlug,
          self_assessed_level: newSkillLevel,
          description: newSkillDesc,
          visibility: "public",
        }),
      });
      setShowAddSkill(false);
      setNewSkillSlug("");
      setNewSkillDesc("");
      setBanner({ type: "success", text: t("Skill added.", "দক্ষতা যুক্ত হয়েছে।") });
      await loadData();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  if (loadingAuth || (user && loading)) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        {t("Loading...", "লোড হচ্ছে...")}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900">
          {t("Sign in to view your Passport", "আপনার পাসপোর্ট দেখতে সাইন ইন করুন")}
        </h1>
        <p className="text-sm text-slate-500">
          {t(
            "Manage your single Passport URL & QR code, skills, tasks, and Credly-style badges.",
            "আপনার পাসপোর্ট লিঙ্ক ও QR কোড, দক্ষতা, কাজ এবং ব্যাজ পরিচালনা করুন।"
          )}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/login"
            className="px-5 py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-sm font-semibold"
          >
            {t("Sign In", "সাইন ইন")}
          </Link>
          <Link
            href="/onboarding"
            className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold"
          >
            {t("Create Account", "নতুন অ্যাকাউন্ট")}
          </Link>
        </div>
      </div>
    );
  }

  const pendingTasks = tasks.filter((tk) => tk.status !== "CONFIRMED");

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Status Banner */}
      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            banner.type === "success"
              ? "bg-[#E8F4F0] border-[#006A4E]/25 text-[#00523C]"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="underline cursor-pointer shrink-0">
            {t("Dismiss", "বন্ধ")}
          </button>
        </div>
      )}

      {/* Newly Unlocked Badge Toast */}
      {newlyAwarded.length > 0 && (
        <div className="p-5 rounded-2xl bg-[#006A4E] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7 text-amber-300 shrink-0" />
            <div>
              <div className="text-xs text-emerald-100 font-medium">
                {t("Badge unlocked & signed", "নতুন স্বাক্ষরিত ব্যাজ অর্জিত")}
              </div>
              <div className="text-base font-bold">
                {newlyAwarded.map((b) => `${b.badge_name} (v${b.criteria_version})`).join(" · ")}
              </div>
            </div>
          </div>
          {newlyAwarded[0]?.credential_id && (
            <Link
              href={`/verify/${newlyAwarded[0].credential_id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#00523C] text-xs font-semibold hover:bg-emerald-50 shrink-0 self-start sm:self-center"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>{t("Verify QR", "QR যাচাই")}</span>
            </Link>
          )}
        </div>
      )}

      {/* Non-Volunteer Focused View (Requester / Reviewer / Admin) */}
      {!passport && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#006A4E]">{user.role}</div>
              <h1 className="text-2xl font-bold text-slate-900">{user.display_name}</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                {user.role === "requester"
                  ? t("Enter the 6-character code from your volunteer to confirm a completed task.", "ভলান্টিয়ারের দেওয়া ৬-অক্ষরের কোড দিয়ে কাজ নিশ্চিত করুন।")
                  : t("Use the navigation bar to open your Reviewer or Admin workspace.", "আপনার পর্যালোচনা বা অ্যাডমিন কনসোল খুলতে উপরের মেনু ব্যবহার করুন।")}
              </p>
            </div>
          </div>

          {/* Requester Confirmation List */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">
              {t("Tasks awaiting confirmation", "নিশ্চিতকরণের অপেক্ষায় কাজ")}
            </h2>
            {pendingTasks.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 className="w-4 h-4 text-[#006A4E]" />
                <span>{t("No tasks awaiting confirmation right now.", "এই মুহূর্তে কোনো কাজ অপেক্ষমাণ নেই।")}</span>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingTasks.map((tk) => {
                  const comp = tk.completion;
                  return (
                    <div
                      key={tk.id}
                      className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-slate-900">{tk.title}</div>
                        <p className="text-xs text-slate-500">{comp?.completion_note || tk.description}</p>
                      </div>

                      {user.role === "requester" && comp && comp.completion_status === "SUBMITTED" ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="text"
                            maxLength={8}
                            placeholder={t("6-char code", "৬-অক্ষরের কোড")}
                            value={confirmInputs[comp.id] ?? ""}
                            onChange={(e) =>
                              setConfirmInputs((p) => ({ ...p, [comp.id]: e.target.value.toUpperCase() }))
                            }
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold tracking-wider w-32 focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleConfirmTask(comp.id, confirmInputs[comp.id] ?? "")
                            }
                            className="px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            {t("Confirm", "নিশ্চিত করুন")}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-slate-500">{tk.status}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Volunteer Minimal Tabbed Passport */}
      {passport && (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {passport.profile.display_name}
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">{passport.profile.focus_area || passport.profile.bio}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowPrivacy((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>{t("Privacy", "গোপনীয়তা")}</span>
              </button>
              <Link
                href={`/v/${passport.profile.public_slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold transition-colors"
              >
                <span>{t("Public Profile", "পাবলিক প্রোফাইল")}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Single Permanent Passport URL & QR Card (One User = One URL & One QR) */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#006A4E]">
                {t("Your Permanent Passport URL & QR", "আপনার স্থায়ী পাসপোর্ট লিঙ্ক ও QR")}
              </div>
              <p className="text-xs text-slate-500">
                {t(
                  "One link and one QR code for all your verified skills, service record, and Credly-style badges.",
                  "আপনার সকল যাচাইকৃত দক্ষতা, স্বেচ্ছাসেবা এবং ব্যাজের জন্য একটি লিঙ্ক ও একটি QR কোড।"
                )}
              </p>
              <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 break-all">
                  {typeof window !== "undefined"
                    ? `${window.location.origin}/v/${passport.profile.public_slug}`
                    : `/v/${passport.profile.public_slug}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/v/${passport.profile.public_slug}`;
                    navigator.clipboard?.writeText(url);
                    setCopiedCode("PASSPORT_URL");
                    setTimeout(() => setCopiedCode(null), 1800);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer"
                >
                  {copiedCode === "PASSPORT_URL" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode === "PASSPORT_URL" ? t("Copied", "কপি হয়েছে") : t("Copy URL", "লিঙ্ক কপি")}</span>
                </button>
                <a
                  href={buildLinkedInShareUrl(
                    typeof window !== "undefined"
                      ? `${window.location.origin}/v/${passport.profile.public_slug}`
                      : `/v/${passport.profile.public_slug}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-semibold"
                >
                  <LinkedInIcon className="w-3.5 h-3.5" />
                  <span>{t("Share on LinkedIn", "LinkedIn-এ শেয়ার")}</span>
                </a>
                <a
                  href={buildLinkedInAddCertUrl({
                    name: "PasheAchi Verified Community Volunteer Passport",
                    certUrl:
                      typeof window !== "undefined"
                        ? `${window.location.origin}/v/${passport.profile.public_slug}`
                        : `/v/${passport.profile.public_slug}`,
                    certId: passport.profile.public_slug,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#0A66C2]/30 bg-white hover:bg-blue-50 text-[#0A66C2] text-xs font-semibold"
                >
                  <LinkedInIcon className="w-3.5 h-3.5" />
                  <span>{t("Add to LinkedIn", "LinkedIn-এ যুক্ত")}</span>
                </a>
                <button
                  type="button"
                  onClick={handleGenerateAiSummary}
                  disabled={aiSummaryLoading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F2F9F6] border border-[#006A4E]/25 hover:bg-[#E8F4F0] text-[#006A4E] text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{aiSummaryLoading ? t("Writing...", "লিখছে...") : t("AI LinkedIn Bio", "AI LinkedIn বায়ো")}</span>
                </button>
              </div>
              {aiSummary && (
                <div className="mt-3 p-3.5 rounded-xl bg-[#F2F9F6] border border-[#006A4E]/20 text-left space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#006A4E]">{aiSummary.linkedin_headline}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(`${aiSummary.linkedin_headline}\n\n${aiSummary.impact_summary}`);
                        setCopiedCode("AI_BIO");
                        setTimeout(() => setCopiedCode(null), 1800);
                      }}
                      className="text-[11px] font-semibold text-[#006A4E] hover:underline cursor-pointer shrink-0"
                    >
                      {copiedCode === "AI_BIO" ? t("Copied!", "কপি হয়েছে!") : t("Copy", "কপি")}
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{aiSummary.impact_summary}</p>
                </div>
              )}
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 shrink-0">
              <QRCodeSVG
                value={
                  typeof window !== "undefined"
                    ? `${window.location.origin}/v/${passport.profile.public_slug}`
                    : `/v/${passport.profile.public_slug}`
                }
                size={88}
                fgColor="#006A4E"
              />
            </div>
          </section>

          {/* Collapsible Privacy Bar */}
          {showPrivacy && (
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  updateVisibility({
                    visibility: passport.profile.visibility === "public" ? "private" : "public",
                  })
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium border cursor-pointer ${
                  passport.profile.visibility === "public"
                    ? "bg-[#E8F4F0] text-[#00523C] border-[#006A4E]/30"
                    : "bg-slate-100 text-slate-700 border-slate-300"
                }`}
              >
                {passport.profile.visibility === "public" ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{passport.profile.visibility === "public" ? t("Public", "পাবলিক") : t("Private", "ব্যক্তিগত")}</span>
              </button>
              <button
                type="button"
                onClick={() => updateVisibility({ show_location: !passport.profile.show_location })}
                className="px-3 py-1.5 rounded-lg font-medium border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {passport.profile.show_location ? t("Region: Shown", "অঞ্চল: দৃশ্যমান") : t("Region: Hidden", "অঞ্চল: লুকানো")}
              </button>
              <button
                type="button"
                onClick={() => updateVisibility({ show_stats: !passport.profile.show_stats })}
                className="px-3 py-1.5 rounded-lg font-medium border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {passport.profile.show_stats ? t("Stats: Shown", "পরিসংখ্যান: দৃশ্যমান") : t("Stats: Hidden", "পরিসংখ্যান: লুকানো")}
              </button>
            </div>
          )}

          {/* Clean Tab Bar */}
          <div className="border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
            {(
              [
                { key: "overview", label: t("Overview", "সারসংক্ষেপ") },
                {
                  key: "tasks",
                  label:
                    pendingTasks.length > 0
                      ? `${t("Tasks", "কাজ")} (${pendingTasks.length})`
                      : t("Tasks", "কাজ"),
                },
                { key: "skills", label: `${t("Skills", "দক্ষতা")} (${passport.skills.length})` },
                { key: "badges", label: `${t("Badges", "ব্যাজ")} (${passport.badges.length})` },
              ] as { key: TabKey; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.key
                    ? "border-[#006A4E] text-[#006A4E] font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <TrustDimensionsGrid dimensions={passport.trust_dimensions} />

              {/* Suggested Next Action */}
              {pendingTasks.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-[#006A4E]">
                      {t("Next step", "পরবর্তী ধাপ")}
                    </div>
                    <div className="text-sm font-semibold text-slate-900">{pendingTasks[0].title}</div>
                    <p className="text-xs text-slate-500">
                      {t(
                        "Complete and confirm this task to reach 10 confirmed tasks and unlock Community Builder.",
                        "এই কাজটি নিশ্চিত হলে আপনার ১০টি কাজ পূর্ণ হবে এবং নতুন ব্যাজ আনলক হবে।"
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("tasks")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer shrink-0 self-start sm:self-center"
                  >
                    <span>{t("Go to Task", "কাজে যান")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Compact Next Badge Progress */}
              {passport.advisory?.recommended_badges?.length > 0 && (
                <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      {t("Next Badges", "পরবর্তী ব্যাজ")}
                    </h2>
                    <Link href="/badges" className="text-xs font-semibold text-[#006A4E] hover:underline">
                      {t("View all", "সব দেখুন")}
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {passport.advisory.recommended_badges.slice(0, 3).map((rec: any) => (
                      <div key={rec.badge_slug} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-900">
                            {lang === "bn" && rec.badge_name_bn ? rec.badge_name_bn : rec.badge_name}
                          </span>
                          <span className="font-mono font-semibold text-[#006A4E]">{rec.progress_percent}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-[#006A4E] rounded-full"
                            style={{ width: `${rec.progress_percent}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500">{rec.next_action}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* TAB 2: TASKS (Unified: Volunteering Tasks + Help Requests I Posted) */}
          {activeTab === "tasks" && (
            <div className="space-y-6">
              {/* Section A: Tasks I'm Volunteering On */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {t("Tasks I'm Volunteering On", "আমি যেসব কাজে সাহায্য করছি")}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t(
                        "Complete a task to generate a one-time 6-character code, then share it with the requester to confirm.",
                        "কাজ সম্পন্ন করে ৬-অক্ষরের কোড তৈরি করুন এবং নিশ্চিত করতে অনুরোধকারীকে দিন।"
                      )}
                    </p>
                  </div>
                  <Link
                    href="/requests"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E8F4F0] text-[#006A4E] text-xs font-semibold hover:bg-[#d8ede6] shrink-0 self-start"
                  >
                    <span>{t("Browse Open Requests", "খোলা অনুরোধ দেখুন")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {pendingTasks.filter((tk) => tk.assigned_volunteer_id === user.id).length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-600 flex items-center justify-between gap-2">
                    <span>{t("You have no active volunteering tasks right now.", "আপনার কোনো চলমান স্বেচ্ছাসেবা কাজ নেই।")}</span>
                    <Link href="/requests" className="font-semibold text-[#006A4E] hover:underline shrink-0">
                      {t("Pick a request →", "কাজ বেছে নিন →")}
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingTasks
                      .filter((tk) => tk.assigned_volunteer_id === user.id)
                      .map((tk) => {
                        const comp = tk.completion;
                        const codeInfo = comp ? generatedCodes[comp.id] : null;
                        const activeCode = codeInfo?.code || null;

                        return (
                          <div key={tk.id} className="p-4 rounded-xl border border-slate-200/80 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-sm text-slate-900">{tk.title}</span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                {tk.category}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">{tk.description}</p>

                            {!comp ? (
                              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                <input
                                  type="text"
                                  placeholder={t("Optional completion note...", "সংক্ষিপ্ত নোট...")}
                                  value={completionNotes[tk.id] || ""}
                                  onChange={(e) =>
                                    setCompletionNotes((p) => ({ ...p, [tk.id]: e.target.value }))
                                  }
                                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleCompleteTask(tk.id)}
                                  className="px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  {t("Complete & Get Code", "জমা দিন ও কোড নিন")}
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                                {activeCode && (
                                  <div className="flex items-center gap-2.5">
                                    <span className="text-xs text-slate-500">{t("One-time code:", "কোড:")}</span>
                                    <span className="text-base font-mono font-bold tracking-widest text-[#006A4E] bg-[#E8F4F0] px-3 py-1 rounded-lg">
                                      {activeCode}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard?.writeText(activeCode);
                                        setCopiedCode(activeCode);
                                        setTimeout(() => setCopiedCode(null), 1500);
                                      }}
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                      title="Copy code"
                                    >
                                      {copiedCode === activeCode ? <Check className="w-4 h-4 text-[#006A4E]" /> : <Copy className="w-4 h-4" />}
                                    </button>
                                  </div>
                                )}
                                <span className="text-xs text-slate-500">
                                  {t("Waiting for requester to enter your 6-char code.", "অনুরোধকারীর নিশ্চিতকরণের অপেক্ষায়।")}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>

              {/* Section B: Help Requests I Posted */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {t("Help Requests I Posted", "আমার পোস্ট করা সহায়তার অনুরোধ")}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t(
                        "When a volunteer finishes helping you, enter their 6-character code here to confirm.",
                        "ভলান্টিয়ার সাহায্য সম্পন্ন করলে তার ৬-অক্ষরের কোড দিয়ে এখানে নিশ্চিত করুন।"
                      )}
                    </p>
                  </div>
                  <Link
                    href="/requests?new=1"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold shrink-0 self-start"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t("Request Help", "সহায়তা চান")}</span>
                  </Link>
                </div>

                {tasks.filter((tk) => tk.requester_id === user.id).length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {t("You haven't posted any help requests yet.", "আপনি এখনো কোনো সহায়তার অনুরোধ পোস্ট করেননি।")}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {tasks
                      .filter((tk) => tk.requester_id === user.id)
                      .map((tk) => {
                        const comp = tk.completion;
                        return (
                          <div
                            key={tk.id}
                            className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-slate-900">{tk.title}</span>
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                  {tk.status}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500">
                                {tk.volunteer_display_name
                                  ? `${t("Helper:", "সহায়ক:")} ${tk.volunteer_display_name}`
                                  : t("Open on Help Board — waiting for a volunteer.", "সহায়তা বোর্ডে খোলা আছে — ভলান্টিয়ারের অপেক্ষায়।")}
                              </p>
                              {comp?.completion_note && (
                                <p className="text-xs text-slate-600 italic">&ldquo;{comp.completion_note}&rdquo;</p>
                              )}
                            </div>

                            {comp && comp.completion_status === "SUBMITTED" ? (
                              <div className="flex items-center gap-2 shrink-0">
                                <input
                                  type="text"
                                  maxLength={8}
                                  placeholder={t("6-char code", "৬-অক্ষরের কোড")}
                                  value={confirmInputs[comp.id] ?? ""}
                                  onChange={(e) =>
                                    setConfirmInputs((p) => ({ ...p, [comp.id]: e.target.value.toUpperCase() }))
                                  }
                                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold tracking-wider w-32 focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleConfirmTask(comp.id, confirmInputs[comp.id] ?? "")}
                                  className="px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  {t("Confirm", "নিশ্চিত করুন")}
                                </button>
                              </div>
                            ) : comp && comp.completion_status === "CONFIRMED" ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#006A4E] shrink-0">
                                <CheckCircle2 className="w-4 h-4" />
                                {t("Confirmed", "নিশ্চিত")}
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 3: SKILLS */}
          {activeTab === "skills" && (
            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  {t("Skills & Evidence", "দক্ষতা ও প্রমাণ")}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddSkill((s) => !s)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/70 text-slate-800 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t("Add Skill", "দক্ষতা যোগ করুন")}</span>
                </button>
              </div>

              {showAddSkill && (
                <form onSubmit={handleAddSkill} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      required
                      value={newSkillSlug}
                      onChange={(e) => setNewSkillSlug(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <option value="">{t("Choose a skill...", "দক্ষতা নির্বাচন করুন...")}</option>
                      {catalog.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.name} ({s.category})
                        </option>
                      ))}
                    </select>
                    <select
                      value={newSkillLevel}
                      onChange={(e) => setNewSkillLevel(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={newSkillDesc}
                    onChange={(e) => setNewSkillDesc(e.target.value)}
                    placeholder={t("Short note on your experience...", "অভিজ্ঞতার সংক্ষিপ্ত বিবরণ...")}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#006A4E] text-white text-xs font-semibold cursor-pointer"
                  >
                    {t("Save Skill", "সংরক্ষণ করুন")}
                  </button>
                </form>
              )}

              <div className="divide-y divide-slate-100">
                {passport.skills.map((s: any) => (
                  <Link
                    key={s.id}
                    href={`/skills/${s.id}`}
                    className="group py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 group-hover:text-[#006A4E]">
                          {lang === "bn" && s.skill_name_bn ? s.skill_name_bn : s.skill_name}
                        </span>
                        <SkillStatusBadge status={s.status} orgName={s.verified_org_name} />
                      </div>
                      <p className="text-xs text-slate-500">
                        {s.category} · {s.evidence_count} {t("evidence", "প্রমাণ")} · {s.assessment_count} {t("review(s)", "পর্যালোচনা")}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#006A4E] shrink-0">
                      <span>{t("Open", "খুলুন")}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* TAB 4: BADGES (Credly-Style Grid — no per-badge QR, single Passport URL & QR) */}
          {activeTab === "badges" && (
            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  {t("Earned Badges", "অর্জিত ব্যাজ")}
                </h2>
                <Link href="/badges" className="text-xs font-semibold text-[#006A4E] hover:underline">
                  {t("All badges →", "সব ব্যাজ →")}
                </Link>
              </div>
              {passport.badges.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {t("Complete your first confirmed task to unlock your first Credly-style badge.", "আপনার প্রথম ব্যাজ অর্জন করতে প্রথম নিশ্চিত কাজ সম্পন্ন করুন।")}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {passport.badges.map((b: any) => (
                    <div
                      key={b.id}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 flex flex-col items-center text-center justify-between gap-3"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <CredlyBadge
                          slug={b.slug || b.badge_slug || "FIRST_HELPING_HAND"}
                          name={lang === "bn" && b.name_bn ? b.name_bn : b.name}
                          earned={b.status === "ACTIVE"}
                          size="md"
                        />
                        <Link
                          href={`/badges/${b.id}`}
                          className="font-bold text-sm text-slate-900 hover:text-[#006A4E]"
                        >
                          {lang === "bn" && b.name_bn ? b.name_bn : b.name}
                        </Link>
                        <div className="flex items-center gap-2">
                          <CredentialStatusBadge status={b.status} />
                          <span className="text-[11px] font-mono text-slate-400">v{b.criteria_version}</span>
                        </div>
                      </div>
                      <div className="w-full flex items-center justify-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => toggleBadgeVisibility(b.id, b.visibility)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 text-xs font-medium cursor-pointer"
                          title={b.visibility === "public" ? "Hide from public profile" : "Show on public profile"}
                        >
                          {b.visibility === "public" ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{b.visibility === "public" ? t("Public", "পাবলিক") : t("Hidden", "লুকানো")}</span>
                        </button>
                        <Link
                          href={`/badges/${b.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>{t("Details", "বিস্তারিত")}</span>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-slate-500">Loading...</div>}>
      <DashboardContent />
    </Suspense>
  );
}

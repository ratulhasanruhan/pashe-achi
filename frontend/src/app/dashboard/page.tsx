"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Plus,
  QrCode,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredentialStatusBadge, SkillStatusBadge } from "@/components/StatusBadge";
import { TrustDimensionsGrid } from "@/components/TrustDimensionsGrid";

export default function DashboardPage() {
  const { user, lang, t, switchPersona } = useApp();
  const [passport, setPassport] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Task completion / confirmation state
  const [completionNotes, setCompletionNotes] = useState<Record<string, string>>({});
  const [generatedCodes, setGeneratedCodes] = useState<Record<string, { code: string; expires_at: string }>>({});
  const [confirmInputs, setConfirmInputs] = useState<Record<string, string>>({});
  const [newlyAwarded, setNewlyAwarded] = useState<any[]>([]);

  // New skill claim modal state
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [newSkillSlug, setNewSkillSlug] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState("intermediate");
  const [newSkillDesc, setNewSkillDesc] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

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
      setBanner({ type: "success", text: t("Privacy settings updated.", "গোপনীয়তা সেটিংস আপডেট হয়েছে।") });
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
      // Persist last demo code in sessionStorage so switching to Tanvir (Requester) makes the demo effortless
      if (typeof window !== "undefined") {
        sessionStorage.setItem(`pasheachi_demo_code_${res.completion_id}`, res.one_time_confirmation_code);
      }
      setBanner({
        type: "success",
        text: t(
          `Completion submitted! One-time confirmation code: ${res.one_time_confirmation_code}. Switch to Tanvir (Requester) to confirm it.`,
          `কাজ জমা হয়েছে! ওয়ান-টাইম কোড: ${res.one_time_confirmation_code}। নিশ্চিত করতে তানভীর (অনুরোধকারী) ভূমিকায় যান।`
        ),
      });
      await loadData();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handleConfirmCompletion = async (completionId: string) => {
    setBanner(null);
    const code = (confirmInputs[completionId] || "").trim();
    if (!code) {
      setBanner({ type: "error", text: t("Enter the 6-character confirmation code.", "৬-অক্ষরের নিশ্চিতকরণ কোড দিন।") });
      return;
    }
    try {
      const res = await apiFetch(`/api/v1/completions/${completionId}/confirm`, {
        method: "POST",
        body: JSON.stringify({ code, feedback_note: "Confirmed via one-time handshake code." }),
      });
      setNewlyAwarded(res.newly_awarded_badges || []);
      setBanner({
        type: "success",
        text:
          res.newly_awarded_badges?.length > 0
            ? t(
                `Task confirmed! Deterministic badge engine awarded: ${res.newly_awarded_badges
                  .map((b: any) => b.badge_name)
                  .join(", ")}`,
                `কাজ নিশ্চিত হয়েছে! নতুন ব্যাজ অর্জিত হয়েছে: ${res.newly_awarded_badges
                  .map((b: any) => b.badge_name)
                  .join(", ")}`
              )
            : t("Task completion confirmed and recorded.", "কাজ নিশ্চিত ও রেকর্ড করা হয়েছে।"),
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
      setBanner({ type: "success", text: t("Skill claim added as Self-declared.", "দক্ষতা দাবি স্ব-ঘোষিত হিসেবে যুক্ত হয়েছে।") });
      await loadData();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  if (!user || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        {t("Loading dashboard...", "ড্যাশবোর্ড লোড হচ্ছে...")}
      </div>
    );
  }

  // Non-volunteer role helper banner (e.g. Requester Tanvir confirming Task #10)
  const pendingTasks = tasks.filter((tk) => tk.status !== "CONFIRMED");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {banner && (
        <div
          className={`p-4 rounded-xl border text-sm font-semibold flex items-center justify-between gap-3 ${
            banner.type === "success"
              ? "bg-[#E6F3EF] border-[#006A4E]/40 text-[#00523C]"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="text-xs underline cursor-pointer">
            {t("Dismiss", "বন্ধ করুন")}
          </button>
        </div>
      )}

      {/* Newly Awarded Badge Celebration */}
      {newlyAwarded.length > 0 && (
        <div className="p-5 rounded-2xl bg-[#006A4E] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <Award className="w-8 h-8 shrink-0 text-amber-300" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                {t("Deterministic Badge Engine Triggered", "নিয়মভিত্তিক ব্যাজ ইঞ্জিন সক্রিয়")}
              </div>
              <div className="text-lg font-extrabold">
                {newlyAwarded.map((b) => `${b.badge_name} (v${b.criteria_version})`).join(" · ")}
              </div>
              <div className="text-xs text-emerald-100 mt-0.5">
                {t(
                  "Signed with server-side Ed25519 key and immediately verifiable via public QR.",
                  "Ed25519 কী দিয়ে স্বাক্ষরিত এবং পাবলিক QR দিয়ে যাচাইযোগ্য।"
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {newlyAwarded[0]?.credential_id && (
              <Link
                href={`/verify/${newlyAwarded[0].credential_id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#00523C] text-xs font-bold hover:bg-emerald-50"
              >
                <QrCode className="w-4 h-4" />
                <span>{t("Open Signed QR Verifier", "স্বাক্ষরিত QR যাচাই খুলুন")}</span>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Role Header for Requester / Reviewer / Admin */}
      {!passport && (
        <div className="bg-white rounded-2xl border border-[#DCE8E2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase text-[#006A4E]">{user.role}</div>
            <h1 className="text-2xl font-extrabold text-[#0F1F18]">{user.display_name}</h1>
            <p className="text-sm text-slate-600 mt-1">
              {user.role === "requester"
                ? t(
                    "Confirm completed volunteer tasks below using the one-time 6-character code shared by your volunteer.",
                    "স্বেচ্ছাসেবকের দেওয়া ৬-অক্ষরের ওয়ান-টাইম কোড দিয়ে সম্পন্ন কাজ নিশ্চিত করুন।"
                  )
                : t(
                    "Use the Reviewer or Admin tabs in the navigation bar, or switch to Ayesha to view the Volunteer Passport Dashboard.",
                    "পর্যালোচক বা অ্যাডমিন ট্যাব ব্যবহার করুন অথবা ভলান্টিয়ার ড্যাশবোর্ড দেখতে আয়েশা নির্বাচন করুন।"
                  )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => switchPersona("user_ayesha")}
            className="px-4 py-2 rounded-xl bg-[#E6F3EF] text-[#00523C] text-xs font-bold hover:bg-[#d2eae3] cursor-pointer shrink-0"
          >
            {t("Switch to Ayesha (Volunteer)", "আয়েশা (ভলান্টিয়ার) ভূমিকায় যান")}
          </button>
        </div>
      )}

      {/* Volunteer Profile Header + Privacy Controls */}
      {passport && (
        <>
          <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 shadow-xs space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006A4E] bg-[#E6F3EF] px-2.5 py-1 rounded-full">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{t("Volunteer Passport Dashboard", "ভলান্টিয়ার পাসপোর্ট ড্যাশবোর্ড")}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F1F18]">
                  {passport.profile.display_name}
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl">{passport.profile.bio}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/v/${passport.profile.public_slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold transition-colors"
                >
                  <span>{t("Open Public Passport", "পাবলিক পাসপোর্ট দেখুন")}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Granular Privacy Toggles */}
            <div className="pt-4 border-t border-[#EDF3F0] flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-bold text-slate-700 mr-1">{t("Privacy Controls:", "গোপনীয়তা নিয়ন্ত্রণ:")}</span>
              <button
                type="button"
                onClick={() =>
                  updateVisibility({
                    visibility: passport.profile.visibility === "public" ? "private" : "public",
                  })
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                  passport.profile.visibility === "public"
                    ? "bg-[#E6F3EF] text-[#00523C] border-[#006A4E]/30"
                    : "bg-slate-100 text-slate-700 border-slate-300"
                }`}
              >
                {passport.profile.visibility === "public" ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>
                  {passport.profile.visibility === "public"
                    ? t("Passport: Public", "পাসপোর্ট: পাবলিক")
                    : t("Passport: Private", "পাসপোর্ট: ব্যক্তিগত")}
                </span>
              </button>

              <button
                type="button"
                onClick={() => updateVisibility({ show_location: !passport.profile.show_location })}
                className="px-3 py-1.5 rounded-lg font-semibold border border-[#DCE8E2] bg-[#F7FAF8] text-slate-700 hover:bg-[#E6F3EF] cursor-pointer"
              >
                {passport.profile.show_location
                  ? t("Location: Broad Region Shown", "অবস্থান: বৃহত্তর অঞ্চল দৃশ্যমান")
                  : t("Location: Hidden", "অবস্থান: লুকানো")}
              </button>

              <button
                type="button"
                onClick={() => updateVisibility({ show_stats: !passport.profile.show_stats })}
                className="px-3 py-1.5 rounded-lg font-semibold border border-[#DCE8E2] bg-[#F7FAF8] text-slate-700 hover:bg-[#E6F3EF] cursor-pointer"
              >
                {passport.profile.show_stats
                  ? t("Stats: Aggregate Shown", "পরিসংখ্যান: দৃশ্যমান")
                  : t("Stats: Hidden", "পরিসংখ্যান: লুকানো")}
              </button>
            </div>
          </section>

          {/* Four Separate Trust Dimensions */}
          <TrustDimensionsGrid dimensions={passport.trust_dimensions} />
        </>
      )}

      {/* Task Completion & One-Time Requester Confirmation Handshake */}
      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#006A4E]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0F1F18]">
              {user.role === "requester"
                ? t("Tasks Awaiting Your Confirmation", "আপনার নিশ্চিতকরণের অপেক্ষায় কাজ")
                : t("Active Help Requests & Requester Confirmation", "সক্রিয় সহায়তা অনুরোধ ও নিশ্চিতকরণ")}
            </h2>
          </div>
          {user.role === "volunteer" && (
            <button
              type="button"
              onClick={() => switchPersona("user_tanvir")}
              className="text-xs font-bold text-[#006A4E] hover:underline cursor-pointer"
            >
              {t("Switch to Tanvir (Requester) to confirm →", "নিশ্চিত করতে তানভীর (অনুরোধকারী) ভূমিকায় যান →")}
            </button>
          )}
        </div>

        {pendingTasks.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#F7FAF8] border border-[#E2ECE7] text-xs text-slate-600 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#006A4E]" />
            <span>
              {t(
                "All assigned tasks are confirmed! Confirmed task count is reflected in your deterministic badges.",
                "সব কাজ নিশ্চিত হয়েছে! আপনার নিশ্চিতকৃত কাজের সংখ্যা ব্যাজ ইঞ্জিনে প্রতিফলিত হয়েছে।"
              )}
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingTasks.map((tk) => {
              const comp = tk.completion;
              const codeInfo = comp ? generatedCodes[comp.id] : null;
              const savedDemoCode =
                comp && typeof window !== "undefined"
                  ? sessionStorage.getItem(`pasheachi_demo_code_${comp.id}`)
                  : null;

              return (
                <div
                  key={tk.id}
                  className="p-4 rounded-xl border border-[#DCE8E2] bg-[#F7FAF8] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#0F1F18]">{tk.title}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#CBE0D6] text-slate-600">
                        {tk.category}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-900">
                        {tk.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{tk.description}</p>
                    {comp && (
                      <p className="text-xs text-slate-500">
                        {t("Volunteer note:", "ভলান্টিয়ার নোট:")} {comp.completion_note}
                      </p>
                    )}
                  </div>

                  {/* Volunteer submits completion */}
                  {user.role === "volunteer" && !comp && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                      <input
                        type="text"
                        placeholder={t("Short completion note...", "সংক্ষিপ্ত নোট...")}
                        value={completionNotes[tk.id] || ""}
                        onChange={(e) =>
                          setCompletionNotes((p) => ({ ...p, [tk.id]: e.target.value }))
                        }
                        className="rounded-lg border border-[#CBE0D6] bg-white px-3 py-1.5 text-xs focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleCompleteTask(tk.id)}
                        className="px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        {t("Submit Completion & Get Code", "কাজ জমা দিন ও কোড নিন")}
                      </button>
                    </div>
                  )}

                  {/* Show one-time code to Volunteer right after submission */}
                  {user.role === "volunteer" && comp && (codeInfo || savedDemoCode) && (
                    <div className="flex items-center gap-2 bg-white border border-[#006A4E]/40 rounded-xl px-3.5 py-2 shrink-0">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          {t("One-Time Handshake Code", "ওয়ান-টাইম কোড")}
                        </div>
                        <div className="text-lg font-mono font-extrabold tracking-widest text-[#006A4E]">
                          {codeInfo?.code || savedDemoCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const c = codeInfo?.code || savedDemoCode || "";
                          navigator.clipboard?.writeText(c);
                          setCopiedCode(c);
                          setTimeout(() => setCopiedCode(null), 1500);
                        }}
                        className="p-2 rounded-lg bg-[#E6F3EF] text-[#00523C] cursor-pointer"
                        title="Copy code"
                      >
                        {copiedCode === (codeInfo?.code || savedDemoCode) ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  )}

                  {/* Requester confirms with one-time code */}
                  {user.role === "requester" && comp && comp.completion_status === "SUBMITTED" && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                      <input
                        type="text"
                        maxLength={8}
                        placeholder={
                          savedDemoCode
                            ? `Code (demo: ${savedDemoCode})`
                            : t("6-char code", "৬-অক্ষরের কোড")
                        }
                        value={confirmInputs[comp.id] ?? savedDemoCode ?? ""}
                        onChange={(e) =>
                          setConfirmInputs((p) => ({ ...p, [comp.id]: e.target.value.toUpperCase() }))
                        }
                        className="rounded-lg border border-[#CBE0D6] bg-white px-3 py-2 text-xs font-mono font-bold tracking-wider w-44 focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = confirmInputs[comp.id] ?? savedDemoCode ?? "";
                          setConfirmInputs((p) => ({ ...p, [comp.id]: val }));
                          // Call confirm directly with resolved value
                          apiFetch(`/api/v1/completions/${comp.id}/confirm`, {
                            method: "POST",
                            body: JSON.stringify({
                              code: val,
                              feedback_note: "Confirmed via one-time requester handshake.",
                            }),
                          })
                            .then((res) => {
                              setNewlyAwarded(res.newly_awarded_badges || []);
                              setBanner({
                                type: "success",
                                text:
                                  res.newly_awarded_badges?.length > 0
                                    ? `Confirmed! Unlocked: ${res.newly_awarded_badges
                                        .map((b: any) => b.badge_name)
                                        .join(", ")}`
                                    : "Task completion confirmed!",
                              });
                              loadData();
                            })
                            .catch((err) => setBanner({ type: "error", text: err.message }));
                        }}
                        className="px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        {t("Confirm Task Completion", "কাজ নিশ্চিত করুন")}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Volunteer Skills & Earned Badges */}
      {passport && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Skills */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F1F18]">
                {t("My Skill Claims & Evidence", "আমার দক্ষতা দাবি ও প্রমাণ")}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddSkill((s) => !s)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E6F3EF] hover:bg-[#d2eae3] text-[#00523C] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t("Add Skill", "দক্ষতা যোগ করুন")}</span>
              </button>
            </div>

            {showAddSkill && (
              <form onSubmit={handleAddSkill} className="p-4 rounded-xl bg-[#F7FAF8] border border-[#CBE0D6] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    required
                    value={newSkillSlug}
                    onChange={(e) => setNewSkillSlug(e.target.value)}
                    className="rounded-lg border border-[#CBE0D6] bg-white px-3 py-2 text-xs"
                  >
                    <option value="">{t("Select skill from catalog...", "দক্ষতা নির্বাচন করুন...")}</option>
                    {catalog.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name} ({s.category}){s.is_regulated ? " — Regulated" : ""}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newSkillLevel}
                    onChange={(e) => setNewSkillLevel(e.target.value)}
                    className="rounded-lg border border-[#CBE0D6] bg-white px-3 py-2 text-xs"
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
                  placeholder={t("Brief description of your experience...", "আপনার অভিজ্ঞতার সংক্ষিপ্ত বিবরণ...")}
                  className="w-full rounded-lg border border-[#CBE0D6] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#006A4E] text-white text-xs font-bold cursor-pointer"
                >
                  {t("Save as Self-declared", "স্ব-ঘোষিত হিসেবে সংরক্ষণ করুন")}
                </button>
              </form>
            )}

            <div className="divide-y divide-[#EDF3F0]">
              {passport.skills.map((s: any) => (
                <div key={s.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/skills/${s.id}`}
                        className="font-bold text-sm text-[#0F1F18] hover:text-[#006A4E] underline-offset-2 hover:underline"
                      >
                        {lang === "bn" && s.skill_name_bn ? s.skill_name_bn : s.skill_name}
                      </Link>
                      <SkillStatusBadge status={s.status} orgName={s.verified_org_name} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {s.category} · {s.evidence_count} {t("evidence item(s)", "টি প্রমাণ")} · {s.assessment_count}{" "}
                      {t("assessment(s)", "টি মূল্যায়ন")}
                    </p>
                  </div>
                  <Link
                    href={`/skills/${s.id}`}
                    className="px-3 py-1.5 rounded-lg border border-[#CBE0D6] bg-[#F7FAF8] hover:bg-[#E6F3EF] text-xs font-bold text-[#00523C] self-start sm:self-center shrink-0"
                  >
                    {t("Evidence & AI Review →", "প্রমাণ ও এআই পর্যালোচনা →")}
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* Earned Badges + P2 Advisory */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0F1F18]">
                  {t("Earned Credentials", "অর্জিত ক্রেডেনশিয়াল")}
                </h2>
                <Link href="/badges" className="text-xs font-bold text-[#006A4E] hover:underline">
                  {t("Full Catalogue →", "সব ব্যাজ →")}
                </Link>
              </div>
              <div className="space-y-2.5">
                {passport.badges.map((b: any) => (
                  <div
                    key={b.id}
                    className="p-3 rounded-xl border border-[#DCE8E2] bg-[#F7FAF8] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <Link href={`/badges/${b.id}`} className="font-bold text-sm text-[#0F1F18] hover:text-[#006A4E] block truncate">
                        {lang === "bn" && b.name_bn ? b.name_bn : b.name}
                      </Link>
                      <div className="flex items-center gap-2 mt-1">
                        <CredentialStatusBadge status={b.status} />
                        <span className="text-[11px] font-mono text-slate-500">v{b.criteria_version}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleBadgeVisibility(b.id, b.visibility)}
                        className="p-1.5 rounded-lg border border-[#CBE0D6] bg-white text-slate-600 hover:text-[#006A4E] cursor-pointer"
                        title={b.visibility === "public" ? "Hide from public passport" : "Show on public passport"}
                      >
                        {b.visibility === "public" ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <Link
                        href={`/badges/${b.id}`}
                        className="px-2.5 py-1.5 rounded-lg bg-[#006A4E] text-white text-xs font-bold"
                      >
                        QR
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* P2 Badge Recommender & Growth Advisor */}
            {passport.advisory && (
              <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-3">
                <div className="flex items-center gap-2 text-[#006A4E] font-bold text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>{t("Growth Advisor & Next Badges", "পরবর্তী ব্যাজ ও পরামর্শ")}</span>
                </div>
                <p className="text-[11px] text-slate-500">{passport.advisory.advisory_label}</p>
                <div className="space-y-2.5">
                  {passport.advisory.recommended_badges.slice(0, 3).map((rec: any) => (
                    <div key={rec.badge_slug} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0F1F18]">
                          {lang === "bn" && rec.badge_name_bn ? rec.badge_name_bn : rec.badge_name}
                        </span>
                        <span className="font-mono font-bold text-[#006A4E]">{rec.progress_percent}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-[#006A4E] rounded-full transition-all"
                          style={{ width: `${rec.progress_percent}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-600">{rec.next_action}</p>
                    </div>
                  ))}
                </div>
                <ul className="pt-2 border-t border-[#EDF3F0] space-y-1.5">
                  {passport.advisory.growth_suggestions.map((tip: string, idx: number) => (
                    <li key={idx} className="text-xs text-slate-600 flex items-start gap-1.5">
                      <span className="text-[#006A4E] font-bold">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

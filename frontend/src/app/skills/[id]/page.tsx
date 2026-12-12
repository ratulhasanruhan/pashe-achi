"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  ExternalLink,
  FileText,
  Lock,
  Scale,
  Upload,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { RubricLevelBadge, SkillStatusBadge } from "@/components/StatusBadge";

export default function SkillClaimDetailPage() {
  const params = useParams<{ id: string }>();
  const claimId = params?.id;
  const { lang, t } = useApp();

  const [claim, setClaim] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [runningAi, setRunningAi] = useState(false);

  // Evidence upload state
  const [evidenceKind, setEvidenceKind] = useState("portfolio");
  const [notesText, setNotesText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Appeal state
  const [appealTargetId, setAppealTargetId] = useState<string | null>(null);
  const [appealReason, setAppealReason] = useState("");
  const [appealExtra, setAppealExtra] = useState("");

  const loadClaim = useCallback(async () => {
    if (!claimId) return;
    try {
      const data = await apiFetch(`/api/v1/me/skills/${claimId}`);
      setClaim(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Could not load skill claim");
    }
  }, [claimId]);

  useEffect(() => {
    loadClaim();
  }, [loadClaim]);

  const handleUploadEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    setError(null);
    setNotice(null);
    try {
      const fd = new FormData();
      fd.append("evidence_kind", evidenceKind);
      fd.append("notes_text", notesText);
      if (file) fd.append("file", file);
      await apiFetch(`/api/v1/skills/${claimId}/evidence`, {
        method: "POST",
        body: fd,
      });
      setNotesText("");
      setFile(null);
      setNotice(
        t(
          "Private evidence uploaded and scanned cleanly. Access is restricted to you and authorized reviewers.",
          "ব্যক্তিগত প্রমাণ নিরাপদে আপলোড হয়েছে। এটি কেবল আপনি ও অনুমোদিত পর্যালোচকরা দেখতে পারবেন।"
        )
      );
      await loadClaim();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleRunAiReview = async () => {
    setRunningAi(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/v1/skills/${claimId}/assessments`, {
        method: "POST",
        body: JSON.stringify({ assessment_type: "AI_ASSISTED_SKILL_REVIEW" }),
      });
      setNotice(
        t(
          "AI-assisted rubric review completed with PII redaction and evidence ID grounding. Routed to human review where required.",
          "ব্যক্তিগত তথ্য গোপন রেখে এআই-সহায়তায় রুব্রিক পর্যালোচনা সম্পন্ন হয়েছে।"
        )
      );
      await loadClaim();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRunningAi(false);
    }
  };

  const openSignedPreview = async (evidenceId: string) => {
    try {
      const res = await apiFetch<{ download_path: string }>(`/api/v1/evidence/${evidenceId}/signed-url`);
      window.open(res.download_path, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealTargetId || !appealReason.trim()) return;
    try {
      await apiFetch(`/api/v1/assessments/${appealTargetId}/appeal`, {
        method: "POST",
        body: JSON.stringify({ reason: appealReason, additional_evidence_text: appealExtra }),
      });
      setAppealTargetId(null);
      setAppealReason("");
      setAppealExtra("");
      setNotice(t("Appeal submitted for independent human review.", "স্বাধীন মানব পর্যালোচনার জন্য আপিল জমা হয়েছে।"));
      await loadClaim();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!claim && error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-3">
        <p className="text-sm text-red-700 font-semibold">{error}</p>
        <Link href="/dashboard" className="text-sm font-bold text-[#006A4E] underline">
          ← {t("Back to Dashboard", "ড্যাশবোর্ডে ফিরে যান")}
        </Link>
      </div>
    );
  }

  if (!claim) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        {t("Loading skill claim...", "দক্ষতা দাবি লোড হচ্ছে...")}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006A4E] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t("Back to Passport Dashboard", "পাসপোর্ট ড্যাশবোর্ডে ফিরুন")}</span>
      </Link>

      {error && <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">{error}</div>}
      {notice && <div className="p-3.5 rounded-xl bg-[#E6F3EF] border border-[#006A4E]/40 text-[#00523C] text-sm font-medium">{notice}</div>}

      {/* Skill Header */}
      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-[#0F1F18]">
              {lang === "bn" && claim.skill_name_bn ? claim.skill_name_bn : claim.skill_name}
            </h1>
            <SkillStatusBadge status={claim.status} orgName={claim.verified_org_name} />
          </div>
          <p className="text-sm text-slate-600">{claim.description}</p>
          <div className="text-xs text-slate-500">
            {claim.category} · {t("Rubric version:", "রুব্রিক সংস্করণ:")}{" "}
            <span className="font-mono font-semibold">{claim.rubric_version}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunAiReview}
          disabled={runningAi || claim.evidence.length === 0}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-sm font-bold cursor-pointer disabled:opacity-50 shrink-0 transition-colors"
        >
          <Bot className="w-4 h-4" />
          <span>
            {runningAi
              ? t("Running AI Rubric Review...", "এআই পর্যালোচনা চলছে...")
              : t("Run AI-Assisted Rubric Review", "এআই-সহায়তায় রুব্রিক পর্যালোচনা চালান")}
          </span>
        </button>
      </section>

      {/* Latest AI / Human Assessments */}
      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0F1F18]">
            {t("Rubric Assessment History", "রুব্রিক মূল্যায়নের ইতিহাস")}
          </h2>
          <span className="text-xs text-slate-500">
            {t(
              "AI is an assessment assistant — it never directly issues badges or revokes credentials.",
              "এআই কেবল সহায়ক — এটি সরাসরি ব্যাজ প্রদান বা বাতিল করে না।"
            )}
          </span>
        </div>

        {claim.assessments.length === 0 ? (
          <div className="p-5 rounded-xl bg-[#F7FAF8] border border-dashed border-[#CBE0D6] text-center text-sm text-slate-600">
            {t(
              "No assessment run yet. Click 'Run AI-Assisted Rubric Review' above to evaluate your uploaded evidence pack against the published rubric.",
              "এখনো কোনো মূল্যায়ন চালানো হয়নি। উপরের বোতামে ক্লিক করে এআই-সহায়তায় রুব্রিক পর্যালোচনা চালান।"
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {claim.assessments.map((a: any) => (
              <div key={a.assessment_id} className="rounded-xl border border-[#DCE8E2] bg-[#F7FAF8] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-300">
                      {a.assessment_type}
                    </span>
                    <span className="text-xs font-mono text-slate-600">{a.rubric_version}</span>
                    <span className="text-xs font-bold text-[#00523C]">Status: {a.status}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppealTargetId(a.assessment_id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-[#006A4E] underline cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>{t("Appeal Decision", "আপিল করুন")}</span>
                  </button>
                </div>

                {/* Criteria Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs bg-white rounded-lg overflow-hidden border border-[#E2ECE7]">
                    <thead className="bg-[#EDF5F1] text-slate-700">
                      <tr>
                        <th className="p-2.5 font-bold">{t("Criterion", "মানদণ্ড")}</th>
                        <th className="p-2.5 font-bold">{t("Level", "স্তর")}</th>
                        <th className="p-2.5 font-bold">{t("Evidence IDs", "প্রমাণ আইডি")}</th>
                        <th className="p-2.5 font-bold">{t("Observable Note", "পর্যবেক্ষণ")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF3F0]">
                      {a.criteria.map((c: any) => (
                        <tr key={c.key}>
                          <td className="p-2.5 font-mono font-semibold text-[#0F1F18]">{c.key}</td>
                          <td className="p-2.5">
                            <RubricLevelBadge level={c.level} />
                          </td>
                          <td className="p-2.5 font-mono text-[11px] text-[#006A4E]">
                            {c.evidence_ids.length > 0 ? c.evidence_ids.join(", ") : "—"}
                          </td>
                          <td className="p-2.5 text-slate-600">{c.observable_note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Missing Evidence Warning */}
                {a.missing_evidence?.length > 0 && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <div>
                      <span className="font-bold">{t("Missing Evidence Warning:", "অনুপস্থিত প্রমাণ সতর্কতা:")} </span>
                      <span>{a.missing_evidence.join(" · ")}</span>
                    </div>
                  </div>
                )}

                {/* Prompt Injection / Inconsistency Flags */}
                {a.inconsistencies?.length > 0 && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-900 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
                    <div>
                      <span className="font-bold">{t("Security / Inconsistency Flag:", "নিরাপত্তা / অসঙ্গতি সতর্কতা:")} </span>
                      <span>{a.inconsistencies.join(" · ")}</span>
                    </div>
                  </div>
                )}

                <div className="text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span>
                    <strong className="text-[#0F1F18]">{t("Recommended next step:", "পরবর্তী করণীয়:")}</strong>{" "}
                    {a.recommended_next_step}
                  </span>
                  {a.human_review_required && (
                    <span className="text-[11px] font-bold text-[#006A4E] bg-[#E6F3EF] px-2.5 py-0.5 rounded-full">
                      {t("Routed to Human Reviewer", "মানব পর্যালোচকের কাছে পাঠানো হয়েছে")}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Appeal Form */}
        {appealTargetId && (
          <form onSubmit={submitAppeal} className="p-4 rounded-xl bg-amber-50/70 border border-amber-300 space-y-3">
            <div className="text-xs font-bold text-amber-950">
              {t("Submit Assessment Appeal (Independent Human Review)", "মূল্যায়ন আপিল জমা দিন")}
            </div>
            <input
              type="text"
              required
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              placeholder={t("Explain why this assessment should be reconsidered...", "কেন পুনর্বিবেচনা প্রয়োজন তা লিখুন...")}
              className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={appealExtra}
              onChange={(e) => setAppealExtra(e.target.value)}
              placeholder={t("Optional additional evidence context...", "অতিরিক্ত প্রমাণের বিবরণ...")}
              className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs"
            />
            <div className="flex items-center gap-2">
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#006A4E] text-white text-xs font-bold cursor-pointer">
                {t("Submit Appeal", "আপিল জমা দিন")}
              </button>
              <button
                type="button"
                onClick={() => setAppealTargetId(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t("Cancel", "বাতিল")}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Private Evidence Pack & Upload */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#006A4E]" />
              <h2 className="text-base font-bold text-[#0F1F18]">
                {t("Private Evidence Pack", "ব্যক্তিগত প্রমাণের তালিকা")}
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">{t("Owner & reviewer only", "শুধু মালিক ও পর্যালোচক")}</span>
          </div>

          <div className="space-y-3">
            {claim.evidence.map((ev: any) => (
              <div key={ev.id} className="p-3.5 rounded-xl border border-[#DCE8E2] bg-[#F7FAF8] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-[#006A4E] shrink-0" />
                    <span className="font-bold text-xs text-[#0F1F18] truncate">{ev.original_filename}</span>
                    <span className="font-mono text-[10px] text-slate-500">({ev.id})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openSignedPreview(ev.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#006A4E] hover:underline cursor-pointer shrink-0"
                  >
                    <span>{t("Signed Preview", "নিরাপদ প্রিভিউ")}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 bg-white rounded-lg p-2.5 border border-[#E8F0EC]">
                  {ev.extracted_text_preview}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#006A4E]" />
            <h2 className="text-base font-bold text-[#0F1F18]">
              {t("Add Private Evidence", "ব্যক্তিগত প্রমাণ যোগ করুন")}
            </h2>
          </div>
          <form onSubmit={handleUploadEvidence} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t("Evidence Type", "প্রমাণের ধরন")}</label>
              <select
                value={evidenceKind}
                onChange={(e) => setEvidenceKind(e.target.value)}
                className="w-full rounded-xl border border-[#CBE0D6] bg-white px-3 py-2 text-xs"
              >
                <option value="portfolio">Portfolio / Project Summary</option>
                <option value="repo">Public Repository Excerpt</option>
                <option value="certificate">Certificate / Training Record</option>
                <option value="document">Workshop / Feedback Document</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t("Evidence Description / Text Excerpt", "প্রমাণের বিবরণ বা টেক্সট")}
              </label>
              <textarea
                rows={4}
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
                placeholder={t(
                  "e.g. Integrated Firebase Auth and Cloud Firestore stream listeners for community study groups...",
                  "উদাহরণ: ফায়ারবেস অথ এবং ক্লাউড ফায়ারস্টোর ইন্টিগ্রেশন বিবরণ..."
                )}
                className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-xs focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t("Optional File (PDF, PNG, JPG, TXT — max 10MB)", "ঐচ্ছিক ফাইল (সর্বোচ্চ ১০ এমবি)")}
              </label>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#E6F3EF] file:text-[#00523C] file:font-bold"
              />
            </div>
            <button
              type="submit"
              disabled={uploading}
              className="w-full py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {uploading ? t("Scanning & Uploading...", "আপলোড হচ্ছে...") : t("Upload Private Evidence", "ব্যক্তিগত প্রমাণ আপলোড করুন")}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

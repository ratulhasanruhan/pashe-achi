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
  Plus,
  Scale,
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

  // Evidence upload drawer
  const [showUpload, setShowUpload] = useState(false);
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
      setError(err.message || "Could not load skill");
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
      setShowUpload(false);
      setNotice(t("Private evidence added.", "ব্যক্তিগত প্রমাণ যুক্ত হয়েছে।"));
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
      setNotice(t("AI rubric review complete.", "এআই রুব্রিক পর্যালোচনা সম্পন্ন হয়েছে।"));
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
      setNotice(t("Appeal sent for human review.", "মানব পর্যালোচনার জন্য আপিল জমা হয়েছে।"));
      await loadClaim();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!claim && error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-3">
        <p className="text-sm text-red-700 font-medium">{error}</p>
        <Link href="/dashboard?tab=skills" className="text-xs font-semibold text-[#006A4E] hover:underline">
          ← {t("Back to Skills", "দক্ষতায় ফিরুন")}
        </Link>
      </div>
    );
  }

  if (!claim) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-500">Loading...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link href="/dashboard?tab=skills" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t("Skills", "দক্ষতা")}</span>
      </Link>

      {error && <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">{error}</div>}
      {notice && <div className="px-4 py-3 rounded-xl bg-[#E8F4F0] border border-[#006A4E]/25 text-[#00523C] text-xs font-medium">{notice}</div>}

      {/* Header */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">
              {lang === "bn" && claim.skill_name_bn ? claim.skill_name_bn : claim.skill_name}
            </h1>
            <SkillStatusBadge status={claim.status} orgName={claim.verified_org_name} />
          </div>
          <p className="text-xs text-slate-500">{claim.description}</p>
        </div>

        <button
          type="button"
          onClick={handleRunAiReview}
          disabled={runningAi || claim.evidence.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Bot className="w-4 h-4" />
          <span>{runningAi ? t("Reviewing...", "পর্যালোচনা চলছে...") : t("Run AI Review", "এআই পর্যালোচনা চালান")}</span>
        </button>
      </section>

      {/* Assessments */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            {t("Rubric Reviews", "রুব্রিক পর্যালোচনা")}
          </h2>
          <span className="text-xs text-slate-400">
            {t("AI assists · humans decide", "এআই সহায়তা করে · মানুষ সিদ্ধান্ত নেয়")}
          </span>
        </div>

        {claim.assessments.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">
            {t(
              "No review yet. Click 'Run AI Review' above to check your evidence against the rubric.",
              "এখনো কোনো পর্যালোচনা নেই। উপরের বোতামে ক্লিক করুন।"
            )}
          </p>
        ) : (
          <div className="space-y-4">
            {claim.assessments.map((a: any) => (
              <div key={a.assessment_id} className="rounded-xl border border-slate-200/80 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{a.status}</span>
                    <span className="font-mono text-slate-400">{a.rubric_version}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppealTargetId(a.assessment_id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#006A4E] cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>{t("Appeal", "আপিল")}</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-400 border-b border-slate-100">
                      <tr>
                        <th className="py-2 pr-3 font-medium">{t("Criterion", "মানদণ্ড")}</th>
                        <th className="py-2 pr-3 font-medium">{t("Level", "স্তর")}</th>
                        <th className="py-2 pr-3 font-medium">{t("Evidence", "প্রমাণ")}</th>
                        <th className="py-2 font-medium">{t("Note", "মন্তব্য")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {a.criteria.map((c: any) => (
                        <tr key={c.key}>
                          <td className="py-2.5 pr-3 font-mono font-medium text-slate-800">{c.key}</td>
                          <td className="py-2.5 pr-3">
                            <RubricLevelBadge level={c.level} />
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-[11px] text-[#006A4E]">
                            {c.evidence_ids.length > 0 ? c.evidence_ids.join(", ") : "—"}
                          </td>
                          <td className="py-2.5 text-slate-600">{c.observable_note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {a.missing_evidence?.length > 0 && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      <strong>{t("Missing:", "অনুপস্থিত:")}</strong> {a.missing_evidence.join(" · ")}
                    </span>
                  </div>
                )}

                {a.inconsistencies?.length > 0 && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{a.inconsistencies.join(" · ")}</span>
                  </div>
                )}

                <p className="text-xs text-slate-500">
                  <strong className="text-slate-700">{t("Next:", "পরবর্তী:")}</strong> {a.recommended_next_step}
                </p>
              </div>
            ))}
          </div>
        )}

        {appealTargetId && (
          <form onSubmit={submitAppeal} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="text-xs font-semibold text-slate-900">{t("Submit Appeal", "আপিল জমা দিন")}</div>
            <input
              type="text"
              required
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              placeholder={t("Why should this be reconsidered?", "কেন পুনর্বিবেচনা প্রয়োজন?")}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={appealExtra}
              onChange={(e) => setAppealExtra(e.target.value)}
              placeholder={t("Optional extra details...", "অতিরিক্ত বিবরণ...")}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <div className="flex items-center gap-2">
              <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#006A4E] text-white text-xs font-semibold cursor-pointer">
                {t("Submit", "জমা দিন")}
              </button>
              <button
                type="button"
                onClick={() => setAppealTargetId(null)}
                className="px-3 py-1.5 text-xs text-slate-500 cursor-pointer"
              >
                {t("Cancel", "বাতিল")}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Private Evidence */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {t("Private Evidence", "ব্যক্তিগত প্রমাণ")} ({claim.evidence.length})
            </h2>
            <p className="text-xs text-slate-400">
              {t("Only visible to you and reviewers.", "কেবল আপনি এবং পর্যালোচকদের জন্য দৃশ্যমান।")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowUpload((s) => !s)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/70 text-slate-800 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("Add Evidence", "প্রমাণ যোগ করুন")}</span>
          </button>
        </div>

        {showUpload && (
          <form onSubmit={handleUploadEvidence} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <select
              value={evidenceKind}
              onChange={(e) => setEvidenceKind(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <option value="portfolio">Portfolio / Project Summary</option>
              <option value="repo">Repository Excerpt</option>
              <option value="certificate">Certificate / Training</option>
              <option value="document">Workshop Document</option>
            </select>
            <textarea
              rows={3}
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              placeholder={t("Describe what you built or attach a file...", "আপনার কাজের বিবরণ লিখুন...")}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-white file:border file:border-slate-200 file:text-slate-700 file:font-semibold"
            />
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 rounded-lg bg-[#006A4E] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {uploading ? t("Uploading...", "আপলোড হচ্ছে...") : t("Save Evidence", "প্রমাণ সংরক্ষণ করুন")}
            </button>
          </form>
        )}

        <div className="divide-y divide-slate-100">
          {claim.evidence.map((ev: any) => (
            <div key={ev.id} className="py-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="font-medium text-xs text-slate-900 truncate">{ev.original_filename}</span>
                  <span className="font-mono text-[10px] text-slate-400">{ev.id}</span>
                </div>
                <button
                  type="button"
                  onClick={() => openSignedPreview(ev.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer shrink-0"
                >
                  <span>{t("Open", "খুলুন")}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs text-slate-500 pl-6">{ev.extracted_text_preview}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

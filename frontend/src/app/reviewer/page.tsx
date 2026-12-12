"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { RubricLevelBadge, SkillStatusBadge } from "@/components/StatusBadge";

export default function ReviewerConsolePage() {
  const { user, t, switchPersona } = useApp();
  const [queue, setQueue] = useState<any>(null);
  const [partnerData, setPartnerData] = useState<any>(null);
  const [tab, setTab] = useState<"assessments" | "appeals" | "partner">("assessments");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadConsole = useCallback(async () => {
    if (!user) return;
    setBanner(null);
    try {
      if (user.role === "reviewer" || user.role === "admin") {
        const q = await apiFetch("/api/v1/reviewer/queue");
        setQueue(q);
      } else {
        setQueue(null);
      }
      if (user.role === "org_verifier" || user.role === "admin") {
        const p = await apiFetch("/api/v1/partner/claims");
        setPartnerData(p);
        if (user.role === "org_verifier") setTab("partner");
      } else {
        setPartnerData(null);
      }
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  }, [user]);

  useEffect(() => {
    loadConsole();
  }, [loadConsole]);

  const handleDecision = async (assessmentId: string, decision: "APPROVE_PRACTICAL" | "MORE_EVIDENCE" | "REJECT") => {
    try {
      const res = await apiFetch(`/api/v1/reviewer/assessments/${assessmentId}/decision`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          reason_code: decision,
          note: notes[assessmentId] || "Reviewed against rubric.",
        }),
      });
      setBanner({ type: "success", text: `Saved (${res.claim_status}).` });
      await loadConsole();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handleResolveAppeal = async (appealId: string, status: "RESOLVED" | "DISMISSED") => {
    try {
      await apiFetch(`/api/v1/reviewer/appeals/${appealId}/resolve`, {
        method: "POST",
        body: JSON.stringify({ status, resolution_note: `Appeal ${status.toLowerCase()}.` }),
      });
      setBanner({ type: "success", text: `Appeal ${status.toLowerCase()}.` });
      await loadConsole();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handlePartnerVerify = async (claimId: string) => {
    try {
      const res = await apiFetch("/api/v1/partner/verify", {
        method: "POST",
        body: JSON.stringify({
          claim_id: claimId,
          evidence_ref: "ORG-ATTEST-2026",
          note: "Verified by partner organization.",
        }),
      });
      setBanner({ type: "success", text: `Partner verified by ${res.verified_org_name}.` });
      await loadConsole();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const openSignedPreview = async (evidenceId: string) => {
    try {
      const res = await apiFetch<{ download_path: string }>(`/api/v1/evidence/${evidenceId}/signed-url`);
      window.open(res.download_path, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  if (!user) return null;

  const canAccess = user.role === "reviewer" || user.role === "org_verifier" || user.role === "admin";

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t("Reviewer & Partner", "পর্যালোচক ও অংশীদার")}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {t("Review AI-flagged skills, appeals, and partner attestations.", "দক্ষতা পর্যালোচনা, আপিল ও অংশীদার যাচাই।")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => switchPersona("user_nusrat")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              user.role === "reviewer" ? "bg-[#006A4E] text-white border-[#006A4E]" : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            Nusrat (Reviewer)
          </button>
          <button
            type="button"
            onClick={() => switchPersona("user_partner_abc")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              user.role === "org_verifier" ? "bg-[#006A4E] text-white border-[#006A4E]" : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            ABC Youth Club
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium ${
            banner.type === "success" ? "bg-[#E8F4F0] border-[#006A4E]/25 text-[#00523C]" : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {banner.text}
        </div>
      )}

      {!canAccess ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <ShieldAlert className="w-7 h-7 text-amber-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">{t("Switch to Reviewer or Partner above", "উপরে পর্যালোচক বা অংশীদার ভূমিকা নির্বাচন করুন")}</p>
        </div>
      ) : (
        <>
          <div className="border-b border-slate-200 flex items-center gap-1">
            {queue && (
              <>
                <button
                  type="button"
                  onClick={() => setTab("assessments")}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 cursor-pointer ${
                    tab === "assessments" ? "border-[#006A4E] text-[#006A4E] font-semibold" : "border-transparent text-slate-500"
                  }`}
                >
                  {t("Queue", "অপেক্ষমাণ")} ({queue.assessments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("appeals")}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 cursor-pointer ${
                    tab === "appeals" ? "border-[#006A4E] text-[#006A4E] font-semibold" : "border-transparent text-slate-500"
                  }`}
                >
                  {t("Appeals & Flags", "আপিল ও সতর্কতা")} ({queue.appeals.length + queue.anomaly_flags.length})
                </button>
              </>
            )}
            {partnerData && (
              <button
                type="button"
                onClick={() => setTab("partner")}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 cursor-pointer ${
                  tab === "partner" ? "border-[#006A4E] text-[#006A4E] font-semibold" : "border-transparent text-slate-500"
                }`}
              >
                {t("Partner Verify", "অংশীদার যাচাই")} ({partnerData.claims.length})
              </button>
            )}
          </div>

          {tab === "assessments" && queue && (
            <div className="space-y-4">
              {queue.assessments.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-500">
                  {t("No pending assessments. Run an AI review on a skill first.", "কোনো অপেক্ষমাণ মূল্যায়ন নেই।")}
                </div>
              ) : (
                queue.assessments.map((a: any) => (
                  <div key={a.assessment_id} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm text-slate-900">{a.volunteer_name}</span>
                        <span className="text-xs text-slate-500"> · {a.skill_name}</span>
                      </div>
                      <span className="text-xs font-medium text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">
                        {a.outcome}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {a.criteria.map((c: any) => (
                        <div key={c.key} className="bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1 text-xs flex items-center gap-1.5">
                          <span className="font-mono">{c.key}</span>
                          <RubricLevelBadge level={c.level} />
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {a.evidence.map((ev: any) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => openSignedPreview(ev.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[#006A4E] font-medium hover:bg-slate-50 cursor-pointer"
                        >
                          <span>{ev.original_filename}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder={t("Reviewer note...", "মন্তব্য...")}
                        value={notes[a.assessment_id] || ""}
                        onChange={(e) => setNotes((p) => ({ ...p, [a.assessment_id]: e.target.value }))}
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDecision(a.assessment_id, "APPROVE_PRACTICAL")}
                          className="px-3 py-1.5 rounded-lg bg-[#006A4E] text-white text-xs font-semibold cursor-pointer"
                        >
                          {t("Approve", "অনুমোদন")}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(a.assessment_id, "MORE_EVIDENCE")}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold cursor-pointer"
                        >
                          {t("More Evidence", "আরও প্রমাণ")}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(a.assessment_id, "REJECT")}
                          className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold cursor-pointer"
                        >
                          {t("Reject", "প্রত্যাখ্যান")}
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "appeals" && queue && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">{t("Appeals", "আপিল")}</h2>
                {queue.appeals.length === 0 ? (
                  <p className="text-xs text-slate-500">{t("No open appeals.", "কোনো আপিল নেই।")}</p>
                ) : (
                  queue.appeals.map((ap: any) => (
                    <div key={ap.id} className="p-3 rounded-xl bg-slate-50 space-y-2 text-xs">
                      <div className="font-semibold text-slate-900">{ap.reason}</div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => handleResolveAppeal(ap.id, "RESOLVED")} className="px-3 py-1 rounded-lg bg-[#006A4E] text-white font-semibold cursor-pointer">
                          Resolve
                        </button>
                        <button type="button" onClick={() => handleResolveAppeal(ap.id, "DISMISSED")} className="px-3 py-1 rounded-lg bg-slate-200 text-slate-800 font-semibold cursor-pointer">
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">{t("Anomaly Flags", "অসঙ্গতি সতর্কতা")}</h2>
                {queue.anomaly_flags.length === 0 ? (
                  <p className="text-xs text-slate-500">{t("No anomalies flagged.", "কোনো অসঙ্গতি নেই।")}</p>
                ) : (
                  queue.anomaly_flags.map((f: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
                      <div className="font-semibold text-amber-950 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{f.flag_type} ({f.confirmed_count} tasks)</span>
                      </div>
                      <p className="text-amber-900">{f.action_required}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === "partner" && partnerData && (
            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 divide-y divide-slate-100">
              {partnerData.claims.map((c: any) => (
                <div key={c.claim_id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900">{c.volunteer_name}</span>
                    <span className="text-xs text-slate-500">· {c.skill_name}</span>
                    <SkillStatusBadge status={c.status} orgName={c.verified_org_name} />
                  </div>
                  {c.status !== "PARTNER_VERIFIED" ? (
                    <button
                      type="button"
                      onClick={() => handlePartnerVerify(c.claim_id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#006A4E] text-white text-xs font-semibold cursor-pointer self-start"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t("Verify", "যাচাই করুন")}</span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#006A4E]">{t("Verified", "যাচাইকৃত")}</span>
                  )}
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

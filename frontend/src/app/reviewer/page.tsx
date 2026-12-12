"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ExternalLink,
  Scale,
  ShieldAlert,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { RubricLevelBadge, SkillStatusBadge } from "@/components/StatusBadge";

export default function ReviewerConsolePage() {
  const { user, t, switchPersona } = useApp();
  const [queue, setQueue] = useState<any>(null);
  const [partnerData, setPartnerData] = useState<any>(null);
  const [reasonCodes, setReasonCodes] = useState<Record<string, string>>({});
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
          reason_code: reasonCodes[assessmentId] || decision,
          note: notes[assessmentId] || "Reviewed evidence against published rubric.",
        }),
      });
      setBanner({
        type: "success",
        text: `Decision '${decision}' recorded in audit log. Claim status: ${res.claim_status}.`,
      });
      await loadConsole();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handleResolveAppeal = async (appealId: string, status: "RESOLVED" | "DISMISSED") => {
    try {
      await apiFetch(`/api/v1/reviewer/appeals/${appealId}/resolve`, {
        method: "POST",
        body: JSON.stringify({
          status,
          resolution_note: notes[appealId] || `Appeal ${status.toLowerCase()} by independent reviewer.`,
        }),
      });
      setBanner({ type: "success", text: `Appeal ${status} and audited.` });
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
          note: "Verified by authorized partner organization verifier.",
        }),
      });
      setBanner({
        type: "success",
        text: `Skill attested as PARTNER_VERIFIED by ${res.verified_org_name}.`,
      });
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-[#DCE8E2] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006A4E] bg-[#E6F3EF] px-3 py-1 rounded-full">
            <Users className="w-3.5 h-3.5" />
            <span>{t("Reviewer & Partner Verification Console", "পর্যালোচক ও অংশীদার যাচাই কনসোল")}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#0F1F18]">
            {t("Human-in-the-Loop Trust Operations", "মানব পর্যালোচনা ও অংশীদার যাচাই")}
          </h1>
          <p className="text-xs text-slate-600">
            {t(
              "Every decision is logged with reviewer ID, reason code, timestamp, and rubric version. Historical evidence is never silently edited.",
              "প্রতিটি সিদ্ধান্ত পর্যালোচক আইডি, কারণ কোড ও সময়সহ অডিট লগে সংরক্ষিত হয়।"
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchPersona("user_nusrat")}
            className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              user.role === "reviewer"
                ? "bg-[#006A4E] text-white border-[#006A4E]"
                : "bg-[#F7FAF8] text-slate-700 border-[#CBE0D6]"
            }`}
          >
            Nusrat (Moderator / Reviewer)
          </button>
          <button
            type="button"
            onClick={() => switchPersona("user_partner_abc")}
            className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              user.role === "org_verifier"
                ? "bg-[#006A4E] text-white border-[#006A4E]"
                : "bg-[#F7FAF8] text-slate-700 border-[#CBE0D6]"
            }`}
          >
            ABC Youth Club (Partner Verifier)
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-semibold ${
            banner.type === "success"
              ? "bg-[#E6F3EF] border-[#006A4E]/40 text-[#00523C]"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {banner.text}
        </div>
      )}

      {!canAccess && (
        <div className="bg-white rounded-2xl border border-[#DCE8E2] p-8 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
          <h2 className="text-lg font-bold text-[#0F1F18]">
            {t("Reviewer or Partner Role Required", "পর্যালোচক বা অংশীদার ভূমিকা প্রয়োজন")}
          </h2>
          <p className="text-sm text-slate-600">
            {t(
              "You are currently signed in as a volunteer/requester. Use the buttons above to switch to Nusrat (Reviewer) or ABC Youth Club (Partner Verifier).",
              "পর্যালোচনা কনসোল দেখতে উপরের বোতাম থেকে নুসরাত বা এবিসি ইয়ুথ ক্লাব নির্বাচন করুন।"
            )}
          </p>
        </div>
      )}

      {/* Reviewer Queue */}
      {queue && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F1F18]">
              {t("Pending AI-Flagged Skill Assessments", "অপেক্ষমাণ এআই-সহায়তায় দক্ষতা মূল্যায়ন")} ({queue.assessments.length})
            </h2>

            {queue.assessments.length === 0 ? (
              <p className="text-xs text-slate-500">
                {t(
                  "No pending assessments in queue. Run an AI review on Ayesha's Flutter claim to populate the queue!",
                  "কোনো অপেক্ষমাণ মূল্যায়ন নেই। আয়েশার ফ্লাটার দাবিতে এআই পর্যালোচনা চালিয়ে দেখুন।"
                )}
              </p>
            ) : (
              <div className="space-y-4">
                {queue.assessments.map((a: any) => (
                  <div key={a.assessment_id} className="rounded-xl border border-[#DCE8E2] bg-[#F7FAF8] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm text-[#0F1F18]">{a.volunteer_name}</span>
                        <span className="text-xs text-slate-500"> · {a.skill_name} ({a.category}) · </span>
                        <span className="font-mono text-xs text-slate-600">{a.rubric_version}</span>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-900">
                        AI Suggestion: {a.outcome}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {a.criteria.map((c: any) => (
                        <div key={c.key} className="bg-white border border-[#E2ECE7] rounded-lg px-2.5 py-1.5 text-xs flex items-center gap-2">
                          <span className="font-mono font-semibold">{c.key}</span>
                          <RubricLevelBadge level={c.level} />
                        </div>
                      ))}
                    </div>

                    {a.inconsistencies?.length > 0 && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{a.inconsistencies.join(" · ")}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-slate-600">{t("Evidence:", "প্রমাণ:")}</span>
                      {a.evidence.map((ev: any) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => openSignedPreview(ev.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#CBE0D6] text-[#006A4E] font-semibold hover:bg-[#E6F3EF] cursor-pointer"
                        >
                          <span>{ev.original_filename}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-[#E2ECE7] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        placeholder="Reason code (e.g. RUBRIC_MET)"
                        value={reasonCodes[a.assessment_id] || ""}
                        onChange={(e) => setReasonCodes((p) => ({ ...p, [a.assessment_id]: e.target.value }))}
                        className="rounded-lg border border-[#CBE0D6] bg-white px-3 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Reviewer note..."
                        value={notes[a.assessment_id] || ""}
                        onChange={(e) => setNotes((p) => ({ ...p, [a.assessment_id]: e.target.value }))}
                        className="flex-1 rounded-lg border border-[#CBE0D6] bg-white px-3 py-1.5 text-xs"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDecision(a.assessment_id, "APPROVE_PRACTICAL")}
                          className="px-3 py-1.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold cursor-pointer"
                        >
                          {t("Approve (Demonstrated)", "অনুমোদন")}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(a.assessment_id, "MORE_EVIDENCE")}
                          className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold cursor-pointer"
                        >
                          {t("More Evidence", "আরও প্রমাণ")}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(a.assessment_id, "REJECT")}
                          className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-900 text-xs font-bold cursor-pointer"
                        >
                          {t("Reject", "প্রত্যাখ্যান")}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Appeals & P2 Anomaly Flags */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-[#0F1F18]">
                <Scale className="w-4 h-4 text-[#006A4E]" />
                <span>{t("Open Volunteer Appeals", "অপেক্ষমাণ আপিল")} ({queue.appeals.length})</span>
              </div>
              {queue.appeals.length === 0 ? (
                <p className="text-xs text-slate-500">{t("No open appeals.", "কোনো অপেক্ষমাণ আপিল নেই।")}</p>
              ) : (
                queue.appeals.map((ap: any) => (
                  <div key={ap.id} className="p-3.5 rounded-xl bg-[#F7FAF8] border border-[#DCE8E2] space-y-2 text-xs">
                    <div className="font-bold text-[#0F1F18]">{ap.reason}</div>
                    {ap.additional_evidence_text && <p className="text-slate-600">{ap.additional_evidence_text}</p>}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleResolveAppeal(ap.id, "RESOLVED")}
                        className="px-3 py-1 rounded-lg bg-[#006A4E] text-white font-bold cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveAppeal(ap.id, "DISMISSED")}
                        className="px-3 py-1 rounded-lg bg-slate-200 text-slate-800 font-bold cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-[#0F1F18]">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>{t("P2 Abuse Anomaly Flags (Advisory Only)", "অসঙ্গতি সতর্কতা (শুধু মানব পর্যালোচনা)")}</span>
              </div>
              {queue.anomaly_flags.length === 0 ? (
                <p className="text-xs text-slate-500">{t("No anomalous interaction patterns flagged.", "কোনো অসঙ্গতি পাওয়া যায়নি।")}</p>
              ) : (
                queue.anomaly_flags.map((f: any, idx: number) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs space-y-1">
                    <div className="font-bold text-amber-950">
                      {f.flag_type} ({f.severity}) — {f.confirmed_count} confirmed tasks between same pair
                    </div>
                    <div className="text-amber-900">{f.action_required}</div>
                  </div>
                ))
              )}
            </section>
          </div>
        </div>
      )}

      {/* P2 Partner Organization Verification Panel */}
      {partnerData && (
        <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#006A4E]" />
              <h2 className="text-base font-bold text-[#0F1F18]">
                {t("Partner Organization Attestations", "অংশীদার সংস্থা যাচাইকরণ")}
                {partnerData.organization && ` — ${partnerData.organization.name}`}
              </h2>
            </div>
            {partnerData.organization && (
              <span className="text-xs font-semibold text-[#00523C] bg-[#E6F3EF] px-2.5 py-1 rounded-full">
                Delegated: {partnerData.organization.delegated_categories.join(", ")}
              </span>
            )}
          </div>

          <div className="divide-y divide-[#EDF3F0]">
            {partnerData.claims.map((c: any) => (
              <div key={c.claim_id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#0F1F18]">{c.volunteer_name}</span>
                    <span className="text-xs text-slate-600">— {c.skill_name} ({c.category})</span>
                    <SkillStatusBadge status={c.status} orgName={c.verified_org_name} />
                  </div>
                  <div className="text-xs text-slate-500">{c.evidence_count} evidence item(s)</div>
                </div>
                {c.status !== "PARTNER_VERIFIED" ? (
                  <button
                    type="button"
                    onClick={() => handlePartnerVerify(c.claim_id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t("Attest as Partner Verified", "অংশীদার যাচাই করুন")}</span>
                  </button>
                ) : (
                  <span className="text-xs font-bold text-[#006A4E]">{t("Already Partner Verified", "ইতিমধ্যে যাচাইকৃত")}</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

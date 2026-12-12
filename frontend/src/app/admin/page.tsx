"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  ExternalLink,
  Play,
  Shield,
  ShieldAlert,
  Sliders,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredentialStatusBadge } from "@/components/StatusBadge";

export default function AdminConsolePage() {
  const { user, t, switchPersona } = useApp();
  const [overview, setOverview] = useState<any>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Versioned Badge Rule Editor state
  const [ruleSlug, setRuleSlug] = useState("COMMUNITY_BUILDER_10");
  const [ruleName, setRuleName] = useState("Community Builder");
  const [ruleVersion, setRuleVersion] = useState("1.1");
  const [minTasks, setMinTasks] = useState(10);
  const [previewResults, setPreviewResults] = useState<any[] | null>(null);

  const loadOverview = useCallback(async () => {
    if (!user || user.role !== "admin") {
      setOverview(null);
      return;
    }
    try {
      const data = await apiFetch("/api/v1/admin/overview");
      setOverview(data);
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  }, [user]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleEvaluateAll = async () => {
    try {
      const res = await apiFetch("/api/v1/admin/badges/evaluate", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setBanner({
        type: "success",
        text: `Evaluated ${res.evaluated_users} volunteer(s). Newly awarded: ${res.newly_awarded.length}.`,
      });
      await loadOverview();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handleCredentialTransition = async (credId: string, action: "suspend" | "revoke" | "reactivate") => {
    try {
      const res = await apiFetch(`/api/v1/admin/credentials/${credId}/${action}`, {
        method: "POST",
        body: JSON.stringify({
          reason_code: `ADMIN_${action.toUpperCase()}`,
          internal_note: `Triggered via Admin Console (${action}).`,
        }),
      });
      setBanner({
        type: "success",
        text: `Credential ${credId} transitioned from ${res.previous_status} to ${res.status}. Public verifier reflects this immediately.`,
      });
      await loadOverview();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handlePreviewRule = async () => {
    try {
      const res = await apiFetch<{ preview_results: any[] }>("/api/v1/admin/badges/preview", {
        method: "POST",
        body: JSON.stringify({
          criteria_json: { rule_type: "confirmed_tasks_min", min_tasks: Number(minTasks) },
          rule_version: ruleVersion,
        }),
      });
      setPreviewResults(res.preview_results);
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handlePublishRuleVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/v1/admin/badges", {
        method: "POST",
        body: JSON.stringify({
          slug: ruleSlug,
          name: ruleName,
          family: "Contribution milestones",
          description: `Updated threshold rule requiring at least ${minTasks} confirmed tasks.`,
          criteria_text: `At least ${minTasks} distinct requester-confirmed completed tasks.`,
          criteria_json: { rule_type: "confirmed_tasks_min", min_tasks: Number(minTasks) },
          rule_version: ruleVersion,
        }),
      });
      setBanner({
        type: "success",
        text: `Published ${ruleSlug} v${ruleVersion}. Previously issued credentials keep their historical rule version intact.`,
      });
      setPreviewResults(null);
      await loadOverview();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-[#DCE8E2] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006A4E] bg-[#E6F3EF] px-3 py-1 rounded-full">
            <Shield className="w-3.5 h-3.5" />
            <span>{t("Administrator Console", "অ্যাডমিন কনসোল")}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#0F1F18]">
            {t("Badge Rules, Credential Lifecycle & Audit Trail", "ব্যাজ নিয়ম, ক্রেডেনশিয়াল ও অডিট লগ")}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {user.role !== "admin" ? (
            <button
              type="button"
              onClick={() => switchPersona("user_admin")}
              className="px-4 py-2 rounded-xl bg-[#006A4E] text-white text-xs font-bold cursor-pointer"
            >
              {t("Switch to PasheAchi Admin", "অ্যাডমিন ভূমিকায় যান")}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEvaluateAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{t("Run Deterministic Badge Evaluator", "ব্যাজ ইঞ্জিন চালান")}</span>
            </button>
          )}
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

      {user.role !== "admin" && (
        <div className="bg-white rounded-2xl border border-[#DCE8E2] p-8 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
          <h2 className="text-lg font-bold text-[#0F1F18]">{t("Administrator Access Required", "অ্যাডমিন অনুমোদন প্রয়োজন")}</h2>
          <p className="text-sm text-slate-600">
            {t(
              "RBAC blocks non-admin roles from modifying badge rules or revoking credentials. Click 'Switch to PasheAchi Admin' above.",
              "অ্যাডমিন কনসোল দেখতে উপরের বোতাম থেকে অ্যাডমিন ভূমিকায় যান।"
            )}
          </p>
        </div>
      )}

      {overview && (
        <>
          {/* Issued Credentials Lifecycle Management */}
          <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#006A4E]" />
              <h2 className="text-base font-bold text-[#0F1F18]">
                {t("Issued Signed Credentials (Suspend / Revoke / Reactivate)", "ইস্যুকৃত স্বাক্ষরিত ক্রেডেনশিয়াল")}
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EDF5F1] text-slate-700">
                  <tr>
                    <th className="p-2.5 font-bold">Credential ID</th>
                    <th className="p-2.5 font-bold">Badge</th>
                    <th className="p-2.5 font-bold">Recipient</th>
                    <th className="p-2.5 font-bold">Version</th>
                    <th className="p-2.5 font-bold">Status</th>
                    <th className="p-2.5 font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF3F0]">
                  {overview.credentials.map((c: any) => (
                    <tr key={c.id}>
                      <td className="p-2.5 font-mono">
                        <Link href={`/verify/${c.id}`} className="text-[#006A4E] font-bold hover:underline inline-flex items-center gap-1">
                          <span>{c.id}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                      <td className="p-2.5 font-semibold text-[#0F1F18]">{c.badge_name}</td>
                      <td className="p-2.5 text-slate-600">{c.recipient_name}</td>
                      <td className="p-2.5 font-mono">v{c.criteria_version}</td>
                      <td className="p-2.5">
                        <CredentialStatusBadge status={c.status} />
                      </td>
                      <td className="p-2.5">
                        <div className="flex items-center gap-1.5">
                          {c.status === "ACTIVE" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCredentialTransition(c.id, "suspend")}
                                className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold cursor-pointer"
                              >
                                Suspend
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCredentialTransition(c.id, "revoke")}
                                className="px-2.5 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-red-900 font-bold cursor-pointer"
                              >
                                Revoke
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleCredentialTransition(c.id, "reactivate")}
                              className="px-2.5 py-1 rounded-lg bg-[#E6F3EF] hover:bg-[#d2eae3] text-[#00523C] font-bold cursor-pointer"
                            >
                              Reactivate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Versioned Badge Rule Editor */}
          <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#006A4E]" />
              <h2 className="text-base font-bold text-[#0F1F18]">
                {t("Admin Badge Rule Editor (Versioned — Preview Before Publish)", "সংস্করণযুক্ত ব্যাজ নিয়ম সম্পাদক")}
              </h2>
            </div>

            <form onSubmit={handlePublishRuleVersion} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Badge Slug</label>
                <input
                  type="text"
                  value={ruleSlug}
                  onChange={(e) => setRuleSlug(e.target.value)}
                  className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Display Name</label>
                <input
                  type="text"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">New Rule Version</label>
                <input
                  type="text"
                  value={ruleVersion}
                  onChange={(e) => setRuleVersion(e.target.value)}
                  className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Min Confirmed Tasks</label>
                <input
                  type="number"
                  min={1}
                  value={minTasks}
                  onChange={(e) => setMinTasks(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#CBE0D6] px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-4 flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePreviewRule}
                  className="px-4 py-2 rounded-xl border border-[#CBE0D6] bg-[#F7FAF8] hover:bg-[#E6F3EF] text-xs font-bold text-[#00523C] cursor-pointer"
                >
                  {t("Preview Rule Against Volunteers", "ভলান্টিয়ারদের উপর প্রিভিউ করুন")}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold cursor-pointer"
                >
                  {t("Publish New Rule Version", "নতুন নিয়ম সংস্করণ প্রকাশ করুন")}
                </button>
              </div>
            </form>

            {previewResults && (
              <div className="p-3.5 rounded-xl bg-[#F7FAF8] border border-[#DCE8E2] text-xs space-y-1.5">
                <div className="font-bold text-[#0F1F18]">Dry-Run Preview Results:</div>
                {previewResults.map((r) => (
                  <div key={r.user_id} className="flex items-center justify-between">
                    <span>{r.display_name}</span>
                    <span className={`font-bold ${r.eligible ? "text-[#006A4E]" : "text-slate-500"}`}>
                      {r.eligible ? "ELIGIBLE" : "NOT ELIGIBLE"} ({r.summary.confirmed_tasks}/{r.summary.required_tasks} tasks)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Immutable Audit Log */}
          <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-3">
            <h2 className="text-base font-bold text-[#0F1F18]">
              {t("Immutable Audit Trail (Latest 50 Events)", "অপরিবর্তনীয় অডিট লগ")}
            </h2>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EDF5F1] text-slate-700 sticky top-0">
                  <tr>
                    <th className="p-2 font-bold">Time</th>
                    <th className="p-2 font-bold">Actor</th>
                    <th className="p-2 font-bold">Action</th>
                    <th className="p-2 font-bold">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF3F0]">
                  {overview.audit_logs.map((l: any) => (
                    <tr key={l.id}>
                      <td className="p-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(l.created_at).toLocaleTimeString()}
                      </td>
                      <td className="p-2 font-mono text-[11px]">{l.actor_type}:{l.actor_id}</td>
                      <td className="p-2 font-bold text-[#00523C]">{l.action}</td>
                      <td className="p-2 font-mono text-[11px] text-slate-600">
                        {l.target_type}:{l.target_id}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

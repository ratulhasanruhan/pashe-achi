"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Play, ShieldAlert } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredentialStatusBadge } from "@/components/StatusBadge";

export default function AdminConsolePage() {
  const { user, t, switchPersona } = useApp();
  const [overview, setOverview] = useState<any>(null);
  const [tab, setTab] = useState<"credentials" | "rules" | "audit">("credentials");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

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
      const res = await apiFetch("/api/v1/admin/badges/evaluate", { method: "POST", body: JSON.stringify({}) });
      setBanner({ type: "success", text: `Evaluated ${res.evaluated_users} user(s). Newly awarded: ${res.newly_awarded.length}.` });
      await loadOverview();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handleCredentialTransition = async (credId: string, action: "suspend" | "revoke" | "reactivate") => {
    try {
      const res = await apiFetch(`/api/v1/admin/credentials/${credId}/${action}`, {
        method: "POST",
        body: JSON.stringify({ reason_code: `ADMIN_${action.toUpperCase()}`, internal_note: `Admin ${action}` }),
      });
      setBanner({ type: "success", text: `${credId} → ${res.status}.` });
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
          description: `Requires at least ${minTasks} confirmed tasks.`,
          criteria_text: `At least ${minTasks} requester-confirmed tasks.`,
          criteria_json: { rule_type: "confirmed_tasks_min", min_tasks: Number(minTasks) },
          rule_version: ruleVersion,
        }),
      });
      setBanner({ type: "success", text: `Published ${ruleSlug} v${ruleVersion}.` });
      setPreviewResults(null);
      await loadOverview();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t("Admin", "অ্যাডমিন")}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {t("Credentials, versioned badge rules, and audit trail.", "ক্রেডেনশিয়াল, ব্যাজ নিয়ম এবং অডিট লগ।")}
          </p>
        </div>

        {user.role !== "admin" ? (
          <button
            type="button"
            onClick={() => switchPersona("user_admin")}
            className="px-4 py-2 rounded-xl bg-[#006A4E] text-white text-xs font-semibold cursor-pointer self-start"
          >
            {t("Switch to Admin", "অ্যাডমিন ভূমিকায় যান")}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleEvaluateAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer self-start"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{t("Evaluate Badges", "ব্যাজ যাচাই চালান")}</span>
          </button>
        )}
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

      {user.role !== "admin" ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <ShieldAlert className="w-7 h-7 text-amber-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">{t("Admin role required", "অ্যাডমিন ভূমিকা প্রয়োজন")}</p>
        </div>
      ) : (
        overview && (
          <>
            <div className="border-b border-slate-200 flex items-center gap-1">
              {(
                [
                  { key: "credentials", label: `${t("Credentials", "ক্রেডেনশিয়াল")} (${overview.credentials.length})` },
                  { key: "rules", label: t("Badge Rules", "ব্যাজ নিয়ম") },
                  { key: "audit", label: `${t("Audit Log", "অডিট লগ")} (${overview.audit_logs.length})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 cursor-pointer ${
                    tab === item.key ? "border-[#006A4E] text-[#006A4E] font-semibold" : "border-transparent text-slate-500"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {tab === "credentials" && (
              <section className="bg-white rounded-2xl border border-slate-200/80 p-5 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="py-2 pr-3 font-medium">ID</th>
                      <th className="py-2 pr-3 font-medium">Badge</th>
                      <th className="py-2 pr-3 font-medium">Recipient</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.credentials.map((c: any) => (
                      <tr key={c.id}>
                        <td className="py-3 pr-3 font-mono">
                          <Link href={`/verify/${c.id}`} className="text-[#006A4E] font-semibold hover:underline inline-flex items-center gap-1">
                            <span>{c.id}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </td>
                        <td className="py-3 pr-3 font-medium text-slate-900">{c.badge_name}</td>
                        <td className="py-3 pr-3 text-slate-500">{c.recipient_name}</td>
                        <td className="py-3 pr-3">
                          <CredentialStatusBadge status={c.status} />
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-1.5">
                            {c.status === "ACTIVE" ? (
                              <>
                                <button type="button" onClick={() => handleCredentialTransition(c.id, "suspend")} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 font-semibold cursor-pointer">
                                  Suspend
                                </button>
                                <button type="button" onClick={() => handleCredentialTransition(c.id, "revoke")} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 font-semibold cursor-pointer">
                                  Revoke
                                </button>
                              </>
                            ) : (
                              <button type="button" onClick={() => handleCredentialTransition(c.id, "reactivate")} className="px-2.5 py-1 rounded-lg bg-[#E8F4F0] text-[#00523C] font-semibold cursor-pointer">
                                Reactivate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {tab === "rules" && (
              <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
                <form onSubmit={handlePublishRuleVersion} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Slug</label>
                    <input type="text" value={ruleSlug} onChange={(e) => setRuleSlug(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Name</label>
                    <input type="text" value={ruleName} onChange={(e) => setRuleName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Version</label>
                    <input type="text" value={ruleVersion} onChange={(e) => setRuleVersion(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Min Tasks</label>
                    <input type="number" min={1} value={minTasks} onChange={(e) => setMinTasks(Number(e.target.value))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                  </div>
                  <div className="sm:col-span-4 flex items-center gap-2 pt-1">
                    <button type="button" onClick={handlePreviewRule} className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                      {t("Preview", "প্রিভিউ")}
                    </button>
                    <button type="submit" className="px-4 py-2 rounded-xl bg-[#006A4E] text-white text-xs font-semibold cursor-pointer">
                      {t("Publish Version", "প্রকাশ করুন")}
                    </button>
                  </div>
                </form>

                {previewResults && (
                  <div className="p-4 rounded-xl bg-slate-50 text-xs space-y-1.5">
                    {previewResults.map((r) => (
                      <div key={r.user_id} className="flex items-center justify-between">
                        <span>{r.display_name}</span>
                        <span className={r.eligible ? "font-semibold text-[#006A4E]" : "text-slate-400"}>
                          {r.eligible ? "Eligible" : "Not eligible"} ({r.summary.confirmed_tasks}/{r.summary.required_tasks})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === "audit" && (
              <section className="bg-white rounded-2xl border border-slate-200/80 p-5 overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-400 border-b border-slate-100 sticky top-0 bg-white">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Time</th>
                      <th className="py-2 pr-3 font-medium">Actor</th>
                      <th className="py-2 pr-3 font-medium">Action</th>
                      <th className="py-2 font-medium">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.audit_logs.map((l: any) => (
                      <tr key={l.id}>
                        <td className="py-2 pr-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          {new Date(l.created_at).toLocaleTimeString()}
                        </td>
                        <td className="py-2 pr-3 font-mono text-[11px] text-slate-600">{l.actor_type}:{l.actor_id}</td>
                        <td className="py-2 pr-3 font-semibold text-slate-900">{l.action}</td>
                        <td className="py-2 font-mono text-[11px] text-slate-500">{l.target_type}:{l.target_id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </>
        )
      )}
    </div>
  );
}

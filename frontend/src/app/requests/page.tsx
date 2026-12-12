"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, HandHeart, MapPin, Plus, Sparkles, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";

const CATEGORIES = [
  "All",
  "Education & Tutoring",
  "Career & Mentorship",
  "Technology & Digital",
  "Health & Emergency Relief",
  "Environment & Sustainability",
  "Elder & Family Care",
  "Arts, Culture & Translation",
  "Civic & Community Action",
];

function HelpBoardContent() {
  const { user, t } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialCategory = searchParams.get("category") || "All";
  const openNewParam = searchParams.get("new") === "1";

  const [category, setCategory] = useState(
    CATEGORIES.includes(initialCategory) ? initialCategory : "All"
  );
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(openNewParam);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Create form + AI assistant state
  const [title, setTitle] = useState("");
  const [reqCategory, setReqCategory] = useState(
    initialCategory !== "All" && CATEGORIES.includes(initialCategory)
      ? initialCategory
      : "Civic & Community Action"
  );
  const [customCategory, setCustomCategory] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [aiDraft, setAiDraft] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const loadOpen = useCallback(async () => {
    setLoading(true);
    try {
      const qs = category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
      const res = await apiFetch<{ requests: any[] }>(`/api/v1/requests/open${qs}`, {
        auth: false,
      });
      setRequests(res.requests || []);
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadOpen();
  }, [loadOpen]);

  const handleAiAssist = async () => {
    const input = (aiDraft || description || title).trim();
    if (!input) {
      setAiNotice(t("Type a rough idea first (English or Bangla).", "প্রথমে সংক্ষেপে আপনার প্রয়োজন লিখুন।"));
      return;
    }
    setAiLoading(true);
    setAiNotice(null);
    try {
      const res = await apiFetch<any>("/api/v1/ai/assist-request", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ raw_text: input }),
      });
      setTitle(res.suggested_title || title);
      if (CATEGORIES.includes(res.suggested_category)) {
        setReqCategory(res.suggested_category);
      }
      setDescription(res.improved_description || description);
      setAiNotice(
        res.pii_warning ||
          t(
            `AI formatted your request & suggested category "${res.suggested_category}" (${res.provider}).`,
            `AI আপনার অনুরোধটি সুন্দরভাবে সাজিয়ে "${res.suggested_category}" বিভাগে যুক্ত করেছে।`
          )
      );
    } catch (err: any) {
      setAiNotice(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    setSubmitting(true);
    setBanner(null);
    try {
      const finalCategory =
        reqCategory === "Other" && customCategory.trim() ? customCategory.trim() : reqCategory;
      await apiFetch("/api/v1/tasks", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          category: finalCategory,
          description: description.trim(),
        }),
      });
      setTitle("");
      setDescription("");
      setAiDraft("");
      setAiNotice(null);
      setShowCreate(false);
      setBanner({
        type: "success",
        text: t(
          "Help request posted! Once a volunteer helps you, confirm their 6-character code from My Passport → Tasks.",
          "সহায়তার অনুরোধ পোস্ট হয়েছে! কোনো ভলান্টিয়ার সাহায্য করলে আমার পাসপোর্ট → কাজ থেকে ৬-অক্ষরের কোড নিশ্চিত করুন।"
        ),
      });
      await loadOpen();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaim = async (taskId: string) => {
    if (!user) {
      router.push("/login");
      return;
    }
    setBanner(null);
    try {
      await apiFetch(`/api/v1/tasks/${taskId}/claim`, { method: "POST" });
      router.push("/dashboard?tab=tasks");
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t("Community Help Board", "কমিউনিটি সহায়তা বোর্ড")}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {t(
              "Open to every field — education, health, environment, elder care, translation, career, tech, or any community need.",
              "যেকোনো ক্ষেত্রে সহায়তা চান বা সাহায্য করুন — শিক্ষা, স্বাস্থ্য, পরিবেশ, বয়স্ক সহায়তা, অনুবাদ, ক্যারিয়ার বা যেকোনো প্রয়োজন।"
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              router.push("/onboarding");
              return;
            }
            setShowCreate((s) => !s);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer self-start sm:self-auto transition-colors"
        >
          {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showCreate ? t("Close", "বন্ধ করুন") : t("Request Help", "সহায়তা চান")}</span>
        </button>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium ${
            banner.type === "success"
              ? "bg-[#E8F4F0] border-[#006A4E]/25 text-[#00523C]"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Post a Help Request Form with AI Assistant */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-[#006A4E]/30 p-6 space-y-4 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              {t("Post a Help Request (Any Field)", "নতুন সহায়তার অনুরোধ পোস্ট করুন (যেকোনো ক্ষেত্র)")}
            </h2>
            <span className="text-[11px] text-slate-400">
              {t("Only your display name and broad region are shown.", "শুধু নাম ও অঞ্চল দেখানো হবে।")}
            </span>
          </div>

          {/* AI Request Assistant Bar */}
          <div className="p-3.5 rounded-xl bg-[#F2F9F6] border border-[#006A4E]/20 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#006A4E]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t("AI Request Assistant (English or বাংলা)", "AI সহায়তা লেখক (ইংরেজি বা বাংলা)")}</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiDraft}
                onChange={(e) => setAiDraft(e.target.value)}
                placeholder={t(
                  "Describe roughly what you need (e.g., 'Need someone to translate a health leaflet to Bangla')...",
                  "সংক্ষেপে লিখুন কী সাহায্য দরকার (যেমন: 'একটা স্বাস্থ্য লিফলেট বাংলায় অনুবাদ দরকার')..."
                )}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
              />
              <button
                type="button"
                onClick={handleAiAssist}
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{aiLoading ? t("Thinking...", "সাজাচ্ছে...") : t("AI Improve & Categorize", "AI দিয়ে সাজান")}</span>
              </button>
            </div>
            {aiNotice && <p className="text-[11px] text-[#00523C] font-medium">{aiNotice}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("Title", "শিরোনাম")}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t("e.g., Weekend neighborhood tree plantation planning", "যেমন: এলাকার গাছ লাগানো ক্যাম্পেইন পরিকল্পনা")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("Field / Category", "ক্ষেত্র / বিভাগ")}
              </label>
              <select
                value={reqCategory}
                onChange={(e) => setReqCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Other">{t("Other (custom field)", "অন্যান্য (নিজস্ব ক্ষেত্র)")}</option>
              </select>
            </div>
          </div>

          {reqCategory === "Other" && (
            <input
              type="text"
              required
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder={t("Enter your field or topic (e.g., Animal Welfare, Sports, Agriculture)", "আপনার ক্ষেত্র লিখুন (যেমন: প্রাণী সুরক্ষা, কৃষি, খেলাধুলা)")}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t("Details (avoid sharing private phone numbers or addresses)", "বিস্তারিত (ব্যক্তিগত ফোন বা ঠিকানা দেবেন না)")}
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t(
                "Describe the help needed, preferred language (Bangla/English), and expected duration.",
                "আপনার প্রয়োজনীয় সহায়তা, পছন্দের ভাষা এবং আনুমানিক সময় লিখুন।"
              )}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {t("Cancel", "বাতিল")}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {submitting ? t("Posting...", "পোস্ট হচ্ছে...") : t("Post Request", "পোস্ট করুন")}
            </button>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
              category === c
                ? "bg-[#006A4E] text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Open Requests Feed */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">
          {t("Loading open requests...", "অনুরোধ লোড হচ্ছে...")}
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-3">
          <HandHeart className="w-8 h-8 text-[#006A4E] mx-auto" />
          <h2 className="text-base font-bold text-slate-900">
            {t("No open requests in this field yet", "এই ক্ষেত্রে এখনো কোনো খোলা অনুরোধ নেই")}
          </h2>
          <button
            type="button"
            onClick={() => (user ? setShowCreate(true) : router.push("/onboarding"))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("Post a Help Request", "সহায়তার অনুরোধ পোস্ট করুন")}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {requests.map((r) => {
            const isOwn = user?.id === r.requester_id;
            return (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4 hover:border-[#006A4E]/30 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E8F4F0] text-[#006A4E]">
                      {r.category}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(r.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{r.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{r.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 flex items-center gap-2 min-w-0">
                    <span className="font-medium text-slate-700 truncate">{r.requester_display_name}</span>
                    <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-400 shrink-0">
                      <MapPin className="w-3 h-3" />
                      {r.broad_region}
                    </span>
                  </div>

                  {isOwn ? (
                    <Link
                      href="/dashboard?tab=tasks"
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 shrink-0"
                    >
                      {t("Your request →", "আপনার অনুরোধ →")}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleClaim(r.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                    >
                      <span>{t("Volunteer to Help", "সহায়তা করুন")}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function HelpBoardPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-slate-500">Loading...</div>}>
      <HelpBoardContent />
    </Suspense>
  );
}

"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Calendar, MapPin, Plus, Users, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";

const CATEGORIES = [
  "All",
  "Education & Tutoring",
  "Health & Emergency Relief",
  "Environment & Sustainability",
  "Elder & Family Care",
  "Arts, Culture & Translation",
  "Career & Mentorship",
  "Technology & Digital",
  "Civic & Community Action",
];

function CommunitiesContent() {
  const { user, t } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const openNewParam = searchParams.get("new") === "1";

  const [category, setCategory] = useState("All");
  const [communities, setCommunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(openNewParam);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Create Community form
  const [name, setName] = useState("");
  const [hubCategory, setHubCategory] = useState("Education & Tutoring");
  const [region, setRegion] = useState("Dhaka Division");
  const [volunteerRole, setVolunteerRole] = useState("");
  const [schedule, setSchedule] = useState("Fridays · 9:00–11:00 AM");
  const [spotsNeeded, setSpotsNeeded] = useState(15);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadCommunities = useCallback(async () => {
    setLoading(true);
    try {
      const qs = category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
      const res = await apiFetch<{ communities: any[] }>(`/api/v1/communities${qs}`, {
        auth: false,
      });
      setCommunities(res.communities || []);
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadCommunities();
  }, [loadCommunities]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    setSubmitting(true);
    setBanner(null);
    try {
      await apiFetch("/api/v1/communities", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          category: hubCategory,
          broad_region: region,
          volunteer_role: volunteerRole.trim() || "Community Volunteer",
          schedule: schedule.trim() || "Flexible / Weekends",
          spots_needed: Number(spotsNeeded) || 10,
          description: description.trim(),
        }),
      });
      setName("");
      setVolunteerRole("");
      setDescription("");
      setShowCreate(false);
      setBanner({
        type: "success",
        text: t(
          "Your community is now open for volunteers! When members join and finish a session, confirm their 6-char code from My Passport → Tasks.",
          "আপনার কমিউনিটি এখন ভলান্টিয়ারদের জন্য উন্মুক্ত! কেউ যুক্ত হয়ে কাজ শেষ করলে আমার পাসপোর্ট → কাজ থেকে তাদের ৬-অক্ষরের কোড নিশ্চিত করুন।"
        ),
      });
      await loadCommunities();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (hubId: string) => {
    if (!user) {
      router.push("/login");
      return;
    }
    setBanner(null);
    try {
      await apiFetch(`/api/v1/communities/${hubId}/join`, { method: "POST" });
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
            {t("Communities Open for Volunteers", "ভলান্টিয়ারদের জন্য উন্মুক্ত কমিউনিটি")}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {t(
              "Any grassroots school, club, or initiative (like Alor School for street children) can open a hub here, recruit volunteers, and verify their service toward Credly-style badges.",
              "যেকোনো সামাজিক স্কুল, ক্লাব বা উদ্যোগ (যেমন পথশিশুদের জন্য আলোর স্কুল) এখানে ভলান্টিয়ার আহ্বান ও তাদের সেবা যাচাই করতে পারে।"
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
          <span>{showCreate ? t("Close", "বন্ধ করুন") : t("Open a Community", "নতুন কমিউনিটি খুলুন")}</span>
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

      {/* Open a Community Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-[#006A4E]/30 p-6 space-y-4 shadow-2xs"
        >
          <h2 className="text-sm font-bold text-slate-900">
            {t("Open Your Community for Volunteers", "ভলান্টিয়ারদের জন্য আপনার কমিউনিটি খুলুন")}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("Community / Initiative Name", "কমিউনিটি / উদ্যোগের নাম")}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("e.g., Alor School (Street Children Learning Circle)", "যেমন: আলোর স্কুল (পথশিশু শিক্ষা কেন্দ্র)")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("Field / Category", "ক্ষেত্র / বিভাগ")}
              </label>
              <select
                value={hubCategory}
                onChange={(e) => setHubCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("What will volunteers do?", "ভলান্টিয়াররা কী কাজ করবেন?")}
              </label>
              <input
                type="text"
                required
                value={volunteerRole}
                onChange={(e) => setVolunteerRole(e.target.value)}
                placeholder={t("e.g., Teach basic Bangla, Math & drawing to street children", "যেমন: পথশিশুদের বাংলা, গণিত ও ছবি আঁকা শেখানো")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("Broad Region", "অঞ্চল")}
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {[
                  "Dhaka Division",
                  "Chattogram Division",
                  "Sylhet Division",
                  "Rajshahi Division",
                  "Khulna Division",
                  "Barishal Division",
                  "Rangpur Division",
                  "Mymensingh Division",
                  "Remote / Nationwide",
                ].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("Schedule", "সময়সূচী")}
              </label>
              <input
                type="text"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="Fridays & Saturdays · 9:00–11:00 AM"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("Volunteer Spots Needed", "প্রয়োজনীয় ভলান্টিয়ার সংখ্যা")}
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={spotsNeeded}
                onChange={(e) => setSpotsNeeded(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t("About this Community", "কমিউনিটি সম্পর্কে")}
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t(
                "Describe your community mission, who you serve, and how new volunteers can get started.",
                "আপনার উদ্যোগের লক্ষ্য, কাদের জন্য কাজ করছেন এবং নতুন ভলান্টিয়াররা কীভাবে যুক্ত হবেন তা লিখুন।"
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
              {submitting ? t("Publishing...", "প্রকাশ হচ্ছে...") : t("Publish Community", "প্রকাশ করুন")}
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

      {/* Communities Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">
          {t("Loading communities...", "কমিউনিটি লোড হচ্ছে...")}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {communities.map((c) => {
            const isOrganizer = user?.id === c.created_by_user_id;
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200/80 hover:border-[#006A4E]/35 p-6 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E8F4F0] text-[#006A4E]">
                      {c.category}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 inline-flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {c.volunteers_joined} / {c.spots_needed} {t("volunteers", "ভলান্টিয়ার")}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{c.name}</h3>
                    <p className="text-xs font-semibold text-[#006A4E] mt-0.5">{c.volunteer_role}</p>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{c.description}</p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {c.broad_region}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {c.schedule}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    {t("Hosted by", "আয়োজক:")}{" "}
                    <strong className="text-slate-700 font-semibold">{c.organizer_name}</strong>
                  </span>

                  {isOrganizer ? (
                    <Link
                      href="/dashboard?tab=tasks"
                      className="text-xs font-semibold text-[#006A4E] hover:underline"
                    >
                      {t("Manage in Dashboard →", "ড্যাশবোর্ডে দেখুন →")}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleJoin(c.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                      <span>{t("Volunteer Here", "এখানে স্বেচ্ছাসেবা করুন")}</span>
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

export default function CommunitiesPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-slate-500">Loading...</div>}>
      <CommunitiesContent />
    </Suspense>
  );
}

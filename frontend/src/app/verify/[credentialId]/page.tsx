"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  ExternalLink,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/lib/context";
import { CredentialStatusBadge } from "@/components/StatusBadge";

export default function VerifyCredentialPage() {
  const params = useParams<{ credentialId: string }>();
  const credentialId = params?.credentialId;
  const { lang, t } = useApp();

  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [tamperInput, setTamperInput] = useState("");
  const [tamperResult, setTamperResult] = useState<any>(null);
  const [showJson, setShowJson] = useState(false);

  useEffect(() => {
    if (!credentialId) return;
    apiFetch(`/api/v1/verify/${credentialId}`, { auth: false })
      .then((res) => {
        setData(res);
        setTamperInput(res.signed_payload || "");
      })
      .catch((err) => setError(err.message || "Credential not found"));
  }, [credentialId]);

  const verifyCustomPayload = async (payloadToCheck: string) => {
    const res = await apiFetch("/api/v1/verify/payload", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ signed_payload: payloadToCheck }),
    });
    setTamperResult(res);
  };

  const simulateOneByteTamper = async () => {
    if (!data?.signed_payload) return;
    const parts = data.signed_payload.split(".");
    if (parts.length !== 3) return;
    const alteredPayload = (parts[1][0] === "A" ? "B" : "A") + parts[1].slice(1);
    const tampered = `${parts[0]}.${alteredPayload}.${parts[2]}`;
    setTamperInput(tampered);
    await verifyCustomPayload(tampered);
  };

  const restoreOriginal = async () => {
    if (!data?.signed_payload) return;
    setTamperInput(data.signed_payload);
    await verifyCustomPayload(data.signed_payload);
  };

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-red-50 text-red-700 border border-red-200">
          <XCircle className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#0F1F18]">
          {t("Credential Not Found", "ক্রেডেনশিয়াল পাওয়া যায়নি")}
        </h1>
        <p className="text-sm text-slate-600">{error}</p>
        <Link href="/verify" className="inline-block text-sm font-bold text-[#006A4E] underline">
          {t("Try another credential ID", "অন্য ক্রেডেনশিয়াল আইডি চেষ্টা করুন")}
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        {t("Checking Ed25519 signature and live status...", "Ed25519 স্বাক্ষর এবং বর্তমান অবস্থা যাচাই হচ্ছে...")}
      </div>
    );
  }

  const verifyUrl =
    typeof window !== "undefined" ? `${window.location.origin}/verify/${data.credential_id}` : `/verify/${data.credential_id}`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Verification Verdict Banner */}
      <section
        className={`rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          data.valid
            ? "bg-[#E6F3EF] border-[#006A4E]/40 text-[#00523C]"
            : "bg-red-50 border-red-300 text-red-900"
        }`}
      >
        <div className="flex items-start gap-3.5">
          {data.valid ? (
            <ShieldCheck className="w-9 h-9 text-[#006A4E] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="w-9 h-9 text-[#E31E24] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold">
                {data.valid
                  ? t("Verified Authentic Credential", "বৈধ ও স্বাক্ষরিত ক্রেডেনশিয়াল")
                  : t("Credential Verification Failed / Inactive", "ক্রেডেনশিয়াল যাচাই ব্যর্থ বা নিষ্ক্রিয়")}
              </h1>
              <CredentialStatusBadge status={data.status} />
            </div>
            <p className="text-sm opacity-90">{data.status_message}</p>
          </div>
        </div>
        <div className="bg-white p-2.5 rounded-xl border border-black/10 self-start sm:self-center shrink-0">
          <QRCodeSVG value={verifyUrl} size={76} fgColor={data.valid ? "#006A4E" : "#B9151B"} />
        </div>
      </section>

      {/* Credential Details */}
      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#F7FAF8] border border-[#E2ECE7]">
            <div className="text-[11px] font-bold uppercase text-slate-500">{t("Achievement", "অর্জন")}</div>
            <div className="text-lg font-extrabold text-[#0F1F18] mt-0.5">
              {lang === "bn" && data.achievement_bn ? data.achievement_bn : data.achievement}
            </div>
            <div className="text-xs text-slate-600 mt-1">{data.criteria_narrative}</div>
          </div>

          <div className="p-4 rounded-xl bg-[#F7FAF8] border border-[#E2ECE7]">
            <div className="text-[11px] font-bold uppercase text-slate-500">{t("Recipient", "প্রাপক")}</div>
            <div className="text-lg font-extrabold text-[#0F1F18] mt-0.5">{data.recipient.display_name}</div>
            <Link
              href={`/v/${data.recipient.public_slug}`}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#006A4E] hover:underline mt-1"
            >
              <span>{t("Open Public Passport", "পাবলিক পাসপোর্ট দেখুন")}</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Cryptographic Proof Checks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl border border-[#DCE8E2]">
            <div className="text-slate-500 font-semibold">{t("Cryptographic Proof", "ক্রিপ্টোগ্রাফিক প্রমাণ")}</div>
            <div className={`font-bold mt-1 flex items-center gap-1 ${data.proof_valid ? "text-[#006A4E]" : "text-red-700"}`}>
              {data.proof_valid ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
              <span>{data.proof_valid ? t("Ed25519 Signature Valid", "Ed25519 স্বাক্ষর বৈধ") : t("Proof Invalid", "স্বাক্ষর অবৈধ")}</span>
            </div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#DCE8E2]">
            <div className="text-slate-500 font-semibold">{t("Issuer & Key ID", "ইস্যুকারী ও কী আইডি")}</div>
            <div className="font-bold text-[#0F1F18] mt-1">{data.issuer.name}</div>
            <a href="/.well-known/jwks.json" target="_blank" rel="noreferrer" className="font-mono text-[11px] text-[#006A4E] underline">
              {data.issuer.key_id} (JWKS)
            </a>
          </div>
          <div className="p-3.5 rounded-xl border border-[#DCE8E2]">
            <div className="text-slate-500 font-semibold">{t("Criteria Version", "নিয়ম সংস্করণ")}</div>
            <div className="font-bold text-[#0F1F18] mt-1">v{data.criteria_version}</div>
            <div className="text-[11px] text-slate-500 font-mono">{data.badge_slug}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#DCE8E2]">
            <div className="text-slate-500 font-semibold">{t("Issued Date", "ইস্যুর তারিখ")}</div>
            <div className="font-bold text-[#0F1F18] mt-1">{new Date(data.issued_at).toLocaleString()}</div>
            <div className="text-[11px] text-slate-500">{data.proof_format}</div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#EDF3F0]">
          <span className="text-xs text-slate-500">{data.standard_alignment}</span>
          <button
            type="button"
            onClick={() => setShowJson((s) => !s)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006A4E] hover:underline cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{showJson ? t("Hide Open Badges 3.0 JSON", "JSON লুকান") : t("Inspect Open Badges 3.0 / VC 2.0 JSON", "OB 3.0 / VC 2.0 JSON দেখুন")}</span>
          </button>
        </div>

        {showJson && (
          <pre className="bg-slate-900 text-emerald-200 rounded-xl p-4 text-[11px] overflow-x-auto leading-relaxed">
            {JSON.stringify(data.credential_json, null, 2)}
          </pre>
        )}
      </section>

      {/* Interactive Tamper Detection Lab (Section 17 Judging Demo 2:25–3:00!) */}
      <section className="bg-white rounded-2xl border border-[#DCE8E2] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#006A4E]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0F1F18]">
              {t("Interactive Tamper-Detection Lab", "ইন্টারেক্টিভ টেম্পারিং যাচাই ল্যাব")}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={simulateOneByteTamper}
              className="px-3 py-1.5 rounded-lg bg-[#FDEAEA] hover:bg-[#fbd7d7] text-[#B9151B] text-xs font-bold cursor-pointer transition-colors"
            >
              {t("Simulate 1-Byte Tamper", "১-বাইট পরিবর্তন পরীক্ষা")}
            </button>
            <button
              type="button"
              onClick={restoreOriginal}
              className="px-3 py-1.5 rounded-lg bg-[#E6F3EF] hover:bg-[#d2eae3] text-[#00523C] text-xs font-bold cursor-pointer transition-colors"
            >
              {t("Restore Original JWS", "আসল JWS ফিরিয়ে আনুন")}
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-600">
          {t(
            "Modify any character in the compact EdDSA JWS below and click Verify to confirm the verifier fails closed when a credential is altered.",
            "নিচের স্বাক্ষরিত JWS-এর যেকোনো অক্ষর পরিবর্তন করে যাচাই করুন — কোনো পরিবর্তন হলেই স্বাক্ষর ব্যর্থ হবে।"
          )}
        </p>

        <textarea
          rows={3}
          value={tamperInput}
          onChange={(e) => setTamperInput(e.target.value)}
          className="w-full rounded-xl border border-[#CBE0D6] p-3 text-xs font-mono bg-[#F7FAF8] focus:ring-2 focus:ring-[#006A4E] focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => verifyCustomPayload(tamperInput)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t("Verify Ed25519 Signature", "Ed25519 স্বাক্ষর যাচাই করুন")}</span>
          </button>

          {tamperResult && (
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border ${
                tamperResult.proof_valid
                  ? "bg-[#E6F3EF] text-[#00523C] border-[#006A4E]/40"
                  : "bg-red-50 text-red-800 border-red-300"
              }`}
            >
              {tamperResult.proof_valid ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t("PASS: Cryptographic Ed25519 signature is intact.", "পাস: Ed25519 স্বাক্ষর অক্ষত আছে।")}</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4" />
                  <span>{t("FAIL CLOSED:", "ব্যর্থ:")} {tamperResult.error}</span>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="text-xs text-slate-500 flex items-center gap-2">
        <Lock className="w-4 h-4 text-[#006A4E] shrink-0" aria-hidden="true" />
        <span>
          {t(
            "Privacy guarantee: this public verification page never displays private evidence files, requester identities, phone numbers, or emails.",
            "গোপনীয়তার নিশ্চয়তা: এই পাবলিক যাচাইকরণ পৃষ্ঠায় কোনো ব্যক্তিগত প্রমাণ বা যোগাযোগের তথ্য দেখানো হয় না।"
          )}
        </span>
      </div>
    </div>
  );
}

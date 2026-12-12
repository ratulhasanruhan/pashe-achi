"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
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
  const [showAdvanced, setShowAdvanced] = useState(false);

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
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-3">
        <XCircle className="w-8 h-8 text-red-600 mx-auto" />
        <h1 className="text-lg font-bold text-slate-900">
          {t("Credential not found", "ক্রেডেনশিয়াল পাওয়া যায়নি")}
        </h1>
        <p className="text-xs text-slate-500">{error}</p>
        <Link href="/verify" className="inline-block text-xs font-semibold text-[#006A4E] hover:underline">
          {t("Try another ID", "অন্য আইডি চেষ্টা করুন")}
        </Link>
      </div>
    );
  }

  if (!data) {
    return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-slate-500">Verifying...</div>;
  }

  const verifyUrl =
    typeof window !== "undefined" ? `${window.location.origin}/verify/${data.credential_id}` : `/verify/${data.credential_id}`;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link href="/verify" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t("Verify", "যাচাই")}</span>
      </Link>

      {/* Clear Verdict */}
      <section
        className={`rounded-2xl border p-6 flex items-center justify-between gap-4 ${
          data.valid
            ? "bg-[#E8F4F0] border-[#006A4E]/30 text-[#00523C]"
            : "bg-red-50 border-red-200 text-red-900"
        }`}
      >
        <div className="flex items-start gap-3">
          {data.valid ? (
            <ShieldCheck className="w-7 h-7 text-[#006A4E] shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-7 h-7 text-red-600 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold">
                {data.valid ? t("Verified Credential", "বৈধ ক্রেডেনশিয়াল") : t("Verification Failed", "যাচাই ব্যর্থ")}
              </h1>
              <CredentialStatusBadge status={data.status} />
            </div>
            <p className="text-xs opacity-90">{data.status_message}</p>
          </div>
        </div>
        <div className="bg-white p-2 rounded-xl border border-black/10 shrink-0 hidden sm:block">
          <QRCodeSVG value={verifyUrl} size={64} fgColor={data.valid ? "#006A4E" : "#B9151B"} />
        </div>
      </section>

      {/* Clean Summary Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="text-[11px] font-medium text-slate-400">{t("Achievement", "অর্জন")}</div>
            <div className="text-base font-bold text-slate-900 mt-0.5">
              {lang === "bn" && data.achievement_bn ? data.achievement_bn : data.achievement}
            </div>
            <p className="text-xs text-slate-500 mt-1">{data.criteria_narrative}</p>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-400">{t("Recipient", "প্রাপক")}</div>
            <div className="text-base font-bold text-slate-900 mt-0.5">{data.recipient.display_name}</div>
            <Link
              href={`/v/${data.recipient.public_slug}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#006A4E] hover:underline mt-1"
            >
              <span>{t("Public Profile", "পাবলিক প্রোফাইল")}</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 text-xs">
          <div>
            <div className="text-slate-400">{t("Signature", "স্বাক্ষর")}</div>
            <div className={`font-semibold mt-0.5 ${data.proof_valid ? "text-[#006A4E]" : "text-red-700"}`}>
              {data.proof_valid ? "Ed25519 Valid" : "Invalid"}
            </div>
          </div>
          <div>
            <div className="text-slate-400">{t("Issuer", "ইস্যুকারী")}</div>
            <div className="font-semibold text-slate-900 mt-0.5">{data.issuer.name}</div>
          </div>
          <div>
            <div className="text-slate-400">{t("Rule Version", "নিয়ম")}</div>
            <div className="font-mono font-semibold text-slate-900 mt-0.5">v{data.criteria_version}</div>
          </div>
          <div>
            <div className="text-slate-400">{t("Issued", "তারিখ")}</div>
            <div className="font-semibold text-slate-900 mt-0.5">{new Date(data.issued_at).toLocaleDateString()}</div>
          </div>
        </div>
      </section>

      {/* Collapsible Advanced: Tamper Lab & JSON */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvanced((s) => !s)}
          className="w-full px-6 py-4 flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <span>{t("Technical Proof, JSON & Tamper Test", "প্রযুক্তিগত প্রমাণ, JSON ও টেম্পারিং পরীক্ষা")}</span>
          <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
        </button>

        {showAdvanced && (
          <div className="px-6 pb-6 pt-2 border-t border-slate-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">{t("Tamper-Detection Test", "টেম্পারিং পরীক্ষা")}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={simulateOneByteTamper}
                  className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                >
                  {t("Alter 1 byte", "১-বাইট পরিবর্তন")}
                </button>
                <button
                  type="button"
                  onClick={restoreOriginal}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  {t("Restore", "ফিরিয়ে আনুন")}
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={tamperInput}
              onChange={(e) => setTamperInput(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-xs font-mono bg-slate-50 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => verifyCustomPayload(tamperInput)}
                className="px-4 py-2 rounded-xl bg-[#006A4E] text-white text-xs font-semibold cursor-pointer"
              >
                {t("Verify Signature", "স্বাক্ষর যাচাই করুন")}
              </button>

              {tamperResult && (
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    tamperResult.proof_valid
                      ? "bg-[#E8F4F0] text-[#00523C]"
                      : "bg-red-50 text-red-800"
                  }`}
                >
                  {tamperResult.proof_valid ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Signature valid</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Fail closed: {tamperResult.error}</span>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Open Badges 3.0 / W3C VC 2.0 JSON</span>
                <a href="/.well-known/jwks.json" target="_blank" rel="noreferrer" className="font-mono text-[#006A4E] hover:underline">
                  {data.issuer.key_id} (JWKS)
                </a>
              </div>
              <pre className="bg-slate-900 text-emerald-200 rounded-xl p-4 text-[11px] overflow-x-auto leading-relaxed">
                {JSON.stringify(data.credential_json, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

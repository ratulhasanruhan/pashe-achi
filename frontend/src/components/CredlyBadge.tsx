"use client";

import React from "react";

interface CredlyBadgeProps {
  slug: string;
  name: string;
  earned?: boolean;
  size?: "sm" | "md" | "lg";
  tier?: string;
}

const PALETTES: Record<
  string,
  { from: string; to: string; accent: string; ribbon: string; label: string; glyph: string }
> = {
  FIRST_HELPING_HAND: {
    from: "#006A4E",
    to: "#047857",
    accent: "#A7F3D0",
    ribbon: "#065F46",
    label: "STARTER",
    glyph: "hand",
  },
  COMMUNITY_BUILDER_10: {
    from: "#0F766E",
    to: "#115E59",
    accent: "#FDE68A",
    ribbon: "#0D9488",
    label: "10+ TASKS",
    glyph: "builder",
  },
  CONSISTENT_HELPER: {
    from: "#1D4ED8",
    to: "#1E3A8A",
    accent: "#BFDBFE",
    ribbon: "#1E40AF",
    label: "RELIABLE",
    glyph: "calendar",
  },
  SKILL_MENTOR: {
    from: "#B45309",
    to: "#92400E",
    accent: "#FEF08A",
    ribbon: "#D97706",
    label: "MENTOR",
    glyph: "star",
  },
  MICRO_POD_HOST: {
    from: "#6D28D9",
    to: "#4C1D95",
    accent: "#DDD6FE",
    ribbon: "#7C3AED",
    label: "HOST",
    glyph: "pod",
  },
  KNOWLEDGE_ECHO_3: {
    from: "#0369A1",
    to: "#0C4A6E",
    accent: "#BAE6FD",
    ribbon: "#0284C7",
    label: "AUTHOR",
    glyph: "book",
  },
  COMMUNITY_CHAMPION_50: {
    from: "#B91C1C",
    to: "#7F1D1D",
    accent: "#FDE047",
    ribbon: "#991B1B",
    label: "CHAMPION",
    glyph: "crown",
  },
};

const DEFAULT_PALETTE = {
  from: "#006A4E",
  to: "#004D38",
  accent: "#A7F3D0",
  ribbon: "#00523C",
  label: "VERIFIED",
  glyph: "star",
};

function BadgeGlyph({ glyph, color }: { glyph: string; color: string }) {
  switch (glyph) {
    case "crown":
      return (
        <path
          d="M44 66 L48 48 L58 56 L64 44 L70 56 L80 48 L84 66 Z M46 70 H82 V74 H46 Z"
          fill={color}
        />
      );
    case "builder":
      return (
        <g fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M46 68 L64 46 L82 68" />
          <path d="M53 68 V58 H75 V68" />
          <circle cx="64" cy="39" r="3.5" fill={color} stroke="none" />
        </g>
      );
    case "calendar":
      return (
        <g fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="46" y="47" width="36" height="28" rx="4" />
          <line x1="54" y1="42" x2="54" y2="51" />
          <line x1="74" y1="42" x2="74" y2="51" />
          <path d="M55 62 L61 68 L74 56" />
        </g>
      );
    case "pod":
      return (
        <g fill={color}>
          <circle cx="64" cy="51" r="6" />
          <circle cx="49" cy="60" r="4.5" opacity="0.85" />
          <circle cx="79" cy="60" r="4.5" opacity="0.85" />
          <path d="M52 72 C52 65 76 65 76 72 Z" />
        </g>
      );
    case "book":
      return (
        <g fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M46 49 C53 47 60 49 64 53 C68 49 75 47 82 49 V72 C75 70 68 72 64 75 C60 72 53 70 46 72 Z" />
          <line x1="64" y1="53" x2="64" y2="75" />
        </g>
      );
    case "hand":
      return (
        <path
          d="M64 74 C53 66 47 59 47 53 C47 48 51 45 55.5 45 C59 45 62 47 64 50 C66 47 69 45 72.5 45 C77 45 81 48 81 53 C81 59 75 66 64 74 Z"
          fill={color}
        />
      );
    default:
      return (
        <path
          d="M64 43 L69.5 54.5 L82 56.2 L73 65 L75.2 77.5 L64 71.5 L52.8 77.5 L55 65 L46 56.2 L58.5 54.5 Z"
          fill={color}
        />
      );
  }
}

export function CredlyBadge({
  slug,
  name,
  earned = true,
  size = "md",
  tier,
}: CredlyBadgeProps) {
  const palette = PALETTES[slug] || DEFAULT_PALETTE;
  const px = size === "sm" ? 68 : size === "lg" ? 148 : 96;
  const gradId = `credly-grad-${slug.toLowerCase()}-${size}`;

  const fromColor = earned ? palette.from : "#CBD5E1";
  const toColor = earned ? palette.to : "#94A3B8";
  const accentColor = earned ? palette.accent : "#E2E8F0";
  const ribbonColor = earned ? palette.ribbon : "#64748B";
  const ribbonText = tier || (earned ? palette.label : "LOCKED");

  return (
    <div
      className={`inline-flex items-center justify-center select-none shrink-0 ${
        earned ? "" : "opacity-65 grayscale-[40%]"
      }`}
      title={name}
      aria-label={`${name} badge`}
    >
      <svg
        width={px}
        height={px}
        viewBox="0 0 128 128"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-sm"
      >
        <defs>
          <linearGradient id={gradId} x1="16" y1="8" x2="112" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={fromColor} />
            <stop offset="100%" stopColor={toColor} />
          </linearGradient>
        </defs>

        {/* Outer Credly Hexagonal Shield */}
        <polygon
          points="64,6 114,34 114,94 64,122 14,94 14,34"
          fill={`url(#${gradId})`}
          stroke="#FFFFFF"
          strokeWidth="3"
        />

        {/* Inner Decorative Hex Ring */}
        <polygon
          points="64,14 106,38 106,90 64,114 22,90 22,38"
          fill="none"
          stroke={accentColor}
          strokeOpacity="0.65"
          strokeWidth="2"
        />

        {/* Issuer Micro-Header */}
        <text
          x="64"
          y="33"
          textAnchor="middle"
          fill={accentColor}
          fontSize="7.5"
          fontWeight="700"
          letterSpacing="1.8"
          fontFamily="system-ui, sans-serif"
        >
          PASHEACHI
        </text>

        {/* Center Emblem */}
        <BadgeGlyph glyph={palette.glyph} color="#FFFFFF" />

        {/* Bottom Credly Ribbon */}
        <rect
          x="26"
          y="85"
          width="76"
          height="17"
          rx="8.5"
          fill={ribbonColor}
          stroke={accentColor}
          strokeWidth="1.2"
        />
        <text
          x="64"
          y="96.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="8.5"
          fontWeight="800"
          letterSpacing="1.2"
          fontFamily="system-ui, sans-serif"
        >
          {ribbonText}
        </text>

        {/* Earned Verified Check Seal */}
        {earned && (
          <g>
            <circle cx="100" cy="28" r="11" fill="#FFFFFF" />
            <circle cx="100" cy="28" r="9" fill="#10B981" />
            <path
              d="M95.5 28 L98.5 31 L104.8 24.8"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

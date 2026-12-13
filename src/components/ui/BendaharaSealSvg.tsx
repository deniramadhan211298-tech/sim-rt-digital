"use client";

import React from "react";

interface BendaharaSealSvgProps {
  topText?: string;
  middleText?: string;
  bottomText?: string;
  namaRtRw?: string;
  className?: string;
}

export function BendaharaSealSvg({
  topText,
  middleText = "SAH • TTE KAS",
  bottomText = "TERVERIFIKASI SISTEM",
  namaRtRw = "RT 03 / RW 08",
  className = "",
}: BendaharaSealSvgProps) {
  const resolvedTop = (topText?.trim() || `BENDAHARA • ${namaRtRw}`).toUpperCase();
  const resolvedMiddle = (middleText?.trim() || "SAH • TTE KAS").toUpperCase();
  const resolvedBottom = (bottomText?.trim() || "TERVERIFIKASI SISTEM").toUpperCase();

  // Skala ukuran font otomatis agar teks panjang (misal RW 012) tidak terpotong
  const topFontSize =
    resolvedTop.length > 32 ? 7.0 : resolvedTop.length > 24 ? 8.0 : 9.0;
  const middleFontSize =
    resolvedMiddle.length > 20 ? 10.5 : resolvedMiddle.length > 15 ? 12.0 : 13.5;
  const bottomFontSize = resolvedBottom.length > 28 ? 7.0 : 8.0;

  return (
    <svg
      viewBox="0 0 220 92"
      aria-label={`Segel TTE Resmi ${resolvedTop}`}
      className={`h-20 w-auto select-none opacity-85 ${className}`}
    >
      {/* Bingkai ganda klasik segel pejabat keuangan */}
      <rect
        x="4"
        y="4"
        width="212"
        height="84"
        rx="10"
        fill="none"
        stroke="#1e40af"
        strokeWidth="2.8"
      />
      <rect
        x="9"
        y="9"
        width="202"
        height="74"
        rx="7"
        fill="none"
        stroke="#1e40af"
        strokeWidth="1.1"
        strokeDasharray="3 2"
      />

      {/* Baris atas */}
      <text
        x="110"
        y="26"
        textAnchor="middle"
        fill="#1e40af"
        fontSize={topFontSize}
        fontWeight="800"
        letterSpacing="0.8"
      >
        {resolvedTop}
      </text>

      <line
        x1="18"
        y1="33"
        x2="202"
        y2="33"
        stroke="#1e40af"
        strokeWidth="1.2"
      />

      {/* Baris tengah */}
      <text
        x="110"
        y="52"
        textAnchor="middle"
        fill="#1e40af"
        fontSize={middleFontSize}
        fontWeight="900"
        letterSpacing="1.1"
      >
        {resolvedMiddle}
      </text>

      <line
        x1="18"
        y1="60"
        x2="202"
        y2="60"
        stroke="#1e40af"
        strokeWidth="1.2"
      />

      {/* Baris bawah */}
      <text
        x="110"
        y="74"
        textAnchor="middle"
        fill="#1e40af"
        fontSize={bottomFontSize}
        fontWeight="700"
        letterSpacing="1.0"
      >
        {resolvedBottom}
      </text>
    </svg>
  );
}

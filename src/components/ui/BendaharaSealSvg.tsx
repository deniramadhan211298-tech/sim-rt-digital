"use client";

import React from "react";

interface BendaharaSealSvgProps {
  namaRtRw?: string;
  className?: string;
}

export function BendaharaSealSvg({
  namaRtRw = "RT 03 / RW 08",
  className = "",
}: BendaharaSealSvgProps) {
  const headerText = `BENDAHARA • ${namaRtRw}`.toUpperCase();

  return (
    <svg
      viewBox="0 0 184 88"
      aria-label={`Segel TTE Resmi Bendahara ${namaRtRw}`}
      className={`h-20 w-auto select-none opacity-85 ${className}`}
    >
      {/* Bingkai ganda klasik segel pejabat keuangan */}
      <rect
        x="4"
        y="4"
        width="176"
        height="80"
        rx="10"
        fill="none"
        stroke="#1e40af"
        strokeWidth="2.8"
      />
      <rect
        x="9"
        y="9"
        width="166"
        height="70"
        rx="7"
        fill="none"
        stroke="#1e40af"
        strokeWidth="1.1"
        strokeDasharray="3 2"
      />

      {/* Baris atas: Jabatan & RT/RW */}
      <text
        x="92"
        y="25"
        textAnchor="middle"
        fill="#1e40af"
        fontSize="8.6"
        fontWeight="800"
        letterSpacing="0.9"
      >
        {headerText.length > 26 ? headerText.slice(0, 26) : headerText}
      </text>

      <line
        x1="18"
        y1="32"
        x2="166"
        y2="32"
        stroke="#1e40af"
        strokeWidth="1.2"
      />

      {/* Baris tengah: Status sah TTE Kas */}
      <text
        x="92"
        y="50"
        textAnchor="middle"
        fill="#1e40af"
        fontSize="13.5"
        fontWeight="900"
        letterSpacing="1.2"
      >
        SAH • TTE KAS
      </text>

      <line
        x1="18"
        y1="57"
        x2="166"
        y2="57"
        stroke="#1e40af"
        strokeWidth="1.2"
      />

      {/* Baris bawah */}
      <text
        x="92"
        y="71"
        textAnchor="middle"
        fill="#1e40af"
        fontSize="7.8"
        fontWeight="700"
        letterSpacing="1.1"
      >
        TERVERIFIKASI SISTEM
      </text>
    </svg>
  );
}

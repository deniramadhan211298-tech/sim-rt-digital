"use client";

import React, { useId } from "react";

interface RtStampSvgProps {
  label?: string;
  className?: string;
}

export function RtStampSvg({
  label = "SAH • TTE",
  className = "",
}: RtStampSvgProps) {
  const uid = useId().replace(/:/g, "");
  const topArcId = `rt-stamp-top-${uid}`;
  const bottomArcId = `rt-stamp-bottom-${uid}`;

  return (
    <svg
      viewBox="0 0 140 140"
      aria-label="Stempel Resmi RT 03 RW 08"
      className={`h-24 w-24 select-none opacity-85 ${className}`}
    >
      <defs>
        <path
          id={topArcId}
          d="M 22,70 A 48,48 0 1,1 118,70"
        />
        <path
          id={bottomArcId}
          d="M 118,70 A 48,48 0 1,1 22,70"
        />
      </defs>

      {/* Lingkaran luar & dalam bergaya tinta stempel resmi */}
      <circle
        cx="70"
        cy="70"
        r="64"
        fill="none"
        stroke="#1e40af"
        strokeWidth="3"
      />
      <circle
        cx="70"
        cy="70"
        r="58"
        fill="none"
        stroke="#1e40af"
        strokeWidth="1.2"
        strokeDasharray="3 2"
      />
      <circle
        cx="70"
        cy="70"
        r="37"
        fill="none"
        stroke="#1e40af"
        strokeWidth="1.8"
      />

      {/* Teks melingkar atas */}
      <text
        fill="#1e40af"
        fontSize="10"
        fontWeight="800"
        letterSpacing="1.6"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          PENGURUS RT 03 • RW 08
        </textPath>
      </text>

      {/* Teks melingkar bawah */}
      <text
        fill="#1e40af"
        fontSize="9"
        fontWeight="700"
        letterSpacing="1.4"
      >
        <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
          KELURAHAN SUKAMAJU
        </textPath>
      </text>

      {/* Isi tengah stempel */}
      <line x1="36" y1="59" x2="104" y2="59" stroke="#1e40af" strokeWidth="1" />
      <text
        x="70"
        y="74"
        textAnchor="middle"
        fill="#1e40af"
        fontSize="11.5"
        fontWeight="900"
        letterSpacing="0.8"
      >
        {label}
      </text>
      <line x1="36" y1="81" x2="104" y2="81" stroke="#1e40af" strokeWidth="1" />
      <text
        x="70"
        y="93"
        textAnchor="middle"
        fill="#1e40af"
        fontSize="7.5"
        fontWeight="700"
        letterSpacing="1"
      >
        TERVERIFIKASI
      </text>
    </svg>
  );
}

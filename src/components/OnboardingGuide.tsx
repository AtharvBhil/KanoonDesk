"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { UIStrings } from "@/lib/i18n";

interface OnboardingGuideProps {
  t: UIStrings["guide"];
}

export default function OnboardingGuide({ t }: OnboardingGuideProps) {
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <div className="mb-4">
      <button
        type="button"
        onClick={() => setGuideOpen((p) => !p)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#182D4F] hover:underline underline-offset-4 cursor-pointer"
      >
        {guideOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        <span>{t.howItWorks}</span>
      </button>

      {guideOpen && (
        <div className="paper-card mt-2.5 w-full rounded-xl p-5">
          <p className="mb-4 text-xs text-[#4B5563]">{t.groundedIntro}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.tools.map((item) => (
              <div
                key={item.num}
                className="rounded-lg border border-[#EAE8E1] bg-[#FAF9F6] p-3.5"
              >
                <div className="font-mono-label text-[0.68rem] font-medium text-[#6B7280]">
                  {item.num}
                </div>
                <div className="mt-1 text-sm font-semibold text-[#141923]">
                  {item.title}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

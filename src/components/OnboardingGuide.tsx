"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, ChevronDown, ChevronRight, Search } from "lucide-react";
import type { JargonEntry } from "@/lib/legal_knowledge";
import type { UIStrings } from "@/lib/i18n";
import {
  EN_LOCALIZED_EXTRAS,
  type LocalizedExtras,
} from "@/lib/i18n_extras";

interface OnboardingGuideProps {
  t: UIStrings["guide"];
  jargon?: JargonEntry[];
  glossaryUi?: LocalizedExtras["glossary"];
}

export default function OnboardingGuide({
  t,
  jargon = [],
  glossaryUi = EN_LOCALIZED_EXTRAS.glossary,
}: OnboardingGuideProps) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [jargonOpen, setJargonOpen] = useState(false);
  const [jargonSearch, setJargonSearch] = useState("");

  const localizedEntries = useMemo(() => {
    return jargon.map((entry) => {
      const translated = glossaryUi.entries[entry.term];
      return translated ?? entry;
    });
  }, [jargon, glossaryUi.entries]);

  const filteredJargon = useMemo(() => {
    const q = jargonSearch.trim().toLowerCase();
    if (!q) return localizedEntries;
    return localizedEntries.filter(
      (entry) =>
        entry.term.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.plain_english.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q)
    );
  }, [localizedEntries, jargonSearch]);

  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          aria-expanded={guideOpen}
          aria-controls="onboarding-guide-panel"
          onClick={() => setGuideOpen((p) => !p)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#182D4F] hover:underline underline-offset-4 cursor-pointer"
        >
          {guideOpen ? (
            <ChevronDown size={14} aria-hidden="true" />
          ) : (
            <ChevronRight size={14} aria-hidden="true" />
          )}
          <span>{t.howItWorks}</span>
        </button>

        {jargon.length > 0 && (
          <button
            type="button"
            aria-expanded={jargonOpen}
            aria-controls="legal-jargon-panel"
            onClick={() => setJargonOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#182D4F] hover:underline underline-offset-4 cursor-pointer"
          >
            <BookOpen size={13} aria-hidden="true" />
            <span>
              {glossaryUi.buttonLabel} ({jargon.length})
            </span>
            {jargonOpen ? (
              <ChevronDown size={13} aria-hidden="true" />
            ) : (
              <ChevronRight size={13} aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {guideOpen && (
        <div
          id="onboarding-guide-panel"
          className="paper-card mt-2.5 w-full rounded-xl p-5"
        >
          <p className="mb-4 text-xs text-[#374151]">{t.groundedIntro}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.tools.map((item) => (
              <div
                key={item.num}
                className="rounded-lg border border-[#EAE8E1] bg-[#FAF9F6] p-3.5"
              >
                <div className="font-mono-label text-[0.68rem] font-medium text-[#525A65]">
                  {item.num}
                </div>
                <div className="mt-1 text-sm font-semibold text-[#141923]">
                  {item.title}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#374151]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {jargonOpen && jargon.length > 0 && (
        <div
          id="legal-jargon-panel"
          className="paper-card mt-2.5 w-full rounded-xl p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#141923]">
                {glossaryUi.panelTitle}
              </h2>
              <p className="text-xs text-[#525A65]">
                {glossaryUi.panelSubtitle}
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search
                size={13}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#525A65]"
              />
              <label htmlFor="jargon-search-input" className="sr-only">
                {glossaryUi.searchAriaLabel}
              </label>
              <input
                id="jargon-search-input"
                type="search"
                value={jargonSearch}
                onChange={(e) => setJargonSearch(e.target.value)}
                placeholder={glossaryUi.searchPlaceholder}
                className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] py-1.5 pr-3 pl-8 text-xs text-[#141923] placeholder:text-[#525A65] focus:border-[#182D4F] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filteredJargon.map((entry) => (
              <article
                key={entry.term}
                className="rounded-lg border border-[#EAE8E1] bg-[#FAF9F6] p-3.5"
              >
                <div className="font-mono-label text-[0.65rem] font-medium tracking-wider text-[#525A65] uppercase">
                  {entry.category}
                </div>
                <h3 className="mt-0.5 text-sm font-semibold text-[#141923]">
                  {entry.term}
                </h3>
                <p className="mt-1.5 text-xs font-medium text-[#182D4F]">
                  {entry.plain_english}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#374151]">
                  {entry.definition}
                </p>
                <p className="mt-1.5 border-t border-[#EAE8E1] pt-1.5 text-[0.72rem] text-[#525A65]">
                  <strong>{glossaryUi.exampleLabel}</strong> {entry.example}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

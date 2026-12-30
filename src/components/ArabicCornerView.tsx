import React, { useMemo, useState } from 'react';
import { Check, Copy, Search, Volume2, X } from 'lucide-react';
import type { ArabicCategory, ArabicPhrase } from '../types/egyxos';
import { useLanguage } from '../i18n/LanguageContext';

const DEFAULT_ARABIC_CATEGORIES: ArabicCategory[] = [
  'Greetings',
  'Everyday',
  'Directions',
  'Prices',
  'Archaeological Sites',
];

interface ArabicCornerViewProps {
  phrases?: ArabicPhrase[];
}

export const ArabicCornerView: React.FC<ArabicCornerViewProps> = ({
  phrases = [],
}) => {
  const { t, lang } = useLanguage();
  const [category, setCategory] = useState<'All' | ArabicCategory>('All');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const seen = new Set<ArabicCategory>(phrases.map((p) => p.category));
    const ordered = DEFAULT_ARABIC_CATEGORIES.filter((c) => seen.has(c));
    return ordered.length > 0 ? ordered : DEFAULT_ARABIC_CATEGORIES;
  }, [phrases]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return phrases.filter((p) => {
      const catMatch = category === 'All' || p.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.english.toLowerCase().includes(q) ||
        p.transliteration.toLowerCase().includes(q) ||
        p.arabic.includes(q) ||
        p.contextNote.toLowerCase().includes(q)
      );
    });
  }, [category, query, phrases]);

  const handleCopy = async (phrase: ArabicPhrase) => {
    const text = `${phrase.arabic} (${phrase.transliteration}) — ${phrase.english}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(phrase.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === phrase.id ? null : prev));
    }, 1800);
  };

  return (
    <main className="mx-auto w-full max-w-[1340px] px-6 sm:px-10 md:px-14 pt-6 pb-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <h1
            className="font-display font-extrabold text-[#0a0a0a] tracking-[-0.025em] leading-[1.02]"
            style={{
              fontSize: 'clamp(2.35rem, 4.4vw, 3.6rem)',
              ...(lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : {}),
            }}
          >
            {t.arabicCornerTitle}
          </h1>
          <p className="text-[#5c5449] text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
            {t.arabicCornerSubtitle}
          </p>
        </div>

        <div className="relative w-full lg:w-[290px]">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5c5449]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search phrase or meaning..."
            aria-label="Search Egyptian Arabic phrases"
            className="egyxos-focus w-full rounded-full border-[2px] border-[#0a0a0a]/25 bg-[#f7f2e7]/90 pl-11 pr-9 py-2.5 text-sm font-medium text-[#0a0a0a] placeholder:text-[#786f62] focus:border-[#0a0a0a]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="egyxos-focus absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[#0a0a0a]/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div
        className="flex flex-wrap items-center gap-2.5 mb-9"
        role="group"
        aria-label="Filter phrases by category"
      >
        {(['All', ...categories] as ('All' | ArabicCategory)[]).map(
          (cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`egyxos-focus rounded-full px-5 py-2.5 font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  active ? 'egyxos-pill-black' : 'egyxos-pill-gold'
                }`}
              >
                {cat}
              </button>
            );
          }
        )}
      </div>

      {/* Phrase Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[2rem] border-[3px] border-[#0a0a0a] egyxos-wall-gold p-10 text-center">
          <h2 className="font-display font-bold text-2xl text-[#0a0a0a]">
            No matching expressions
          </h2>
          <p className="text-[#4a3f2f] mt-2">
            Try another keyword or reset to All categories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((phrase) => {
            const copied = copiedId === phrase.id;
            return (
              <article
                key={phrase.id}
                className="egyxos-wall-gold rounded-[2rem] border-[3px] border-[#0a0a0a] p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-[0_10px_28px_rgba(24,16,6,0.1)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#544633]">
                        {phrase.category}
                      </p>
                      <h2 className="font-display font-extrabold text-[1.4rem] sm:text-[1.6rem] text-[#0a0a0a] mt-1 leading-tight">
                        {phrase.english}
                      </h2>
                    </div>

                    <p
                      className="text-right font-bold text-[1.55rem] sm:text-[1.85rem] text-[#0a0a0a] leading-snug shrink-0"
                      style={{ fontFamily: 'var(--font-arabic)' }}
                      dir="rtl"
                      lang="ar"
                    >
                      {phrase.arabic}
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#0a0a0a]/15 space-y-1.5 text-sm sm:text-[15px]">
                    <p>
                      <span className="font-bold text-[#0a0a0a]">
                        Transliteration:{' '}
                      </span>
                      <span className="text-[#261f16]">
                        {phrase.transliteration}
                      </span>
                    </p>
                    <p>
                      <span className="font-bold text-[#0a0a0a]">
                        Pronunciation:{' '}
                      </span>
                      <span className="text-[#261f16]">
                        {phrase.pronunciationGuide}
                      </span>
                    </p>
                    <p className="text-[#4a3f2f] leading-relaxed pt-1">
                      {phrase.contextNote}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#544633]"
                    title="Audio recordings planned for a future update"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Audio pronunciation coming soon
                  </span>

                  <button
                    type="button"
                    onClick={() => handleCopy(phrase)}
                    className={`egyxos-focus inline-flex items-center gap-1.5 rounded-full px-5 py-2 font-display font-bold text-sm cursor-pointer transition-colors ${
                      copied
                        ? 'bg-[#1f4d2e] text-[#f3ece0]'
                        : 'egyxos-pill-black'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy Phrase
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};

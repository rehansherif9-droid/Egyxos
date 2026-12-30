import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Governorate, Landmark } from '../types/egyxos';
import { useLanguage } from '../i18n/LanguageContext';
import { getGovernorateName } from '../i18n/entities';
import { useTranslatedTexts } from '../i18n/useTranslatedTexts';

interface GovernoratesViewProps {
  governorates: Governorate[];
  landmarks: Landmark[];
  onSelectGovernorate: (govId: string) => void;
  onSelectLandmark: (landmark: Landmark) => void;
  onOpenAddLandmark: () => void;
}

export const GovernoratesView: React.FC<GovernoratesViewProps> = ({
  governorates,
  landmarks,
  onSelectGovernorate,
  onSelectLandmark,
  onOpenAddLandmark,
}) => {
  const { t, lang } = useLanguage();
  const [query, setQuery] = useState('');

  const trimmed = query.trim().toLowerCase();

  const countByGov = useMemo(() => {
    const map: Record<string, number> = {};
    for (const lm of landmarks) {
      map[lm.governorateId] = (map[lm.governorateId] || 0) + 1;
    }
    return map;
  }, [landmarks]);

  const filteredGovs = useMemo(() => {
    if (!trimmed) return governorates;
    return governorates.filter((g) => {
      const localName = getGovernorateName(lang, g.id, g.name).toLowerCase();
      return (
        localName.includes(trimmed) ||
        g.name.toLowerCase().includes(trimmed) ||
        g.arabicName.includes(trimmed) ||
        g.regionLabel.toLowerCase().includes(trimmed)
      );
    });
  }, [governorates, trimmed, lang]);

  const matchingLandmarks = useMemo(() => {
    if (!trimmed) return [];
    return landmarks.filter(
      (lm) =>
        lm.name.toLowerCase().includes(trimmed) ||
        (lm.nameAr && lm.nameAr.includes(trimmed)) ||
        lm.shortDescription.toLowerCase().includes(trimmed) ||
        lm.era.toLowerCase().includes(trimmed)
    );
  }, [landmarks, trimmed]);

  const matchTranslationItems = useMemo(() => {
    if (!trimmed || matchingLandmarks.length === 0) return [];
    const items: { key: string; text: string }[] = [];
    for (const lm of matchingLandmarks.slice(0, 18)) {
      const nameSrc = lang === 'ar' && lm.nameAr ? lm.nameAr : lm.name;
      const descSrc =
        lang === 'ar' && lm.shortDescriptionAr
          ? lm.shortDescriptionAr
          : lm.shortDescription;
      items.push({ key: `lm:${lm.id}:name`, text: nameSrc });
      items.push({ key: `lm:${lm.id}:era`, text: lm.era });
      items.push({ key: `lm:${lm.id}:short`, text: descSrc });
    }
    return items;
  }, [trimmed, matchingLandmarks, lang]);

  const { get: tr } = useTranslatedTexts(lang, matchTranslationItems);

  return (
    <main className="mx-auto w-full max-w-[1320px] px-6 sm:px-10 md:px-14 pt-6 pb-20">
      {/* Header row — preserves iconic "Egypt Landmarks" title from Reference 2 */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10 md:mb-12">
        <div>
          <h1
            className="font-display font-extrabold text-[#0a0a0a] tracking-[-0.025em] leading-[1.02]"
            style={{
              fontSize: 'clamp(2.35rem, 4.4vw, 3.6rem)',
              ...(lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : {}),
            }}
          >
            {t.govHeading}
          </h1>
          <p className="text-[#5c5449] text-sm sm:text-base mt-2">
            {t.govSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-[290px]">
            <Search
              className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5c5449]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="egyxos-focus w-full rounded-full border-[2px] border-[#0a0a0a]/25 bg-[#f7f2e7]/90 ps-11 pe-9 py-2.5 text-sm font-medium text-[#0a0a0a] placeholder:text-[#786f62] transition-colors focus:border-[#0a0a0a]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t.clearSearch}
                className="egyxos-focus absolute end-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[#0a0a0a]/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-[#0a0a0a]" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenAddLandmark}
            className="egyxos-pill-black egyxos-focus flex items-center gap-1.5 rounded-full px-4 sm:px-5 py-2.5 text-sm font-display font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span>{t.addSite}</span>
          </button>
        </div>
      </div>

      {/* Single uniform 3-column golden pill grid with equal spacing between all buttons */}
      {filteredGovs.length > 0 && (
        <section aria-label={t.govHeading}>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-7 lg:gap-x-10 gap-y-5 lg:gap-y-6">
            {filteredGovs.map((gov) => {
              const count = countByGov[gov.id] || 0;
              const govLabel = getGovernorateName(lang, gov.id, gov.name);
              return (
                <button
                  key={gov.id}
                  type="button"
                  onClick={() => onSelectGovernorate(gov.id)}
                  title={`${govLabel} — ${count}`}
                  className="egyxos-pill-gold egyxos-focus group flex items-center justify-center rounded-full px-6 py-4 sm:py-[18px] min-h-[60px] sm:min-h-[66px] cursor-pointer"
                >
                  <span
                    className="font-display font-extrabold text-[1.22rem] sm:text-[1.42rem] lg:text-[1.52rem] tracking-[-0.015em] text-[#0a0a0a] whitespace-nowrap truncate"
                    style={lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined}
                  >
                    {govLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Matching landmarks section when actively searching */}
      {trimmed && matchingLandmarks.length > 0 && (
        <section className="mt-14 pt-8 border-t border-[#0a0a0a]/15">
          <h2 className="font-display font-extrabold text-2xl text-[#0a0a0a] mb-5">
            {t.matchingLandmarks} ({matchingLandmarks.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {matchingLandmarks.map((lm) => {
              const govLabel = getGovernorateName(lang, lm.governorateId);
              const nameSrc = lang === 'ar' && lm.nameAr ? lm.nameAr : lm.name;
              const descSrc =
                lang === 'ar' && lm.shortDescriptionAr
                  ? lm.shortDescriptionAr
                  : lm.shortDescription;
              return (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => onSelectLandmark(lm)}
                  className="egyxos-focus text-start rounded-[1.8rem] border-[2.5px] border-[#0a0a0a] egyxos-wall-gold p-5 transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <p className="text-xs font-semibold text-[#5c4e38]">
                    {govLabel} · {tr(`lm:${lm.id}:era`, lm.era)}
                  </p>
                  <h3
                    className="font-display font-extrabold text-xl text-[#0a0a0a] mt-1"
                    style={lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined}
                  >
                    {tr(`lm:${lm.id}:name`, nameSrc)}
                  </h3>
                  <p className="text-sm text-[#3c3428] mt-1.5 line-clamp-2 leading-relaxed">
                    {tr(`lm:${lm.id}:short`, descSrc)}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Empty state if search matches nothing */}
      {trimmed &&
        filteredGovs.length === 0 &&
        matchingLandmarks.length === 0 && (
          <div className="rounded-[2rem] border-[2.5px] border-[#0a0a0a] egyxos-wall-gold p-10 text-center">
            <h2 className="font-display font-bold text-2xl text-[#0a0a0a]">
              {t.noMatches} “{query}”
            </h2>
            <p className="text-[#4a4134] mt-2">
              {t.govSubtitle}
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="egyxos-pill-black egyxos-focus mt-5 rounded-full px-6 py-2.5 font-display font-bold text-sm cursor-pointer"
            >
              {t.showAllGovs}
            </button>
          </div>
        )}
    </main>
  );
};

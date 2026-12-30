import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Governorate, Landmark } from '../types/egyxos';
import { LandmarkArtwork } from './LandmarkArtwork';
import { useLanguage } from '../i18n/LanguageContext';
import { getGovernorateName } from '../i18n/entities';
import { useTranslatedTexts } from '../i18n/useTranslatedTexts';

interface GovernorateCarouselViewProps {
  governorate: Governorate;
  landmarks: Landmark[];
  onBack: () => void;
  onSelectLandmark: (landmark: Landmark) => void;
  onOpenAddLandmark: (defaultGovId: string) => void;
}

export const GovernorateCarouselView: React.FC<GovernorateCarouselViewProps> = ({
  governorate,
  landmarks,
  onBack,
  onSelectLandmark,
  onOpenAddLandmark,
}) => {
  const { t, lang, isRtl } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);

  const govLabel = getGovernorateName(lang, governorate.id, governorate.name);

  const translationItems = useMemo(() => {
    const list: { key: string; text: string }[] = [
      { key: `gov:${governorate.id}:summary`, text: governorate.summary },
    ];
    for (const lm of landmarks) {
      const nameSrc = lang === 'ar' && lm.nameAr ? lm.nameAr : lm.name;
      const descSrc =
        lang === 'ar' && lm.shortDescriptionAr
          ? lm.shortDescriptionAr
          : lm.shortDescription;
      list.push({ key: `lm:${lm.id}:name`, text: nameSrc });
      list.push({ key: `lm:${lm.id}:short`, text: descSrc });
    }
    return list;
  }, [governorate.id, governorate.summary, landmarks, lang]);

  const { get: tr } = useTranslatedTexts(lang, translationItems);

  const getLmName = (lm: Landmark) =>
    tr(`lm:${lm.id}:name`, lang === 'ar' && lm.nameAr ? lm.nameAr : lm.name);
  const getLmShort = (lm: Landmark) =>
    tr(
      `lm:${lm.id}:short`,
      lang === 'ar' && lm.shortDescriptionAr
        ? lm.shortDescriptionAr
        : lm.shortDescription
    );

  useEffect(() => {
    setActiveIndex(0);
  }, [governorate.id]);

  useEffect(() => {
    if (landmarks.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % landmarks.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + landmarks.length) % landmarks.length);
      } else if (e.key === 'Enter' && document.activeElement === document.body) {
        onSelectLandmark(landmarks[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [landmarks, activeIndex, onSelectLandmark]);

  const count = landmarks.length;
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % count);

  const prevLandmark =
    count >= 2 ? landmarks[(activeIndex - 1 + count) % count] : null;
  const centerLandmark = count >= 1 ? landmarks[activeIndex % count] : null;
  const nextLandmark =
    count >= 3
      ? landmarks[(activeIndex + 1) % count]
      : count === 2
        ? landmarks[(activeIndex + 1) % count]
        : null;

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col px-6 sm:px-10 md:px-14 pt-4 pb-16 min-h-[calc(100vh-92px)]">
      {/* Header matching Reference 3 ("Cairo" left-aligned, huge bold) */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6 md:mb-8">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="egyxos-focus inline-flex items-center gap-1.5 text-sm font-semibold text-[#5c5449] hover:text-[#0a0a0a] transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
            <span>{t.allGovernorates}</span>
          </button>
          <div className="flex items-baseline gap-4 flex-wrap">
            <h1
              className="font-display font-extrabold text-[#0a0a0a] tracking-[-0.03em] leading-none"
              style={{
                fontSize: 'clamp(2.8rem, 5.8vw, 4.7rem)',
                fontFamily: lang === 'ar' ? 'var(--font-arabic)' : undefined,
              }}
            >
              {govLabel}
            </h1>
          </div>
          <p className="text-sm sm:text-base text-[#5c5449] mt-2 max-w-2xl">
            {tr(`gov:${governorate.id}:summary`, governorate.summary)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAddLandmark(governorate.id)}
          className="egyxos-pill-gold egyxos-focus flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-display font-bold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          {t.addSiteTo} {govLabel}
        </button>
      </div>

      {/* Empty state if governorate does not have researched sites yet */}
      {count === 0 && (
        <div className="mt-6 flex-1 flex items-center justify-center">
          <div className="w-full max-w-xl rounded-[2.4rem] border-[3px] border-[#0a0a0a] egyxos-wall-gold p-10 text-center shadow-lg">
            <h2 className="font-display font-extrabold text-3xl text-[#0a0a0a]">
              {t.sitesComingSoon}
            </h2>
            <p className="text-[#3e3528] text-base mt-3 leading-relaxed">
              {t.sitesComingSoonDesc}
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAddLandmark(governorate.id)}
                className="egyxos-pill-black egyxos-focus rounded-full px-7 py-3 font-display font-bold text-base cursor-pointer"
              >
                {t.addFirstLandmark}
              </button>
              <button
                type="button"
                onClick={onBack}
                className="egyxos-pill-gold egyxos-focus rounded-full px-6 py-3 font-display font-bold text-base cursor-pointer"
              >
                {t.browseOtherGovs}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signature 3-card overlapping carousel directly reproducing Reference 3 */}
      {centerLandmark && (
        <div className="relative flex flex-1 flex-col items-center justify-center mt-2">
          <div className="relative flex w-full items-center justify-center min-h-[440px] sm:min-h-[510px] md:min-h-[560px]">
            {/* Left flanking card */}
            {prevLandmark && (
              <button
                type="button"
                onClick={goPrev}
                aria-label={getLmName(prevLandmark)}
                className="egyxos-focus hidden sm:flex absolute left-1 md:left-4 lg:left-8 top-1/2 -translate-y-[42%] z-10 w-[34%] max-w-[410px] aspect-[4/4.35] flex-col rounded-[2.2rem] border-[3px] border-[#665f55]/75 egyxos-wall-light p-4 sm:p-5 opacity-92 transition-all duration-300 hover:opacity-100 hover:-translate-x-1 cursor-pointer overflow-hidden"
              >
                <div className="relative w-full h-full overflow-hidden rounded-[1.55rem]">
                  <LandmarkArtwork
                    image={prevLandmark.image}
                    motif={prevLandmark.motif}
                    alt={getLmName(prevLandmark)}
                  />
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                  <div className="absolute inset-x-4 bottom-4 text-start">
                    <p
                      className="font-display font-extrabold text-white text-xl lg:text-2xl truncate"
                      style={lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined}
                    >
                      {getLmName(prevLandmark)}
                    </p>
                  </div>
                </div>
              </button>
            )}

            {/* Right flanking card */}
            {nextLandmark && count >= 3 && (
              <button
                type="button"
                onClick={goNext}
                aria-label={getLmName(nextLandmark)}
                className="egyxos-focus hidden sm:flex absolute right-1 md:right-4 lg:right-8 top-1/2 -translate-y-[42%] z-10 w-[34%] max-w-[410px] aspect-[4/4.35] flex-col rounded-[2.2rem] border-[3px] border-[#665f55]/75 egyxos-wall-light p-4 sm:p-5 opacity-92 transition-all duration-300 hover:opacity-100 hover:translate-x-1 cursor-pointer overflow-hidden"
              >
                <div className="relative w-full h-full overflow-hidden rounded-[1.55rem]">
                  <LandmarkArtwork
                    image={nextLandmark.image}
                    motif={nextLandmark.motif}
                    alt={getLmName(nextLandmark)}
                  />
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                  <div className="absolute inset-x-4 bottom-4 text-start">
                    <p
                      className="font-display font-extrabold text-white text-xl lg:text-2xl truncate"
                      style={lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined}
                    >
                      {getLmName(nextLandmark)}
                    </p>
                  </div>
                </div>
              </button>
            )}

            {/* Dominant active center card with golden sandstone frame & crisp 3px obsidian outline (Reference 3!) */}
            <button
              type="button"
              onClick={() => onSelectLandmark(centerLandmark)}
              className="egyxos-focus group relative z-20 w-full max-w-[540px] sm:w-[46%] sm:min-w-[390px] sm:max-w-[560px] aspect-[4/4.35] rounded-[2.4rem] border-[3.5px] border-[#0a0a0a] egyxos-wall-gold p-5 sm:p-6 shadow-[0_24px_55px_rgba(20,14,6,0.28)] transition-transform duration-300 hover:-translate-y-1 cursor-pointer"
            >
              <div className="relative w-full h-full overflow-hidden rounded-[1.75rem] bg-[#1e1810]">
                <LandmarkArtwork
                  image={centerLandmark.image}
                  motif={centerLandmark.motif}
                  alt={getLmName(centerLandmark)}
                  className="transition-transform duration-500 group-hover:scale-[1.03]"
                />
                {/* Deep contrast scrim matching Reference 3 */}
                <div className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#050403]/92 via-[#050403]/50 to-transparent" />

                {/* Bottom title, concise line, and bold right chevron arrow (Reference 3) */}
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7 text-start">
                  <div className="min-w-0 flex-1">
                    <h2
                      className="font-display font-extrabold text-white leading-[1.05] tracking-[-0.02em]"
                      style={{
                        fontSize: 'clamp(1.75rem, 3vw, 2.55rem)',
                        ...(lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : {}),
                      }}
                    >
                      {getLmName(centerLandmark)}
                    </h2>
                    <p className="text-[#ebe3d4] text-sm sm:text-[15px] leading-snug mt-1.5 line-clamp-2">
                      {getLmShort(centerLandmark)}
                    </p>
                  </div>

                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  >
                    <ChevronRight className={`w-9 h-9 ${isRtl ? 'rotate-180' : ''}`} strokeWidth={3} />
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Clean carousel controls & landmark list selector below */}
          {count > 1 && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={goPrev}
                aria-label={prevLandmark ? getLmName(prevLandmark) : t.allGovernorates}
                className="egyxos-focus flex h-10 w-10 items-center justify-center rounded-full border-[2px] border-[#0a0a0a] bg-[#f3ece0] text-[#0a0a0a] hover:bg-[#ba965e] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={2.5} />
              </button>

              <div className="flex flex-wrap items-center justify-center gap-2 px-2">
                {landmarks.map((lm, i) => (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => setActiveIndex(i)}
                    className={`egyxos-focus rounded-full px-4 py-1.5 text-sm font-display font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      i === activeIndex
                        ? 'bg-[#0a0a0a] text-[#f3ece0]'
                        : 'text-[#5c5449] hover:text-[#0a0a0a] hover:bg-[#0a0a0a]/10'
                    }`}
                    style={lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined}
                  >
                    {getLmName(lm)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={goNext}
                aria-label={nextLandmark ? getLmName(nextLandmark) : t.allGovernorates}
                className="egyxos-focus flex h-10 w-10 items-center justify-center rounded-full border-[2px] border-[#0a0a0a] bg-[#f3ece0] text-[#0a0a0a] hover:bg-[#ba965e] cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
};

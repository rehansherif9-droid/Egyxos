import React, { useMemo, useState } from 'react';
import type { HieroglyphRole, HieroglyphSign } from '../types/egyxos';
import { HieroglyphSvg } from './HieroglyphSvg';
import { useLanguage } from '../i18n/LanguageContext';
import {
  HIEROGLYPH_ROLE_NAMES,
  WRITING_NOTES_I18N,
} from '../i18n/entities';
import { useTranslatedTexts } from '../i18n/useTranslatedTexts';

interface HieroglyphicsViewProps {
  signs?: HieroglyphSign[];
}

export const HieroglyphicsView: React.FC<HieroglyphicsViewProps> = ({
  signs = [],
}) => {
  const { t, lang } = useLanguage();
  const [roleFilter, setRoleFilter] = useState<'all' | HieroglyphRole>('all');
  const [selectedId, setSelectedId] = useState<string>(signs[0]?.id ?? '');

  const visibleSigns = useMemo(() => {
    if (roleFilter === 'all') return signs;
    return signs.filter((s) => s.role === roleFilter);
  }, [roleFilter, signs]);

  const selectedSign =
    visibleSigns.find((s) => s.id === selectedId) ||
    signs.find((s) => s.id === selectedId) ||
    visibleSigns[0] ||
    signs[0] ||
    null;

  const translationItems = useMemo(() => {
    const items: { key: string; text: string }[] = [];
    for (const s of signs) {
      items.push({ key: `gl:${s.id}:name`, text: s.name.split(' (')[0] });
      items.push({ key: `gl:${s.id}:full`, text: s.name });
      items.push({ key: `gl:${s.id}:sub`, text: s.subtype });
      items.push({ key: `gl:${s.id}:sound`, text: s.soundOrClass });
      items.push({ key: `gl:${s.id}:mean`, text: s.meaningAndUse });
      items.push({ key: `gl:${s.id}:fact`, text: s.funFact });
    }
    return items;
  }, [signs]);

  const { get: tr } = useTranslatedTexts(lang, translationItems);
  const notes = WRITING_NOTES_I18N[lang];
  const arabicStyle = lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined;

  return (
    <main className="mx-auto w-full max-w-[1360px] px-6 sm:px-10 md:px-14 pt-6 pb-20">
      <div className="mb-8">
        <h1
          className="font-display font-extrabold text-[#0a0a0a] tracking-[-0.025em] leading-[1.02]"
          style={{
            fontSize: 'clamp(2.35rem, 4.4vw, 3.6rem)',
            ...arabicStyle,
          }}
        >
          {t.hieroglyphicsTitle}
        </h1>
        <p className="text-[#5c5449] text-sm sm:text-base mt-2 max-w-3xl leading-relaxed">
          {t.hieroglyphicsSubtitle}
        </p>
      </div>

      {/* Accurate 3-part linguistic explanation */}
      <section
        className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10"
        aria-label={t.hieroglyphicsTitle}
      >
        {notes.map((note, idx) => (
          <div
            key={note.title}
            className="egyxos-wall-gold rounded-[2rem] border-[2.5px] border-[#0a0a0a] p-6"
          >
            <p className="text-xs font-bold text-[#544633]">
              0{idx + 1}. {t.writingPrinciple}
            </p>
            <h2
              className="font-display font-extrabold text-xl text-[#0a0a0a] mt-1"
              style={arabicStyle}
            >
              {note.title}
            </h2>
            <p className="text-sm text-[#261f16] mt-2 leading-relaxed">
              {note.body}
            </p>
          </div>
        ))}
      </section>

      {/* Role Filter Controls */}
      <div
        className="flex flex-wrap items-center gap-2.5 mb-8"
        role="group"
        aria-label={t.hieroglyphicsTitle}
      >
        {(['all', 'phonetic', 'logogram', 'determinative'] as (
          | 'all'
          | HieroglyphRole
        )[]).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleFilter(r)}
            className={`egyxos-focus rounded-full px-5 py-2.5 font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-all ${
              roleFilter === r ? 'egyxos-pill-black' : 'egyxos-pill-gold'
            }`}
            style={arabicStyle}
          >
            {HIEROGLYPH_ROLE_NAMES[lang][r]}
          </button>
        ))}
      </div>

      {/* Main Inspector + Interactive Gallery */}
      {!selectedSign ? (
        <div className="rounded-[2rem] border-[3px] border-[#0a0a0a] egyxos-wall-gold p-10 text-center">
          <h2 className="font-display font-bold text-2xl text-[#0a0a0a]">
            {t.loadingSigns}
          </h2>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Selected Sign Detail Card */}
          <article className="lg:col-span-5 lg:sticky lg:top-6 egyxos-wall-gold rounded-[2.4rem] border-[3.5px] border-[#0a0a0a] p-7 sm:p-8 shadow-[0_18px_40px_rgba(24,16,6,0.16)]">
            <div className="flex items-center justify-center rounded-[1.8rem] bg-[#f7f1e5] border-[2px] border-[#0a0a0a]/20 py-8 px-6 mb-6">
              <HieroglyphSvg
                svgKey={selectedSign.svgKey}
                className="w-28 h-28 sm:w-32 sm:h-32"
              />
            </div>

            <p className="text-xs font-semibold text-[#544633]">
              {t.gardinerLabel} {selectedSign.gardinerCode} ·{' '}
              {tr(`gl:${selectedSign.id}:sub`, selectedSign.subtype)}
            </p>
            <h2
              className="font-display font-extrabold text-[1.9rem] text-[#0a0a0a] mt-1 leading-tight"
              style={arabicStyle}
            >
              {tr(`gl:${selectedSign.id}:full`, selectedSign.name)}
            </h2>

            <div className="mt-5 space-y-4 text-sm sm:text-[15px] text-[#1f1912] leading-relaxed">
              <div>
                <h3
                  className="font-display font-bold text-base text-[#0a0a0a]"
                  style={arabicStyle}
                >
                  {t.soundOrClassLabel}
                </h3>
                <p className="mt-0.5">
                  {tr(`gl:${selectedSign.id}:sound`, selectedSign.soundOrClass)}
                </p>
              </div>
              <div>
                <h3
                  className="font-display font-bold text-base text-[#0a0a0a]"
                  style={arabicStyle}
                >
                  {t.meaningUseLabel}
                </h3>
                <p className="mt-0.5">
                  {tr(`gl:${selectedSign.id}:mean`, selectedSign.meaningAndUse)}
                </p>
              </div>
              <div className="pt-3 border-t border-[#0a0a0a]/15">
                <h3
                  className="font-display font-bold text-base text-[#0a0a0a]"
                  style={arabicStyle}
                >
                  {t.funFactLabel}
                </h3>
                <p className="mt-0.5">
                  {tr(`gl:${selectedSign.id}:fact`, selectedSign.funFact)}
                </p>
              </div>
            </div>
          </article>

          {/* Interactive Glyph Gallery */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
            {visibleSigns.map((sign) => {
              const active = sign.id === selectedSign.id;
              return (
                <button
                  key={sign.id}
                  type="button"
                  onClick={() => setSelectedId(sign.id)}
                  className={`egyxos-focus flex flex-col items-center justify-center rounded-[1.8rem] p-4 sm:p-5 text-center transition-all cursor-pointer border-[2.5px] ${
                    active
                      ? 'egyxos-wall-gold border-[#0a0a0a] shadow-[0_12px_24px_rgba(24,16,6,0.2)] -translate-y-0.5'
                      : 'bg-[#f6efe2]/85 border-[#0a0a0a]/20 hover:border-[#0a0a0a] hover:bg-[#efe3cd]'
                  }`}
                >
                  <HieroglyphSvg
                    svgKey={sign.svgKey}
                    className="w-14 h-14 sm:w-16 sm:h-16 mb-2.5"
                  />
                  <span
                    className="font-display font-bold text-sm sm:text-[15px] text-[#0a0a0a] leading-snug"
                    style={arabicStyle}
                  >
                    {tr(`gl:${sign.id}:name`, sign.name.split(' (')[0])}
                  </span>
                  <span className="text-[11px] font-medium text-[#5c5449] mt-0.5">
                    {sign.gardinerCode} · {HIEROGLYPH_ROLE_NAMES[lang][sign.role]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </main>
  );
};

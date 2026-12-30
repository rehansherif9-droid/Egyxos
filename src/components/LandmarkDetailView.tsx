import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  MessageSquare,
  Pencil,
} from 'lucide-react';
import type {
  Governorate,
  Landmark,
  VerificationStatus,
} from '../types/egyxos';
import { LandmarkArtwork } from './LandmarkArtwork';
import { useLanguage } from '../i18n/LanguageContext';
import {
  CONFIDENCE_NAMES,
  DAY_NAMES,
  getCategoryName,
  getCurrencyName,
  getGovernorateName,
  VISITOR_STATUS_NAMES,
  VISITOR_TYPE_NAMES,
} from '../i18n/entities';
import { useTranslatedTexts } from '../i18n/useTranslatedTexts';

type DetailTab = 'visitor' | 'history' | 'guidelines';

const VERIFICATION_STATUS_KEYS: Record<VerificationStatus, 'verified' | 'needsReview' | 'disputed'> = {
  verified: 'verified',
  needs_review: 'needsReview',
  disputed: 'disputed',
};

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

interface LandmarkDetailViewProps {
  landmark: Landmark;
  governorate?: Governorate;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onBackToGovernorate: () => void;
  onEditLandmark: (landmark: Landmark) => void;
  onLeaveReview: (siteName: string) => void;
}

export const LandmarkDetailView: React.FC<LandmarkDetailViewProps> = ({
  landmark,
  governorate,
  isSaved,
  onToggleSave,
  onBackToGovernorate,
  onEditLandmark,
  onLeaveReview,
}) => {
  const { t, lang, isRtl } = useLanguage();
  const [tab, setTab] = useState<DetailTab>('visitor');

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    landmark.mapsQuery || `${landmark.name} Egypt`
  )}`;

  const hasStructuredHours =
    Array.isArray(landmark.structuredHours) &&
    landmark.structuredHours.length > 0;
  const hasStructuredPrices =
    Array.isArray(landmark.structuredPrices) &&
    landmark.structuredPrices.length > 0;
  const hasHeritageFacts =
    Array.isArray(landmark.heritageFacts) && landmark.heritageFacts.length > 0;
  const hasVisitorNotes =
    Array.isArray(landmark.visitorNotes) && landmark.visitorNotes.length > 0;

  // Choose single best source string per field for the active language (no mixed Arabic + English!)
  const sourceName = lang === 'ar' && landmark.nameAr ? landmark.nameAr : landmark.name;
  const sourceShort =
    lang === 'ar' && landmark.shortDescriptionAr
      ? landmark.shortDescriptionAr
      : landmark.shortDescription;

  const translationItems = useMemo(() => {
    const items: { key: string; text: string }[] = [
      { key: `lm:${landmark.id}:name`, text: sourceName },
      { key: `lm:${landmark.id}:era`, text: landmark.era },
      { key: `lm:${landmark.id}:hours`, text: landmark.openingHours },
      { key: `lm:${landmark.id}:tk_eg`, text: landmark.tickets.egyptians },
      { key: `lm:${landmark.id}:tk_fr`, text: landmark.tickets.foreigners },
      { key: `lm:${landmark.id}:tk_st`, text: landmark.tickets.students },
      { key: `lm:${landmark.id}:tk_el`, text: landmark.tickets.studentEligibility },
      { key: `lm:${landmark.id}:addr`, text: landmark.address },
      { key: `lm:${landmark.id}:short`, text: sourceShort },
      { key: `lm:${landmark.id}:hist`, text: landmark.historicalBackground },
      { key: `lm:${landmark.id}:sig`, text: landmark.significance },
      { key: `lm:${landmark.id}:gd_dress`, text: landmark.guidelines.dressCode },
      { key: `lm:${landmark.id}:gd_photo`, text: landmark.guidelines.photography },
      { key: `lm:${landmark.id}:gd_rel`, text: landmark.guidelines.religiousEtiquette },
      { key: `lm:${landmark.id}:gd_acc`, text: landmark.guidelines.accessibility },
      { key: `lm:${landmark.id}:gd_oth`, text: landmark.guidelines.otherInstructions },
      { key: `lm:${landmark.id}:updated`, text: landmark.lastUpdatedNote },
    ];
    if (landmark.heritageFacts) {
      for (const f of landmark.heritageFacts) {
        const src = lang === 'ar' ? f.factAr || f.factEn || '' : f.factEn || f.factAr || '';
        items.push({ key: `lm:${landmark.id}:fact:${f.id}`, text: src });
      }
    }
    if (landmark.visitorNotes) {
      for (const n of landmark.visitorNotes) {
        const src = lang === 'ar' ? n.noteAr || n.noteEn || '' : n.noteEn || n.noteAr || '';
        items.push({ key: `lm:${landmark.id}:note:${n.id}`, text: src });
      }
    }
    if (landmark.structuredHours) {
      for (const h of landmark.structuredHours) {
        if (h.seasonalNote) {
          items.push({ key: `lm:${landmark.id}:sh:${h.id}`, text: h.seasonalNote });
        }
      }
    }
    if (landmark.structuredPrices) {
      for (const p of landmark.structuredPrices) {
        if (p.priceNote) {
          items.push({ key: `lm:${landmark.id}:sp:${p.id}`, text: p.priceNote });
        }
      }
    }
    return items;
  }, [landmark, lang, sourceName, sourceShort]);

  const { get: tr, isTranslating } = useTranslatedTexts(lang, translationItems);

  const govLabel = getGovernorateName(
    lang,
    governorate?.id || landmark.governorateId,
    governorate?.name || landmark.governorateId
  );
  const categoryLabel = getCategoryName(
    lang,
    landmark.categorySlug,
    landmark.categoryNameEn,
    landmark.categoryNameAr
  );
  const displayTitle = tr(`lm:${landmark.id}:name`, sourceName);

  const arabicStyle = lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined;

  return (
    <main className="mx-auto w-full max-w-[1380px] px-5 sm:px-9 md:px-14 pt-3 pb-16">
      {/* Subtle utility navigation row above the main Reference 4 frame */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <button
          type="button"
          onClick={onBackToGovernorate}
          className="egyxos-focus inline-flex items-center gap-1.5 text-sm font-semibold text-[#5c5449] hover:text-[#0a0a0a] transition-colors cursor-pointer"
        >
          <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
          <span>
            {t.backTo} {govLabel}
          </span>
        </button>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onToggleSave(landmark.id)}
            className={`egyxos-focus inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-display font-bold border-[2px] border-[#0a0a0a] cursor-pointer transition-colors ${
              isSaved
                ? 'bg-[#0a0a0a] text-[#f3ece0]'
                : 'bg-[#f3ece0]/90 text-[#0a0a0a] hover:bg-[#ba965e]'
            }`}
          >
            <Bookmark
              className="w-3.5 h-3.5"
              fill={isSaved ? 'currentColor' : 'none'}
            />
            {isSaved ? t.saved : t.saveSite}
          </button>

          <button
            type="button"
            onClick={() => onEditLandmark(landmark)}
            className="egyxos-focus inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-display font-bold border-[2px] border-[#0a0a0a] bg-[#f3ece0]/90 text-[#0a0a0a] hover:bg-[#ba965e] cursor-pointer transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            {t.editDetails}
          </button>
        </div>
      </div>

      {/* Signature Reference 4 Container: Golden sandstone hieroglyphic wall inside crisp 3.5px rounded black frame */}
      <article className="egyxos-wall-gold rounded-[2.2rem] sm:rounded-[2.8rem] border-[3.5px] border-[#0a0a0a] p-7 sm:p-10 md:p-12 lg:p-14 shadow-[0_20px_50px_rgba(24,16,6,0.16)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column — Exact typography hierarchy from Reference 4 */}
          <div
            className={`lg:col-span-7 flex flex-col transition-opacity duration-200 ${
              isTranslating && lang !== 'en' ? 'opacity-75' : 'opacity-100'
            }`}
          >
            <h1
              className="font-display font-extrabold text-[#0a0a0a] tracking-[-0.025em] leading-[1.08]"
              style={{
                fontSize: 'clamp(2.2rem, 4.2vw, 3.55rem)',
                ...arabicStyle,
              }}
            >
              {displayTitle}
            </h1>

            {/* Clean single-language metadata row */}
            <p className="mt-2 text-sm font-medium text-[#4a3f2f]">
              {govLabel}
              {categoryLabel && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{categoryLabel}</span>
                </>
              )}
              <span aria-hidden="true"> · </span>
              {tr(`lm:${landmark.id}:era`, landmark.era)}
              <span aria-hidden="true"> · </span>
              {landmark.verificationStatus
                ? t[VERIFICATION_STATUS_KEYS[landmark.verificationStatus]]
                : landmark.isVerified
                  ? t.verified
                  : t.needsReview}
              {landmark.dataConfidence && (
                <span>{` (${CONFIDENCE_NAMES[lang][landmark.dataConfidence]})`}</span>
              )}
              {landmark.visitorStatus && (
                <>
                  <span aria-hidden="true"> · </span>
                  {VISITOR_STATUS_NAMES[lang][landmark.visitorStatus]}
                </>
              )}
              {isTranslating && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="italic opacity-80">{t.translatingNote}</span>
                </>
              )}
            </p>

            {/* Clean segmented tabs */}
            <div
              className="mt-6 inline-flex flex-wrap items-center gap-1 rounded-full bg-[#0a0a0a]/10 p-1 w-fit"
              role="tablist"
              aria-label={t.tabVisitor}
            >
              {(
                [
                  { id: 'visitor', label: t.tabVisitor },
                  { id: 'history', label: t.tabHistory },
                  { id: 'guidelines', label: t.tabGuidelines },
                ] as { id: DetailTab; label: string }[]
              ).map((tabItem) => (
                <button
                  key={tabItem.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === tabItem.id}
                  onClick={() => setTab(tabItem.id)}
                  className={`egyxos-focus rounded-full px-4 sm:px-5 py-2 text-xs sm:text-sm font-display font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    tab === tabItem.id
                      ? 'bg-[#0a0a0a] text-[#f3ece0]'
                      : 'text-[#2e261b] hover:bg-[#0a0a0a]/10'
                  }`}
                  style={arabicStyle}
                >
                  {tabItem.label}
                </button>
              ))}
            </div>

            {/* Tab 1: Opening Hours, Tickets, Location */}
            {tab === 'visitor' && (
              <div className="mt-8 space-y-8 ps-0 sm:ps-6">
                <section>
                  <h2
                    className="font-display font-extrabold text-[1.65rem] sm:text-[1.95rem] text-[#0a0a0a] leading-tight"
                    style={arabicStyle}
                  >
                    {t.openingHours}
                  </h2>
                  {hasStructuredHours ? (
                    <dl className="mt-2.5 ps-3 sm:ps-7 space-y-1.5 text-[0.98rem] sm:text-[1.04rem] text-[#1c1610] tabular-nums">
                      {landmark.structuredHours!.map((h) => (
                        <div key={h.id} className="flex flex-col sm:flex-row sm:gap-2">
                          <dt className="font-bold text-[#0a0a0a] shrink-0">
                            {DAY_NAMES[lang][h.dayOfWeek] || h.dayOfWeek}:
                          </dt>
                          <dd>
                            {h.isClosed
                              ? t.closed
                              : h.opensAt && h.closesAt
                                ? `${h.opensAt} – ${h.closesAt}`
                                : t.hoursPending}
                            {h.seasonalNote
                              ? ` (${tr(`lm:${landmark.id}:sh:${h.id}`, h.seasonalNote)})`
                              : ''}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="mt-2 ps-3 sm:ps-7 text-[1rem] sm:text-[1.08rem] text-[#1c1610] leading-relaxed">
                      {tr(`lm:${landmark.id}:hours`, landmark.openingHours)}
                    </p>
                  )}
                </section>

                <section>
                  <h2
                    className="font-display font-extrabold text-[1.65rem] sm:text-[1.95rem] text-[#0a0a0a] leading-tight"
                    style={arabicStyle}
                  >
                    {t.tickets}
                  </h2>
                  {hasStructuredPrices ? (
                    <dl className="mt-2.5 ps-3 sm:ps-7 space-y-2 text-[0.98rem] sm:text-[1.04rem] text-[#1c1610] tabular-nums">
                      {landmark.structuredPrices!.map((p) => (
                        <div key={p.id} className="flex flex-col sm:flex-row sm:gap-2">
                          <dt className="font-bold text-[#0a0a0a] shrink-0">
                            {VISITOR_TYPE_NAMES[lang][p.visitorType] || p.visitorType}:
                          </dt>
                          <dd>
                            {p.amount !== undefined
                              ? `${p.amount} ${getCurrencyName(lang, p.currency)}`
                              : t.pricePending}
                            {p.priceNote
                              ? ` — ${tr(`lm:${landmark.id}:sp:${p.id}`, p.priceNote)}`
                              : ''}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <dl className="mt-2.5 ps-3 sm:ps-7 space-y-2 text-[0.98rem] sm:text-[1.04rem] text-[#1c1610] tabular-nums">
                      <div className="flex flex-col sm:flex-row sm:gap-2">
                        <dt className="font-bold text-[#0a0a0a] shrink-0">
                          {t.egyptians}:
                        </dt>
                        <dd>{tr(`lm:${landmark.id}:tk_eg`, landmark.tickets.egyptians)}</dd>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:gap-2">
                        <dt className="font-bold text-[#0a0a0a] shrink-0">
                          {t.foreigners}:
                        </dt>
                        <dd>{tr(`lm:${landmark.id}:tk_fr`, landmark.tickets.foreigners)}</dd>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:gap-2">
                        <dt className="font-bold text-[#0a0a0a] shrink-0">
                          {t.students}:
                        </dt>
                        <dd>{tr(`lm:${landmark.id}:tk_st`, landmark.tickets.students)}</dd>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:gap-2">
                        <dt className="font-bold text-[#0a0a0a] shrink-0">
                          {t.eligibility}:
                        </dt>
                        <dd>{tr(`lm:${landmark.id}:tk_el`, landmark.tickets.studentEligibility)}</dd>
                      </div>
                    </dl>
                  )}
                </section>

                <section>
                  <h2
                    className="font-display font-extrabold text-[1.65rem] sm:text-[1.95rem] text-[#0a0a0a] leading-tight"
                    style={arabicStyle}
                  >
                    {t.location}
                  </h2>
                  <div className="mt-2 ps-3 sm:ps-7 space-y-3">
                    <p className="text-[1rem] sm:text-[1.06rem] text-[#1c1610] leading-relaxed">
                      {tr(`lm:${landmark.id}:addr`, landmark.address)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="egyxos-pill-black egyxos-focus inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-display font-bold"
                      >
                        <span>{t.openInMaps}</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      {landmark.officialWebsite && (
                        <a
                          href={landmark.officialWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="egyxos-pill-gold egyxos-focus inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-display font-bold"
                        >
                          <span>{t.officialWebsite}</span>
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* Tab 2: Historical background, cultural significance & heritage facts (selected language only) */}
            {tab === 'history' && (
              <div className="mt-8 space-y-7 ps-0 sm:ps-6 max-w-prose">
                <section>
                  <h2
                    className="font-display font-extrabold text-[1.6rem] sm:text-[1.85rem] text-[#0a0a0a]"
                    style={arabicStyle}
                  >
                    {t.overview}
                  </h2>
                  <p className="mt-2 ps-2 sm:ps-5 text-[1rem] sm:text-[1.06rem] text-[#1c1610] leading-relaxed">
                    {tr(`lm:${landmark.id}:short`, sourceShort)}
                  </p>
                </section>
                <section>
                  <h2
                    className="font-display font-extrabold text-[1.6rem] sm:text-[1.85rem] text-[#0a0a0a]"
                    style={arabicStyle}
                  >
                    {t.historicalBackground}
                  </h2>
                  <p className="mt-2 ps-2 sm:ps-5 text-[1rem] sm:text-[1.06rem] text-[#1c1610] leading-relaxed">
                    {tr(`lm:${landmark.id}:hist`, landmark.historicalBackground)}
                  </p>
                </section>
                <section>
                  <h2
                    className="font-display font-extrabold text-[1.6rem] sm:text-[1.85rem] text-[#0a0a0a]"
                    style={arabicStyle}
                  >
                    {t.significance}
                  </h2>
                  <p className="mt-2 ps-2 sm:ps-5 text-[1rem] sm:text-[1.06rem] text-[#1c1610] leading-relaxed">
                    {tr(`lm:${landmark.id}:sig`, landmark.significance)}
                  </p>
                </section>
                {hasHeritageFacts && (
                  <section>
                    <h2
                      className="font-display font-extrabold text-[1.6rem] sm:text-[1.85rem] text-[#0a0a0a]"
                      style={arabicStyle}
                    >
                      {t.heritageFacts}
                    </h2>
                    <ul className="mt-2 ps-2 sm:ps-5 space-y-3 text-[0.98rem] sm:text-[1.04rem] text-[#1c1610] leading-relaxed">
                      {landmark.heritageFacts!.map((f) => {
                        const src =
                          lang === 'ar'
                            ? f.factAr || f.factEn || ''
                            : f.factEn || f.factAr || '';
                        return (
                          <li key={f.id}>
                            <p>{tr(`lm:${landmark.id}:fact:${f.id}`, src)}</p>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}
              </div>
            )}

            {/* Tab 3: Visitor guidelines & regulations (selected language only) */}
            {tab === 'guidelines' && (
              <div className="mt-8 space-y-5 ps-0 sm:ps-6 max-w-prose">
                {[
                  {
                    label: t.dressCode,
                    value: tr(`lm:${landmark.id}:gd_dress`, landmark.guidelines.dressCode),
                  },
                  {
                    label: t.photographyRules,
                    value: tr(`lm:${landmark.id}:gd_photo`, landmark.guidelines.photography),
                  },
                  {
                    label: t.religiousEtiquette,
                    value: tr(`lm:${landmark.id}:gd_rel`, landmark.guidelines.religiousEtiquette),
                  },
                  {
                    label: t.accessibility,
                    value: tr(`lm:${landmark.id}:gd_acc`, landmark.guidelines.accessibility),
                  },
                  {
                    label: t.importantNotes,
                    value: tr(`lm:${landmark.id}:gd_oth`, landmark.guidelines.otherInstructions),
                  },
                ].map((item) => (
                  <section key={item.label}>
                    <h2
                      className="font-display font-extrabold text-[1.35rem] sm:text-[1.55rem] text-[#0a0a0a]"
                      style={arabicStyle}
                    >
                      {item.label}
                    </h2>
                    <p className="mt-1 ps-2 sm:ps-5 text-[0.98rem] sm:text-[1.03rem] text-[#1c1610] leading-relaxed">
                      {item.value}
                    </p>
                  </section>
                ))}

                {hasVisitorNotes && (
                  <section className="pt-4 border-t border-[#0a0a0a]/15">
                    <h2
                      className="font-display font-extrabold text-[1.35rem] sm:text-[1.55rem] text-[#0a0a0a]"
                      style={arabicStyle}
                    >
                      {t.additionalNotes}
                    </h2>
                    <ul className="mt-2 ps-2 sm:ps-5 space-y-3 text-[0.96rem] text-[#1c1610] leading-relaxed">
                      {landmark.visitorNotes!.map((n) => {
                        const src =
                          lang === 'ar'
                            ? n.noteAr || n.noteEn || ''
                            : n.noteEn || n.noteAr || '';
                        return (
                          <li key={n.id}>
                            <p>{tr(`lm:${landmark.id}:note:${n.id}`, src)}</p>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}
              </div>
            )}
          </div>

          {/* Right Column — Large rounded photograph */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-start">
            <div className="w-full max-w-[460px] aspect-[4/4.45] overflow-hidden rounded-[2rem] shadow-[0_18px_36px_rgba(20,14,6,0.32)] bg-[#1f1910]">
              <LandmarkArtwork
                image={landmark.image}
                motif={landmark.motif}
                alt={displayTitle}
              />
            </div>

            <div className="mt-5 w-full max-w-[460px] flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-[#4a3f2f] leading-snug">
                {tr(`lm:${landmark.id}:updated`, landmark.lastUpdatedNote)}
              </p>
              <button
                type="button"
                onClick={() => onLeaveReview(landmark.name)}
                className="egyxos-pill-gold egyxos-focus inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-display font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {t.reviewSite}
              </button>
            </div>

            {landmark.imageCandidates &&
              landmark.imageCandidates.filter((c) => isSafeHttpUrl(c.searchUrl))
                .length > 0 && (
                <div className="mt-3.5 w-full max-w-[460px] pt-3 border-t border-[#0a0a0a]/15 space-y-1.5">
                  {landmark.imageCandidates
                    .filter((c) => isSafeHttpUrl(c.searchUrl))
                    .map((cand) => (
                      <div key={cand.id} className="space-y-0.5">
                        <a
                          href={cand.searchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="egyxos-focus inline-flex items-center gap-1.5 text-xs font-semibold text-[#0a0a0a] underline decoration-[#0a0a0a]/40 underline-offset-2 hover:decoration-[#0a0a0a]"
                        >
                          <span>
                            {t.searchPhotosPrefix} {t.wikimediaCommons}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        <p className="text-[11px] text-[#4a3f2f] leading-snug">
                          {t.searchPhotosNote}
                        </p>
                      </div>
                    ))}
                </div>
              )}
          </div>
        </div>
      </article>
    </main>
  );
};

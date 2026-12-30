import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Star, Trash2 } from 'lucide-react';
import { FeedbackEntry, FeedbackType, Landmark } from '../types/egyxos';
import { useLanguage } from '../i18n/LanguageContext';
import { FEEDBACK_TYPE_NAMES } from '../i18n/entities';
import { useTranslatedTexts } from '../i18n/useTranslatedTexts';

interface FeedbackViewProps {
  landmarks: Landmark[];
  preselectedSite?: string;
  entries: FeedbackEntry[];
  onAddEntry: (entry: FeedbackEntry) => void;
  onDeleteEntry: (id: string) => void;
}

const FEEDBACK_TYPES: FeedbackType[] = [
  'Review',
  'Suggestion',
  'Complaint',
  'Correction',
];

export const FeedbackView: React.FC<FeedbackViewProps> = ({
  landmarks,
  preselectedSite = '',
  entries,
  onAddEntry,
  onDeleteEntry,
}) => {
  const { t, lang } = useLanguage();
  const [type, setType] = useState<FeedbackType>('Review');
  const [siteName, setSiteName] = useState(preselectedSite || '');
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    if (preselectedSite) {
      setSiteName(preselectedSite);
      setType('Review');
    }
  }, [preselectedSite]);

  const landmarkByName = useMemo(() => {
    const map = new Map<string, Landmark>();
    for (const lm of landmarks) {
      map.set(lm.name, lm);
    }
    return map;
  }, [landmarks]);

  const translationItems = useMemo(() => {
    const list: { key: string; text: string }[] = [];
    for (const lm of landmarks) {
      const src = lang === 'ar' && lm.nameAr ? lm.nameAr : lm.name;
      list.push({ key: `lm:${lm.id}:name`, text: src });
    }
    for (const entry of entries) {
      if (entry.siteName && entry.siteName !== 'General Platform' && !landmarkByName.has(entry.siteName)) {
        list.push({ key: `fb:site:${entry.id}`, text: entry.siteName });
      }
    }
    return list;
  }, [landmarks, entries, landmarkByName, lang]);

  const { get: tr } = useTranslatedTexts(lang, translationItems);

  const getSiteDisplayName = (rawSiteName: string, entryId?: string): string => {
    if (!rawSiteName || rawSiteName === 'General Platform') return t.generalPlatform;
    const lm = landmarkByName.get(rawSiteName);
    if (lm) {
      const src = lang === 'ar' && lm.nameAr ? lm.nameAr : lm.name;
      return tr(`lm:${lm.id}:name`, src);
    }
    return entryId ? tr(`fb:site:${entryId}`, rawSiteName) : rawSiteName;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    const newEntry: FeedbackEntry = {
      id: `fb-${Date.now()}`,
      type,
      siteName: siteName.trim() || t.generalPlatform,
      authorName: authorName.trim() || t.visitorDefault,
      rating: type === 'Review' ? rating : 0,
      message: message.trim(),
      createdAt: new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : lang, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    };

    onAddEntry(newEntry);
    setMessage('');
    setAuthorName('');
    setSubmittedNotice(true);
    window.setTimeout(() => setSubmittedNotice(false), 3500);
  };

  const inputClass =
    'egyxos-focus w-full rounded-2xl border-[2px] border-[#0a0a0a]/25 bg-[#faf6ee] px-4 py-3 text-sm text-[#0a0a0a] focus:border-[#0a0a0a]';
  const arabicStyle = lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined;

  return (
    <main className="mx-auto w-full max-w-[1340px] px-6 sm:px-10 md:px-14 pt-6 pb-20">
      <div className="mb-8">
        <h1
          className="font-display font-extrabold text-[#0a0a0a] tracking-[-0.025em] leading-[1.02]"
          style={{
            fontSize: 'clamp(2.35rem, 4.4vw, 3.6rem)',
            ...arabicStyle,
          }}
        >
          {t.feedbackTitle}
        </h1>
        <p className="text-[#5c5449] text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
          {t.feedbackSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Submission Form */}
        <section className="lg:col-span-6 egyxos-wall-gold rounded-[2.4rem] border-[3.5px] border-[#0a0a0a] p-7 sm:p-9 shadow-[0_18px_40px_rgba(24,16,6,0.14)]">
          <h2
            className="font-display font-extrabold text-2xl text-[#0a0a0a]"
            style={arabicStyle}
          >
            {t.submitFeedback}
          </h2>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <label className="block text-xs font-bold text-[#0a0a0a] mb-2">
                {t.feedbackType}
              </label>
              <div className="flex flex-wrap gap-2">
                {FEEDBACK_TYPES.map((ft) => (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => setType(ft)}
                    className={`egyxos-focus rounded-full px-4 py-2 text-xs sm:text-sm font-display font-bold cursor-pointer transition-all ${
                      type === ft
                        ? 'egyxos-pill-black'
                        : 'bg-[#f6efe2] border-[2px] border-[#0a0a0a]/25 text-[#0a0a0a] hover:border-[#0a0a0a]'
                    }`}
                  >
                    {FEEDBACK_TYPE_NAMES[lang][ft]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.yourNameOptional}
                </label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder={t.visitorDefault}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.landmarkTopic}
                </label>
                <select
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{t.generalPlatform}</option>
                  {landmarks.map((lm) => {
                    const src = lang === 'ar' && lm.nameAr ? lm.nameAr : lm.name;
                    return (
                      <option key={lm.id} value={lm.name}>
                        {tr(`lm:${lm.id}:name`, src)}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {type === 'Review' && (
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1.5">
                  {t.siteRating}
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`${star} / 5`}
                      className="egyxos-focus p-1 rounded-full cursor-pointer"
                    >
                      <Star
                        className="w-7 h-7 transition-transform hover:scale-110"
                        fill={star <= rating ? '#0a0a0a' : 'none'}
                        stroke="#0a0a0a"
                        strokeWidth={2}
                      />
                    </button>
                  ))}
                  <span className="ms-2 text-sm font-bold text-[#0a0a0a] tabular-nums">
                    {rating} / 5
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                {t.yourMessage}
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  type === 'Review'
                    ? t.msgPlaceholderReview
                    : type === 'Correction'
                      ? t.msgPlaceholderCorrection
                      : t.msgPlaceholderGeneral
                }
                className={inputClass}
              />
            </div>

            {submittedNotice && (
              <p
                role="status"
                className="flex items-center gap-2 rounded-2xl bg-[#1f4d2e] text-[#f3ece0] px-4 py-3 text-sm font-semibold"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {t.feedbackSavedNotice}
              </p>
            )}

            <button
              type="submit"
              className="egyxos-pill-black egyxos-focus w-full sm:w-auto rounded-full px-8 py-3 font-display font-bold text-base cursor-pointer"
            >
              {t.submitBtn}
            </button>
          </form>
        </section>

        {/* Submitted Entries List */}
        <section className="lg:col-span-6 space-y-4">
          <div className="flex items-baseline justify-between">
            <h2
              className="font-display font-extrabold text-2xl text-[#0a0a0a]"
              style={arabicStyle}
            >
              {t.savedSubmissions} ({entries.length})
            </h2>
          </div>

          {entries.length === 0 ? (
            <div className="rounded-[2rem] border-[2.5px] border-[#0a0a0a]/25 bg-[#f7f2e7]/85 p-8 text-center">
              <h3 className="font-display font-bold text-xl text-[#0a0a0a]">
                {t.noFeedbackYet}
              </h3>
              <p className="text-sm text-[#5c5449] mt-2 leading-relaxed max-w-md mx-auto">
                {t.noFeedbackDesc}
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-[2rem] border-[2.5px] border-[#0a0a0a] bg-[#f7f2e7]/92 p-6 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#5c5449]">
                        {FEEDBACK_TYPE_NAMES[lang][entry.type] || entry.type} ·{' '}
                        {getSiteDisplayName(entry.siteName, entry.id)} · {entry.createdAt}
                      </p>
                      <h3 className="font-display font-extrabold text-lg text-[#0a0a0a] mt-0.5">
                        {entry.authorName}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      {entry.rating > 0 && (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-[#0a0a0a] tabular-nums">
                          <Star className="w-4 h-4 fill-[#ba965e] stroke-[#0a0a0a]" />
                          {entry.rating}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label={t.clearSearch}
                        className="egyxos-focus p-1.5 rounded-full hover:bg-[#0a0a0a]/10 text-[#5c5449] hover:text-[#0a0a0a] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-3 text-sm sm:text-[15px] text-[#261f16] leading-relaxed">
                    {entry.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};

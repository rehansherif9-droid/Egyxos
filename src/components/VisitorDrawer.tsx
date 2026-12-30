import React, { useMemo } from 'react';
import { Bookmark, MapPin, MessageSquare, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { Governorate, Landmark, PageRoute } from '../types/egyxos';
import { useLanguage } from '../i18n/LanguageContext';
import { getGovernorateName } from '../i18n/entities';
import { useTranslatedTexts } from '../i18n/useTranslatedTexts';

interface VisitorDrawerProps {
  open: boolean;
  onClose: () => void;
  savedIds: string[];
  landmarks: Landmark[];
  governorates: Governorate[];
  onToggleSave: (id: string) => void;
  onSelectLandmark: (landmark: Landmark) => void;
  onNavigate: (route: PageRoute) => void;
  onOpenAddLandmark: () => void;
  onOpenOwnerReview: () => void;
  pendingRequestCount?: number;
}

export const VisitorDrawer: React.FC<VisitorDrawerProps> = ({
  open,
  onClose,
  savedIds,
  landmarks,
  governorates,
  onToggleSave,
  onSelectLandmark,
  onNavigate,
  onOpenAddLandmark,
  onOpenOwnerReview,
  pendingRequestCount,
}) => {
  const { t, lang, isRtl } = useLanguage();

  const savedLandmarks = useMemo(
    () => landmarks.filter((l) => savedIds.includes(l.id)),
    [landmarks, savedIds]
  );

  const translationItems = useMemo(
    () =>
      savedLandmarks.map((lm) => ({
        key: `lm:${lm.id}:name`,
        text: lang === 'ar' && lm.nameAr ? lm.nameAr : lm.name,
      })),
    [savedLandmarks, lang]
  );

  const { get: tr } = useTranslatedTexts(lang, translationItems);

  if (!open) return null;

  const govLabel = (id: string) =>
    getGovernorateName(
      lang,
      id,
      governorates.find((g) => g.id === id)?.name || id
    );
  const arabicStyle = lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0a0a0a]/45"
      role="dialog"
      aria-modal="true"
      aria-label={t.visitorGuideTitle}
      onClick={onClose}
    >
      <div
        className={`egyxos-wall-light flex h-full w-full max-w-md flex-col ${
          isRtl ? 'border-r-[3px]' : 'border-l-[3px]'
        } border-[#0a0a0a] shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#0a0a0a]/15 px-6 py-5">
          <div>
            <h2
              className="font-display font-extrabold text-2xl text-[#0a0a0a]"
              style={arabicStyle}
            >
              {t.visitorGuideTitle}
            </h2>
            <p className="text-sm text-[#5c5449]">{t.savedLocally}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="egyxos-focus flex h-10 w-10 items-center justify-center rounded-full border border-[#0a0a0a]/20 bg-[#f3ece0] hover:bg-[#ba965e] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Bookmark className="w-4 h-4 text-[#0a0a0a]" />
              <h3
                className="font-display font-bold text-lg text-[#0a0a0a]"
                style={arabicStyle}
              >
                {t.savedLandmarks} ({savedLandmarks.length})
              </h3>
            </div>

            {savedLandmarks.length === 0 ? (
              <div className="rounded-2xl border border-[#0a0a0a]/15 bg-[#f7f2e7]/80 p-5 text-sm text-[#5c5449] leading-relaxed">
                {t.emptySavedDesc}
              </div>
            ) : (
              <ul className="space-y-3">
                {savedLandmarks.map((lm) => {
                  const nameSrc = lang === 'ar' && lm.nameAr ? lm.nameAr : lm.name;
                  return (
                    <li
                      key={lm.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border-[2px] border-[#0a0a0a] egyxos-wall-gold p-3.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectLandmark(lm);
                          onClose();
                        }}
                        className="egyxos-focus text-start flex-1 cursor-pointer"
                      >
                        <p
                          className="font-display font-bold text-base text-[#0a0a0a] leading-snug"
                          style={arabicStyle}
                        >
                          {tr(`lm:${lm.id}:name`, nameSrc)}
                        </p>
                        <p className="flex items-center gap-1 text-xs font-medium text-[#4a4134] mt-0.5">
                          <MapPin className="w-3 h-3" />
                          {govLabel(lm.governorateId)}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSave(lm.id)}
                        aria-label={t.close}
                        className="egyxos-focus p-2 rounded-full hover:bg-[#0a0a0a]/10 text-[#0a0a0a] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-[#0a0a0a]/15 pt-6 space-y-3">
            <h3
              className="font-display font-bold text-lg text-[#0a0a0a]"
              style={arabicStyle}
            >
              {t.quickActions}
            </h3>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAddLandmark();
              }}
              className="egyxos-pill-gold egyxos-focus w-full flex items-center justify-center gap-2 rounded-full py-3 px-5 font-display font-bold text-base cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              {t.addNewLandmark}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('feedback');
              }}
              className="egyxos-pill-black egyxos-focus w-full flex items-center justify-center gap-2 rounded-full py-3 px-5 font-display font-bold text-base cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              {t.shareFeedbackBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOwnerReview();
              }}
              className="egyxos-focus w-full flex items-center justify-center gap-2 rounded-full border-[2px] border-[#0a0a0a]/30 bg-[#faf6ee] py-2.5 px-5 font-display font-bold text-sm text-[#0a0a0a] hover:border-[#0a0a0a] hover:bg-[#ba965e]/25 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{t.ownerReviewBtn}</span>
              {typeof pendingRequestCount === 'number' && pendingRequestCount > 0 && (
                <span className="rounded-full bg-[#0a0a0a] px-2 py-0.5 text-[11px] font-bold text-[#f3ece0]">
                  {pendingRequestCount}
                </span>
              )}
            </button>
          </div>

          <p className="text-xs text-[#5c5449] leading-relaxed pt-2">
            {t.drawerDisclaimer}
          </p>
        </div>
      </div>
    </div>
  );
};

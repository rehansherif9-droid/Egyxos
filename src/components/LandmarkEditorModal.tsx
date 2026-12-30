import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ShieldCheck, X } from 'lucide-react';
import type {
  AttractionCategory,
  EditRequestReceipt,
  EditRequestSubmissionPayload,
  Governorate,
  Landmark,
  LandmarkMotif,
  VisitorStatus,
} from '../types/egyxos';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getCategoryName,
  getGovernorateName,
  MOTIF_NAMES,
  VISITOR_STATUS_NAMES,
} from '../i18n/entities';

interface LandmarkEditorModalProps {
  open: boolean;
  initialLandmark: Landmark | null;
  defaultGovernorateId: string;
  governorates: Governorate[];
  categories?: AttractionCategory[];
  onClose: () => void;
  onSubmitRequest: (
    payload: EditRequestSubmissionPayload
  ) => Promise<EditRequestReceipt>;
  onOpenOwnerReview?: () => void;
}

const MOTIFS: LandmarkMotif[] = [
  'pyramid',
  'temple',
  'obelisk',
  'statue',
  'tomb',
  'mosque',
  'citadel',
  'museum',
  'tower',
  'mountain',
  'oasis',
  'coast',
];

export const LandmarkEditorModal: React.FC<LandmarkEditorModalProps> = ({
  open,
  initialLandmark,
  defaultGovernorateId,
  governorates,
  categories = [],
  onClose,
  onSubmitRequest,
  onOpenOwnerReview,
}) => {
  const { t, lang } = useLanguage();
  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [governorateId, setGovernorateId] = useState(defaultGovernorateId);
  const [categorySlug, setCategorySlug] = useState('');
  const [visitorStatus, setVisitorStatus] = useState<VisitorStatus>('unknown');
  const [officialWebsite, setOfficialWebsite] = useState('');
  const [era, setEra] = useState('');
  const [motif, setMotif] = useState<LandmarkMotif>('temple');
  const [shortDescription, setShortDescription] = useState('');
  const [shortDescriptionAr, setShortDescriptionAr] = useState('');
  const [historicalBackground, setHistoricalBackground] = useState('');
  const [significance, setSignificance] = useState('');
  const [openingHours, setOpeningHours] = useState('');
  const [egyptians, setEgyptians] = useState('');
  const [foreigners, setForeigners] = useState('');
  const [students, setStudents] = useState('');
  const [studentEligibility, setStudentEligibility] = useState('');
  const [address, setAddress] = useState('');
  const [dressCode, setDressCode] = useState('');
  const [photography, setPhotography] = useState('');

  // Submitter metadata for pending owner review
  const [submittedBy, setSubmittedBy] = useState('');
  const [submitterEmail, setSubmitterEmail] = useState('');
  const [changeNote, setChangeNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<EditRequestReceipt | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setReceipt(null);
    setSubmitting(false);
    setSubmittedBy('');
    setSubmitterEmail('');
    setChangeNote('');

    if (initialLandmark) {
      setName(initialLandmark.name);
      setNameAr(initialLandmark.nameAr ?? '');
      setGovernorateId(initialLandmark.governorateId);
      setCategorySlug(initialLandmark.categorySlug ?? '');
      setVisitorStatus(initialLandmark.visitorStatus ?? 'unknown');
      setOfficialWebsite(initialLandmark.officialWebsite ?? '');
      setEra(initialLandmark.era);
      setMotif(initialLandmark.motif);
      setShortDescription(initialLandmark.shortDescription);
      setShortDescriptionAr(initialLandmark.shortDescriptionAr ?? '');
      setHistoricalBackground(initialLandmark.historicalBackground);
      setSignificance(initialLandmark.significance);
      setOpeningHours(initialLandmark.openingHours);
      setEgyptians(initialLandmark.tickets.egyptians);
      setForeigners(initialLandmark.tickets.foreigners);
      setStudents(initialLandmark.tickets.students);
      setStudentEligibility(initialLandmark.tickets.studentEligibility);
      setAddress(initialLandmark.address);
      setDressCode(initialLandmark.guidelines.dressCode);
      setPhotography(initialLandmark.guidelines.photography);
    } else {
      setName('');
      setNameAr('');
      setGovernorateId(defaultGovernorateId || 'cairo');
      setCategorySlug(categories[0]?.slug ?? 'archaeological');
      setVisitorStatus('unknown');
      setOfficialWebsite('');
      setEra('');
      setMotif('temple');
      setShortDescription('');
      setShortDescriptionAr('');
      setHistoricalBackground('');
      setSignificance('');
      setOpeningHours('');
      setEgyptians('');
      setForeigners('');
      setStudents('');
      setStudentEligibility('');
      setAddress('');
      setDressCode('');
      setPhotography('');
    }
  }, [open, initialLandmark, defaultGovernorateId, categories]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;

    setSubmitting(true);
    setErrorMsg('');

    const id =
      initialLandmark?.id ||
      `${governorateId}-${name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}-${Date.now()}`;

    const selectedCat = categories.find((c) => c.slug === categorySlug);

    const proposed: Landmark = {
      id,
      governorateId,
      name: name.trim(),
      ...(nameAr.trim() ? { nameAr: nameAr.trim() } : {}),
      ...(categorySlug ? { categorySlug } : {}),
      ...(selectedCat
        ? {
            categoryNameEn: selectedCat.nameEn,
            categoryNameAr: selectedCat.nameAr,
          }
        : {}),
      visitorStatus,
      ...(officialWebsite.trim()
        ? { officialWebsite: officialWebsite.trim() }
        : {}),
      era: era.trim() || 'Historical Site',
      motif,
      image: initialLandmark?.image,
      shortDescription:
        shortDescription.trim() || initialLandmark?.shortDescription || name.trim(),
      ...(shortDescriptionAr.trim()
        ? { shortDescriptionAr: shortDescriptionAr.trim() }
        : {}),
      historicalBackground:
        historicalBackground.trim() ||
        initialLandmark?.historicalBackground ||
        'Historical background submitted for owner review.',
      significance:
        significance.trim() ||
        initialLandmark?.significance ||
        'Cultural significance submitted for owner review.',
      openingHours: openingHours.trim() || 'Daytime access — confirm current schedule locally.',
      tickets: {
        egyptians: egyptians.trim() || 'Confirm fee at entrance desk',
        foreigners: foreigners.trim() || 'Confirm fee at entrance desk',
        students: students.trim() || 'Student ID required for discount',
        studentEligibility:
          studentEligibility.trim() ||
          'Valid physical student ID required where discounts apply.',
      },
      address: address.trim() || `${name.trim()}, ${governorateId} Governorate`,
      mapsQuery: initialLandmark?.mapsQuery || `${name.trim()} ${governorateId} Egypt`,
      guidelines: {
        dressCode:
          dressCode.trim() || 'Comfortable walking attire suited to the site.',
        photography:
          photography.trim() || 'Follow posted on-site photography rules.',
        religiousEtiquette:
          initialLandmark?.guidelines.religiousEtiquette ||
          'Respect heritage conservation barriers and local customs.',
        accessibility:
          initialLandmark?.guidelines.accessibility ||
          'Check on-site pathways and terrain conditions.',
        otherInstructions:
          initialLandmark?.guidelines.otherInstructions ||
          'Confirm live hours and access rules before visiting.',
      },
      isVerified: initialLandmark?.isVerified ?? false,
      verificationStatus: initialLandmark?.verificationStatus ?? 'needs_review',
      dataConfidence: initialLandmark?.dataConfidence ?? 'medium',
      isPublished: Boolean(initialLandmark?.isPublished),
      lastUpdatedNote: 'Pending owner verification.',
    };

    try {
      const createdReceipt = await onSubmitRequest({
        requestType: initialLandmark ? 'update' : 'create',
        landmark: proposed,
        submittedBy: submittedBy.trim() || 'Visitor',
        ...(submitterEmail.trim() ? { submitterEmail: submitterEmail.trim() } : {}),
        ...(changeNote.trim() ? { changeNote: changeNote.trim() } : {}),
      });
      setReceipt(createdReceipt);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not send your request right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'egyxos-focus w-full rounded-2xl border-[2px] border-[#0a0a0a]/25 bg-[#faf6ee] px-4 py-2.5 text-sm text-[#0a0a0a] focus:border-[#0a0a0a]';
  const arabicStyle = lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a0a]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialLandmark ? t.editorEditTitle : t.editorAddTitle}
      onClick={onClose}
    >
      <div
        className="egyxos-wall-light max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2.2rem] border-[3px] border-[#0a0a0a] p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#0a0a0a]/15">
          <div>
            <h2
              className="font-display font-extrabold text-2xl text-[#0a0a0a]"
              style={arabicStyle}
            >
              {initialLandmark ? t.editorEditTitle : t.editorAddTitle}
            </h2>
            <p className="text-xs text-[#5c5449] mt-0.5">{t.editorSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="egyxos-focus flex h-10 w-10 items-center justify-center rounded-full border border-[#0a0a0a]/25 bg-[#faf6ee] hover:bg-[#ba965e] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {receipt ? (
          <div className="mt-6 space-y-5 text-center py-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-[2.5px] border-[#0a0a0a] egyxos-wall-gold">
              <CheckCircle2 className="w-8 h-8 text-[#0a0a0a]" strokeWidth={2.2} />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h3
                className="font-display font-extrabold text-2xl text-[#0a0a0a]"
                style={arabicStyle}
              >
                {t.editRequestSentTitle}
              </h3>
              <p className="text-sm text-[#4a4134] leading-relaxed">
                {t.editRequestSentDesc}
              </p>
            </div>

            <div className="mx-auto max-w-md rounded-2xl border-[2px] border-[#0a0a0a]/20 bg-[#faf6ee] p-4 text-start space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#0a0a0a] truncate">
                  {receipt.landmarkName}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#0a0a0a]/25 bg-[#ba965e]/40 px-2.5 py-0.5 text-xs font-bold text-[#0a0a0a] shrink-0">
                  <Clock className="w-3 h-3" />
                  {t.statusPending}
                </span>
              </div>
              <p className="text-xs text-[#5c5449] font-mono break-all">
                {t.requestIdLabel}: {receipt.id}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {onOpenOwnerReview && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOwnerReview();
                  }}
                  className="egyxos-pill-gold egyxos-focus inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-display font-bold text-sm cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {t.ownerReviewBtn}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="egyxos-pill-black egyxos-focus rounded-full px-7 py-2.5 font-display font-bold text-sm cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border-[2px] border-[#0a0a0a]/20 bg-[#ba965e]/20 px-4 py-3 text-xs sm:text-sm text-[#2e261b] leading-relaxed">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-[#0a0a0a]" />
              <span>{t.editRequestNotice}</span>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-2xl border-[2px] border-[#7a1c1c]/40 bg-[#fae8e8] px-4 py-3 text-sm font-medium text-[#7a1c1c]"
              >
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorGovLabel}
                </label>
                <select
                  value={governorateId}
                  onChange={(e) => setGovernorateId(e.target.value)}
                  className={inputClass}
                >
                  {governorates.map((g) => (
                    <option key={g.id} value={g.id}>
                      {getGovernorateName(lang, g.id, g.name)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorNameArLabel}
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorCategoryLabel}
                </label>
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{t.editorUnspecified}</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {getCategoryName(lang, c.slug, c.nameEn, c.nameAr)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorStatusLabel}
                </label>
                <select
                  value={visitorStatus}
                  onChange={(e) =>
                    setVisitorStatus(e.target.value as VisitorStatus)
                  }
                  className={inputClass}
                >
                  <option value="unknown">{VISITOR_STATUS_NAMES[lang].unknown}</option>
                  <option value="open">{VISITOR_STATUS_NAMES[lang].open}</option>
                  <option value="temporarily_closed">
                    {VISITOR_STATUS_NAMES[lang].temporarily_closed}
                  </option>
                  <option value="restricted">
                    {VISITOR_STATUS_NAMES[lang].restricted}
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorWebsiteLabel}
                </label>
                <input
                  type="url"
                  value={officialWebsite}
                  onChange={(e) => setOfficialWebsite(e.target.value)}
                  placeholder="https://egymonuments.gov.eg/..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorEraLabel}
                </label>
                <input
                  type="text"
                  value={era}
                  onChange={(e) => setEra(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorMotifLabel}
                </label>
                <select
                  value={motif}
                  onChange={(e) => setMotif(e.target.value as LandmarkMotif)}
                  className={inputClass}
                >
                  {MOTIFS.map((m) => (
                    <option key={m} value={m}>
                      {MOTIF_NAMES[lang][m]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                {t.editorShortDescEn}
              </label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                {t.editorShortDescAr}
              </label>
              <textarea
                rows={2}
                dir="auto"
                value={shortDescriptionAr}
                onChange={(e) => setShortDescriptionAr(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                {t.historicalBackground}
              </label>
              <textarea
                rows={3}
                value={historicalBackground}
                onChange={(e) => setHistoricalBackground(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                {t.significance}
              </label>
              <textarea
                rows={2}
                value={significance}
                onChange={(e) => setSignificance(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.openingHours}
                </label>
                <input
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorAddressLabel}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorTicketEgyptians}
                </label>
                <input
                  type="text"
                  value={egyptians}
                  onChange={(e) => setEgyptians(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorTicketForeigners}
                </label>
                <input
                  type="text"
                  value={foreigners}
                  onChange={(e) => setForeigners(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorTicketStudents}
                </label>
                <input
                  type="text"
                  value={students}
                  onChange={(e) => setStudents(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.editorEligibilityLabel}
                </label>
                <input
                  type="text"
                  value={studentEligibility}
                  onChange={(e) => setStudentEligibility(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.dressCode}
                </label>
                <input
                  type="text"
                  value={dressCode}
                  onChange={(e) => setDressCode(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.photographyRules}
                </label>
                <input
                  type="text"
                  value={photography}
                  onChange={(e) => setPhotography(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Submitter details for the owners */}
            <div className="pt-4 border-t border-[#0a0a0a]/15 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                    {t.yourNameOptional}
                  </label>
                  <input
                    type="text"
                    value={submittedBy}
                    onChange={(e) => setSubmittedBy(e.target.value)}
                    placeholder={t.visitorDefault}
                    maxLength={80}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                    {t.submitterEmailOptional}
                  </label>
                  <input
                    type="email"
                    value={submitterEmail}
                    onChange={(e) => setSubmitterEmail(e.target.value)}
                    maxLength={120}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                  {t.changeNoteLabel}
                </label>
                <textarea
                  rows={2}
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder={t.changeNotePlaceholder}
                  maxLength={1000}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#0a0a0a]/15">
              {onOpenOwnerReview ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOwnerReview();
                  }}
                  className="egyxos-focus inline-flex items-center gap-1.5 text-xs font-bold text-[#4a4134] underline decoration-[#0a0a0a]/30 underline-offset-2 hover:text-[#0a0a0a] cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.ownerReviewBtn}
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="egyxos-pill-gold egyxos-focus rounded-full px-6 py-2.5 font-display font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="egyxos-pill-black egyxos-focus rounded-full px-7 py-2.5 font-display font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? t.sendingRequest
                    : initialLandmark
                      ? t.sendEditRequest
                      : t.sendNewSiteRequest}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

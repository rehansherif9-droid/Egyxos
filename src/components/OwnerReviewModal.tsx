import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type {
  EditRequest,
  EditRequestStatus,
  Governorate,
  Landmark,
  OwnerAuthStatus,
} from '../types/egyxos';
import { useLanguage } from '../i18n/LanguageContext';
import { getGovernorateName } from '../i18n/entities';

interface OwnerReviewModalProps {
  open: boolean;
  onClose: () => void;
  governorates: Governorate[];
  ownerToken: string | null;
  onTokenChange: (token: string | null, pendingCount?: number) => void;
  onLandmarkVerified: (landmark: Landmark) => void;
}

interface DiffField {
  label: string;
  before: string;
  after: string;
}

function computeChangedFields(
  req: EditRequest,
  labels: Record<string, string>
): DiffField[] {
  const prev = req.previous;
  const next = req.proposed;
  const pairs: { label: string; before: string; after: string }[] = [
    { label: labels.name, before: prev?.name ?? '', after: next.name ?? '' },
    { label: labels.nameAr, before: prev?.nameAr ?? '', after: next.nameAr ?? '' },
    {
      label: labels.gov,
      before: prev?.governorateId ?? '',
      after: next.governorateId ?? '',
    },
    {
      label: labels.category,
      before: prev?.categorySlug ?? '',
      after: next.categorySlug ?? '',
    },
    {
      label: labels.status,
      before: prev?.visitorStatus ?? '',
      after: next.visitorStatus ?? '',
    },
    {
      label: labels.website,
      before: prev?.officialWebsite ?? '',
      after: next.officialWebsite ?? '',
    },
    { label: labels.era, before: prev?.era ?? '', after: next.era ?? '' },
    { label: labels.motif, before: prev?.motif ?? '', after: next.motif ?? '' },
    {
      label: labels.shortDesc,
      before: prev?.shortDescription ?? '',
      after: next.shortDescription ?? '',
    },
    {
      label: labels.shortDescAr,
      before: prev?.shortDescriptionAr ?? '',
      after: next.shortDescriptionAr ?? '',
    },
    {
      label: labels.history,
      before: prev?.historicalBackground ?? '',
      after: next.historicalBackground ?? '',
    },
    {
      label: labels.significance,
      before: prev?.significance ?? '',
      after: next.significance ?? '',
    },
    {
      label: labels.hours,
      before: prev?.openingHours ?? '',
      after: next.openingHours ?? '',
    },
    { label: labels.address, before: prev?.address ?? '', after: next.address ?? '' },
    {
      label: labels.tkEg,
      before: prev?.tickets?.egyptians ?? '',
      after: next.tickets?.egyptians ?? '',
    },
    {
      label: labels.tkFr,
      before: prev?.tickets?.foreigners ?? '',
      after: next.tickets?.foreigners ?? '',
    },
    {
      label: labels.tkSt,
      before: prev?.tickets?.students ?? '',
      after: next.tickets?.students ?? '',
    },
    {
      label: labels.tkEl,
      before: prev?.tickets?.studentEligibility ?? '',
      after: next.tickets?.studentEligibility ?? '',
    },
    {
      label: labels.dress,
      before: prev?.guidelines?.dressCode ?? '',
      after: next.guidelines?.dressCode ?? '',
    },
    {
      label: labels.photo,
      before: prev?.guidelines?.photography ?? '',
      after: next.guidelines?.photography ?? '',
    },
  ];

  if (!prev) {
    return pairs.filter((p) => p.after.trim().length > 0);
  }
  return pairs.filter((p) => p.before.trim() !== p.after.trim());
}

export const OwnerReviewModal: React.FC<OwnerReviewModalProps> = ({
  open,
  onClose,
  governorates,
  ownerToken,
  onTokenChange,
  onLandmarkVerified,
}) => {
  const { t, lang } = useLanguage();
  const [authStatus, setAuthStatus] = useState<OwnerAuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [requests, setRequests] = useState<EditRequest[]>([]);
  const [activeTab, setActiveTab] = useState<EditRequestStatus>('pending');
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [reviewerNotes, setReviewerNotes] = useState<Record<string, string>>({});
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState('');

  const fetchStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/owner/status', {
        headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
      });
      if (!res.ok) return;
      const data = (await res.json()) as OwnerAuthStatus;
      setAuthStatus(data);
      if (ownerToken && !data.authenticated) {
        onTokenChange(null);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingStatus(false);
    }
  }, [ownerToken, onTokenChange]);

  const fetchRequests = useCallback(
    async (token: string) => {
      setLoadingRequests(true);
      try {
        const res = await fetch('/api/owner/edit-requests', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          onTokenChange(null);
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as {
          requests?: EditRequest[];
          pendingCount?: number;
        };
        if (Array.isArray(data.requests)) {
          setRequests(data.requests);
        }
        if (typeof data.pendingCount === 'number') {
          onTokenChange(token, data.pendingCount);
        }
      } catch {
        // ignore transient error
      } finally {
        setLoadingRequests(false);
      }
    },
    [onTokenChange]
  );

  useEffect(() => {
    if (!open) return;
    setAuthError('');
    setActionMessage('');
    setPassword('');
    setConfirmPassword('');
    void fetchStatus();
  }, [open, fetchStatus]);

  useEffect(() => {
    if (!open || !ownerToken) return;
    void fetchRequests(ownerToken);
  }, [open, ownerToken, fetchRequests]);

  if (!open) return null;

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 8) {
      setAuthError(t.ownerPasswordMinLen);
      return;
    }
    if (password !== confirmPassword) {
      setAuthError(t.ownerPasswordsMismatch);
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/owner/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as {
        token?: string;
        pendingCount?: number;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not complete setup.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      onTokenChange(data.token, data.pendingCount ?? 0);
      setAuthStatus({
        configured: true,
        envOverride: false,
        authenticated: true,
        ownerEmailConfigured: Boolean(authStatus?.ownerEmailConfigured),
      });
      void fetchRequests(data.token);
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!password) return;
    setAuthBusy(true);
    try {
      const res = await fetch('/api/owner/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as {
        token?: string;
        pendingCount?: number;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect password.');
        return;
      }
      setPassword('');
      onTokenChange(data.token, data.pendingCount ?? 0);
      setAuthStatus((prev) =>
        prev ? { ...prev, configured: true, authenticated: true } : prev
      );
      void fetchRequests(data.token);
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (ownerToken) {
      await fetch('/api/owner/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}` },
      }).catch(() => undefined);
    }
    onTokenChange(null, undefined);
    setRequests([]);
    setAuthStatus((prev) =>
      prev ? { ...prev, authenticated: false } : prev
    );
  };

  const handleDecision = async (
    reqId: string,
    decision: 'verify' | 'reject'
  ) => {
    if (!ownerToken || busyRequestId) return;
    setBusyRequestId(reqId);
    setActionMessage('');
    try {
      const res = await fetch(
        `/api/owner/edit-requests/${encodeURIComponent(reqId)}/${decision}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ownerToken}`,
          },
          body: JSON.stringify({
            reviewerNote: (reviewerNotes[reqId] || '').trim() || undefined,
          }),
        }
      );
      if (res.status === 401) {
        onTokenChange(null);
        return;
      }
      const data = (await res.json()) as {
        request?: EditRequest;
        landmark?: Landmark;
        pendingCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setActionMessage(data.error || 'Action failed.');
        return;
      }
      if (data.landmark && decision === 'verify') {
        onLandmarkVerified(data.landmark);
      }
      if (data.request) {
        setRequests((prev) =>
          prev.map((r) => (r.id === reqId ? data.request! : r))
        );
      }
      if (typeof data.pendingCount === 'number') {
        onTokenChange(ownerToken, data.pendingCount);
      }
      setActionMessage(
        decision === 'verify' ? t.ownerVerifiedToast : t.ownerRejectedToast
      );
    } catch {
      setActionMessage('Network error. Please try again.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleDelete = async (reqId: string) => {
    if (!ownerToken || busyRequestId) return;
    setBusyRequestId(reqId);
    try {
      const res = await fetch(
        `/api/owner/edit-requests/${encodeURIComponent(reqId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${ownerToken}` },
        }
      );
      if (res.status === 401) {
        onTokenChange(null);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as { pendingCount?: number };
      setRequests((prev) => prev.filter((r) => r.id !== reqId));
      if (typeof data.pendingCount === 'number') {
        onTokenChange(ownerToken, data.pendingCount);
      }
    } finally {
      setBusyRequestId(null);
    }
  };

  const filtered = requests.filter((r) => r.status === activeTab);
  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const verifiedCount = requests.filter((r) => r.status === 'verified').length;
  const rejectedCount = requests.filter((r) => r.status === 'rejected').length;

  const govLabel = (id: string) =>
    getGovernorateName(
      lang,
      id,
      governorates.find((g) => g.id === id)?.name || id
    );

  const inputClass =
    'egyxos-focus w-full rounded-2xl border-[2px] border-[#0a0a0a]/25 bg-[#faf6ee] px-4 py-2.5 text-sm text-[#0a0a0a] focus:border-[#0a0a0a]';
  const arabicStyle = lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a0a]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.ownerReviewTitle}
      onClick={onClose}
    >
      <div
        className="egyxos-wall-light max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[2.2rem] border-[3px] border-[#0a0a0a] p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#0a0a0a]/15">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-[2px] border-[#0a0a0a] egyxos-wall-gold shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#0a0a0a]" />
            </div>
            <div>
              <h2
                className="font-display font-extrabold text-2xl text-[#0a0a0a]"
                style={arabicStyle}
              >
                {t.ownerReviewTitle}
              </h2>
              <p className="text-xs text-[#5c5449] mt-0.5">
                {t.ownerReviewSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {ownerToken && (
              <>
                <button
                  type="button"
                  onClick={() => void fetchRequests(ownerToken)}
                  aria-label={t.retry}
                  className="egyxos-focus flex h-10 w-10 items-center justify-center rounded-full border border-[#0a0a0a]/25 bg-[#faf6ee] hover:bg-[#ba965e] cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${loadingRequests ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  aria-label={t.ownerSignOut}
                  className="egyxos-focus inline-flex items-center gap-1.5 rounded-full border border-[#0a0a0a]/25 bg-[#faf6ee] px-3 py-2 text-xs font-bold hover:bg-[#ba965e] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.ownerSignOut}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="egyxos-focus flex h-10 w-10 items-center justify-center rounded-full border border-[#0a0a0a]/25 bg-[#faf6ee] hover:bg-[#ba965e] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth states */}
        {loadingStatus && !authStatus && (
          <p className="py-10 text-center text-sm text-[#5c5449]">
            {t.guideThinking}
          </p>
        )}

        {!ownerToken && authStatus && !authStatus.configured && (
          <form onSubmit={handleSetup} className="mt-6 max-w-md mx-auto space-y-4">
            <div className="rounded-2xl border-[2px] border-[#0a0a0a]/20 bg-[#ba965e]/20 p-4 text-sm text-[#2e261b] leading-relaxed">
              <p className="font-bold text-[#0a0a0a] mb-1">
                {t.ownerSetupHeading}
              </p>
              <p className="text-xs">{t.ownerSetupDesc}</p>
            </div>

            {authError && (
              <p className="rounded-2xl border border-[#7a1c1c]/40 bg-[#fae8e8] px-4 py-2.5 text-sm text-[#7a1c1c]">
                {authError}
              </p>
            )}

            <div>
              <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                {t.ownerNewPasswordLabel}
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                {t.ownerConfirmPasswordLabel}
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="egyxos-pill-black egyxos-focus w-full rounded-full py-3 font-display font-bold text-sm cursor-pointer disabled:opacity-60"
            >
              {t.ownerCreatePasswordBtn}
            </button>
          </form>
        )}

        {!ownerToken && authStatus && authStatus.configured && (
          <form onSubmit={handleLogin} className="mt-6 max-w-md mx-auto space-y-4">
            <p className="text-sm text-[#4a4134] leading-relaxed">
              {t.ownerSignInDesc}
            </p>

            {authError && (
              <p className="rounded-2xl border border-[#7a1c1c]/40 bg-[#fae8e8] px-4 py-2.5 text-sm text-[#7a1c1c]">
                {authError}
              </p>
            )}

            <div>
              <label className="block text-xs font-bold text-[#0a0a0a] mb-1">
                {t.ownerPasswordLabel}
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="egyxos-pill-black egyxos-focus w-full rounded-full py-3 font-display font-bold text-sm cursor-pointer disabled:opacity-60"
            >
              {t.ownerSignInBtn}
            </button>
          </form>
        )}

        {/* Authenticated Owner Review Queue */}
        {ownerToken && (
          <div className="mt-5 space-y-5">
            {actionMessage && (
              <div className="rounded-2xl border-[2px] border-[#0a0a0a]/20 bg-[#ba965e]/25 px-4 py-2.5 text-sm font-semibold text-[#0a0a0a]">
                {actionMessage}
              </div>
            )}

            <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#0a0a0a]/10 p-1">
              {(
                [
                  { id: 'pending', label: `${t.statusPending} (${pendingCount})` },
                  { id: 'verified', label: `${t.statusVerified} (${verifiedCount})` },
                  { id: 'rejected', label: `${t.statusRejected} (${rejectedCount})` },
                ] as { id: EditRequestStatus; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`egyxos-focus rounded-full px-4 py-1.5 text-xs sm:text-sm font-display font-bold cursor-pointer transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#0a0a0a] text-[#f3ece0]'
                      : 'text-[#2e261b] hover:bg-[#0a0a0a]/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-3xl border-[2px] border-[#0a0a0a]/15 bg-[#faf6ee] p-8 text-center space-y-2">
                <p className="font-display font-bold text-lg text-[#0a0a0a]">
                  {t.noRequestsInTab}
                </p>
                <p className="text-xs text-[#5c5449]">{t.noRequestsInTabDesc}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filtered.map((req) => {
                  const fieldLabels = {
                    name: t.editorNameLabel.replace(/\s*\*$/, ''),
                    nameAr: t.editorNameArLabel,
                    gov: t.editorGovLabel,
                    category: t.editorCategoryLabel,
                    status: t.editorStatusLabel,
                    website: t.editorWebsiteLabel,
                    era: t.editorEraLabel,
                    motif: t.editorMotifLabel,
                    shortDesc: t.editorShortDescEn,
                    shortDescAr: t.editorShortDescAr,
                    history: t.historicalBackground,
                    significance: t.significance,
                    hours: t.openingHours,
                    address: t.editorAddressLabel,
                    tkEg: t.editorTicketEgyptians,
                    tkFr: t.editorTicketForeigners,
                    tkSt: t.editorTicketStudents,
                    tkEl: t.editorEligibilityLabel,
                    dress: t.dressCode,
                    photo: t.photographyRules,
                  };
                  const diffs = computeChangedFields(req, fieldLabels);
                  const isBusy = busyRequestId === req.id;
                  const createdDate = new Date(req.createdAt).toLocaleString(
                    lang === 'ar' ? 'ar-EG' : lang,
                    { dateStyle: 'medium', timeStyle: 'short' }
                  );

                  return (
                    <article
                      key={req.id}
                      className="rounded-3xl border-[2.5px] border-[#0a0a0a] bg-[#faf6ee] p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-[#0a0a0a] bg-[#ba965e]/45 px-2.5 py-0.5 text-[11px] font-bold text-[#0a0a0a]">
                              {req.requestType === 'create'
                                ? t.requestTypeNew
                                : t.requestTypeEdit}
                            </span>
                            <h3 className="font-display font-extrabold text-lg text-[#0a0a0a]">
                              {req.landmarkName}
                            </h3>
                          </div>
                          <p className="text-xs text-[#5c5449]">
                            {govLabel(req.governorateId)} · {req.submittedBy}
                            {req.submitterEmail ? ` (${req.submitterEmail})` : ''} ·{' '}
                            {createdDate}
                          </p>
                        </div>

                        {req.status === 'pending' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ba965e]/35 px-3 py-1 text-xs font-bold text-[#0a0a0a]">
                            <Clock className="w-3.5 h-3.5" />
                            {t.statusPending}
                          </span>
                        ) : req.status === 'verified' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#1d5c32]/15 px-3 py-1 text-xs font-bold text-[#1d5c32]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {t.statusVerified}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#7a1c1c]/15 px-3 py-1 text-xs font-bold text-[#7a1c1c]">
                            <XCircle className="w-3.5 h-3.5" />
                            {t.statusRejected}
                          </span>
                        )}
                      </div>

                      {req.changeNote && (
                        <div className="rounded-2xl border border-[#0a0a0a]/15 bg-[#f3ece0] px-4 py-2.5 text-xs text-[#2e261b]">
                          <span className="font-bold text-[#0a0a0a]">
                            {t.changeNoteLabel}:{' '}
                          </span>
                          {req.changeNote}
                        </div>
                      )}

                      {diffs.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-[#0a0a0a]">
                            {req.requestType === 'create'
                              ? t.proposedDetailsLabel
                              : t.changedFieldsLabel}
                          </p>
                          <div className="divide-y divide-[#0a0a0a]/10 rounded-2xl border border-[#0a0a0a]/15 bg-white/70 overflow-hidden">
                            {diffs.map((d) => (
                              <div
                                key={d.label}
                                className="px-3.5 py-2.5 text-xs space-y-1"
                              >
                                <p className="font-bold text-[#0a0a0a]">{d.label}</p>
                                {req.requestType === 'update' && d.before && (
                                  <p className="text-[#7a1c1c] line-through break-words">
                                    {d.before}
                                  </p>
                                )}
                                <p className="text-[#1d5c32] font-medium break-words">
                                  {d.after || '—'}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs italic text-[#5c5449]">
                          {t.noFieldDiffNote}
                        </p>
                      )}

                      {req.status === 'pending' ? (
                        <div className="pt-2 space-y-3 border-t border-[#0a0a0a]/15">
                          <input
                            type="text"
                            value={reviewerNotes[req.id] || ''}
                            onChange={(e) =>
                              setReviewerNotes((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            placeholder={t.reviewerNotePlaceholder}
                            maxLength={600}
                            className={inputClass}
                          />
                          <div className="flex flex-wrap items-center justify-end gap-2.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDecision(req.id, 'reject')}
                              className="egyxos-pill-gold egyxos-focus inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs sm:text-sm font-display font-bold cursor-pointer disabled:opacity-60"
                            >
                              <XCircle className="w-4 h-4" />
                              {t.ownerRejectBtn}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDecision(req.id, 'verify')}
                              className="egyxos-pill-black egyxos-focus inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs sm:text-sm font-display font-bold cursor-pointer disabled:opacity-60"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              {t.ownerVerifyBtn}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#0a0a0a]/15 text-xs text-[#5c5449]">
                          <span className="truncate">
                            {req.reviewerNote ? req.reviewerNote : req.reviewedAt ?? ''}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(req.id)}
                            aria-label={t.ownerDeleteBtn}
                            className="egyxos-focus inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-[#7a1c1c] hover:bg-[#7a1c1c]/10 cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {t.ownerDeleteBtn}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

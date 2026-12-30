import { useEffect, useMemo, useState } from 'react';
import type {
  ArabicPhrase,
  AttractionCategory,
  EditRequestReceipt,
  EditRequestSubmissionPayload,
  FeedbackEntry,
  Governorate,
  HieroglyphSign,
  Landmark,
  PageRoute,
} from './types/egyxos';
import { Navbar } from './components/Navbar';
import { PyramidHero } from './components/PyramidHero';
import { GovernoratesView } from './components/GovernoratesView';
import { GovernorateCarouselView } from './components/GovernorateCarouselView';
import { LandmarkDetailView } from './components/LandmarkDetailView';
import { ArabicCornerView } from './components/ArabicCornerView';
import { HieroglyphicsView } from './components/HieroglyphicsView';
import { FeedbackView } from './components/FeedbackView';
import { VisitorDrawer } from './components/VisitorDrawer';
import { LandmarkEditorModal } from './components/LandmarkEditorModal';
import { OwnerReviewModal } from './components/OwnerReviewModal';
import { EGYXOSChatbot } from './components/EGYXOSChatbot';

interface BootstrapPayload {
  governorates?: Governorate[];
  categories?: AttractionCategory[];
  landmarks?: Landmark[];
  arabicPhrases?: ArabicPhrase[];
  hieroglyphSigns?: HieroglyphSign[];
  feedbackEntries?: FeedbackEntry[];
  savedIds?: string[];
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [selectedGovId, setSelectedGovId] = useState<string>('cairo');
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(
    null
  );
  const [reviewSitePreset, setReviewSitePreset] = useState<string>('');

  const [governorates, setGovernorates] = useState<Governorate[]>([]);
  const [categories, setCategories] = useState<AttractionCategory[]>([]);
  const [landmarks, setLandmarks] = useState<Landmark[]>([]);
  const [arabicPhrases, setArabicPhrases] = useState<ArabicPhrase[]>([]);
  const [hieroglyphSigns, setHieroglyphSigns] = useState<HieroglyphSign[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [feedbackEntries, setFeedbackEntries] = useState<FeedbackEntry[]>([]);

  const [visitorDrawerOpen, setVisitorDrawerOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingLandmark, setEditingLandmark] = useState<Landmark | null>(null);
  const [editorDefaultGovId, setEditorDefaultGovId] = useState<string>('cairo');

  // Owner review session token kept strictly in React memory (never persisted in browser storage)
  const [ownerReviewOpen, setOwnerReviewOpen] = useState(false);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [ownerPendingCount, setOwnerPendingCount] = useState<number | undefined>(
    undefined
  );

  // Hydrate live data from the SQLite backend on startup
  useEffect(() => {
    let active = true;
    fetch('/api/bootstrap')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BootstrapPayload | null) => {
        if (!active || !data) return;
        if (Array.isArray(data.governorates) && data.governorates.length > 0) {
          setGovernorates(data.governorates);
        }
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
        if (Array.isArray(data.landmarks) && data.landmarks.length > 0) {
          setLandmarks(data.landmarks);
        }
        if (Array.isArray(data.arabicPhrases) && data.arabicPhrases.length > 0) {
          setArabicPhrases(data.arabicPhrases);
        }
        if (
          Array.isArray(data.hieroglyphSigns) &&
          data.hieroglyphSigns.length > 0
        ) {
          setHieroglyphSigns(data.hieroglyphSigns);
        }
        if (Array.isArray(data.feedbackEntries)) {
          setFeedbackEntries(data.feedbackEntries);
        }
        if (Array.isArray(data.savedIds)) {
          setSavedIds(data.savedIds);
        }
      })
      .catch(() => {
        // Keep initial bundled fallback data if API is temporarily unreachable
      });

    return () => {
      active = false;
    };
  }, []);

  const navigate = (next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGovernorate = (govId: string) => {
    setSelectedGovId(govId);
    navigate('governorate');
  };

  const handleSelectLandmark = (landmark: Landmark) => {
    setSelectedGovId(landmark.governorateId);
    setSelectedLandmarkId(landmark.id);
    navigate('landmark-detail');
  };

  const handleToggleSave = (id: string) => {
    // Optimistic update synced to SQLite
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    void fetch('/api/saved/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ landmarkId: id }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { savedIds?: string[] } | null) => {
        if (data && Array.isArray(data.savedIds)) {
          setSavedIds(data.savedIds);
        }
      })
      .catch(() => {
        // keep optimistic local state on transient network failure
      });
  };

  const handleOpenAddLandmark = (defaultGovId = 'cairo') => {
    setEditingLandmark(null);
    setEditorDefaultGovId(defaultGovId);
    setEditorOpen(true);
  };

  const handleOpenEditLandmark = (landmark: Landmark) => {
    setEditingLandmark(landmark);
    setEditorDefaultGovId(landmark.governorateId);
    setEditorOpen(true);
  };

  const handleSubmitEditRequest = async (
    payload: EditRequestSubmissionPayload
  ): Promise<EditRequestReceipt> => {
    const res = await fetch('/api/edit-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      request?: EditRequestReceipt;
      error?: string;
    };
    if (!res.ok || !data.request) {
      throw new Error(
        data.error || 'Could not submit edit request. Please try again.'
      );
    }
    if (ownerToken) {
      setOwnerPendingCount((prev) => (typeof prev === 'number' ? prev + 1 : 1));
    }
    return data.request;
  };

  const handleOwnerTokenChange = (
    token: string | null,
    pendingCount?: number
  ) => {
    setOwnerToken(token);
    setOwnerPendingCount(token ? pendingCount : undefined);
  };

  const handleLandmarkVerified = (saved: Landmark) => {
    setLandmarks((prev) => {
      const exists = prev.some((l) => l.id === saved.id);
      return exists
        ? prev.map((l) => (l.id === saved.id ? saved : l))
        : [...prev, saved];
    });
  };

  const handleAddFeedback = (entry: FeedbackEntry) => {
    setFeedbackEntries((prev) => [entry, ...prev]);

    void fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { entry?: FeedbackEntry } | null) => {
        if (!data?.entry) return;
        const saved = data.entry;
        setFeedbackEntries((prev) =>
          prev.map((item) => (item.id === entry.id ? saved : item))
        );
      })
      .catch(() => {
        // keep optimistic local entry on transient network failure
      });
  };

  const handleDeleteFeedback = (id: string) => {
    setFeedbackEntries((prev) => prev.filter((e) => e.id !== id));

    void fetch(`/api/feedback/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {
      // ignore transient error
    });
  };

  const handleLeaveReview = (siteName: string) => {
    setReviewSitePreset(siteName);
    navigate('feedback');
  };

  const currentGov = useMemo(
    () =>
      governorates.find((g) => g.id === selectedGovId) ||
      governorates[0] ||
      null,
    [governorates, selectedGovId]
  );

  const govLandmarks = useMemo(
    () =>
      currentGov
        ? landmarks.filter((l) => l.governorateId === currentGov.id)
        : [],
    [landmarks, currentGov]
  );

  const currentLandmark = useMemo(
    () => landmarks.find((l) => l.id === selectedLandmarkId) || null,
    [landmarks, selectedLandmarkId]
  );

  return (
    <div className="egyxos-wall-light min-h-screen w-full flex flex-col">
      <Navbar
        currentRoute={route}
        onNavigate={(r) => {
          if (r === 'feedback') setReviewSitePreset('');
          navigate(r);
        }}
        onOpenVisitorHub={() => setVisitorDrawerOpen(true)}
        savedCount={savedIds.length}
      />

      {route === 'home' && <PyramidHero onNavigate={navigate} />}

      {route === 'landmarks' && (
        <GovernoratesView
          governorates={governorates}
          landmarks={landmarks}
          onSelectGovernorate={handleSelectGovernorate}
          onSelectLandmark={handleSelectLandmark}
          onOpenAddLandmark={() => handleOpenAddLandmark('cairo')}
        />
      )}

      {route === 'governorate' && currentGov && (
        <GovernorateCarouselView
          governorate={currentGov}
          landmarks={govLandmarks}
          onBack={() => navigate('landmarks')}
          onSelectLandmark={handleSelectLandmark}
          onOpenAddLandmark={handleOpenAddLandmark}
        />
      )}

      {route === 'landmark-detail' && currentLandmark && (
        <LandmarkDetailView
          landmark={currentLandmark}
          governorate={governorates.find(
            (g) => g.id === currentLandmark.governorateId
          )}
          isSaved={savedIds.includes(currentLandmark.id)}
          onToggleSave={handleToggleSave}
          onBackToGovernorate={() => navigate('governorate')}
          onEditLandmark={handleOpenEditLandmark}
          onLeaveReview={handleLeaveReview}
        />
      )}

      {route === 'arabic' && <ArabicCornerView phrases={arabicPhrases} />}

      {route === 'hieroglyphics' && (
        <HieroglyphicsView signs={hieroglyphSigns} />
      )}

      {route === 'feedback' && (
        <FeedbackView
          landmarks={landmarks}
          preselectedSite={reviewSitePreset}
          entries={feedbackEntries}
          onAddEntry={handleAddFeedback}
          onDeleteEntry={handleDeleteFeedback}
        />
      )}

      <VisitorDrawer
        open={visitorDrawerOpen}
        onClose={() => setVisitorDrawerOpen(false)}
        savedIds={savedIds}
        landmarks={landmarks}
        governorates={governorates}
        onToggleSave={handleToggleSave}
        onSelectLandmark={handleSelectLandmark}
        onNavigate={navigate}
        onOpenAddLandmark={() => handleOpenAddLandmark(selectedGovId)}
        onOpenOwnerReview={() => setOwnerReviewOpen(true)}
        pendingRequestCount={ownerPendingCount}
      />

      <LandmarkEditorModal
        open={editorOpen}
        initialLandmark={editingLandmark}
        defaultGovernorateId={editorDefaultGovId}
        governorates={governorates}
        categories={categories}
        onClose={() => setEditorOpen(false)}
        onSubmitRequest={handleSubmitEditRequest}
        onOpenOwnerReview={() => setOwnerReviewOpen(true)}
      />

      <OwnerReviewModal
        open={ownerReviewOpen}
        onClose={() => setOwnerReviewOpen(false)}
        governorates={governorates}
        ownerToken={ownerToken}
        onTokenChange={handleOwnerTokenChange}
        onLandmarkVerified={handleLandmarkVerified}
      />

      <EGYXOSChatbot
        currentRoute={route}
        selectedGovernorateName={
          route === 'governorate' || route === 'landmark-detail'
            ? currentGov?.name
            : undefined
        }
        selectedLandmarkName={
          route === 'landmark-detail' ? currentLandmark?.name : undefined
        }
      />
    </div>
  );
}

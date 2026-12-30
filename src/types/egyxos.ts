export type PageRoute =
  | 'home'
  | 'landmarks'
  | 'governorate'
  | 'landmark-detail'
  | 'arabic'
  | 'hieroglyphics'
  | 'feedback';

export type LandmarkMotif =
  | 'tower'
  | 'mosque'
  | 'museum'
  | 'pyramid'
  | 'temple'
  | 'obelisk'
  | 'citadel'
  | 'mountain'
  | 'oasis'
  | 'coast'
  | 'tomb'
  | 'statue';

export type VisitorStatus =
  | 'open'
  | 'temporarily_closed'
  | 'restricted'
  | 'unknown';

export type VerificationStatus = 'verified' | 'needs_review' | 'disputed';

export type DataConfidence = 'high' | 'medium' | 'low';

export interface ImageCandidate {
  id: number;
  searchUrl: string;
  platform: string;
  note: string;
}

export type SourceType =
  | 'government'
  | 'museum'
  | 'heritage_project'
  | 'academic'
  | 'other';

export interface AttractionCategory {
  slug: string;
  nameEn: string;
  nameAr: string;
}

export interface InformationSource {
  id: number;
  name: string;
  url: string;
  type: SourceType;
  notes?: string;
  informationType?: string;
}

export interface HeritageFact {
  id: number;
  factAr: string;
  factEn?: string;
}

export interface VisitorNote {
  id: number;
  noteAr: string;
  noteEn?: string;
  noteType:
    | 'dress_code'
    | 'accessibility'
    | 'photography'
    | 'safety'
    | 'booking'
    | 'general';
  verifiedAt?: string;
}

export interface StructuredOpeningHour {
  id: number;
  dayOfWeek: number;
  opensAt?: string;
  closesAt?: string;
  isClosed: boolean;
  seasonalNote?: string;
  verifiedAt?: string;
}

export interface StructuredTicketPrice {
  id: number;
  visitorType:
    | 'egyptian_adult'
    | 'egyptian_student'
    | 'foreign_adult'
    | 'foreign_student'
    | 'child'
    | 'other';
  amount?: number;
  currency: string;
  validFrom?: string;
  validUntil?: string;
  priceNote?: string;
  verifiedAt?: string;
}

export interface TicketInfo {
  egyptians: string;
  foreigners: string;
  students: string;
  studentEligibility: string;
}

export interface VisitorGuidelines {
  dressCode: string;
  photography: string;
  religiousEtiquette: string;
  accessibility: string;
  otherInstructions: string;
}

export interface Landmark {
  id: string;
  governorateId: string;
  name: string;
  nameAr?: string;
  categorySlug?: string;
  categoryNameEn?: string;
  categoryNameAr?: string;
  visitorStatus?: VisitorStatus;
  verificationStatus?: VerificationStatus;
  dataConfidence?: DataConfidence;
  isPublished?: boolean;
  officialWebsite?: string;
  verifiedAt?: string;
  shortDescription: string;
  shortDescriptionAr?: string;
  historicalBackground: string;
  significance: string;
  era: string;
  image?: string;
  motif: LandmarkMotif;
  openingHours: string;
  tickets: TicketInfo;
  address: string;
  mapsQuery: string;
  guidelines: VisitorGuidelines;
  isVerified: boolean;
  lastUpdatedNote: string;
  sources?: InformationSource[];
  imageCandidates?: ImageCandidate[];
  heritageFacts?: HeritageFact[];
  visitorNotes?: VisitorNote[];
  structuredHours?: StructuredOpeningHour[];
  structuredPrices?: StructuredTicketPrice[];
}

export interface Governorate {
  id: string;
  name: string;
  arabicName: string;
  regionGroup: 'lower' | 'canal-upper';
  regionLabel: string;
  summary: string;
}

export type ArabicCategory =
  | 'Greetings'
  | 'Everyday'
  | 'Directions'
  | 'Prices'
  | 'Archaeological Sites';

export interface ArabicPhrase {
  id: string;
  category: ArabicCategory;
  arabic: string;
  transliteration: string;
  pronunciationGuide: string;
  english: string;
  contextNote: string;
}

export type HieroglyphRole = 'phonetic' | 'logogram' | 'determinative';

export interface HieroglyphSign {
  id: string;
  name: string;
  gardinerCode: string;
  role: HieroglyphRole;
  subtype: string;
  soundOrClass: string;
  meaningAndUse: string;
  funFact: string;
  svgKey:
    | 'ankh'
    | 'eye'
    | 'scarab'
    | 'owl'
    | 'reed'
    | 'water'
    | 'sun'
    | 'house'
    | 'vulture'
    | 'falcon'
    | 'viper'
    | 'basket'
    | 'feather'
    | 'legs'
    | 'seated'
    | 'boat'
    | 'papyrus'
    | 'foot';
}

export type FeedbackType = 'Review' | 'Suggestion' | 'Complaint' | 'Correction';

export interface FeedbackEntry {
  id: string;
  type: FeedbackType;
  siteName: string;
  authorName: string;
  rating: number;
  message: string;
  createdAt: string;
}

export type EditRequestType = 'update' | 'create';
export type EditRequestStatus = 'pending' | 'verified' | 'rejected';

export interface EditRequest {
  id: string;
  requestType: EditRequestType;
  landmarkId?: string;
  landmarkName: string;
  governorateId: string;
  submittedBy: string;
  submitterEmail?: string;
  changeNote?: string;
  proposed: Landmark;
  previous?: Landmark | null;
  status: EditRequestStatus;
  reviewerNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface EditRequestSubmissionPayload {
  requestType: EditRequestType;
  landmark: Landmark;
  submittedBy: string;
  submitterEmail?: string;
  changeNote?: string;
}

export interface EditRequestReceipt {
  id: string;
  requestType: EditRequestType;
  landmarkName: string;
  status: EditRequestStatus;
  createdAt: string;
}

export interface OwnerAuthStatus {
  configured: boolean;
  envOverride: boolean;
  authenticated: boolean;
  ownerEmailConfigured: boolean;
}


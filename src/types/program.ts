export type MediaType = 'image' | 'pdf' | 'video' | 'link';

export interface ProgramMetrics {
  initiativesCount: number | null;
  activitiesCount: number | null;
  beneficiariesCount: number | null;
  digitalParticipationsCount: number | null;
  evidencesCount: number | null;
}

export interface ClosingReportData {
  keyAchievements: string[];
  expectedImpact: string;
  achievedImpact: string;
  challenges: string[];
  recommendations: string[];
  developmentOpportunities: string[];
}

export interface ProgramConfig {
  isPublic: boolean;
  programTitle: string;
  programSlogan: string;
  schoolName: string;
  educationRegion: string;
  academicYear: string;
  coordinatorName: string;
  principalName: string;
  targetAudience: string;
  overview: string;
  vision: string;
  mission: string;
  generalObjectives: string[];
  metrics: ProgramMetrics;
  closingReport: ClosingReportData;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface ProgramTrack {
  id: string;
  isPublic: boolean;
  order: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  objectives: string[];
  topics: string[];
  implementationMechanism: string;
  activities: string[];
  platformUrl: string;
  platformStations: string[];
  participationMethod: string;
  participationResultsSummary: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface EvidenceItem {
  id: string;
  isPublic: boolean;
  title: string;
  description: string;
  trackId: string;
  mediaType: MediaType;
  executionDate: string;
  externalUrl: string;
  fileId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  chunkCount: number;
  thumbnailDataUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdBy?: string;
}

export interface SiteAsset {
  id: 'moe-logo' | 'school-logo';
  isPublic: boolean;
  label: string;
  dataUrl: string;
  mimeType: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface ImpactMeasurement {
  isPublic: boolean;
  beforeAwarenessPercent: number | null;
  afterAwarenessPercent: number | null;
  beforeAwarenessLevel: string;
  afterAwarenessLevel: string;
  improvementPercent: number | null;
  impactResultsSummary: string;
  actualImpact: string;
  acquiredSkills: string[];
  recommendations: string[];
  updatedAt?: unknown;
  updatedBy?: string;
}

export const IMPACT_TRACK_ID = 'impact-measurement';

/**
 * Schema validation bounds synchronized verbatim with firebase-blueprint.json & firestore.rules
 */
export const SCHEMA_LIMITS = {
  programTitle: 160,
  programSlogan: 120,
  schoolName: 120,
  educationRegion: 120,
  academicYear: 40,
  coordinatorName: 100,
  principalName: 100,
  targetAudience: 200,
  overview: 2000,
  vision: 1000,
  mission: 1000,
  trackTitle: 140,
  trackSubtitle: 180,
  trackDescription: 2000,
  implementationMechanism: 2000,
  platformUrl: 300,
  participationMethod: 1500,
  participationResultsSummary: 1500,
  evidenceTitle: 180,
  evidenceDescription: 1500,
  executionDate: 32,
  externalUrl: 500,
  fileName: 200,
  thumbnailMaxChars: 65000,
  chunkMaxChars: 350000,
  maxChunks: 18,
  maxFileBytes: 4 * 1024 * 1024,
  logoMaxChars: 240000,
  listMaxItems: 15,
  activitiesMaxItems: 20,
  stationsMaxItems: 12,
  listItemMaxChars: 500,
  awarenessLevel: 1000,
  impactText: 2000,
} as const;

export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

import type { SupportedLocale } from '@curicuflow/i18n';

/**
 * Base MCP request with common fields
 */
export interface MCPRequest {
  /** Request ID for tracking */
  requestId: string;
  /** User locale */
  locale: SupportedLocale;
  /** User ID */
  userId?: string;
}

/**
 * Base MCP response with common fields
 */
export interface MCPResponse<T> {
  /** Request ID for tracking */
  requestId: string;
  /** Success flag */
  success: boolean;
  /** Response data */
  data?: T;
  /** Error information */
  error?: MCPError;
  /** Processing metadata */
  metadata: MCPMetadata;
}

/**
 * MCP error structure
 */
export interface MCPError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

/**
 * MCP metadata
 */
export interface MCPMetadata {
  processingTimeMs: number;
  locale: SupportedLocale;
  modelUsed?: string;
  tokensUsed?: number;
}

// ============================================
// PROFILE MCP TYPES
// ============================================

/**
 * Profile MCP input
 */
export interface ProfileMCPInput extends MCPRequest {
  rawData: {
    cvText?: string;
    linkedInData?: Record<string, unknown>;
    manualEntries?: ManualEntry[];
  };
}

/**
 * Manual profile entry
 */
export interface ManualEntry {
  type: 'experience' | 'skill' | 'education' | 'certification';
  content: string;
}

/**
 * Normalized skill
 */
export interface NormalizedSkill {
  name: string;
  category: 'technical' | 'soft' | 'domain' | 'tool' | 'language';
  level?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  yearsOfExperience?: number;
  sourceText: string;
  confidence: number;
}

/**
 * Normalized experience
 */
export interface NormalizedExperience {
  title: string;
  company: string;
  startDate?: string;
  endDate?: string;
  isCurrent: boolean;
  description: string;
  achievements: string[];
  skillsUsed: string[];
  sourceText: string;
  confidence: number;
}

/**
 * Normalized education
 */
export interface NormalizedEducation {
  degree: string;
  field: string;
  institution: string;
  graduationDate?: string;
  sourceText: string;
  confidence: number;
}

/**
 * Profile MCP output
 */
export interface ProfileMCPOutput {
  competenceGraph: {
    skills: NormalizedSkill[];
    experiences: NormalizedExperience[];
    education: NormalizedEducation[];
  };
  confidenceScores: {
    overall: number;
    perSection: Record<string, number>;
  };
  extractionMetadata: {
    sourceChunks: string[];
    processingTime: number;
  };
  warnings: string[];
  missingInformation: string[];
}

// ============================================
// JOBS MCP TYPES
// ============================================

/**
 * Jobs MCP input
 */
export interface JobsMCPInput extends MCPRequest {
  jobOffers: JobOfferInput[];
  profileReference: string;
}

/**
 * Job offer input
 */
export interface JobOfferInput {
  id: string;
  title: string;
  company?: string;
  description: string;
  requirements?: string[];
  niceToHave?: string[];
}

/**
 * Job match result
 */
export interface JobMatch {
  jobId: string;
  relevanceScore: number;
  explanation: {
    matchingSkills: SkillMatch[];
    missingSkills: SkillGap[];
    experienceAlignment: number;
    overallAssessment: string;
  };
}

/**
 * Skill match
 */
export interface SkillMatch {
  skill: string;
  matchLevel: 'exact' | 'partial' | 'related';
  profileEvidence: string;
}

/**
 * Skill gap
 */
export interface SkillGap {
  skill: string;
  importance: 'critical' | 'important' | 'nice-to-have';
  suggestion?: string;
}

/**
 * Jobs MCP output
 */
export interface JobsMCPOutput {
  matches: JobMatch[];
  summary: {
    totalJobsAnalyzed: number;
    averageMatchScore: number;
    topMatches: string[];
  };
}

// ============================================
// APPLICATIONS MCP TYPES
// ============================================

/**
 * Applications MCP input
 */
export interface ApplicationsMCPInput extends MCPRequest {
  jobOffer: JobOfferInput;
  profileId: string;
  targetLocale: SupportedLocale;
  documentTypes: ('cv' | 'coverLetter')[];
  customInstructions?: string;
}

/**
 * Generated document
 */
export interface GeneratedDocument {
  content: string;
  format: 'text' | 'markdown' | 'html';
  wordCount: number;
}

/**
 * CV generation result
 */
export interface GeneratedCV extends GeneratedDocument {
  adaptations: CVAdaptation[];
}

/**
 * CV adaptation
 */
export interface CVAdaptation {
  section: string;
  change: string;
  reason: string;
  sourceInOriginal: string;
}

/**
 * Cover letter generation result
 */
export interface GeneratedCoverLetter extends GeneratedDocument {
  structure: CoverLetterSection[];
}

/**
 * Cover letter section
 */
export interface CoverLetterSection {
  name: string;
  summary: string;
  sourcesUsed: string[];
}

/**
 * Traceability record
 */
export interface TraceabilityRecord {
  chunkId: string;
  content: string;
  usedFor: string;
  confidence: number;
}

/**
 * Applications MCP output
 */
export interface ApplicationsMCPOutput {
  documents: {
    cv?: GeneratedCV;
    coverLetter?: GeneratedCoverLetter;
  };
  traceability: {
    sourcesUsed: TraceabilityRecord[];
    rulesApplied: string[];
  };
  warnings: string[];
}

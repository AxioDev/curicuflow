import type { SupportedLocale } from '@curicuflow/i18n';

/**
 * Session context for short-term memory
 */
export interface SessionContext {
  /** Current conversation state */
  conversationState: ConversationState;
  /** Current task being worked on */
  currentTask?: TaskContext;
  /** Recent actions for context */
  recentActions: ActionRecord[];
  /** Temporary data storage */
  tempData: Record<string, unknown>;
}

/**
 * Conversation state
 */
export interface ConversationState {
  /** Current step in the flow */
  step: string;
  /** Data collected so far */
  collectedData: Record<string, unknown>;
  /** Pending clarifications */
  pendingClarifications: string[];
}

/**
 * Task context
 */
export interface TaskContext {
  type: 'profile-analysis' | 'job-matching' | 'application-generation';
  startedAt: Date;
  status: 'in-progress' | 'completed' | 'failed';
  data: Record<string, unknown>;
}

/**
 * Action record
 */
export interface ActionRecord {
  action: string;
  timestamp: Date;
  result?: unknown;
}

/**
 * Profile memory for long-term storage
 */
export interface ProfileMemory {
  /** User ID */
  userId: string;
  /** Cached profile analysis */
  cachedAnalysis?: CachedProfileAnalysis;
  /** Application history summary */
  applicationHistory: ApplicationHistorySummary;
  /** Learned preferences */
  preferences: UserPreferences;
}

/**
 * Cached profile analysis
 */
export interface CachedProfileAnalysis {
  profileId: string;
  analyzedAt: Date;
  skills: SkillSummary[];
  experienceSummary: string;
  strongPoints: string[];
  areasForImprovement: string[];
}

/**
 * Skill summary
 */
export interface SkillSummary {
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  yearsOfExperience?: number;
  lastUsed?: Date;
}

/**
 * Application history summary
 */
export interface ApplicationHistorySummary {
  totalApplications: number;
  successfulApplications: number;
  averageMatchScore: number;
  topPerformingSkills: string[];
  commonFeedback: string[];
}

/**
 * User preferences
 */
export interface UserPreferences {
  preferredLocale: SupportedLocale;
  preferredJobTypes: string[];
  preferredLocations: string[];
  salaryExpectations?: {
    min: number;
    max: number;
    currency: string;
  };
  coverLetterStyle?: 'formal' | 'casual' | 'creative';
}

/**
 * Application record
 */
export interface ApplicationRecord {
  applicationId: string;
  jobId: string;
  profileId: string;
  generatedAt: Date;
  matchScore: number;
  status: string;
}

/**
 * Outcome record
 */
export interface OutcomeRecord {
  applicationId: string;
  outcome: 'accepted' | 'rejected' | 'interview' | 'no-response';
  feedbackText?: string;
  interviewStages?: number;
  recordedAt: Date;
}

/**
 * Memory manager interface
 */
export interface MemoryManager {
  // Short-term memory
  getSessionContext(sessionId: string): Promise<SessionContext | null>;
  createSession(userId: string, locale: SupportedLocale): Promise<string>;
  updateSessionContext(sessionId: string, update: Partial<SessionContext>): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;

  // Long-term memory
  getProfileMemory(userId: string): Promise<ProfileMemory | null>;
  updateProfileMemory(userId: string, update: Partial<ProfileMemory>): Promise<void>;
  recordApplication(userId: string, application: ApplicationRecord): Promise<void>;
  recordOutcome(userId: string, outcome: OutcomeRecord): Promise<void>;
}

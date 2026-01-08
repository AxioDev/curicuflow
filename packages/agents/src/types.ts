import type { SupportedLocale } from '@curicuflow/i18n';
import type { MemoryManager } from '@curicuflow/memory';

/**
 * Agent context passed to all agent operations
 */
export interface AgentContext {
  /** User's preferred locale */
  locale: SupportedLocale;
  /** User ID */
  userId: string;
  /** Session ID for short-term memory */
  sessionId: string;
  /** Memory manager instance */
  memory: MemoryManager;
  /** Request ID for tracing */
  requestId: string;
}

/**
 * Wrapper for agent input
 */
export interface AgentInput<T> {
  data: T;
  context: AgentContext;
}

/**
 * Structured reasoning for audit trail
 */
export interface StructuredReasoning {
  /** Steps taken during processing */
  steps: ReasoningStep[];
  /** Data sources used */
  sourcesUsed: string[];
  /** Confidence in the result */
  confidence: number;
}

/**
 * Single reasoning step
 */
export interface ReasoningStep {
  name: string;
  description: string;
  input: string;
  output: string;
  durationMs: number;
}

/**
 * Agent action for orchestration
 */
export interface AgentAction {
  type: 'continue' | 'complete' | 'error' | 'clarify';
  nextAgent?: string;
  data?: Record<string, unknown>;
  message?: string;
}

/**
 * Wrapper for agent output
 */
export interface AgentOutput<T> {
  result: T;
  reasoning: StructuredReasoning;
  nextAction?: AgentAction;
}

/**
 * Agent types
 */
export type AgentType =
  | 'profile-analysis'
  | 'job-matching'
  | 'application-generation'
  | 'outcome-feedback';

/**
 * Profile analysis input
 */
export interface ProfileAnalysisInput {
  cvText?: string;
  linkedInData?: Record<string, unknown>;
  manualEntries?: Array<{ type: string; content: string }>;
}

/**
 * Profile analysis result
 */
export interface ProfileAnalysisResult {
  profileId: string;
  skills: Array<{
    name: string;
    category: string;
    confidence: number;
  }>;
  experienceSummary: string;
  strongPoints: string[];
  areasForImprovement: string[];
}

/**
 * Job matching input
 */
export interface JobMatchingInput {
  profileId: string;
  jobIds: string[];
}

/**
 * Job matching result
 */
export interface JobMatchingResult {
  matches: Array<{
    jobId: string;
    score: number;
    explanation: string;
  }>;
  recommendedJobs: string[];
}

/**
 * Application generation input
 */
export interface ApplicationGenerationInput {
  profileId: string;
  jobId: string;
  documentTypes: ('cv' | 'coverLetter')[];
  customInstructions?: string;
}

/**
 * Application generation result
 */
export interface ApplicationGenerationResult {
  applicationId: string;
  documents: {
    cv?: string;
    coverLetter?: string;
  };
  traceability: {
    sourcesUsed: string[];
    rulesApplied: string[];
  };
}

/**
 * Outcome feedback input
 */
export interface OutcomeFeedbackInput {
  applicationId: string;
  outcome: 'accepted' | 'rejected' | 'interview' | 'no-response';
  feedbackText?: string;
  interviewStages?: number;
}

/**
 * Outcome feedback result
 */
export interface OutcomeFeedbackResult {
  recorded: boolean;
  insights: string[];
  suggestions: string[];
}

/**
 * Complete application flow result
 */
export interface ApplicationFlowResult {
  profileAnalysis: ProfileAnalysisResult;
  jobMatch: JobMatchingResult['matches'][0];
  application: ApplicationGenerationResult;
}

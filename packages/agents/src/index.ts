/**
 * @curicuflow/agents
 *
 * Agent orchestration for CuricuFlow
 *
 * Key principles:
 * - Agents default to French
 * - Agents exchange structured data only
 * - Free-text generation only at final output
 * - Full traceability and audit trail
 *
 * @example
 * ```typescript
 * import { AgentOrchestrator } from '@curicuflow/agents';
 * import { createProviderFromEnv } from '@curicuflow/llm-providers';
 *
 * const provider = createProviderFromEnv();
 * const orchestrator = new AgentOrchestrator(provider);
 *
 * // Complete application flow
 * const result = await orchestrator.processApplicationRequest(
 *   'user-123',
 *   'job-456',
 *   cvText,
 *   'fr-FR'
 * );
 *
 * console.log(result.application.documents.coverLetter);
 *
 * // Or step by step
 * const profile = await orchestrator.analyzeProfile(userId, { cvText }, 'fr-FR');
 * const matches = await orchestrator.matchJobs(userId, profile.profileId, jobIds, 'fr-FR');
 * const app = await orchestrator.generateApplication(userId, {
 *   profileId: profile.profileId,
 *   jobId: matches.recommendedJobs[0],
 *   documentTypes: ['cv', 'coverLetter'],
 * }, 'fr-FR');
 * ```
 */

// Types
export type {
  AgentContext,
  AgentInput,
  AgentOutput,
  StructuredReasoning,
  ReasoningStep,
  AgentAction,
  AgentType,
  ProfileAnalysisInput,
  ProfileAnalysisResult,
  JobMatchingInput,
  JobMatchingResult,
  ApplicationGenerationInput,
  ApplicationGenerationResult,
  OutcomeFeedbackInput,
  OutcomeFeedbackResult,
  ApplicationFlowResult,
} from './types.js';

// Agents
export { ProfileAnalysisAgent } from './profile-analysis.js';
export { JobMatchingAgent } from './job-matching.js';
export { ApplicationGenerationAgent } from './application-generation.js';

// Orchestrator
export { AgentOrchestrator } from './orchestrator.js';

/**
 * @curicuflow/memory
 *
 * Short-term and long-term memory management for CuricuFlow
 *
 * Short-term memory:
 * - Session-based context
 * - Conversation state
 * - Recent actions
 *
 * Long-term memory:
 * - User preferences
 * - Application history
 * - Profile analysis cache
 *
 * @example
 * ```typescript
 * import { ShortTermMemory, LongTermMemory } from '@curicuflow/memory';
 *
 * // Short-term: session management
 * const shortTerm = new ShortTermMemory();
 * const sessionId = await shortTerm.createSession(userId, 'fr-FR');
 *
 * await shortTerm.updateConversationState(sessionId, 'collecting-profile', {
 *   cvUploaded: true,
 * });
 *
 * // Long-term: profile memory
 * const longTerm = new LongTermMemory();
 * const memory = await longTerm.getProfileMemory(userId);
 * ```
 */

// Types
export type {
  SessionContext,
  ConversationState,
  TaskContext,
  ActionRecord,
  ProfileMemory,
  CachedProfileAnalysis,
  SkillSummary,
  ApplicationHistorySummary,
  UserPreferences,
  ApplicationRecord,
  OutcomeRecord,
  MemoryManager,
} from './types.js';

// Short-term memory
export { ShortTermMemory } from './short-term.js';

// Long-term memory
export { LongTermMemory } from './long-term.js';

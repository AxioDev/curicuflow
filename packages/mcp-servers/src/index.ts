/**
 * @curicuflow/mcp-servers
 *
 * MCP servers for CuricuFlow AI capabilities
 *
 * All servers are:
 * - Stateless
 * - Provider-agnostic (work with any LLM provider)
 * - Language-aware (French-first)
 * - Traceable (all outputs can be traced to sources)
 *
 * @example
 * ```typescript
 * import { ProfileMCPServer, JobsMCPServer, ApplicationsMCPServer } from '@curicuflow/mcp-servers';
 * import { createProviderFromEnv } from '@curicuflow/llm-providers';
 *
 * const provider = createProviderFromEnv();
 *
 * // Profile analysis
 * const profileServer = new ProfileMCPServer(provider);
 * const profileResult = await profileServer.process({
 *   requestId: 'req-123',
 *   locale: 'fr-FR',
 *   rawData: { cvText: '...' },
 * });
 *
 * // Job matching
 * const jobsServer = new JobsMCPServer(provider);
 * const matchResult = await jobsServer.process({
 *   requestId: 'req-124',
 *   locale: 'fr-FR',
 *   jobOffers: [...],
 *   profileReference: 'profile-123',
 * });
 *
 * // Application generation
 * const appsServer = new ApplicationsMCPServer(provider);
 * const appResult = await appsServer.process({
 *   requestId: 'req-125',
 *   locale: 'fr-FR',
 *   targetLocale: 'fr-FR',
 *   jobOffer: { ... },
 *   profileId: 'profile-123',
 *   documentTypes: ['cv', 'coverLetter'],
 * });
 * ```
 */

// Types
export type {
  MCPRequest,
  MCPResponse,
  MCPError,
  MCPMetadata,
  ProfileMCPInput,
  ProfileMCPOutput,
  NormalizedSkill,
  NormalizedExperience,
  NormalizedEducation,
  JobsMCPInput,
  JobsMCPOutput,
  JobOfferInput,
  JobMatch,
  SkillMatch,
  SkillGap,
  ApplicationsMCPInput,
  ApplicationsMCPOutput,
  GeneratedCV,
  GeneratedCoverLetter,
  TraceabilityRecord,
} from './types.js';

// MCP Servers
export { ProfileMCPServer } from './profile/index.js';
export { JobsMCPServer } from './jobs/index.js';
export { ApplicationsMCPServer } from './applications/index.js';

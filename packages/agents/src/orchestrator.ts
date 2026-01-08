import type { LLMProvider } from '@curicuflow/llm-providers';
import type { SupportedLocale } from '@curicuflow/i18n';
import { DEFAULT_LOCALE } from '@curicuflow/i18n';
import { ShortTermMemory, LongTermMemory } from '@curicuflow/memory';
import { v4 as uuidv4 } from 'uuid';
import { ProfileAnalysisAgent } from './profile-analysis.js';
import { JobMatchingAgent } from './job-matching.js';
import { ApplicationGenerationAgent } from './application-generation.js';
import type {
  AgentContext,
  ProfileAnalysisInput,
  ProfileAnalysisResult,
  JobMatchingInput,
  JobMatchingResult,
  ApplicationGenerationInput,
  ApplicationGenerationResult,
  ApplicationFlowResult,
} from './types.js';

/**
 * Agent Orchestrator
 *
 * Coordinates agent execution and manages the application flow.
 * Agents default to French and exchange structured data only.
 */
export class AgentOrchestrator {
  private profileAgent: ProfileAnalysisAgent;
  private jobMatchingAgent: JobMatchingAgent;
  private applicationAgent: ApplicationGenerationAgent;
  private shortTermMemory: ShortTermMemory;
  private longTermMemory: LongTermMemory;

  constructor(private llmProvider: LLMProvider) {
    this.profileAgent = new ProfileAnalysisAgent(llmProvider);
    this.jobMatchingAgent = new JobMatchingAgent(llmProvider);
    this.applicationAgent = new ApplicationGenerationAgent(llmProvider);
    this.shortTermMemory = new ShortTermMemory();
    this.longTermMemory = new LongTermMemory();
  }

  /**
   * Create agent context for a user
   */
  async createContext(
    userId: string,
    locale: SupportedLocale = DEFAULT_LOCALE
  ): Promise<AgentContext> {
    const sessionId = await this.shortTermMemory.createSession(userId, locale);

    return {
      locale,
      userId,
      sessionId,
      memory: {
        getSessionContext: (sid: string) => this.shortTermMemory.getSessionContext(sid),
        createSession: (uid: string, loc: SupportedLocale) =>
          this.shortTermMemory.createSession(uid, loc),
        updateSessionContext: (sid: string, update: any) =>
          this.shortTermMemory.updateSessionContext(sid, update),
        deleteSession: (sid: string) => this.shortTermMemory.deleteSession(sid),
        getProfileMemory: (uid: string) => this.longTermMemory.getProfileMemory(uid),
        updateProfileMemory: (uid: string, update: any) =>
          this.longTermMemory.updateProfileMemory(uid, update),
        recordApplication: (uid: string, app: any) =>
          this.longTermMemory.recordApplication(uid, app),
        recordOutcome: (uid: string, outcome: any) =>
          this.longTermMemory.recordOutcome(uid, outcome),
      },
      requestId: uuidv4(),
    };
  }

  /**
   * Analyze user profile
   */
  async analyzeProfile(
    userId: string,
    input: ProfileAnalysisInput,
    locale: SupportedLocale = DEFAULT_LOCALE
  ): Promise<ProfileAnalysisResult> {
    const context = await this.createContext(userId, locale);

    const result = await this.profileAgent.execute({
      data: input,
      context,
    });

    // Update session with profile info
    await this.shortTermMemory.updateConversationState(
      context.sessionId,
      'profile-analyzed',
      { profileId: result.result.profileId }
    );

    // Cache analysis in long-term memory
    await this.longTermMemory.updateProfileMemory(userId, {
      cachedAnalysis: {
        profileId: result.result.profileId,
        analyzedAt: new Date(),
        skills: result.result.skills.map((s) => ({
          name: s.name,
          level: 'intermediate' as const,
        })),
        experienceSummary: result.result.experienceSummary,
        strongPoints: result.result.strongPoints,
        areasForImprovement: result.result.areasForImprovement,
      },
    });

    return result.result;
  }

  /**
   * Match jobs to profile
   */
  async matchJobs(
    userId: string,
    profileId: string,
    jobIds: string[],
    locale: SupportedLocale = DEFAULT_LOCALE
  ): Promise<JobMatchingResult> {
    const context = await this.createContext(userId, locale);

    const result = await this.jobMatchingAgent.execute({
      data: { profileId, jobIds },
      context,
    });

    // Update session with match results
    await this.shortTermMemory.updateConversationState(
      context.sessionId,
      'jobs-matched',
      {
        matchCount: result.result.matches.length,
        topMatch: result.result.recommendedJobs[0],
      }
    );

    return result.result;
  }

  /**
   * Generate application documents
   */
  async generateApplication(
    userId: string,
    input: ApplicationGenerationInput,
    locale: SupportedLocale = DEFAULT_LOCALE
  ): Promise<ApplicationGenerationResult> {
    const context = await this.createContext(userId, locale);

    const result = await this.applicationAgent.execute({
      data: input,
      context,
    });

    // Update session with application info
    await this.shortTermMemory.updateConversationState(
      context.sessionId,
      'application-generated',
      { applicationId: result.result.applicationId }
    );

    // Record application in long-term memory
    await this.longTermMemory.recordApplication(userId, {
      applicationId: result.result.applicationId,
      jobId: input.jobId,
      profileId: input.profileId,
      generatedAt: new Date(),
      matchScore: 0, // Will be updated if match was done
      status: 'generated',
    });

    return result.result;
  }

  /**
   * Complete application flow
   *
   * Orchestrates the full flow:
   * 1. Profile Analysis (if not cached)
   * 2. Job Matching (single job)
   * 3. Application Generation
   */
  async processApplicationRequest(
    userId: string,
    jobId: string,
    cvText: string,
    locale: SupportedLocale = DEFAULT_LOCALE
  ): Promise<ApplicationFlowResult> {
    // Step 1: Check for cached profile or analyze
    let profileMemory = await this.longTermMemory.getProfileMemory(userId);
    let profileAnalysis: ProfileAnalysisResult;

    if (profileMemory?.cachedAnalysis) {
      // Use cached analysis
      profileAnalysis = {
        profileId: profileMemory.cachedAnalysis.profileId,
        skills: profileMemory.cachedAnalysis.skills.map((s) => ({
          name: s.name,
          category: 'unknown',
          confidence: 0.8,
        })),
        experienceSummary: profileMemory.cachedAnalysis.experienceSummary,
        strongPoints: profileMemory.cachedAnalysis.strongPoints,
        areasForImprovement: profileMemory.cachedAnalysis.areasForImprovement,
      };
    } else {
      // Analyze profile
      profileAnalysis = await this.analyzeProfile(
        userId,
        { cvText },
        locale
      );
    }

    // Step 2: Match against the job
    const matchResult = await this.matchJobs(
      userId,
      profileAnalysis.profileId,
      [jobId],
      locale
    );

    const jobMatch = matchResult.matches[0];
    if (!jobMatch) {
      throw new Error(
        locale === 'fr-FR'
          ? 'Impossible d\'analyser la correspondance avec l\'offre'
          : 'Could not analyze job match'
      );
    }

    // Step 3: Generate application
    const applicationResult = await this.generateApplication(
      userId,
      {
        profileId: profileAnalysis.profileId,
        jobId,
        documentTypes: ['cv', 'coverLetter'],
      },
      locale
    );

    return {
      profileAnalysis,
      jobMatch,
      application: applicationResult,
    };
  }

  /**
   * Clean up session
   */
  async endSession(sessionId: string): Promise<void> {
    await this.shortTermMemory.deleteSession(sessionId);
  }
}

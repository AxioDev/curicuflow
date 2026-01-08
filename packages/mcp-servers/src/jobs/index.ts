import type { LLMProvider } from '@curicuflow/llm-providers';
import type { SupportedLocale } from '@curicuflow/i18n';
import { getPrompt } from '@curicuflow/prompts';
import { EmbeddingService, createProfileRetriever } from '@curicuflow/rag';
import type {
  JobsMCPInput,
  JobsMCPOutput,
  MCPResponse,
  JobMatch,
  SkillMatch,
  SkillGap,
} from '../types.js';

/**
 * JSON schema for job matching output
 */
const JOB_MATCHING_SCHEMA = {
  type: 'object',
  properties: {
    relevanceScore: { type: 'number' },
    matchingSkills: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          skill: { type: 'string' },
          matchLevel: { type: 'string', enum: ['exact', 'partial', 'related'] },
          profileEvidence: { type: 'string' },
        },
        required: ['skill', 'matchLevel', 'profileEvidence'],
        additionalProperties: false,
      },
    },
    missingSkills: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          skill: { type: 'string' },
          importance: { type: 'string', enum: ['critical', 'important', 'nice-to-have'] },
          suggestion: { type: 'string' },
        },
        required: ['skill', 'importance'],
        additionalProperties: false,
      },
    },
    experienceAlignment: { type: 'number' },
    overallAssessment: { type: 'string' },
  },
  required: ['relevanceScore', 'matchingSkills', 'missingSkills', 'experienceAlignment', 'overallAssessment'],
  additionalProperties: false,
};

/**
 * Jobs MCP Server
 *
 * Stateless service for matching jobs to user profiles.
 * Uses RAG to retrieve relevant profile information.
 */
export class JobsMCPServer {
  private embeddingService: EmbeddingService;
  private profileRetriever: ReturnType<typeof createProfileRetriever>;

  constructor(private llmProvider: LLMProvider) {
    this.embeddingService = new EmbeddingService(llmProvider);
    this.profileRetriever = createProfileRetriever(this.embeddingService);
  }

  /**
   * Match jobs to a user profile
   */
  async process(input: JobsMCPInput): Promise<MCPResponse<JobsMCPOutput>> {
    const startTime = Date.now();

    try {
      if (input.jobOffers.length === 0) {
        return this.createErrorResponse(input.requestId, input.locale, startTime, {
          code: 'NO_JOBS',
          message: input.locale === 'fr-FR'
            ? 'Aucune offre d\'emploi à analyser'
            : 'No job offers to analyze',
        });
      }

      // Retrieve profile information for context
      const profileContext = await this.getProfileContext(input.profileReference, input.locale);

      const matches: JobMatch[] = [];
      let totalTokens = 0;
      let lastModel = '';

      // Process each job offer
      for (const job of input.jobOffers) {
        const match = await this.matchJob(job, profileContext, input.locale);
        matches.push(match.result);
        totalTokens += match.tokens;
        lastModel = match.model;
      }

      // Sort by relevance score
      matches.sort((a, b) => b.relevanceScore - a.relevanceScore);

      // Calculate summary
      const avgScore = matches.reduce((acc, m) => acc + m.relevanceScore, 0) / matches.length;
      const topMatches = matches
        .filter((m) => m.relevanceScore >= 70)
        .slice(0, 3)
        .map((m) => m.jobId);

      const output: JobsMCPOutput = {
        matches,
        summary: {
          totalJobsAnalyzed: matches.length,
          averageMatchScore: avgScore,
          topMatches,
        },
      };

      return {
        requestId: input.requestId,
        success: true,
        data: output,
        metadata: {
          processingTimeMs: Date.now() - startTime,
          locale: input.locale,
          modelUsed: lastModel,
          tokensUsed: totalTokens,
        },
      };
    } catch (error) {
      return this.createErrorResponse(input.requestId, input.locale, startTime, {
        code: 'PROCESSING_ERROR',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * Get profile context from RAG
   */
  private async getProfileContext(
    profileReference: string,
    locale: SupportedLocale
  ): Promise<string> {
    try {
      const result = await this.profileRetriever.retrieve({
        query: 'compétences expériences formation skills experience education',
        locale,
        topK: 10,
        minScore: 0.3,
        allowFallback: true,
      });

      if (result.chunks.length === 0) {
        return locale === 'fr-FR'
          ? 'Profil non trouvé ou incomplet.'
          : 'Profile not found or incomplete.';
      }

      return result.chunks.map((c) => c.content).join('\n\n');
    } catch {
      // Return minimal context if RAG fails
      return locale === 'fr-FR'
        ? 'Contexte du profil indisponible.'
        : 'Profile context unavailable.';
    }
  }

  /**
   * Match a single job to the profile
   */
  private async matchJob(
    job: JobsMCPInput['jobOffers'][0],
    profileContext: string,
    locale: SupportedLocale
  ): Promise<{ result: JobMatch; tokens: number; model: string }> {
    // Build job description
    const jobDescription = [
      `Poste: ${job.title}`,
      job.company ? `Entreprise: ${job.company}` : '',
      `Description: ${job.description}`,
      job.requirements ? `Exigences: ${job.requirements.join(', ')}` : '',
      job.niceToHave ? `Souhaitable: ${job.niceToHave.join(', ')}` : '',
    ].filter(Boolean).join('\n');

    // Get prompt
    const compiled = getPrompt('job-matching', {
      profileSummary: profileContext,
      jobDescription,
      skills: 'Voir profil ci-dessus',
      experiences: 'Voir profil ci-dessus',
    }, {
      locale,
      version: 1,
    });

    // Generate structured output
    const result = await this.llmProvider.generateStructured<{
      relevanceScore: number;
      matchingSkills: SkillMatch[];
      missingSkills: SkillGap[];
      experienceAlignment: number;
      overallAssessment: string;
    }>({
      prompt: compiled.prompt,
      locale,
      schema: JOB_MATCHING_SCHEMA,
      schemaName: 'JobMatch',
      temperature: 0.3,
    });

    return {
      result: {
        jobId: job.id,
        relevanceScore: result.parsed.relevanceScore,
        explanation: {
          matchingSkills: result.parsed.matchingSkills,
          missingSkills: result.parsed.missingSkills,
          experienceAlignment: result.parsed.experienceAlignment,
          overallAssessment: result.parsed.overallAssessment,
        },
      },
      tokens: result.usage.totalTokens,
      model: result.model,
    };
  }

  /**
   * Create an error response
   */
  private createErrorResponse(
    requestId: string,
    locale: SupportedLocale,
    startTime: number,
    error: { code: string; message: string }
  ): MCPResponse<JobsMCPOutput> {
    return {
      requestId,
      success: false,
      error,
      metadata: {
        processingTimeMs: Date.now() - startTime,
        locale,
      },
    };
  }
}

import type { LLMProvider } from '@curicuflow/llm-providers';
import { JobsMCPServer } from '@curicuflow/mcp-servers';
import { getDb, jobs, inArray } from '@curicuflow/db';
import type {
  AgentInput,
  AgentOutput,
  JobMatchingInput,
  JobMatchingResult,
  StructuredReasoning,
  ReasoningStep,
} from './types.js';

/**
 * Job Matching Agent
 *
 * Responsibilities:
 * - Match user profile against job offers
 * - Provide scored matches with explanations
 * - Use RAG to find relevant profile chunks
 */
export class JobMatchingAgent {
  private mcpServer: JobsMCPServer;
  private db = getDb();

  constructor(private llmProvider: LLMProvider) {
    this.mcpServer = new JobsMCPServer(llmProvider);
  }

  /**
   * Execute job matching
   */
  async execute(
    input: AgentInput<JobMatchingInput>
  ): Promise<AgentOutput<JobMatchingResult>> {
    const { data, context } = input;
    const steps: ReasoningStep[] = [];
    const startTime = Date.now();

    // Step 1: Load job offers from database
    const loadStart = Date.now();
    const jobOffers = await this.loadJobOffers(data.jobIds);
    steps.push({
      name: 'load_jobs',
      description: context.locale === 'fr-FR'
        ? 'Chargement des offres d\'emploi'
        : 'Loading job offers',
      input: `${data.jobIds.length} job IDs`,
      output: `${jobOffers.length} offres chargées`,
      durationMs: Date.now() - loadStart,
    });

    if (jobOffers.length === 0) {
      return {
        result: {
          matches: [],
          recommendedJobs: [],
        },
        reasoning: {
          steps,
          sourcesUsed: [],
          confidence: 0,
        },
        nextAction: {
          type: 'error',
          message: context.locale === 'fr-FR'
            ? 'Aucune offre d\'emploi trouvée'
            : 'No job offers found',
        },
      };
    }

    // Step 2: Call MCP server for matching
    const matchStart = Date.now();
    const mcpResult = await this.mcpServer.process({
      requestId: context.requestId,
      locale: context.locale,
      userId: context.userId,
      jobOffers: jobOffers.map((j) => ({
        id: j.id,
        title: j.title,
        company: j.company ?? undefined,
        description: j.description,
      })),
      profileReference: data.profileId,
    });

    if (!mcpResult.success || !mcpResult.data) {
      throw new Error(mcpResult.error?.message ?? 'Job matching failed');
    }

    steps.push({
      name: 'mcp_matching',
      description: context.locale === 'fr-FR'
        ? 'Correspondance via serveur MCP'
        : 'Matching via MCP server',
      input: `${jobOffers.length} jobs, profile ${data.profileId}`,
      output: `${mcpResult.data.matches.length} correspondances analysées`,
      durationMs: Date.now() - matchStart,
    });

    // Step 3: Build result
    const matches = mcpResult.data.matches.map((m) => ({
      jobId: m.jobId,
      score: m.relevanceScore,
      explanation: m.explanation.overallAssessment,
    }));

    const recommendedJobs = matches
      .filter((m) => m.score >= 70)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((m) => m.jobId);

    const result: JobMatchingResult = {
      matches,
      recommendedJobs,
    };

    steps.push({
      name: 'build_result',
      description: context.locale === 'fr-FR'
        ? 'Construction du résultat'
        : 'Building result',
      input: 'MCP matches',
      output: `${recommendedJobs.length} emplois recommandés`,
      durationMs: Date.now() - startTime - (matchStart - loadStart),
    });

    // Build reasoning
    const reasoning: StructuredReasoning = {
      steps,
      sourcesUsed: [data.profileId, ...data.jobIds],
      confidence: mcpResult.data.summary.averageMatchScore / 100,
    };

    return {
      result,
      reasoning,
      nextAction: {
        type: 'complete',
        data: { topMatch: recommendedJobs[0] },
      },
    };
  }

  /**
   * Load job offers from database
   */
  private async loadJobOffers(jobIds: string[]): Promise<Array<{
    id: string;
    title: string;
    company: string | null;
    description: string;
  }>> {
    if (jobIds.length === 0) {
      return [];
    }

    const result = await this.db
      .select({
        id: jobs.id,
        title: jobs.title,
        company: jobs.company,
        description: jobs.description,
      })
      .from(jobs)
      .where(inArray(jobs.id, jobIds));

    return result;
  }
}

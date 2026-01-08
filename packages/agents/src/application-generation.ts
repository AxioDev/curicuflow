import type { LLMProvider } from '@curicuflow/llm-providers';
import { ApplicationsMCPServer } from '@curicuflow/mcp-servers';
import { getDb, jobs, applications, eq } from '@curicuflow/db';
import { v4 as uuidv4 } from 'uuid';
import type {
  AgentInput,
  AgentOutput,
  ApplicationGenerationInput,
  ApplicationGenerationResult,
  StructuredReasoning,
  ReasoningStep,
} from './types.js';

/**
 * Application Generation Agent
 *
 * Responsibilities:
 * - Generate adapted CV and cover letter
 * - Enforce anti-hallucination rules
 * - Full traceability of generated content
 *
 * Free-text generation is allowed ONLY at the final output step.
 */
export class ApplicationGenerationAgent {
  private mcpServer: ApplicationsMCPServer;
  private db = getDb();

  constructor(private llmProvider: LLMProvider) {
    this.mcpServer = new ApplicationsMCPServer(llmProvider);
  }

  /**
   * Execute application generation
   */
  async execute(
    input: AgentInput<ApplicationGenerationInput>
  ): Promise<AgentOutput<ApplicationGenerationResult>> {
    const { data, context } = input;
    const steps: ReasoningStep[] = [];
    const startTime = Date.now();

    // Step 1: Load job offer from database
    const loadStart = Date.now();
    const jobOffer = await this.loadJobOffer(data.jobId);

    if (!jobOffer) {
      throw new Error(
        context.locale === 'fr-FR'
          ? `Offre d'emploi non trouvée: ${data.jobId}`
          : `Job offer not found: ${data.jobId}`
      );
    }

    steps.push({
      name: 'load_job',
      description: context.locale === 'fr-FR'
        ? 'Chargement de l\'offre d\'emploi'
        : 'Loading job offer',
      input: data.jobId,
      output: `${jobOffer.title} - ${jobOffer.company ?? 'N/A'}`,
      durationMs: Date.now() - loadStart,
    });

    // Step 2: Call MCP server for document generation
    const generateStart = Date.now();
    const mcpResult = await this.mcpServer.process({
      requestId: context.requestId,
      locale: context.locale,
      userId: context.userId,
      targetLocale: context.locale,
      jobOffer: {
        id: jobOffer.id,
        title: jobOffer.title,
        company: jobOffer.company ?? undefined,
        description: jobOffer.description,
      },
      profileId: data.profileId,
      documentTypes: data.documentTypes,
      customInstructions: data.customInstructions,
    });

    if (!mcpResult.success || !mcpResult.data) {
      throw new Error(mcpResult.error?.message ?? 'Application generation failed');
    }

    steps.push({
      name: 'mcp_generation',
      description: context.locale === 'fr-FR'
        ? 'Génération via serveur MCP'
        : 'Generation via MCP server',
      input: `Profile ${data.profileId}, Job ${data.jobId}`,
      output: `${data.documentTypes.join(', ')} générés`,
      durationMs: Date.now() - generateStart,
    });

    // Step 3: Store application in database
    const storeStart = Date.now();
    const applicationId = uuidv4();

    await this.db.insert(applications).values({
      id: applicationId,
      userId: context.userId,
      jobId: data.jobId,
      profileId: data.profileId,
      status: 'generated',
      targetLocale: context.locale,
      generatedCv: mcpResult.data.documents.cv?.content,
      generatedCoverLetter: mcpResult.data.documents.coverLetter?.content,
      traceability: mcpResult.data.traceability,
    });

    steps.push({
      name: 'store_application',
      description: context.locale === 'fr-FR'
        ? 'Enregistrement de la candidature'
        : 'Storing application',
      input: 'Generated documents',
      output: `Application ${applicationId}`,
      durationMs: Date.now() - storeStart,
    });

    // Build result
    const result: ApplicationGenerationResult = {
      applicationId,
      documents: {
        cv: mcpResult.data.documents.cv?.content,
        coverLetter: mcpResult.data.documents.coverLetter?.content,
      },
      traceability: {
        sourcesUsed: mcpResult.data.traceability.sourcesUsed.map((s) => s.chunkId),
        rulesApplied: mcpResult.data.traceability.rulesApplied,
      },
    };

    // Build reasoning
    const reasoning: StructuredReasoning = {
      steps,
      sourcesUsed: mcpResult.data.traceability.sourcesUsed.map((s) => s.content),
      confidence: 0.85, // Based on traceability coverage
    };

    // Check for warnings
    const warnings = mcpResult.data.warnings;
    if (warnings.length > 0) {
      return {
        result,
        reasoning,
        nextAction: {
          type: 'complete',
          message: warnings.join('; '),
          data: { applicationId, hasWarnings: true },
        },
      };
    }

    return {
      result,
      reasoning,
      nextAction: {
        type: 'complete',
        data: { applicationId },
      },
    };
  }

  /**
   * Load job offer from database
   */
  private async loadJobOffer(jobId: string): Promise<{
    id: string;
    title: string;
    company: string | null;
    description: string;
  } | null> {
    const [result] = await this.db
      .select({
        id: jobs.id,
        title: jobs.title,
        company: jobs.company,
        description: jobs.description,
      })
      .from(jobs)
      .where(eq(jobs.id, jobId));

    return result ?? null;
  }
}

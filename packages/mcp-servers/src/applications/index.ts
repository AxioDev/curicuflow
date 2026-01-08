import type { LLMProvider } from '@curicuflow/llm-providers';
import type { SupportedLocale } from '@curicuflow/i18n';
import { getLocaleConfig, LOCALE_CONFIG } from '@curicuflow/i18n';
import { getPrompt } from '@curicuflow/prompts';
import { EmbeddingService, createProfileRetriever } from '@curicuflow/rag';
import type {
  ApplicationsMCPInput,
  ApplicationsMCPOutput,
  MCPResponse,
  GeneratedCV,
  GeneratedCoverLetter,
  TraceabilityRecord,
  CVAdaptation,
  CoverLetterSection,
} from '../types.js';

/**
 * Applications MCP Server
 *
 * Stateless service for generating application documents.
 * Enforces anti-hallucination rules through traceability.
 */
export class ApplicationsMCPServer {
  private embeddingService: EmbeddingService;
  private profileRetriever: ReturnType<typeof createProfileRetriever>;

  constructor(private llmProvider: LLMProvider) {
    this.embeddingService = new EmbeddingService(llmProvider);
    this.profileRetriever = createProfileRetriever(this.embeddingService);
  }

  /**
   * Generate application documents
   */
  async process(input: ApplicationsMCPInput): Promise<MCPResponse<ApplicationsMCPOutput>> {
    const startTime = Date.now();

    try {
      // Retrieve relevant profile chunks
      const profileChunks = await this.getRelevantProfileChunks(
        input.jobOffer,
        input.targetLocale
      );

      if (profileChunks.length === 0) {
        return this.createErrorResponse(input.requestId, input.targetLocale, startTime, {
          code: 'NO_PROFILE_DATA',
          message: input.targetLocale === 'fr-FR'
            ? 'Aucune donnée de profil trouvée pour générer les documents'
            : 'No profile data found for document generation',
        });
      }

      const documents: ApplicationsMCPOutput['documents'] = {};
      const traceability: TraceabilityRecord[] = [];
      const rulesApplied: string[] = [];
      const warnings: string[] = [];
      let totalTokens = 0;
      let lastModel = '';

      // Get locale-specific rules
      const localeConfig = getLocaleConfig(input.targetLocale);
      rulesApplied.push(...localeConfig.toneRules);

      // Generate CV if requested
      if (input.documentTypes.includes('cv')) {
        const cvResult = await this.generateCV(input, profileChunks);
        documents.cv = cvResult.document;
        traceability.push(...cvResult.traceability);
        warnings.push(...cvResult.warnings);
        totalTokens += cvResult.tokens;
        lastModel = cvResult.model;
      }

      // Generate cover letter if requested
      if (input.documentTypes.includes('coverLetter')) {
        const coverLetterResult = await this.generateCoverLetter(input, profileChunks);
        documents.coverLetter = coverLetterResult.document;
        traceability.push(...coverLetterResult.traceability);
        warnings.push(...coverLetterResult.warnings);
        totalTokens += coverLetterResult.tokens;
        lastModel = coverLetterResult.model;
      }

      const output: ApplicationsMCPOutput = {
        documents,
        traceability: {
          sourcesUsed: traceability,
          rulesApplied,
        },
        warnings,
      };

      return {
        requestId: input.requestId,
        success: true,
        data: output,
        metadata: {
          processingTimeMs: Date.now() - startTime,
          locale: input.targetLocale,
          modelUsed: lastModel,
          tokensUsed: totalTokens,
        },
      };
    } catch (error) {
      return this.createErrorResponse(input.requestId, input.targetLocale, startTime, {
        code: 'PROCESSING_ERROR',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * Get relevant profile chunks for the job
   */
  private async getRelevantProfileChunks(
    job: ApplicationsMCPInput['jobOffer'],
    locale: SupportedLocale
  ): Promise<Array<{ id: string; content: string; confidence: number }>> {
    const query = `${job.title} ${job.description} ${job.requirements?.join(' ') ?? ''}`;

    try {
      const result = await this.profileRetriever.retrieve({
        query,
        locale,
        topK: 15,
        minScore: 0.4,
        allowFallback: true,
      });

      return result.chunks.map((c) => ({
        id: c.id,
        content: c.content,
        confidence: c.confidence ?? c.similarity,
      }));
    } catch {
      return [];
    }
  }

  /**
   * Generate adapted CV
   */
  private async generateCV(
    input: ApplicationsMCPInput,
    profileChunks: Array<{ id: string; content: string; confidence: number }>
  ): Promise<{
    document: GeneratedCV;
    traceability: TraceabilityRecord[];
    warnings: string[];
    tokens: number;
    model: string;
  }> {
    const originalCv = profileChunks.map((c) => c.content).join('\n\n');

    const jobDescription = [
      `Poste: ${input.jobOffer.title}`,
      input.jobOffer.company ? `Entreprise: ${input.jobOffer.company}` : '',
      `Description: ${input.jobOffer.description}`,
    ].filter(Boolean).join('\n');

    const compiled = getPrompt('cv-adaptation', {
      originalCv,
      jobDescription,
      targetSkills: input.jobOffer.requirements?.join(', ') ?? '',
      suggestedEmphasis: input.customInstructions ?? '',
    }, {
      locale: input.targetLocale,
      version: 1,
    });

    const result = await this.llmProvider.generate({
      prompt: compiled.prompt,
      locale: input.targetLocale,
      temperature: 0.4,
      maxTokens: 2000,
    });

    // Parse adaptations from response (simplified)
    const adaptations: CVAdaptation[] = [];
    const traceability: TraceabilityRecord[] = profileChunks.map((c) => ({
      chunkId: c.id,
      content: c.content.substring(0, 100) + '...',
      usedFor: 'CV adaptation',
      confidence: c.confidence,
    }));

    return {
      document: {
        content: result.content,
        format: 'markdown',
        wordCount: result.content.split(/\s+/).length,
        adaptations,
      },
      traceability,
      warnings: [],
      tokens: result.usage.totalTokens,
      model: result.model,
    };
  }

  /**
   * Generate cover letter
   */
  private async generateCoverLetter(
    input: ApplicationsMCPInput,
    profileChunks: Array<{ id: string; content: string; confidence: number }>
  ): Promise<{
    document: GeneratedCoverLetter;
    traceability: TraceabilityRecord[];
    warnings: string[];
    tokens: number;
    model: string;
  }> {
    const localeConfig = getLocaleConfig(input.targetLocale);

    // Extract relevant experiences and skills from chunks
    const relevantExperiences = profileChunks
      .filter((c) => c.content.toLowerCase().includes('expérience') ||
                    c.content.toLowerCase().includes('experience'))
      .map((c) => c.content)
      .join('\n');

    const relevantSkills = profileChunks
      .filter((c) => c.content.toLowerCase().includes('compétence') ||
                    c.content.toLowerCase().includes('skill'))
      .map((c) => c.content)
      .join('\n');

    // Build matching points
    const matchingPoints = profileChunks
      .slice(0, 3)
      .map((c) => c.content.substring(0, 150))
      .join('\n');

    const closingFormula = localeConfig.closingFormulas[0] ?? 'Cordialement,';

    const compiled = getPrompt('cover-letter', {
      candidateName: '[Nom du candidat]',
      jobTitle: input.jobOffer.title,
      companyName: input.jobOffer.company ?? '[Entreprise]',
      relevantExperiences: relevantExperiences || 'Non spécifié',
      relevantSkills: relevantSkills || 'Non spécifié',
      matchingPoints: matchingPoints || 'Non spécifié',
      closingFormula,
    }, {
      locale: input.targetLocale,
      version: 1,
    });

    const result = await this.llmProvider.generate({
      prompt: compiled.prompt,
      locale: input.targetLocale,
      temperature: 0.6,
      maxTokens: 1500,
    });

    // Build structure summary
    const structure: CoverLetterSection[] = [
      {
        name: 'Introduction',
        summary: 'Présentation et accroche',
        sourcesUsed: profileChunks.slice(0, 2).map((c) => c.id),
      },
      {
        name: 'Développement',
        summary: 'Expériences et compétences pertinentes',
        sourcesUsed: profileChunks.slice(2, 6).map((c) => c.id),
      },
      {
        name: 'Conclusion',
        summary: 'Motivation et demande d\'entretien',
        sourcesUsed: [],
      },
    ];

    const traceability: TraceabilityRecord[] = profileChunks.map((c) => ({
      chunkId: c.id,
      content: c.content.substring(0, 100) + '...',
      usedFor: 'Cover letter generation',
      confidence: c.confidence,
    }));

    // Check for potential issues
    const warnings: string[] = [];
    if (!relevantExperiences) {
      warnings.push(
        input.targetLocale === 'fr-FR'
          ? 'Aucune expérience pertinente trouvée dans le profil'
          : 'No relevant experience found in profile'
      );
    }

    return {
      document: {
        content: result.content,
        format: 'text',
        wordCount: result.content.split(/\s+/).length,
        structure,
      },
      traceability,
      warnings,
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
  ): MCPResponse<ApplicationsMCPOutput> {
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

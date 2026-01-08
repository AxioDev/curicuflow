import type { LLMProvider } from '@curicuflow/llm-providers';
import type { SupportedLocale } from '@curicuflow/i18n';
import { getPrompt } from '@curicuflow/prompts';
import type {
  ProfileMCPInput,
  ProfileMCPOutput,
  MCPResponse,
  NormalizedSkill,
  NormalizedExperience,
  NormalizedEducation,
} from '../types.js';

/**
 * JSON schema for profile analysis output
 */
const PROFILE_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    skills: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          category: { type: 'string', enum: ['technical', 'soft', 'domain', 'tool', 'language'] },
          level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced', 'expert'] },
          yearsOfExperience: { type: 'number' },
          sourceText: { type: 'string' },
          confidence: { type: 'number' },
        },
        required: ['name', 'category', 'sourceText', 'confidence'],
        additionalProperties: false,
      },
    },
    experiences: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          company: { type: 'string' },
          startDate: { type: 'string' },
          endDate: { type: 'string' },
          isCurrent: { type: 'boolean' },
          description: { type: 'string' },
          achievements: { type: 'array', items: { type: 'string' } },
          skillsUsed: { type: 'array', items: { type: 'string' } },
          sourceText: { type: 'string' },
          confidence: { type: 'number' },
        },
        required: ['title', 'company', 'description', 'sourceText', 'confidence'],
        additionalProperties: false,
      },
    },
    education: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          degree: { type: 'string' },
          field: { type: 'string' },
          institution: { type: 'string' },
          graduationDate: { type: 'string' },
          sourceText: { type: 'string' },
          confidence: { type: 'number' },
        },
        required: ['degree', 'field', 'institution', 'sourceText', 'confidence'],
        additionalProperties: false,
      },
    },
    warnings: { type: 'array', items: { type: 'string' } },
    missingInformation: { type: 'array', items: { type: 'string' } },
  },
  required: ['skills', 'experiences', 'education', 'warnings', 'missingInformation'],
  additionalProperties: false,
};

/**
 * Profile MCP Server
 *
 * Stateless service for analyzing and normalizing user profiles.
 * Provider-agnostic - works with any LLM provider.
 */
export class ProfileMCPServer {
  constructor(private llmProvider: LLMProvider) {}

  /**
   * Process profile data and extract structured information
   */
  async process(input: ProfileMCPInput): Promise<MCPResponse<ProfileMCPOutput>> {
    const startTime = Date.now();

    try {
      // Combine all raw data sources
      const combinedText = this.combineRawData(input);

      if (!combinedText || combinedText.trim().length < 50) {
        return this.createErrorResponse(input.requestId, input.locale, startTime, {
          code: 'INSUFFICIENT_DATA',
          message: input.locale === 'fr-FR'
            ? 'Données insuffisantes pour l\'analyse du profil'
            : 'Insufficient data for profile analysis',
        });
      }

      // Get the prompt template
      const compiled = getPrompt('profile-analysis', {
        cvText: combinedText,
        outputFormat: 'JSON structuré avec skills, experiences, education',
      }, {
        locale: input.locale,
        version: 1,
      });

      // Generate structured output
      const result = await this.llmProvider.generateStructured<{
        skills: NormalizedSkill[];
        experiences: NormalizedExperience[];
        education: NormalizedEducation[];
        warnings: string[];
        missingInformation: string[];
      }>({
        prompt: compiled.prompt,
        locale: input.locale,
        schema: PROFILE_ANALYSIS_SCHEMA,
        schemaName: 'ProfileAnalysis',
        temperature: 0.2,
      });

      // Calculate confidence scores
      const skillsConfidence = this.calculateAverageConfidence(result.parsed.skills);
      const experiencesConfidence = this.calculateAverageConfidence(result.parsed.experiences);
      const educationConfidence = this.calculateAverageConfidence(result.parsed.education);
      const overallConfidence = (skillsConfidence + experiencesConfidence + educationConfidence) / 3;

      const output: ProfileMCPOutput = {
        competenceGraph: {
          skills: result.parsed.skills,
          experiences: result.parsed.experiences,
          education: result.parsed.education,
        },
        confidenceScores: {
          overall: overallConfidence,
          perSection: {
            skills: skillsConfidence,
            experiences: experiencesConfidence,
            education: educationConfidence,
          },
        },
        extractionMetadata: {
          sourceChunks: [combinedText.substring(0, 200) + '...'],
          processingTime: Date.now() - startTime,
        },
        warnings: result.parsed.warnings,
        missingInformation: result.parsed.missingInformation,
      };

      return {
        requestId: input.requestId,
        success: true,
        data: output,
        metadata: {
          processingTimeMs: Date.now() - startTime,
          locale: input.locale,
          modelUsed: result.model,
          tokensUsed: result.usage.totalTokens,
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
   * Combine all raw data sources into a single text
   */
  private combineRawData(input: ProfileMCPInput): string {
    const parts: string[] = [];

    if (input.rawData.cvText) {
      parts.push(input.rawData.cvText);
    }

    if (input.rawData.linkedInData) {
      parts.push(JSON.stringify(input.rawData.linkedInData, null, 2));
    }

    if (input.rawData.manualEntries) {
      for (const entry of input.rawData.manualEntries) {
        parts.push(`[${entry.type}] ${entry.content}`);
      }
    }

    return parts.join('\n\n---\n\n');
  }

  /**
   * Calculate average confidence from items with confidence scores
   */
  private calculateAverageConfidence(items: Array<{ confidence: number }>): number {
    if (items.length === 0) return 0;
    const sum = items.reduce((acc, item) => acc + item.confidence, 0);
    return sum / items.length;
  }

  /**
   * Create an error response
   */
  private createErrorResponse(
    requestId: string,
    locale: SupportedLocale,
    startTime: number,
    error: { code: string; message: string }
  ): MCPResponse<ProfileMCPOutput> {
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

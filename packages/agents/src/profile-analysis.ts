import type { LLMProvider } from '@curicuflow/llm-providers';
import { ProfileMCPServer } from '@curicuflow/mcp-servers';
import { v4 as uuidv4 } from 'uuid';
import type {
  AgentInput,
  AgentOutput,
  ProfileAnalysisInput,
  ProfileAnalysisResult,
  StructuredReasoning,
  ReasoningStep,
} from './types.js';

/**
 * Profile Analysis Agent
 *
 * Responsibilities:
 * - Analyze raw CV/profile data
 * - Extract structured competence graph
 * - No invention - only extraction from provided data
 */
export class ProfileAnalysisAgent {
  private mcpServer: ProfileMCPServer;

  constructor(private llmProvider: LLMProvider) {
    this.mcpServer = new ProfileMCPServer(llmProvider);
  }

  /**
   * Execute profile analysis
   */
  async execute(
    input: AgentInput<ProfileAnalysisInput>
  ): Promise<AgentOutput<ProfileAnalysisResult>> {
    const { data, context } = input;
    const steps: ReasoningStep[] = [];
    const startTime = Date.now();

    // Step 1: Prepare input data
    const prepareStart = Date.now();
    const preparedData = this.prepareInputData(data);
    steps.push({
      name: 'prepare_input',
      description: context.locale === 'fr-FR'
        ? 'Préparation des données d\'entrée'
        : 'Preparing input data',
      input: JSON.stringify(Object.keys(data)),
      output: `${preparedData.length} caractères préparés`,
      durationMs: Date.now() - prepareStart,
    });

    // Step 2: Call MCP server for analysis
    const analysisStart = Date.now();
    const mcpResult = await this.mcpServer.process({
      requestId: context.requestId,
      locale: context.locale,
      userId: context.userId,
      rawData: {
        cvText: data.cvText,
        linkedInData: data.linkedInData,
        manualEntries: data.manualEntries?.map((e) => ({
          type: e.type as 'experience' | 'skill' | 'education' | 'certification',
          content: e.content,
        })),
      },
    });

    if (!mcpResult.success || !mcpResult.data) {
      throw new Error(mcpResult.error?.message ?? 'Profile analysis failed');
    }

    steps.push({
      name: 'mcp_analysis',
      description: context.locale === 'fr-FR'
        ? 'Analyse via serveur MCP'
        : 'Analysis via MCP server',
      input: 'Raw profile data',
      output: `${mcpResult.data.competenceGraph.skills.length} compétences, ${mcpResult.data.competenceGraph.experiences.length} expériences`,
      durationMs: Date.now() - analysisStart,
    });

    // Step 3: Build result
    const profileId = uuidv4();
    const result: ProfileAnalysisResult = {
      profileId,
      skills: mcpResult.data.competenceGraph.skills.map((s) => ({
        name: s.name,
        category: s.category,
        confidence: s.confidence,
      })),
      experienceSummary: mcpResult.data.competenceGraph.experiences
        .map((e) => `${e.title} chez ${e.company}`)
        .join(', '),
      strongPoints: this.extractStrongPoints(mcpResult.data.competenceGraph),
      areasForImprovement: mcpResult.data.missingInformation,
    };

    steps.push({
      name: 'build_result',
      description: context.locale === 'fr-FR'
        ? 'Construction du résultat'
        : 'Building result',
      input: 'MCP output',
      output: `Profile ${profileId} créé`,
      durationMs: Date.now() - startTime - (analysisStart - prepareStart),
    });

    // Build reasoning
    const reasoning: StructuredReasoning = {
      steps,
      sourcesUsed: mcpResult.data.extractionMetadata.sourceChunks,
      confidence: mcpResult.data.confidenceScores.overall,
    };

    return {
      result,
      reasoning,
      nextAction: {
        type: 'complete',
        data: { profileId },
      },
    };
  }

  /**
   * Prepare input data for MCP server
   */
  private prepareInputData(data: ProfileAnalysisInput): string {
    const parts: string[] = [];

    if (data.cvText) {
      parts.push(data.cvText);
    }

    if (data.linkedInData) {
      parts.push(JSON.stringify(data.linkedInData));
    }

    if (data.manualEntries) {
      for (const entry of data.manualEntries) {
        parts.push(`[${entry.type}] ${entry.content}`);
      }
    }

    return parts.join('\n\n');
  }

  /**
   * Extract strong points from competence graph
   */
  private extractStrongPoints(
    graph: {
      skills: Array<{ name: string; confidence: number }>;
      experiences: Array<{ title: string; confidence: number }>;
    }
  ): string[] {
    const strongSkills = graph.skills
      .filter((s) => s.confidence >= 0.8)
      .slice(0, 5)
      .map((s) => s.name);

    const strongExperiences = graph.experiences
      .filter((e) => e.confidence >= 0.8)
      .slice(0, 3)
      .map((e) => e.title);

    return [...strongSkills, ...strongExperiences];
  }
}

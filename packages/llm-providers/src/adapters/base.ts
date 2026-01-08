import type {
  LLMProvider,
  ProviderConfig,
  ProviderType,
  GenerateOptions,
  GenerateResult,
  EmbedOptions,
  EmbedResult,
  EmbedBatchOptions,
  EmbedBatchResult,
  StructuredOutputOptions,
} from '../types.js';
import type { SupportedLocale } from '@curicuflow/i18n';

/**
 * Base adapter class for LLM providers
 * Provides common functionality and enforces the interface contract
 */
export abstract class BaseLLMAdapter implements LLMProvider {
  abstract readonly providerId: ProviderType;
  abstract readonly displayName: string;

  protected config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
    this.validateConfig();
  }

  /**
   * Validate the provider configuration
   */
  protected validateConfig(): void {
    if (!this.config.apiKey) {
      throw new Error(`API key is required for ${this.displayName} provider`);
    }
  }

  /**
   * Build a system prompt with locale context
   * Providers should use this to ensure locale awareness
   */
  protected buildSystemPromptWithLocale(
    systemPrompt: string | undefined,
    locale: SupportedLocale
  ): string {
    const localeInstruction = locale === 'fr-FR'
      ? 'Tu dois répondre exclusivement en français. Ne mélange jamais les langues.'
      : 'You must respond exclusively in English. Never mix languages.';

    if (systemPrompt) {
      return `${systemPrompt}\n\n${localeInstruction}`;
    }
    return localeInstruction;
  }

  /**
   * Generate text from a prompt
   */
  abstract generate(options: GenerateOptions): Promise<GenerateResult>;

  /**
   * Generate text with structured JSON output
   */
  abstract generateStructured<T>(
    options: StructuredOutputOptions<T>
  ): Promise<GenerateResult & { parsed: T }>;

  /**
   * Generate embeddings for text
   */
  abstract embed(options: EmbedOptions): Promise<EmbedResult>;

  /**
   * Generate embeddings for multiple texts
   */
  abstract embedBatch(options: EmbedBatchOptions): Promise<EmbedBatchResult>;

  /**
   * Optional: Score candidates against a prompt
   * Default implementation uses generate() with a scoring prompt
   */
  async score(
    prompt: string,
    candidates: string[],
    locale: SupportedLocale
  ): Promise<number[]> {
    const scoringPrompt = locale === 'fr-FR'
      ? `Évalue la pertinence de chaque candidat par rapport à la requête suivante.
Requête: ${prompt}

Candidats:
${candidates.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Réponds uniquement avec un tableau JSON de scores entre 0 et 1.
Exemple: [0.8, 0.3, 0.95]`
      : `Evaluate the relevance of each candidate to the following query.
Query: ${prompt}

Candidates:
${candidates.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Respond only with a JSON array of scores between 0 and 1.
Example: [0.8, 0.3, 0.95]`;

    const result = await this.generate({
      prompt: scoringPrompt,
      locale,
      temperature: 0,
      responseFormat: 'json',
    });

    try {
      const scores = JSON.parse(result.content);
      if (Array.isArray(scores) && scores.length === candidates.length) {
        return scores.map((s) => Math.max(0, Math.min(1, Number(s))));
      }
    } catch {
      // Fallback to equal scores on parse error
    }

    return candidates.map(() => 0.5);
  }
}

import OpenAI from 'openai';
import type {
  ProviderConfig,
  GenerateOptions,
  GenerateResult,
  EmbedOptions,
  EmbedResult,
  EmbedBatchOptions,
  EmbedBatchResult,
  StructuredOutputOptions,
} from '../types.js';
import { BaseLLMAdapter } from './base.js';

/**
 * OpenAI adapter for CuricuFlow
 * Default provider for the MVP
 */
export class OpenAIAdapter extends BaseLLMAdapter {
  readonly providerId = 'openai' as const;
  readonly displayName = 'OpenAI';

  private client: OpenAI;

  // Default models
  private static readonly DEFAULT_CHAT_MODEL = 'gpt-4o';
  private static readonly DEFAULT_EMBEDDING_MODEL = 'text-embedding-3-small';

  constructor(config: ProviderConfig) {
    super(config);
    this.client = new OpenAI({
      apiKey: config.apiKey,
      organization: config.organizationId,
      baseURL: config.baseUrl,
      timeout: config.timeout ?? 60000,
      maxRetries: config.maxRetries ?? 3,
    });
  }

  /**
   * Generate text using OpenAI Chat Completions API
   */
  async generate(options: GenerateOptions): Promise<GenerateResult> {
    const model = options.model ?? this.config.defaultModel ?? OpenAIAdapter.DEFAULT_CHAT_MODEL;
    const systemPrompt = this.buildSystemPromptWithLocale(options.systemPrompt, options.locale);

    const messages: OpenAI.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: options.prompt },
    ];

    const response = await this.client.chat.completions.create({
      model,
      messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens,
      stop: options.stopSequences,
      response_format: options.responseFormat === 'json'
        ? { type: 'json_object' }
        : undefined,
    });

    const choice = response.choices[0];
    const content = choice?.message?.content ?? '';

    return {
      content,
      usage: {
        promptTokens: response.usage?.prompt_tokens ?? 0,
        completionTokens: response.usage?.completion_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
      },
      model: response.model,
      providerId: this.providerId,
      finishReason: this.mapFinishReason(choice?.finish_reason),
      metadata: {
        id: response.id,
        created: response.created,
      },
    };
  }

  /**
   * Generate text with structured JSON output using OpenAI's structured outputs
   */
  async generateStructured<T>(
    options: StructuredOutputOptions<T>
  ): Promise<GenerateResult & { parsed: T }> {
    const model = options.model ?? this.config.defaultModel ?? OpenAIAdapter.DEFAULT_CHAT_MODEL;
    const systemPrompt = this.buildSystemPromptWithLocale(options.systemPrompt, options.locale);

    const messages: OpenAI.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: options.prompt },
    ];

    const response = await this.client.chat.completions.create({
      model,
      messages,
      temperature: options.temperature ?? 0.3, // Lower temp for structured output
      max_tokens: options.maxTokens,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: options.schemaName,
          schema: options.schema as Record<string, unknown>,
          strict: true,
        },
      },
    });

    const choice = response.choices[0];
    const content = choice?.message?.content ?? '{}';

    let parsed: T;
    try {
      parsed = JSON.parse(content) as T;
    } catch (error) {
      throw new Error(`Failed to parse structured output: ${error}`);
    }

    return {
      content,
      parsed,
      usage: {
        promptTokens: response.usage?.prompt_tokens ?? 0,
        completionTokens: response.usage?.completion_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
      },
      model: response.model,
      providerId: this.providerId,
      finishReason: this.mapFinishReason(choice?.finish_reason),
      metadata: {
        id: response.id,
        created: response.created,
      },
    };
  }

  /**
   * Generate embeddings for a single text
   */
  async embed(options: EmbedOptions): Promise<EmbedResult> {
    const model = options.model
      ?? this.config.defaultEmbeddingModel
      ?? OpenAIAdapter.DEFAULT_EMBEDDING_MODEL;

    const response = await this.client.embeddings.create({
      model,
      input: options.text,
    });

    const embedding = response.data[0]?.embedding;
    if (!embedding) {
      throw new Error('No embedding returned from OpenAI');
    }

    return {
      embedding,
      model: response.model,
      providerId: this.providerId,
      dimensions: embedding.length,
    };
  }

  /**
   * Generate embeddings for multiple texts
   */
  async embedBatch(options: EmbedBatchOptions): Promise<EmbedBatchResult> {
    const model = options.model
      ?? this.config.defaultEmbeddingModel
      ?? OpenAIAdapter.DEFAULT_EMBEDDING_MODEL;

    // OpenAI supports batch embedding natively
    const response = await this.client.embeddings.create({
      model,
      input: options.texts,
    });

    // Sort by index to ensure order matches input
    const sortedData = response.data.sort((a, b) => a.index - b.index);
    const embeddings = sortedData.map((d) => d.embedding);

    if (embeddings.length !== options.texts.length) {
      throw new Error('Embedding count mismatch');
    }

    const dimensions = embeddings[0]?.length ?? 0;

    return {
      embeddings,
      model: response.model,
      providerId: this.providerId,
      dimensions,
    };
  }

  /**
   * Map OpenAI finish reason to our standard format
   */
  private mapFinishReason(
    reason: string | null | undefined
  ): GenerateResult['finishReason'] {
    switch (reason) {
      case 'stop':
        return 'stop';
      case 'length':
        return 'length';
      case 'content_filter':
        return 'content_filter';
      default:
        return 'stop';
    }
  }
}

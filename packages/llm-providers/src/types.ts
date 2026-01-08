import type { SupportedLocale } from '@curicuflow/i18n';

/**
 * Supported LLM providers
 */
export type ProviderType = 'openai' | 'anthropic' | 'gemini' | 'local';

/**
 * Provider configuration
 */
export interface ProviderConfig {
  /** API key for the provider */
  apiKey: string;
  /** Optional base URL for the API */
  baseUrl?: string;
  /** Default model to use */
  defaultModel?: string;
  /** Default embedding model */
  defaultEmbeddingModel?: string;
  /** Organization ID (for OpenAI) */
  organizationId?: string;
  /** Request timeout in milliseconds */
  timeout?: number;
  /** Maximum retries */
  maxRetries?: number;
}

/**
 * Options for text generation
 */
export interface GenerateOptions {
  /** The user prompt */
  prompt: string;
  /** Optional system prompt */
  systemPrompt?: string;
  /** Temperature for sampling (0-2) */
  temperature?: number;
  /** Maximum tokens to generate */
  maxTokens?: number;
  /** Required: Locale for the generation */
  locale: SupportedLocale;
  /** Optional: Override the default model */
  model?: string;
  /** Optional: Stop sequences */
  stopSequences?: string[];
  /** Optional: Response format */
  responseFormat?: 'text' | 'json';
}

/**
 * Result of text generation
 */
export interface GenerateResult {
  /** Generated content */
  content: string;
  /** Token usage information */
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  /** Model used for generation */
  model: string;
  /** Provider identifier */
  providerId: ProviderType;
  /** Finish reason */
  finishReason: 'stop' | 'length' | 'content_filter' | 'error';
  /** Generation metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Options for embedding generation
 */
export interface EmbedOptions {
  /** Text to embed */
  text: string;
  /** Required: Locale of the text */
  locale: SupportedLocale;
  /** Optional: Override the default embedding model */
  model?: string;
}

/**
 * Batch embedding options
 */
export interface EmbedBatchOptions {
  /** Texts to embed */
  texts: string[];
  /** Required: Locale of the texts */
  locale: SupportedLocale;
  /** Optional: Override the default embedding model */
  model?: string;
}

/**
 * Result of embedding generation
 */
export interface EmbedResult {
  /** The embedding vector */
  embedding: number[];
  /** Model used for embedding */
  model: string;
  /** Provider identifier */
  providerId: ProviderType;
  /** Dimension of the embedding */
  dimensions: number;
}

/**
 * Batch embedding result
 */
export interface EmbedBatchResult {
  /** The embedding vectors */
  embeddings: number[][];
  /** Model used for embedding */
  model: string;
  /** Provider identifier */
  providerId: ProviderType;
  /** Dimension of each embedding */
  dimensions: number;
}

/**
 * Structured output schema for JSON generation
 * @template T - The expected output type (used by implementation)
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export interface StructuredOutputOptions<T = unknown> extends Omit<GenerateOptions, 'responseFormat'> {
  /** JSON schema for the expected output */
  schema: object;
  /** Schema name/description */
  schemaName: string;
}

/**
 * LLM Provider interface
 * All providers must implement this interface
 */
export interface LLMProvider {
  /** Provider identifier */
  readonly providerId: ProviderType;
  /** Display name for the provider */
  readonly displayName: string;

  /**
   * Generate text from a prompt
   */
  generate(options: GenerateOptions): Promise<GenerateResult>;

  /**
   * Generate text with structured JSON output
   */
  generateStructured<T>(options: StructuredOutputOptions<T>): Promise<GenerateResult & { parsed: T }>;

  /**
   * Generate embeddings for text
   */
  embed(options: EmbedOptions): Promise<EmbedResult>;

  /**
   * Generate embeddings for multiple texts
   */
  embedBatch(options: EmbedBatchOptions): Promise<EmbedBatchResult>;

  /**
   * Optional: Score candidates against a prompt
   */
  score?(prompt: string, candidates: string[], locale: SupportedLocale): Promise<number[]>;
}

/**
 * Provider health status
 */
export interface ProviderHealth {
  providerId: ProviderType;
  isHealthy: boolean;
  latencyMs?: number;
  error?: string;
  checkedAt: Date;
}

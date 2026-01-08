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
 * Anthropic adapter for CuricuFlow
 * Placeholder for future implementation
 *
 * NOTE: Anthropic does not provide an embedding API.
 * For embeddings, you would need to use a different provider
 * or implement a hybrid approach.
 */
export class AnthropicAdapter extends BaseLLMAdapter {
  readonly providerId = 'anthropic' as const;
  readonly displayName = 'Anthropic';

  constructor(config: ProviderConfig) {
    super(config);
    // TODO: Initialize Anthropic client when implementing
  }

  async generate(_options: GenerateOptions): Promise<GenerateResult> {
    // TODO: Implement using @anthropic-ai/sdk
    throw new Error('Anthropic provider not yet implemented. Use OpenAI for MVP.');
  }

  async generateStructured<T>(
    _options: StructuredOutputOptions<T>
  ): Promise<GenerateResult & { parsed: T }> {
    // TODO: Implement using tool_use for structured output
    throw new Error('Anthropic provider not yet implemented. Use OpenAI for MVP.');
  }

  async embed(_options: EmbedOptions): Promise<EmbedResult> {
    // Anthropic does not provide embeddings API
    // Could integrate with Voyage AI (Anthropic recommended) or fall back to OpenAI
    throw new Error(
      'Anthropic does not provide embedding API. ' +
      'Consider using OpenAI or Voyage AI for embeddings.'
    );
  }

  async embedBatch(_options: EmbedBatchOptions): Promise<EmbedBatchResult> {
    throw new Error(
      'Anthropic does not provide embedding API. ' +
      'Consider using OpenAI or Voyage AI for embeddings.'
    );
  }
}

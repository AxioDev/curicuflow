import type { LLMProvider } from '@curicuflow/llm-providers';
import type { SupportedLocale } from '@curicuflow/i18n';
import type { EmbeddingRequest } from './types.js';

/**
 * Embedding service for generating and caching embeddings
 */
export class EmbeddingService {
  private provider: LLMProvider;
  private cache: Map<string, number[]>;
  private cacheEnabled: boolean;

  constructor(provider: LLMProvider, options?: { cacheEnabled?: boolean }) {
    this.provider = provider;
    this.cache = new Map();
    this.cacheEnabled = options?.cacheEnabled ?? true;
  }

  /**
   * Generate embedding for a single text
   */
  async embed(text: string, locale: SupportedLocale): Promise<number[]> {
    const cacheKey = this.getCacheKey(text, locale);

    if (this.cacheEnabled && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const result = await this.provider.embed({ text, locale });

    if (this.cacheEnabled) {
      this.cache.set(cacheKey, result.embedding);
    }

    return result.embedding;
  }

  /**
   * Generate embeddings for multiple texts
   */
  async embedBatch(requests: EmbeddingRequest[]): Promise<number[][]> {
    if (requests.length === 0) {
      return [];
    }

    // Check cache for all requests
    const results: (number[] | null)[] = [];
    const uncachedRequests: { index: number; request: EmbeddingRequest }[] = [];

    for (let i = 0; i < requests.length; i++) {
      const request = requests[i]!;
      const cacheKey = this.getCacheKey(request.text, request.locale);

      if (this.cacheEnabled && this.cache.has(cacheKey)) {
        results[i] = this.cache.get(cacheKey)!;
      } else {
        results[i] = null;
        uncachedRequests.push({ index: i, request });
      }
    }

    // Batch embed uncached texts
    if (uncachedRequests.length > 0) {
      // Group by locale for efficient batching
      const byLocale = new Map<SupportedLocale, { index: number; text: string }[]>();

      for (const { index, request } of uncachedRequests) {
        const group = byLocale.get(request.locale) ?? [];
        group.push({ index, text: request.text });
        byLocale.set(request.locale, group);
      }

      // Process each locale group
      for (const [locale, items] of byLocale) {
        const texts = items.map((item) => item.text);
        const batchResult = await this.provider.embedBatch({ texts, locale });

        for (let i = 0; i < items.length; i++) {
          const item = items[i]!;
          const embedding = batchResult.embeddings[i]!;
          results[item.index] = embedding;

          if (this.cacheEnabled) {
            const cacheKey = this.getCacheKey(item.text, locale);
            this.cache.set(cacheKey, embedding);
          }
        }
      }
    }

    return results as number[][];
  }

  /**
   * Clear the embedding cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; enabled: boolean } {
    return {
      size: this.cache.size,
      enabled: this.cacheEnabled,
    };
  }

  /**
   * Generate cache key for a text and locale
   */
  private getCacheKey(text: string, locale: SupportedLocale): string {
    // Use simple hash for cache key
    const hash = this.simpleHash(text);
    return `${locale}:${hash}`;
  }

  /**
   * Simple hash function for cache keys
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }
}

import type { SupportedLocale } from '@curicuflow/i18n';
import { DEFAULT_LOCALE } from '@curicuflow/i18n';
import { vectorSearch } from '@curicuflow/db';
import type {
  RetrievalOptions,
  RetrievalResult,
  ChunkWithScore,
  StoreType,
} from './types.js';
import type { EmbeddingService } from './embeddings.js';

/**
 * Store configuration for retrieval
 */
interface StoreConfig {
  tableName: string;
  embeddingColumn: string;
  localeColumn: string;
}

/**
 * Store configurations for different data types
 */
const STORE_CONFIGS: Record<StoreType, StoreConfig> = {
  profile: {
    tableName: 'profile_chunks',
    embeddingColumn: 'embedding',
    localeColumn: 'locale',
  },
  job: {
    tableName: 'job_chunks',
    embeddingColumn: 'embedding',
    localeColumn: 'detected_locale',
  },
  prompt: {
    tableName: 'prompt_templates',
    embeddingColumn: 'embedding',
    localeColumn: 'locale',
  },
};

/**
 * Language-aware retriever for RAG
 *
 * Key features:
 * - Prefers same-locale documents
 * - Explicit fallback behavior
 * - Never silently mixes languages
 */
export class LanguageAwareRetriever {
  private embeddingService: EmbeddingService;
  private storeType: StoreType;
  private config: StoreConfig;

  constructor(embeddingService: EmbeddingService, storeType: StoreType) {
    this.embeddingService = embeddingService;
    this.storeType = storeType;
    this.config = STORE_CONFIGS[storeType];
  }

  /**
   * Retrieve documents based on semantic similarity
   *
   * Retrieval strategy:
   * 1. Search same-locale documents first
   * 2. If allowFallback and insufficient results, search other locales
   * 3. Return with explicit fallback documentation
   */
  async retrieve(options: RetrievalOptions): Promise<RetrievalResult> {
    const {
      query,
      locale,
      topK,
      minScore,
      allowFallback,
      chunkTypes,
      metadataFilters,
    } = options;

    // Generate query embedding
    const queryEmbedding = await this.embeddingService.embed(query, locale);

    // Build additional filters
    const additionalFilters = this.buildFilters(chunkTypes, metadataFilters);

    // Search same-locale documents first
    const sameLocaleResults = await this.searchWithLocale(
      queryEmbedding,
      locale,
      topK,
      additionalFilters
    );

    // Filter by minimum score
    const filteredResults = sameLocaleResults.filter(
      (chunk) => chunk.similarity >= minScore
    );

    // If we have enough results, return them
    if (filteredResults.length >= topK || !allowFallback) {
      return {
        chunks: filteredResults.slice(0, topK),
        locale,
        usedFallback: false,
        totalConsidered: sameLocaleResults.length,
        queryEmbedding,
      };
    }

    // Fallback: search other locales
    const otherLocale = locale === 'fr-FR' ? 'en-US' : 'fr-FR';
    const needed = topK - filteredResults.length;

    const fallbackResults = await this.searchWithLocale(
      queryEmbedding,
      otherLocale,
      needed,
      additionalFilters
    );

    const fallbackFiltered = fallbackResults.filter(
      (chunk) => chunk.similarity >= minScore
    );

    // Combine results (same-locale first)
    const combinedResults = [...filteredResults, ...fallbackFiltered].slice(0, topK);

    return {
      chunks: combinedResults,
      locale,
      usedFallback: fallbackFiltered.length > 0,
      fallbackReason: fallbackFiltered.length > 0
        ? `Insufficient same-locale results (${filteredResults.length}/${topK}). ` +
          `Added ${fallbackFiltered.length} results from ${otherLocale}.`
        : undefined,
      totalConsidered: sameLocaleResults.length + fallbackResults.length,
      queryEmbedding,
    };
  }

  /**
   * Search for documents in a specific locale
   */
  private async searchWithLocale(
    queryEmbedding: number[],
    locale: SupportedLocale,
    topK: number,
    additionalFilters?: string
  ): Promise<ChunkWithScore[]> {
    interface RawChunkResult {
      id: string;
      content: string;
      chunk_type: string;
      locale: string;
      metadata: Record<string, unknown> | null;
      confidence: number | null;
      source_reference: string | null;
      similarity: number;
    }

    const results = await vectorSearch<RawChunkResult>({
      table: this.config.tableName,
      embeddingColumn: this.config.embeddingColumn,
      queryEmbedding,
      topK,
      locale,
      additionalFilters,
    });

    return results.map((row) => ({
      id: row.id,
      content: row.content,
      chunkType: row.chunk_type as ChunkWithScore['chunkType'],
      locale: row.locale as SupportedLocale,
      metadata: row.metadata ?? undefined,
      confidence: row.confidence ?? undefined,
      sourceReference: row.source_reference ?? undefined,
      similarity: row.similarity,
    }));
  }

  /**
   * Build SQL filter string from chunk types and metadata
   */
  private buildFilters(
    chunkTypes?: string[],
    metadataFilters?: Record<string, unknown>
  ): string | undefined {
    const conditions: string[] = [];

    if (chunkTypes && chunkTypes.length > 0) {
      const types = chunkTypes.map((t) => `'${t}'`).join(',');
      conditions.push(`chunk_type IN (${types})`);
    }

    if (metadataFilters) {
      for (const [key, value] of Object.entries(metadataFilters)) {
        if (typeof value === 'string') {
          conditions.push(`metadata->>'${key}' = '${value}'`);
        } else if (typeof value === 'number') {
          conditions.push(`(metadata->>'${key}')::numeric = ${value}`);
        } else if (typeof value === 'boolean') {
          conditions.push(`(metadata->>'${key}')::boolean = ${value}`);
        }
      }
    }

    return conditions.length > 0 ? conditions.join(' AND ') : undefined;
  }
}

/**
 * Create a retriever for profile chunks
 */
export function createProfileRetriever(
  embeddingService: EmbeddingService
): LanguageAwareRetriever {
  return new LanguageAwareRetriever(embeddingService, 'profile');
}

/**
 * Create a retriever for job chunks
 */
export function createJobRetriever(
  embeddingService: EmbeddingService
): LanguageAwareRetriever {
  return new LanguageAwareRetriever(embeddingService, 'job');
}

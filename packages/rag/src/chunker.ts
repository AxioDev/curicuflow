import type { SupportedLocale } from '@curicuflow/i18n';
import type { ChunkingOptions, ChunkType, DocumentChunk } from './types.js';

/**
 * Default chunking options
 */
const DEFAULT_CHUNKING_OPTIONS: ChunkingOptions = {
  maxChunkSize: 1000,
  overlap: 100,
  preserveSentences: true,
  locale: 'fr-FR',
};

/**
 * Sentence boundary patterns by locale
 */
const SENTENCE_PATTERNS: Record<SupportedLocale, RegExp> = {
  'fr-FR': /[.!?]+[\s\n]+/g,
  'en-US': /[.!?]+[\s\n]+/g,
};

/**
 * Section header patterns for detecting chunk types
 */
const SECTION_PATTERNS: Record<ChunkType, RegExp[]> = {
  experience: [
    /exp[ée]rience(s)?\s*(professionnelle)?/i,
    /work\s*experience/i,
    /employment\s*history/i,
    /parcours\s*professionnel/i,
  ],
  skill: [
    /comp[ée]tences?/i,
    /skills?/i,
    /technologies?/i,
    /expertise/i,
    /savoir-faire/i,
  ],
  education: [
    /formation(s)?/i,
    /education/i,
    /diplômes?/i,
    /études?/i,
    /academic/i,
  ],
  summary: [
    /r[ée]sum[ée]/i,
    /profil/i,
    /summary/i,
    /objective/i,
    /à propos/i,
    /about/i,
  ],
  project: [
    /projets?/i,
    /projects?/i,
    /r[ée]alisations?/i,
    /achievements?/i,
  ],
  certification: [
    /certifications?/i,
    /certificats?/i,
    /licenses?/i,
    /accr[ée]ditations?/i,
  ],
  language: [
    /langues?/i,
    /languages?/i,
  ],
  other: [],
};

/**
 * Document chunker for RAG
 */
export class DocumentChunker {
  private options: ChunkingOptions;

  constructor(options?: Partial<ChunkingOptions>) {
    this.options = { ...DEFAULT_CHUNKING_OPTIONS, ...options };
  }

  /**
   * Chunk a document into semantic segments
   */
  chunk(
    text: string,
    options?: Partial<ChunkingOptions>
  ): Omit<DocumentChunk, 'id' | 'embedding'>[] {
    const opts = { ...this.options, ...options };
    const { maxChunkSize, overlap, preserveSentences, locale } = opts;

    // First, try to identify sections
    const sections = this.identifySections(text, locale);

    if (sections.length > 0) {
      // Chunk each section separately
      const chunks: Omit<DocumentChunk, 'id' | 'embedding'>[] = [];

      for (const section of sections) {
        const sectionChunks = this.chunkText(
          section.content,
          maxChunkSize,
          overlap,
          preserveSentences,
          locale
        );

        for (const chunkContent of sectionChunks) {
          chunks.push({
            content: chunkContent,
            chunkType: section.type,
            locale,
            sourceReference: section.header,
          });
        }
      }

      return chunks;
    }

    // Fallback: simple text chunking
    const textChunks = this.chunkText(text, maxChunkSize, overlap, preserveSentences, locale);

    return textChunks.map((content) => ({
      content,
      chunkType: 'other' as ChunkType,
      locale,
    }));
  }

  /**
   * Identify sections in a document
   */
  private identifySections(
    text: string,
    locale: SupportedLocale
  ): { type: ChunkType; header: string; content: string }[] {
    const lines = text.split('\n');
    const sections: { type: ChunkType; header: string; content: string; startIndex: number }[] = [];

    // Find section headers
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!.trim();
      if (line.length < 3 || line.length > 100) continue;

      const sectionType = this.detectSectionType(line);
      if (sectionType) {
        sections.push({
          type: sectionType,
          header: line,
          content: '',
          startIndex: i,
        });
      }
    }

    // Assign content to each section
    for (let i = 0; i < sections.length; i++) {
      const section = sections[i]!;
      const nextSection = sections[i + 1];
      const endIndex = nextSection ? nextSection.startIndex : lines.length;

      section.content = lines
        .slice(section.startIndex + 1, endIndex)
        .join('\n')
        .trim();
    }

    // Filter out empty sections
    return sections
      .filter((s) => s.content.length > 10)
      .map(({ type, header, content }) => ({ type, header, content }));
  }

  /**
   * Detect the section type from a header line
   */
  private detectSectionType(line: string): ChunkType | null {
    for (const [type, patterns] of Object.entries(SECTION_PATTERNS)) {
      for (const pattern of patterns) {
        if (pattern.test(line)) {
          return type as ChunkType;
        }
      }
    }
    return null;
  }

  /**
   * Chunk text with optional sentence preservation
   */
  private chunkText(
    text: string,
    maxSize: number,
    overlap: number,
    preserveSentences: boolean,
    locale: SupportedLocale
  ): string[] {
    if (text.length <= maxSize) {
      return [text];
    }

    const chunks: string[] = [];

    if (preserveSentences) {
      const sentencePattern = SENTENCE_PATTERNS[locale];
      const sentences = text.split(sentencePattern).filter((s) => s.trim());

      let currentChunk = '';

      for (const sentence of sentences) {
        const trimmedSentence = sentence.trim();
        if (!trimmedSentence) continue;

        if (currentChunk.length + trimmedSentence.length + 1 <= maxSize) {
          currentChunk += (currentChunk ? ' ' : '') + trimmedSentence;
        } else {
          if (currentChunk) {
            chunks.push(currentChunk);
          }

          if (trimmedSentence.length > maxSize) {
            // Sentence too long, split it
            chunks.push(...this.splitLongText(trimmedSentence, maxSize, overlap));
            currentChunk = '';
          } else {
            currentChunk = trimmedSentence;
          }
        }
      }

      if (currentChunk) {
        chunks.push(currentChunk);
      }
    } else {
      chunks.push(...this.splitLongText(text, maxSize, overlap));
    }

    return chunks;
  }

  /**
   * Split long text into overlapping chunks
   */
  private splitLongText(text: string, maxSize: number, overlap: number): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      const end = Math.min(start + maxSize, text.length);
      chunks.push(text.slice(start, end).trim());
      start = end - overlap;

      if (start >= text.length - overlap) {
        break;
      }
    }

    return chunks;
  }
}

/**
 * Create a chunker with default options
 */
export function createChunker(locale: SupportedLocale): DocumentChunker {
  return new DocumentChunker({ locale });
}

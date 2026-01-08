import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import type { SupportedLocale } from '@curicuflow/i18n';
import { DEFAULT_LOCALE } from '@curicuflow/i18n';
import type { PromptName, PromptTemplate, PromptMetadata, PromptVariables, CompiledPrompt } from './types.js';

// Templates directory - relative to dist folder in production
const TEMPLATES_DIR = process.env.PROMPTS_TEMPLATES_DIR || join(process.cwd(), 'packages', 'prompts', 'templates');

/**
 * Cache for loaded templates
 */
const templateCache = new Map<string, PromptTemplate>();

/**
 * Get the path to a prompt template file
 */
function getTemplatePath(name: PromptName, version: number, locale: SupportedLocale): string {
  const localeDir = locale === 'fr-FR' ? 'fr' : 'en';
  return join(TEMPLATES_DIR, localeDir, `${name}.v${version}.txt`);
}

/**
 * Get cache key for a template
 */
function getCacheKey(name: PromptName, version: number, locale: SupportedLocale): string {
  return `${name}:v${version}:${locale}`;
}

/**
 * Parse template metadata from header
 */
function parseMetadata(content: string, name: PromptName, version: number, locale: SupportedLocale): PromptMetadata {
  const lines = content.split('\n');
  let description = '';
  const variables: string[] = [];

  // Look for metadata in comments at the start
  for (const line of lines) {
    if (line.startsWith('# Description:')) {
      description = line.replace('# Description:', '').trim();
    } else if (line.startsWith('# Variables:')) {
      const varsStr = line.replace('# Variables:', '').trim();
      variables.push(...varsStr.split(',').map((v) => v.trim()));
    } else if (!line.startsWith('#')) {
      break;
    }
  }

  return {
    name,
    version,
    locale,
    description,
    variables,
  };
}

/**
 * Load a prompt template from file
 */
export function loadTemplate(
  name: PromptName,
  version: number,
  locale: SupportedLocale = DEFAULT_LOCALE
): PromptTemplate {
  const cacheKey = getCacheKey(name, version, locale);

  // Check cache
  if (templateCache.has(cacheKey)) {
    return templateCache.get(cacheKey)!;
  }

  // Try to load the template
  let path = getTemplatePath(name, version, locale);

  if (!existsSync(path)) {
    // Fallback to default locale
    if (locale !== DEFAULT_LOCALE) {
      path = getTemplatePath(name, version, DEFAULT_LOCALE);
      if (!existsSync(path)) {
        throw new Error(`Prompt template not found: ${name} v${version} (${locale} or ${DEFAULT_LOCALE})`);
      }
    } else {
      throw new Error(`Prompt template not found: ${name} v${version} (${locale})`);
    }
  }

  const content = readFileSync(path, 'utf-8');
  const metadata = parseMetadata(content, name, version, locale);

  // Remove metadata comments from content
  const cleanContent = content
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .join('\n')
    .trim();

  const template: PromptTemplate = {
    metadata,
    content: cleanContent,
  };

  // Cache the template
  templateCache.set(cacheKey, template);

  return template;
}

/**
 * Compile a prompt template with variables
 */
export function compilePrompt(
  template: PromptTemplate,
  variables: PromptVariables
): CompiledPrompt {
  let prompt = template.content;
  const usedVariables: string[] = [];
  const missingVariables: string[] = [];

  // Find all variables in the template
  const variablePattern = /\{\{(\w+)\}\}/g;
  let match;

  while ((match = variablePattern.exec(template.content)) !== null) {
    const varName = match[1]!;

    if (varName in variables) {
      usedVariables.push(varName);
      const value = variables[varName];

      // Convert arrays to formatted lists
      let replacement: string;
      if (Array.isArray(value)) {
        replacement = value.map((v) => `- ${v}`).join('\n');
      } else {
        replacement = String(value);
      }

      prompt = prompt.replace(new RegExp(`\\{\\{${varName}\\}\\}`, 'g'), replacement);
    } else if (!missingVariables.includes(varName)) {
      missingVariables.push(varName);
    }
  }

  return {
    prompt,
    metadata: template.metadata,
    usedVariables,
    missingVariables,
  };
}

/**
 * Load and compile a prompt template in one step
 */
export function getPrompt(
  name: PromptName,
  variables: PromptVariables,
  options?: {
    version?: number;
    locale?: SupportedLocale;
  }
): CompiledPrompt {
  const version = options?.version ?? 1;
  const locale = options?.locale ?? DEFAULT_LOCALE;

  const template = loadTemplate(name, version, locale);
  return compilePrompt(template, variables);
}

/**
 * Clear the template cache
 */
export function clearTemplateCache(): void {
  templateCache.clear();
}

# CuricuFlow

> Assistant de recherche d'emploi propulsé par l'IA - French-first, multi-LLM, RAG-powered

CuricuFlow est une plateforme d'assistance à la recherche d'emploi qui utilise l'intelligence artificielle pour analyser les profils, matcher les offres d'emploi et générer des candidatures personnalisées.

## Pourquoi le français est la langue par défaut

Le français (fr-FR) est la langue par défaut du système pour plusieurs raisons :

1. **Marché cible principal** : Conçu initialement pour le marché de l'emploi francophone
2. **Conventions culturelles** : Les lettres de motivation françaises suivent des conventions spécifiques (vouvoiement, formules de politesse formelles) qui diffèrent significativement des marchés anglophones
3. **Anti-hallucination** : Des règles strictes en français assurent que l'IA ne génère pas de contenu inapproprié culturellement
4. **Cohérence** : Toute l'interface, les prompts et le contenu généré sont en français par défaut

Pour utiliser le système en anglais, ajoutez simplement `/en` au chemin de l'URL ou définissez le header `X-Locale: en-US`.

## Architecture

```
curicuflow/
├── apps/
│   ├── web/          # Frontend Next.js avec i18n
│   └── api/          # Backend Express.js
├── packages/
│   ├── i18n/         # Utilitaires d'internationalisation
│   ├── llm-providers/# Abstraction multi-LLM
│   ├── db/           # Schéma et client PostgreSQL
│   ├── rag/          # Pipeline RAG avec pgvector
│   ├── prompts/      # Templates de prompts versionnés
│   ├── memory/       # Mémoire court et long terme
│   ├── mcp-servers/  # Serveurs MCP (profile, jobs, applications)
│   └── agents/       # Orchestration des agents IA
└── docker-compose.yml
```

## Prérequis

- Node.js >= 20.0.0
- pnpm >= 9.0.0
- Docker et Docker Compose
- Clé API OpenAI

## Installation

```bash
# Cloner le repository
git clone https://github.com/curicuflow/curicuflow.git
cd curicuflow

# Installer les dépendances
pnpm install

# Copier le fichier d'environnement
cp .env.example .env

# Configurer les variables (éditer .env)
# - OPENAI_API_KEY=sk-...
# - DATABASE_URL=postgresql://...

# Démarrer PostgreSQL avec pgvector
pnpm docker:up

# Attendre que PostgreSQL soit prêt, puis lancer les migrations
pnpm db:migrate

# Construire tous les packages
pnpm build

# Démarrer en développement
pnpm dev
```

## Utilisation

### API

L'API est disponible sur `http://localhost:3001`.

```bash
# Vérifier le statut
curl http://localhost:3001/health

# Analyser un profil (nécessite authentification)
curl -X POST http://localhost:3001/api/profiles/analyze \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{"cvText": "Votre CV ici..."}'

# Ajouter une offre d'emploi
curl -X POST http://localhost:3001/api/jobs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{"title": "Développeur Full-Stack", "company": "TechCorp", "description": "..."}'

# Générer une candidature complète
curl -X POST http://localhost:3001/api/applications/full-flow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{"jobId": "uuid-de-loffre", "cvText": "Votre CV..."}'
```

### Frontend

Le frontend est disponible sur `http://localhost:3000`.

- `/fr` - Version française (par défaut)
- `/en` - Version anglaise
- `/fr/profile` - Gestion du profil
- `/fr/jobs` - Offres d'emploi
- `/fr/applications` - Candidatures

## Comment ajouter une nouvelle langue

1. **Ajouter le locale dans `packages/i18n`** :

```typescript
// packages/i18n/src/locales.ts
export const SUPPORTED_LOCALES = ['fr-FR', 'en-US', 'de-DE'] as const;

export const LOCALE_CONFIG = {
  // ... existing locales
  'de-DE': {
    name: 'Deutsch',
    languageCode: 'de',
    dateFormat: 'dd.MM.yyyy',
    coverLetterStyle: 'formal',
    toneRules: [
      'Formelle Anrede verwenden',
      'Strukturierte Absätze',
      // ...
    ],
    greetings: {
      formal: 'Sehr geehrte Damen und Herren,',
      informal: 'Guten Tag,',
    },
    closingFormulas: [
      'Mit freundlichen Grüßen',
      // ...
    ],
  },
};
```

2. **Créer les templates de prompts** :

```bash
mkdir packages/prompts/templates/de
# Copier et traduire les fichiers depuis fr/
```

3. **Ajouter les messages UI** :

```bash
# apps/web/messages/de.json
# Copier et traduire depuis fr.json
```

4. **Mettre à jour le middleware Next.js** :

```typescript
// apps/web/src/i18n.ts
export const locales = ['fr', 'en', 'de'] as const;
```

## Comment ajouter un nouveau fournisseur LLM

1. **Créer l'adaptateur** :

```typescript
// packages/llm-providers/src/adapters/gemini.ts
import { BaseLLMAdapter } from './base.js';

export class GeminiAdapter extends BaseLLMAdapter {
  readonly providerId = 'gemini' as const;
  readonly displayName = 'Google Gemini';

  async generate(options: GenerateOptions): Promise<GenerateResult> {
    // Implémenter avec @google/generative-ai
  }

  async embed(options: EmbedOptions): Promise<EmbedResult> {
    // Implémenter les embeddings
  }
}
```

2. **Enregistrer dans la factory** :

```typescript
// packages/llm-providers/src/factory.ts
import { GeminiAdapter } from './adapters/gemini.js';

const PROVIDER_REGISTRY = {
  openai: OpenAIAdapter,
  anthropic: AnthropicAdapter,
  gemini: GeminiAdapter, // Ajouter ici
};
```

3. **Configurer l'environnement** :

```bash
# .env
GOOGLE_AI_API_KEY=your-key
LLM_PROVIDER=gemini
```

## Stack technique

- **Frontend** : Next.js 14, React 18, TailwindCSS, next-intl
- **Backend** : Express.js, Node.js
- **Base de données** : PostgreSQL avec pgvector
- **IA** : OpenAI (GPT-4, text-embedding-3-small)
- **Monorepo** : pnpm workspaces, Turborepo

## Concepts clés

### RAG (Retrieval Augmented Generation)

Le système utilise RAG pour :
- Stocker les chunks de CV avec leurs embeddings
- Récupérer les informations pertinentes pour chaque génération
- Assurer la traçabilité de chaque affirmation générée

### MCP Servers

Trois serveurs MCP exposent les capacités IA :
- **profile.mcp** : Analyse et normalisation des profils
- **jobs.mcp** : Matching profil-offres
- **applications.mcp** : Génération de documents

### Agents

Les agents orchestrent les flux de travail :
- **ProfileAnalysisAgent** : Extraction structurée des compétences
- **JobMatchingAgent** : Évaluation de la correspondance
- **ApplicationGenerationAgent** : Génération CV + lettre de motivation

### Anti-hallucination

Règles strictes appliquées :
1. Aucune compétence ou expérience inventée
2. Chaque affirmation tracée vers une source
3. Score de confiance obligatoire
4. Abstention si données manquantes

## Limitations connues (MVP)

1. **Embedding unique** : Pas de stratégie cross-language pour les embeddings
2. **Feedback minimal** : L'agent OutcomeFeedback est basique
3. **Pas de scraping** : Les offres sont ajoutées manuellement
4. **Provider unique testé** : Seul OpenAI est entièrement testé
5. **Auth basique** : API key simple, pas d'OAuth

## Développement

```bash
# Lancer tous les services en dev
pnpm dev

# Construire un package spécifique
pnpm --filter @curicuflow/agents build

# Lancer les tests
pnpm test

# Vérifier les types
pnpm typecheck
```

## Contribution

Les contributions sont bienvenues ! Assurez-vous de :
1. Respecter le français comme langue par défaut
2. Ajouter les traductions dans les deux langues
3. Ne pas introduire de logique provider-specific en dehors des adaptateurs
4. Maintenir la traçabilité des générations

## Licence

MIT

---

Fait avec soin par l'équipe CuricuFlow

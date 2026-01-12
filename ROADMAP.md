# CuricuFlow - Roadmap Produit Complet

> Transformation du MVP en produit complet

## État Actuel (MVP/POC)

| Fonctionnalité | État | Commentaire |
|----------------|------|-------------|
| Authentification | ✅ Basique | JWT simple, pas d'OAuth |
| Analyse de CV (paste texte) | ✅ Fonctionne | OpenAI GPT-4 |
| Ajout manuel d'offres | ✅ Fonctionne | Copier-coller uniquement |
| Génération CV/LM | ✅ Fonctionne | Déclenché manuellement |
| Dashboard de suivi | ⚠️ Minimal | Liste simple, pas de métriques |
| Recherche automatique | ❌ Absent | Aucun scraping |
| Création CV dans l'app | ❌ Absent | Paste texte uniquement |
| Filtres type contrat | ❌ Absent | Aucun filtre |

---

## Phase 1 : CV Builder (Création de CV dans l'app)

### 1.1 Base de données

- [ ] Créer la table `cv_profiles` (infos personnelles, préférences)
- [ ] Créer la table `cv_experiences` (expériences professionnelles)
- [ ] Créer la table `cv_education` (formations)
- [ ] Créer la table `cv_skills` (compétences avec catégories et niveaux)
- [ ] Créer la table `cv_languages` (langues avec niveaux CECRL)
- [ ] Créer la table `cv_projects` (projets personnels)
- [ ] Créer la table `cv_certifications` (certifications)
- [ ] Créer les migrations Drizzle
- [ ] Ajouter les index pour les performances

### 1.2 API Backend

- [ ] `GET /api/cv` - Récupérer le CV complet
- [ ] `PUT /api/cv/personal` - Mettre à jour infos personnelles
- [ ] `POST /api/cv/experiences` - Ajouter une expérience
- [ ] `PUT /api/cv/experiences/:id` - Modifier une expérience
- [ ] `DELETE /api/cv/experiences/:id` - Supprimer une expérience
- [ ] `PUT /api/cv/experiences/reorder` - Réordonner les expériences
- [ ] `POST /api/cv/education` - Ajouter une formation
- [ ] `PUT /api/cv/education/:id` - Modifier une formation
- [ ] `DELETE /api/cv/education/:id` - Supprimer une formation
- [ ] `POST /api/cv/skills` - Ajouter une compétence
- [ ] `PUT /api/cv/skills/:id` - Modifier une compétence
- [ ] `DELETE /api/cv/skills/:id` - Supprimer une compétence
- [ ] `PUT /api/cv/skills/reorder` - Réordonner les compétences
- [ ] `POST /api/cv/languages` - Ajouter une langue
- [ ] `PUT /api/cv/languages/:id` - Modifier une langue
- [ ] `DELETE /api/cv/languages/:id` - Supprimer une langue
- [ ] `POST /api/cv/projects` - Ajouter un projet
- [ ] `PUT /api/cv/projects/:id` - Modifier un projet
- [ ] `DELETE /api/cv/projects/:id` - Supprimer un projet
- [ ] `POST /api/cv/certifications` - Ajouter une certification
- [ ] `PUT /api/cv/certifications/:id` - Modifier une certification
- [ ] `DELETE /api/cv/certifications/:id` - Supprimer une certification
- [ ] `POST /api/cv/import/text` - Importer depuis texte (IA)
- [ ] `POST /api/cv/import/linkedin` - Importer depuis LinkedIn

### 1.3 Frontend Pages

- [ ] `/profile/cv` - Dashboard CV avec progression
- [ ] `/profile/cv/personal` - Formulaire infos personnelles
- [ ] `/profile/cv/experiences` - Liste et formulaire expériences
- [ ] `/profile/cv/education` - Liste et formulaire formations
- [ ] `/profile/cv/skills` - Gestion compétences (drag & drop)
- [ ] `/profile/cv/languages` - Gestion langues
- [ ] `/profile/cv/projects` - Gestion projets
- [ ] `/profile/cv/certifications` - Gestion certifications
- [ ] `/profile/cv/preview` - Prévisualisation CV
- [ ] `/profile/cv/templates` - Choix du template visuel

### 1.4 Composants UI

- [ ] `CVProgressBar` - Barre de progression du profil
- [ ] `ExperienceForm` - Formulaire expérience avec autocomplétion
- [ ] `EducationForm` - Formulaire formation
- [ ] `SkillPicker` - Sélecteur de compétences avec suggestions
- [ ] `LanguageLevelSelector` - Sélecteur niveau CECRL
- [ ] `DateRangePicker` - Sélecteur période (avec "actuel")
- [ ] `DraggableList` - Liste réordonnnable
- [ ] `CVPreview` - Prévisualisation temps réel
- [ ] `TemplateSelector` - Galerie de templates

### 1.5 Fonctionnalités IA

- [ ] Import intelligent depuis texte brut
- [ ] Suggestions de compétences basées sur expériences
- [ ] Amélioration automatique des descriptions
- [ ] Détection des informations manquantes

---

## Phase 2 : Recherche Automatique d'Offres

### 2.1 Base de données

- [ ] Créer la table `job_searches` (configurations de recherche)
- [ ] Créer la table `discovered_jobs` (offres trouvées)
- [ ] Créer la table `scraping_logs` (historique des scraping)
- [ ] Ajouter index sur `source`, `external_id`, `status`
- [ ] Ajouter contrainte unique `(source, external_id, user_id)`

### 2.2 Package job-scrapers

- [ ] Créer le package `packages/job-scrapers`
- [ ] Définir l'interface `JobScraper` commune
- [ ] Implémenter `FranceTravailScraper` (API officielle)
- [ ] Implémenter `IndeedScraper` (Puppeteer)
- [ ] Implémenter `WelcomeToTheJungleScraper`
- [ ] Implémenter `ApecScraper`
- [ ] Créer le `JobNormalizer` (uniformisation des données)
- [ ] Créer le `JobDeduplicator` (détection doublons)
- [ ] Créer le `ScrapingScheduler` (cron jobs)

### 2.3 API Backend

- [ ] `GET /api/searches` - Lister les recherches configurées
- [ ] `POST /api/searches` - Créer une recherche
- [ ] `PUT /api/searches/:id` - Modifier une recherche
- [ ] `DELETE /api/searches/:id` - Supprimer une recherche
- [ ] `POST /api/searches/:id/run` - Lancer manuellement
- [ ] `GET /api/searches/:id/logs` - Historique d'exécution
- [ ] `GET /api/discovered-jobs` - Lister les offres découvertes
- [ ] `GET /api/discovered-jobs/:id` - Détail d'une offre
- [ ] `PATCH /api/discovered-jobs/:id/status` - Changer statut (vu, sauvé, masqué)
- [ ] `POST /api/discovered-jobs/:id/favorite` - Ajouter aux favoris
- [ ] `POST /api/discovered-jobs/:id/apply` - Marquer comme candidaté

### 2.4 Frontend Pages

- [ ] `/jobs/search` - Configuration des recherches
- [ ] `/jobs/search/new` - Créer une nouvelle recherche
- [ ] `/jobs/search/:id/edit` - Modifier une recherche
- [ ] `/jobs/discovered` - Liste des offres découvertes
- [ ] `/jobs/discovered/:id` - Détail d'une offre avec actions
- [ ] `/jobs/favorites` - Offres favorites

### 2.5 Composants UI

- [ ] `SearchConfigForm` - Formulaire de configuration
- [ ] `KeywordInput` - Input avec tags pour mots-clés
- [ ] `LocationAutocomplete` - Autocomplétion villes France
- [ ] `ContractTypeSelector` - Sélecteur multi type contrat
- [ ] `SalaryRangeSlider` - Slider fourchette salaire
- [ ] `SourceSelector` - Sélecteur sources (France Travail, Indeed...)
- [ ] `JobCard` - Carte d'offre avec score match
- [ ] `JobFilters` - Filtres pour la liste d'offres
- [ ] `MatchScoreBadge` - Badge score de compatibilité

### 2.6 Intégrations externes

- [ ] Obtenir accès API France Travail (gratuit)
- [ ] Configurer Puppeteer pour Indeed
- [ ] Gérer les rate limits et rotations IP
- [ ] Implémenter retry avec exponential backoff
- [ ] Configurer proxy si nécessaire

---

## Phase 3 : Génération Automatique CV + Lettre

### 3.1 Base de données

- [ ] Créer la table `generated_documents`
- [ ] Créer la table `generation_queue`
- [ ] Ajouter colonnes `auto_generated`, `generated_cv_id`, `generated_cover_letter_id` à `discovered_jobs`

### 3.2 Backend Services

- [ ] Créer le package `packages/queue` (BullMQ)
- [ ] Implémenter `GenerationQueueService`
- [ ] Implémenter `GenerationWorker`
- [ ] Configurer Redis pour les queues
- [ ] Implémenter la logique de priorité
- [ ] Gérer les retries en cas d'erreur
- [ ] Ajouter webhooks de progression

### 3.3 API Backend

- [ ] `GET /api/documents` - Lister les documents générés
- [ ] `GET /api/documents/:id` - Récupérer un document
- [ ] `PUT /api/documents/:id` - Modifier un document
- [ ] `DELETE /api/documents/:id` - Supprimer un document
- [ ] `POST /api/documents/:id/validate` - Valider un document
- [ ] `GET /api/queue/status` - Statut de la queue
- [ ] `POST /api/queue/add` - Ajouter à la queue manuellement
- [ ] `DELETE /api/queue/:id` - Annuler une génération

### 3.4 Frontend Pages

- [ ] `/documents` - Liste des documents générés
- [ ] `/documents/:id` - Éditeur de document
- [ ] `/documents/:id/compare` - Comparer versions
- [ ] `/documents/pending` - Documents en attente de validation

### 3.5 Composants UI

- [ ] `DocumentEditor` - Éditeur Markdown avec preview
- [ ] `DocumentViewer` - Visualiseur de document
- [ ] `GenerationProgress` - Indicateur de progression
- [ ] `QueueStatus` - Statut de la queue en temps réel
- [ ] `DocumentVersionHistory` - Historique des versions
- [ ] `TraceabilityViewer` - Visualisation des sources utilisées

### 3.6 Automatisation

- [ ] Trigger génération sur nouvelle offre score > 75%
- [ ] Notification quand document prêt
- [ ] Batch génération nocturne
- [ ] Nettoyage automatique documents anciens

---

## Phase 4 : Dashboard de Suivi Complet

### 4.1 Base de données

- [ ] Créer la table `calendar_events`
- [ ] Créer la table `notifications`
- [ ] Créer la table `user_metrics`
- [ ] Créer les fonctions de calcul métriques (SQL)
- [ ] Créer le job de calcul périodique

### 4.2 API Backend

- [ ] `GET /api/dashboard/stats` - Statistiques globales
- [ ] `GET /api/dashboard/pipeline` - Pipeline candidatures
- [ ] `GET /api/dashboard/metrics` - Métriques détaillées
- [ ] `GET /api/calendar` - Événements calendrier
- [ ] `POST /api/calendar` - Créer événement
- [ ] `PUT /api/calendar/:id` - Modifier événement
- [ ] `DELETE /api/calendar/:id` - Supprimer événement
- [ ] `GET /api/notifications` - Notifications
- [ ] `POST /api/notifications/:id/read` - Marquer comme lu
- [ ] `POST /api/notifications/read-all` - Tout marquer comme lu

### 4.3 Frontend Pages

- [ ] `/dashboard` - Vue d'ensemble avec widgets
- [ ] `/dashboard/pipeline` - Vue Kanban des candidatures
- [ ] `/dashboard/calendar` - Calendrier des événements
- [ ] `/dashboard/analytics` - Graphiques et statistiques
- [ ] `/dashboard/notifications` - Centre de notifications

### 4.4 Composants UI

- [ ] `StatsCards` - Cartes statistiques (offres, candidatures, entretiens)
- [ ] `ConversionFunnel` - Entonnoir de conversion
- [ ] `KanbanBoard` - Board Kanban drag & drop
- [ ] `KanbanCard` - Carte candidature
- [ ] `CalendarView` - Vue calendrier mensuelle/hebdo
- [ ] `EventForm` - Formulaire événement
- [ ] `NotificationCenter` - Centre notifications
- [ ] `NotificationItem` - Item notification
- [ ] `ActivityTimeline` - Timeline d'activité
- [ ] `MatchScoreChart` - Graphique évolution scores
- [ ] `ResponseTimeChart` - Graphique temps de réponse

### 4.5 Temps réel

- [ ] WebSocket pour notifications instantanées
- [ ] Server-Sent Events pour progression génération
- [ ] Polling fallback si WebSocket indisponible

---

## Phase 5 : Export PDF

### 5.1 Package pdf-generator

- [ ] Créer le package `packages/pdf-generator`
- [ ] Installer `@react-pdf/renderer`
- [ ] Créer le template CV Modern
- [ ] Créer le template CV Classic
- [ ] Créer le template CV Minimal
- [ ] Créer le template Lettre de Motivation
- [ ] Implémenter le `PDFRenderer`
- [ ] Configurer le stockage cloud (S3/R2)

### 5.2 API Backend

- [ ] `POST /api/cv/export/pdf` - Exporter CV en PDF
- [ ] `POST /api/documents/:id/export/pdf` - Exporter document en PDF
- [ ] `GET /api/exports/:id` - Télécharger un export
- [ ] `GET /api/exports` - Lister les exports

### 5.3 Frontend

- [ ] Bouton export PDF sur preview CV
- [ ] Bouton export PDF sur documents générés
- [ ] Sélecteur de template avant export
- [ ] Prévisualisation PDF avant téléchargement
- [ ] Historique des exports

### 5.4 Templates CV

- [ ] Design Modern (2 colonnes, couleurs)
- [ ] Design Classic (traditionnel, sobre)
- [ ] Design Minimal (épuré, texte)
- [ ] Design Creative (pour profils artistiques)
- [ ] Personnalisation couleurs
- [ ] Personnalisation polices

---

## Phase 6 : Filtres et Préférences

### 6.1 Base de données

- [ ] Ajouter colonne `preferences` JSONB à `users`
- [ ] Ajouter colonnes `contract_type`, `experience_level`, `remote_type`, `salary_min`, `salary_max` à `jobs`
- [ ] Créer les enums `contract_type`, `experience_level`, `remote_type`

### 6.2 API Backend

- [ ] `GET /api/preferences` - Récupérer préférences
- [ ] `PUT /api/preferences` - Mettre à jour préférences
- [ ] Modifier `GET /api/jobs` pour supporter les filtres
- [ ] Modifier `GET /api/discovered-jobs` pour supporter les filtres

### 6.3 Types de contrat

- [ ] CDI - Contrat à Durée Indéterminée
- [ ] CDD - Contrat à Durée Déterminée
- [ ] Stage - Stage conventionné
- [ ] Alternance - Contrat d'apprentissage/professionnalisation
- [ ] Freelance - Mission indépendante
- [ ] Intérim - Travail temporaire

### 6.4 Frontend

- [ ] `/settings/preferences` - Page préférences de recherche
- [ ] `ContractTypeFilter` - Filtre type contrat
- [ ] `ExperienceLevelFilter` - Filtre niveau expérience
- [ ] `RemoteTypeFilter` - Filtre télétravail
- [ ] `SalaryFilter` - Filtre salaire
- [ ] `LocationFilter` - Filtre localisation avec rayon
- [ ] Sauvegarde automatique des filtres

---

## Phase 7 : Authentification Avancée

### 7.1 OAuth Providers

- [ ] Configurer Google OAuth
- [ ] Configurer LinkedIn OAuth
- [ ] Configurer GitHub OAuth (optionnel)
- [ ] Créer la table `user_connections`
- [ ] Gérer le linking de comptes existants

### 7.2 Sécurité

- [ ] Email de confirmation d'inscription
- [ ] Réinitialisation de mot de passe par email
- [ ] 2FA (optionnel)
- [ ] Sessions multiples avec révocation
- [ ] Logs de connexion

### 7.3 Import de profils

- [ ] Import LinkedIn via OAuth
- [ ] Parsing du profil LinkedIn
- [ ] Mapping vers le format CV interne
- [ ] Synchronisation périodique (optionnel)

---

## Phase 8 : Emails et Notifications

### 8.1 Emails transactionnels

- [ ] Configurer SendGrid/Resend/SES
- [ ] Template: Confirmation d'inscription
- [ ] Template: Réinitialisation mot de passe
- [ ] Template: Nouvelle offre correspondante
- [ ] Template: Document généré prêt
- [ ] Template: Rappel entretien
- [ ] Template: Digest quotidien
- [ ] Template: Digest hebdomadaire

### 8.2 Notifications push

- [ ] Configurer Web Push (service worker)
- [ ] Demande de permission utilisateur
- [ ] Notification nouvelle offre haute compatibilité
- [ ] Notification document prêt
- [ ] Notification rappel événement

### 8.3 Préférences notifications

- [ ] Activer/désactiver par type
- [ ] Fréquence digest (quotidien/hebdo/jamais)
- [ ] Heures de notification (pas la nuit)
- [ ] Seuil de score pour alertes

---

## Phase 9 : Performance et Scalabilité

### 9.1 Caching

- [ ] Redis pour cache API
- [ ] Cache des profils analysés
- [ ] Cache des scores de matching
- [ ] Invalidation intelligente

### 9.2 Optimisations

- [ ] Pagination sur toutes les listes
- [ ] Lazy loading des composants lourds
- [ ] Optimisation des requêtes SQL (EXPLAIN)
- [ ] Compression des réponses API
- [ ] CDN pour assets statiques

### 9.3 Monitoring

- [ ] Sentry pour error tracking
- [ ] Logs structurés (Pino/Winston)
- [ ] Métriques applicatives (Prometheus)
- [ ] Dashboard Grafana
- [ ] Alertes sur erreurs critiques

---

## Phase 10 : Mobile et PWA

### 10.1 PWA

- [ ] Manifest.json
- [ ] Service Worker
- [ ] Offline mode basique
- [ ] Installation sur écran d'accueil
- [ ] Splash screen

### 10.2 Responsive

- [ ] Audit mobile de toutes les pages
- [ ] Navigation mobile (bottom nav)
- [ ] Gestures tactiles
- [ ] Optimisation images (responsive)

---

## Considérations Techniques

### Stack technique à ajouter

| Besoin | Solution recommandée |
|--------|---------------------|
| Queue de jobs | BullMQ + Redis |
| Scraping | Puppeteer / Playwright |
| PDF | @react-pdf/renderer |
| Email | Resend / SendGrid |
| Storage fichiers | Cloudflare R2 / AWS S3 |
| Cache | Redis |
| WebSocket | Socket.io / ws |
| Monitoring | Sentry + Grafana |

### Variables d'environnement à ajouter

```env
# Redis
REDIS_URL=redis://localhost:6379

# Storage
S3_BUCKET=curicuflow-documents
S3_REGION=eu-west-3
S3_ACCESS_KEY=xxx
S3_SECRET_KEY=xxx

# Email
RESEND_API_KEY=xxx
EMAIL_FROM=noreply@curicuflow.com

# OAuth
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
LINKEDIN_CLIENT_ID=xxx
LINKEDIN_CLIENT_SECRET=xxx

# France Travail API
FRANCE_TRAVAIL_CLIENT_ID=xxx
FRANCE_TRAVAIL_CLIENT_SECRET=xxx

# Push Notifications
VAPID_PUBLIC_KEY=xxx
VAPID_PRIVATE_KEY=xxx
```

---

## Modèle de Pricing Suggéré

| Plan | Prix | Limites |
|------|------|---------|
| **Gratuit** | 0€ | 5 générations/mois, recherche manuelle uniquement |
| **Pro** | 9.99€/mois | 50 générations/mois, recherche auto, 3 alertes |
| **Premium** | 19.99€/mois | Générations illimitées, toutes sources, priorité |

---

## Estimation des Coûts

| Service | Coût estimé/mois |
|---------|------------------|
| OpenAI API | 50-200€ (selon usage) |
| PostgreSQL (managed) | 20-50€ |
| Redis (managed) | 10-30€ |
| Serveur (VPS) | 20-100€ |
| Storage (R2/S3) | 5-20€ |
| Email (Resend) | 0-20€ |
| **Total** | **105-420€/mois** |

---

## Priorité d'implémentation

1. **P0 - Critique** : CV Builder, France Travail API, Génération auto
2. **P1 - Important** : Dashboard complet, Export PDF, Filtres
3. **P2 - Nice to have** : OAuth, Indeed/WTTJ scraping, Notifications push
4. **P3 - Futur** : Mobile app native, IA coaching entretien

---

*Dernière mise à jour : Janvier 2026*

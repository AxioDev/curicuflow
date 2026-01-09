-- Enable pgvector extension for vector similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create locales enum
DO $$ BEGIN
    CREATE TYPE locale AS ENUM ('fr-FR', 'en-US');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create chunk_type enum
DO $$ BEGIN
    CREATE TYPE chunk_type AS ENUM (
        'experience',
        'skill',
        'education',
        'summary',
        'project',
        'certification',
        'language',
        'other'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create application_status enum
DO $$ BEGIN
    CREATE TYPE application_status AS ENUM (
        'draft',
        'generated',
        'sent',
        'interview',
        'rejected',
        'accepted'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255),
    name VARCHAR(255),
    preferred_locale locale NOT NULL DEFAULT 'fr-FR',
    api_key VARCHAR(64) UNIQUE,
    email_verified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS users_email_idx ON users(email);
CREATE INDEX IF NOT EXISTS users_api_key_idx ON users(api_key);

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    raw_cv_text TEXT,
    parsed_data JSONB,
    locale locale NOT NULL DEFAULT 'fr-FR',
    last_analyzed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS profiles_user_id_idx ON profiles(user_id);

-- Profile chunks table (RAG)
CREATE TABLE IF NOT EXISTS profile_chunks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    chunk_type chunk_type NOT NULL,
    content TEXT NOT NULL,
    locale locale NOT NULL DEFAULT 'fr-FR',
    embedding vector(1536),
    embedding_model VARCHAR(100),
    metadata JSONB,
    confidence REAL DEFAULT 1.0,
    source_reference TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS profile_chunks_profile_id_idx ON profile_chunks(profile_id);
CREATE INDEX IF NOT EXISTS profile_chunks_chunk_type_idx ON profile_chunks(chunk_type);
CREATE INDEX IF NOT EXISTS profile_chunks_locale_idx ON profile_chunks(locale);

-- Create vector index for similarity search
CREATE INDEX IF NOT EXISTS profile_chunks_embedding_idx ON profile_chunks
USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Jobs table
CREATE TABLE IF NOT EXISTS jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    company VARCHAR(255),
    location VARCHAR(255),
    description TEXT NOT NULL,
    detected_locale locale NOT NULL DEFAULT 'fr-FR',
    source_url TEXT,
    normalized_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS jobs_user_id_idx ON jobs(user_id);
CREATE INDEX IF NOT EXISTS jobs_company_idx ON jobs(company);

-- Job chunks table (RAG)
CREATE TABLE IF NOT EXISTS job_chunks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    chunk_type chunk_type NOT NULL,
    content TEXT NOT NULL,
    detected_locale locale NOT NULL DEFAULT 'fr-FR',
    normalized_content JSONB,
    embedding vector(1536),
    embedding_model VARCHAR(100),
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS job_chunks_job_id_idx ON job_chunks(job_id);
CREATE INDEX IF NOT EXISTS job_chunks_locale_idx ON job_chunks(detected_locale);

-- Create vector index for similarity search
CREATE INDEX IF NOT EXISTS job_chunks_embedding_idx ON job_chunks
USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Applications table
CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
    profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    status application_status NOT NULL DEFAULT 'draft',
    target_locale locale NOT NULL DEFAULT 'fr-FR',
    generated_cv TEXT,
    generated_cover_letter TEXT,
    match_score REAL,
    match_explanation JSONB,
    traceability JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS applications_user_id_idx ON applications(user_id);
CREATE INDEX IF NOT EXISTS applications_job_id_idx ON applications(job_id);
CREATE INDEX IF NOT EXISTS applications_status_idx ON applications(status);

-- Prompt templates table
CREATE TABLE IF NOT EXISTS prompt_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    version INTEGER NOT NULL,
    locale locale NOT NULL DEFAULT 'fr-FR',
    content TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(name, version, locale)
);

CREATE INDEX IF NOT EXISTS prompt_templates_active_idx ON prompt_templates(is_active);

-- Sessions table (short-term memory)
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    locale locale NOT NULL DEFAULT 'fr-FR',
    context JSONB,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);

-- Outcome feedback table
CREATE TABLE IF NOT EXISTS outcome_feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    outcome VARCHAR(50) NOT NULL,
    feedback_text TEXT,
    interview_stages INTEGER,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS outcome_feedback_application_id_idx ON outcome_feedback(application_id);

-- Update trigger for updated_at columns
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at
    BEFORE UPDATE ON jobs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at
    BEFORE UPDATE ON applications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sessions_updated_at
    BEFORE UPDATE ON sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

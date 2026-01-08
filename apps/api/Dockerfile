# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

# Copy workspace files
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY tsconfig.base.json turbo.json ./

# Copy package files
COPY packages/i18n/package.json ./packages/i18n/
COPY packages/llm-providers/package.json ./packages/llm-providers/
COPY packages/db/package.json ./packages/db/
COPY packages/rag/package.json ./packages/rag/
COPY packages/prompts/package.json ./packages/prompts/
COPY packages/memory/package.json ./packages/memory/
COPY packages/mcp-servers/package.json ./packages/mcp-servers/
COPY packages/agents/package.json ./packages/agents/
COPY apps/api/package.json ./apps/api/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY packages ./packages
COPY apps/api ./apps/api

# Build all packages
RUN pnpm build

# Production stage
FROM node:20-alpine AS runner

WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

# Copy built files and node_modules
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/api ./apps/api
COPY --from=builder /app/package.json ./
COPY --from=builder /app/pnpm-workspace.yaml ./

# Set environment
ENV NODE_ENV=production
ENV API_PORT=3001

EXPOSE 3001

WORKDIR /app/apps/api

CMD ["node", "dist/server.js"]

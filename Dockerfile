# Stage 1: Build
FROM node:18-alpine AS builder

WORKDIR /app

# Install dependencies (including devDependencies for build)
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Build TypeScript to dist/
RUN npm run build

# Stage 2: Production
FROM node:18-alpine

WORKDIR /app

# Install only production dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy built artifacts from builder
COPY --from=builder /app/dist ./dist
# Copy DML/Schema/Policies if they are loaded from file (though we use DB mostly, policy loader checks file)
COPY --from=builder /app/policies.json ./policies.json 2>/dev/null || :
# Copy Schema SQL for init
COPY --from=builder /app/src/db/schema.sql ./dist/db/
COPY --from=builder /app/src/audit/schema.sql ./dist/audit/

# Create non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# Environment defaults
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

# Start Proxy
CMD ["node", "dist/proxy/server.js"]

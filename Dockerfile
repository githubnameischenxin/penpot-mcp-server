# Multi-stage build for Penpot MCP Server
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies (ignore scripts since src is not copied yet)
RUN npm ci --ignore-scripts

# Copy source files
COPY src ./src

# Build
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV HTTP_HOST=0.0.0.0
ENV HTTP_PORT=3000

# Copy package files
COPY package*.json ./

# Copy built files from builder first
COPY --from=builder /app/dist ./dist

# Install production dependencies only (ignore scripts since we already have built files)
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", "const mode = process.env.TRANSPORT || 'stdio'; if (mode !== 'http') process.exit(0); fetch('http://127.0.0.1:' + (process.env.HTTP_PORT || '3000') + '/health').then((res) => process.exit(res.ok ? 0 : 1)).catch(() => process.exit(1));"]

# Run the server
CMD ["node", "dist/index.js"]

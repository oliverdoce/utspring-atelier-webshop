# ==========================================
# UTSPRINGATELIER.SE - BACKEND DOCKERFILE FOR FLY.IO
# ==========================================

FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files (correct path!)
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy the rest of the backend source code
COPY . .

# Create a non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port (Fly.io default)
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:8080/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start server
CMD ["npm", "start"]


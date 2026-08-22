# Frontend Dockerfile - House of Ravana Digital Sanctuary
FROM node:18-alpine AS builder

# Set environment variables
ENV NODE_ENV=production
ENV VITE_API_BASE=/
ENV VITE_API_URL=/

# Set work directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY . .

# Build application
RUN npm run build

# Production stage
FROM nginx:1.25-alpine

# Copy built assets
COPY --from=builder /app/dist /var/www/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Add health check
RUN echo '#!/bin/sh\nwget -qO- http://localhost/health || exit 1' > /app/health_check.sh && \
    chmod +x /app/health_check.sh

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD /app/health_check.sh

# Start nginx
CMD ["nginx", "-g", "daemon off;"]

# Simple production container for Top2000 viewer
FROM oven/bun:1-alpine

# Create app directory
WORKDIR /app

# Set timezone
RUN apk add --no-cache tzdata
ENV TZ=Europe/Amsterdam

# Install prod dependencies first for better caching
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

# Copy source
COPY . .

# Ensure app files are owned by the non-root runtime user
RUN chown -R bun:bun /app

# Use non-root user provided by the base image
USER bun

# Expose HTTP port as defined in config.json (default 3000)
EXPOSE 3000

ENV NODE_ENV=production
CMD ["bun", "src/index.js"]

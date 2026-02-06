FROM oven/bun:1

WORKDIR /app

# Copy dependency files
COPY package.json bun.lock ./
COPY packages/client/package.json ./packages/client/
COPY packages/server/package.json ./packages/server/
COPY packages/crawler/package.json ./packages/crawler/

# Install dependencies
RUN bun install

# Copy source code
COPY . .

# Expose ports
EXPOSE 3000 5173

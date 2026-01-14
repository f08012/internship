# Multi-stage build for the server
FROM node:18-alpine AS builder
WORKDIR /app

# Install deps
COPY package.json tsconfig.json ./
RUN npm install

# Build
COPY src ./src
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app

# Install production deps only
COPY package.json ./
RUN npm install --omit=dev

# Copy compiled output
COPY --from=builder /app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/index.js"]

FROM node:22-slim

WORKDIR /app

# Install all dependencies (vite is needed to build the frontend bundle)
COPY package.json ./
RUN npm install --no-audit --no-fund

# Copy project source and build the production frontend into /app/dist
# Leave VITE_API_BASE_URL empty to serve frontend + backend together on one host (Hyperlift)
COPY . .
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# Ensure writable fallback directories exist for ephemeral containers (Hyperlift / Render Free)
ENV NODE_ENV=production
ENV PORT=8080
ENV VIDEO_STORAGE_DIR=/tmp/bitacorner-videos
ENV GDRIVE_STORAGE_DIR=/tmp/bitacorner-gdrive-store
ENV PUSH_STORAGE_DIR=/tmp/bitacorner-push-store
RUN mkdir -p /tmp/bitacorner-videos /tmp/bitacorner-gdrive-store /tmp/bitacorner-push-store && chmod -R 777 /tmp/bitacorner-videos /tmp/bitacorner-gdrive-store /tmp/bitacorner-push-store

EXPOSE 8080

CMD ["node", "server.ts"]

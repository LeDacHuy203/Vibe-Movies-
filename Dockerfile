# ==============================================================================
# Multi-stage Dockerfile cho VibeMovies (React 19 + TypeScript + Vite)
# - Chỉ cần Docker để build & chạy, không cần cài Node.js/npm trên máy host
# - Production image chạy Nginx non-root (UID 101), nhẹ và an toàn
# - Tiêm biến môi trường ở runtime qua /docker-entrypoint.d/40-env-config.sh
# ==============================================================================

FROM node:22.14-alpine AS base
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# --- Development stage (Hot Reload với Vite trong Docker) ---
FROM base AS dev
COPY . .
RUN chown -R node:node /app
USER node
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]

# --- Builder stage (Typecheck + Production bundle) ---
FROM base AS builder
COPY . .
RUN npm run build

# --- Production stage (Nginx unprivileged, non-root) ---
FROM nginxinc/nginx-unprivileged:1.27-alpine AS production

USER root
COPY --chown=nginx:nginx docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=nginx:nginx docker/40-env-config.sh /docker-entrypoint.d/40-env-config.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-env-config.sh \
    && chmod 0755 /docker-entrypoint.d/40-env-config.sh

COPY --from=builder --chown=nginx:nginx /app/dist /usr/share/nginx/html

USER 101
EXPOSE 8080
STOPSIGNAL SIGQUIT

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]

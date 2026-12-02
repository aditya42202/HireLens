FROM node:18-alpine AS builder
WORKDIR /workspace

# Copy repo and install frontend deps, build frontend
COPY frontend ./frontend
WORKDIR /workspace/frontend
# Use npm install to be compatible if package-lock is absent
RUN npm install && npm run build

## Build backend
FROM node:18-alpine AS backend
WORKDIR /app
COPY backend/package.json backend/package-lock.json* ./
# Use npm install --production when lockfile missing
RUN if [ -f package-lock.json ]; then npm ci --production; else npm install --production; fi
COPY backend ./backend
COPY --from=builder /workspace/frontend/build ./frontend/build
WORKDIR /app/backend

ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "server.js"]

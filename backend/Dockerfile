# ---- Backend image (Node.js / Express) ----
FROM node:20-alpine

ENV NODE_ENV=production
WORKDIR /app

# Copy manifests first to leverage Docker layer caching
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY src ./src

# Run as the non-root "node" user
USER node
EXPOSE 3000

CMD ["node", "src/server.js"]

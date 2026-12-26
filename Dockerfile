FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --chown=node:node public ./public
COPY --chown=node:node src ./src
RUN mkdir -p /app/data && chown node:node /app/data
ENV NODE_ENV=production
ENV PORT=10000
USER node
EXPOSE 10000
CMD ["node", "src/server.mjs"]

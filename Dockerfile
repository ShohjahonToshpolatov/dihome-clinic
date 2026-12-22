FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --chown=node:node src ./src
COPY --chown=node:node public ./public
RUN mkdir -p data backups && chown -R node:node data backups
USER node
ENV HOST=0.0.0.0 PORT=5081
EXPOSE 5081
CMD ["node", "src/server.mjs"]

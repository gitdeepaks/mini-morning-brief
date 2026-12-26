# One image for the migrations, the import, the API and the web app. docker-compose.yml picks the command.
FROM node:24-alpine
WORKDIR /app
RUN chown node:node /app
USER node

# Installing also generates the Prisma client and builds the contracts, so the source is needed first.
COPY --chown=node:node . .
RUN --mount=type=cache,target=/home/node/.npm,uid=1000,gid=1000 npm ci --no-audit --no-fund
RUN npm run build

FROM node:26-alpine AS deps
ARG NPM_REGISTRY=https://registry.npmjs.org/
ARG NPM_AUTH=
WORKDIR /app
COPY package*.json ./
RUN if [ -n "$NPM_AUTH" ]; then printf 'registry=%s\n//%s:_auth=%s\nalways-auth=true\n' "$NPM_REGISTRY" "${NPM_REGISTRY#*//}" "$NPM_AUTH" > .npmrc; fi \
 && npm ci --omit=dev && rm -f .npmrc

FROM node:26-alpine
RUN apk upgrade --no-cache \
 && rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY src ./src
ENV PORT=3000
EXPOSE 3000
CMD ["node", "src/server.js"]

# AtLapse API (src/back/src/atlapse) in development mode, with reload.
# Built from the repo root so the shared contract (packages/contract) is in the image.
FROM node:22-alpine
RUN apk add --no-cache curl
WORKDIR /repo
COPY packages/contract/package*.json packages/contract/
RUN cd packages/contract && npm ci
COPY src/back/package*.json src/back/
RUN cd src/back && npm ci && npm cache clean --force
COPY packages/contract packages/contract
COPY src/back src/back
WORKDIR /repo/src/back
EXPOSE 4100
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD curl -fs http://localhost:4100/health || exit 1
CMD ["npm", "run", "atlapse:dev"]

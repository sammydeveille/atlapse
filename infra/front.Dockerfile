# AtLapse front end (Next.js) in development mode, with reload.
# Built from the repo root so the shared contract (packages/contract) is in the image.
FROM node:22-alpine
WORKDIR /repo
COPY packages/contract/package*.json packages/contract/
RUN cd packages/contract && npm ci
COPY src/front/package*.json src/front/
RUN cd src/front && npm ci && npm cache clean --force
COPY packages/contract packages/contract
COPY src/front src/front
WORKDIR /repo/src/front
EXPOSE 3000
CMD ["npm", "run", "dev"]

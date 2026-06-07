FROM alpine AS base

COPY .bun-version .bun-version

ENV BUN_INSTALL=/root/.bun
ENV PATH=${BUN_INSTALL}/bin:${PATH}

RUN apk add --no-cache bash curl libgcc libstdc++
RUN curl -fsSL https://bun.com/install | bash -s "bun-v$(cat .bun-version)"

FROM base AS builder

ARG PROJECT_NAME="compiler"

WORKDIR /app

COPY bun.lock bun.lock
COPY package.json package.json
COPY $PROJECT_NAME $PROJECT_NAME

ARG BUN_INSTALL_FLAGS="--production --frozen-lockfile"

RUN bun install $BUN_INSTALL_FLAGS && cd /app/$PROJECT_NAME && bun install $BUN_INSTALL_FLAGS
RUN bun run /app/$PROJECT_NAME/src/@dynamics/generate.ts
RUN bun build /app/$PROJECT_NAME/src/index.ts --compile --minify --bytecode --outfile=/app/dist/bin --format=esm --target=bun --tsconfig-override=/app/$PROJECT_NAME/tsconfig.json

COPY $PROJECT_NAME/src/payload.json /app/dist/payload.json

FROM alpine

RUN addgroup -S app && adduser -S app -G app
RUN apk add --no-cache libgcc libstdc++

WORKDIR /app

COPY --chown=app:app --from=builder /app/dist /app

ENV PAYLOAD_PATH=/app/payload.json

CMD [ "/app/bin" ]

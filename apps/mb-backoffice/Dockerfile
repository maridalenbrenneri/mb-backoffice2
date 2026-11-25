# Deploy from this app directory:
#   cd apps/mb-backoffice && fly deploy

FROM oven/bun:1.4-debian AS base

ENV NODE_ENV=production

# openssl: database connections
# curl: supercronic install + cron job HTTP triggers
# ca-certificates: HTTPS downloads
# tzdata: CRON_TZ=Europe/Oslo
# python3/make/g++: native modules (bcrypt)
RUN apt-get update && apt-get install -y openssl curl ca-certificates tzdata python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

# Latest releases: https://github.com/aptible/supercronic/releases
ENV SUPERCRONIC_VERSION=v0.2.49
RUN set -eux; \
  arch="$(uname -m)"; \
  case "$arch" in \
    x86_64) supercronic_arch=amd64; sha=e63c11a9726b775a6a11801e81af4f3fb926aa68 ;; \
    aarch64) supercronic_arch=arm64; sha=0b6c5bb743e0b0dafed1132198c81807927ac413 ;; \
    *) echo "unsupported architecture: $arch" >&2; exit 1 ;; \
  esac; \
  supercronic="supercronic-linux-${supercronic_arch}"; \
  url="https://github.com/aptible/supercronic/releases/download/${SUPERCRONIC_VERSION}/${supercronic}"; \
  curl -fsSLO --retry 5 --retry-delay 2 --retry-all-errors "$url"; \
  echo "${sha}  ${supercronic}" | sha1sum -c -; \
  chmod +x "$supercronic"; \
  mv "$supercronic" "/usr/local/bin/${supercronic}"; \
  ln -sf "/usr/local/bin/${supercronic}" /usr/local/bin/supercronic

# Install all dependencies (including dev) for build
FROM base AS deps

WORKDIR /myapp

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Production dependencies only
FROM base AS production-deps

WORKDIR /myapp

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

# Build the app
FROM base AS build

WORKDIR /myapp

COPY --from=deps /myapp/node_modules /myapp/node_modules
COPY . .
RUN bun run build

# Final production image
FROM base

ENV PORT="8080"
ENV NODE_ENV="production"
# Fly machines reach Managed Postgres over IPv6
ENV NODE_OPTIONS="--dns-result-order=ipv6first"

WORKDIR /myapp

COPY --from=production-deps /myapp/node_modules /myapp/node_modules
COPY --from=build /myapp/build /myapp/build
COPY --from=build /myapp/public /myapp/public
COPY . .
RUN chmod +x /myapp/scripts/run-job.sh

EXPOSE 8080

CMD ["bun", "run", "start"]

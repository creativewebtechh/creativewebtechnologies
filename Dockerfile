FROM node:20-alpine AS frontend-build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig*.json vite.config.ts tailwind.config.js postcss.config.js index.html ./
COPY src ./src
COPY public ./public

RUN npm run build

FROM php:8.2-cli-alpine

RUN apk add --no-cache curl-dev oniguruma-dev \
    && docker-php-ext-install pdo_mysql curl mbstring

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app

COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-interaction --optimize-autoloader

COPY backend/src ./src
COPY backend/database ./database
COPY backend/public ./public
COPY --from=frontend-build /app/dist ./dist

COPY railway-router.php ./router.php
COPY docker-entrypoint.sh ./docker-entrypoint.sh

ENV PORT=8080
EXPOSE 8080

CMD ["sh", "/app/docker-entrypoint.sh"]

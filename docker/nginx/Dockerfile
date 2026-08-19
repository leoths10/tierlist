# ---- Étape 1 : build du front React ----
FROM node:22-alpine AS front-build
WORKDIR /app
COPY front/package.json front/package-lock.json ./
RUN npm ci
COPY front/ ./
RUN npm run build

# ---- Étape 2 : nginx + assets front + public/ de Laravel ----
FROM nginx:1.27-alpine

COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=front-build /app/dist /usr/share/nginx/front
COPY back/public /var/www/html/public

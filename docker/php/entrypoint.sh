#!/bin/sh
set -e

cd /var/www/html

echo "[entrypoint] waiting for database ${DB_HOST}:${DB_PORT}..."
until php -r "new PDO('pgsql:host=${DB_HOST};port=${DB_PORT};dbname=${DB_DATABASE}', '${DB_USERNAME}', '${DB_PASSWORD}');" 2>/dev/null; do
    sleep 1
done
echo "[entrypoint] database is up"

if [ -z "${APP_KEY}" ]; then
    echo "[entrypoint] WARNING: APP_KEY is empty, generating an ephemeral one"
    export APP_KEY="base64:$(head -c 32 /dev/urandom | base64)"
fi

php artisan migrate --force
# Pas de storage:link : le dossier public/storage est fourni côté nginx
# par le volume partagé storage-data (voir docker-compose.yml).

php artisan config:cache
php artisan route:cache

chown -R www-data:www-data storage bootstrap/cache

exec "$@"

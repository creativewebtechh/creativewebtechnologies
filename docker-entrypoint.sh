#!/bin/sh
set -e

php /app/database/migrate.php || echo "Migration failed; starting web server anyway"

if [ -n "${ADMIN_PASSWORD:-}" ]; then
  php /app/database/seed_admin.php
fi

exec php -d post_max_size=25M -d upload_max_filesize=25M -d memory_limit=256M -S "0.0.0.0:${PORT:-8080}" -t /app/dist /app/router.php

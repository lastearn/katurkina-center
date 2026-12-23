#!/usr/bin/env bash
# Ставится в /usr/local/bin/katurkina-update, запускается таймером раз в минуту.
# Подтягивает сайт из GitHub и применяет настройки сервера, если что-то изменилось.
set -e
# каталог принадлежит www-data, а запускаем от root — разрешаем git работать с ним
export HOME="${HOME:-/root}"
git config --system --get-all safe.directory 2>/dev/null | grep -qx /var/www/katurkina-center \
  || git config --system --add safe.directory /var/www/katurkina-center
cd /var/www/katurkina-center
git fetch -q --depth 1 origin main
NEW=$(git rev-parse origin/main)
APPLIED=$(cat /var/lib/katurkina/applied 2>/dev/null || true)
if [ "$(git rev-parse HEAD)" != "$NEW" ]; then
  git reset -q --hard origin/main
  chown -R www-data:www-data /var/www/katurkina-center
  logger -t katurkina-update "обновлено до $(git rev-parse --short HEAD)"
fi
if [ "$APPLIED" != "$NEW" ]; then
  mkdir -p /var/lib/katurkina
  bash tools/server/apply.sh && echo "$NEW" > /var/lib/katurkina/applied
  # обновляем и сам себя
  cmp -s tools/server/updater.sh /usr/local/bin/katurkina-update || install -m 755 tools/server/updater.sh /usr/local/bin/katurkina-update
fi

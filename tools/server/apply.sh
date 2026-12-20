#!/usr/bin/env bash
# Применяет настройки сервера из репозитория. Запускается автоматически после каждого обновления.
set -euo pipefail
R=/var/www/katurkina-center/tools/server

# файл с токеном бота (заполняется вручную, в репозиторий не попадает)
mkdir -p /etc/katurkina && chmod 700 /etc/katurkina
if [ ! -f /etc/katurkina/bot.env ]; then
  printf 'BOT_TOKEN=\nBIND_CODE=\n' > /etc/katurkina/bot.env
fi
chmod 600 /etc/katurkina/bot.env

# сервис заявок
if ! cmp -s "$R/katurkina-leads.service" /etc/systemd/system/katurkina-leads.service; then
  cp "$R/katurkina-leads.service" /etc/systemd/system/katurkina-leads.service
  systemctl daemon-reload
  systemctl enable katurkina-leads
fi
systemctl restart katurkina-leads

# перезапуск сервиса при изменении токена
if [ ! -f /etc/systemd/system/katurkina-botenv.path ]; then
  cat > /etc/systemd/system/katurkina-botenv.path <<'EOT'
[Unit]
Description=Следить за изменением токена бота
[Path]
PathChanged=/etc/katurkina/bot.env
[Install]
WantedBy=multi-user.target
EOT
  cat > /etc/systemd/system/katurkina-botenv.service <<'EOT'
[Unit]
Description=Перезапуск сервиса заявок после изменения токена
[Service]
Type=oneshot
ExecStart=/usr/bin/systemctl restart katurkina-leads
EOT
  systemctl daemon-reload
  systemctl enable --now katurkina-botenv.path
fi

# nginx (не трогаем, если уже настроен HTTPS через certbot)
if ! grep -q 'managed by Certbot' /etc/nginx/sites-available/katurkina-center 2>/dev/null; then
  if ! cmp -s "$R/nginx.conf" /etc/nginx/sites-available/katurkina-center; then
    cp "$R/nginx.conf" /etc/nginx/sites-available/katurkina-center
    nginx -t && systemctl reload nginx
  fi
fi
logger -t katurkina-apply "настройки сервера применены"

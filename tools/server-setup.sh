#!/usr/bin/env bash
# Первичная настройка сервера для katurkina.center (Ubuntu).
# Запуск на сервере под root:
#   curl -fsSL https://raw.githubusercontent.com/lastearn/katurkina-center/main/tools/server-setup.sh | bash
# Что делает:
#   - ставит nginx, git, certbot;
#   - кладёт сайт из публичного репозитория в /var/www/katurkina-center;
#   - каждую минуту подтягивает свежую версию из GitHub (правки появляются на сайте сами);
#   - настраивает nginx: адреса /prices → prices.html, сжатие, кэш картинок;
#   - включает файрвол (SSH, HTTP, HTTPS).
set -euo pipefail

REPO=https://github.com/lastearn/katurkina-center.git
DIR=/var/www/katurkina-center

export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q nginx git certbot python3-certbot-nginx ufw

# --- код сайта ---
if [ ! -d "$DIR/.git" ]; then
  git clone --depth 1 "$REPO" "$DIR"
fi
chown -R www-data:www-data "$DIR"
git config --global --add safe.directory "$DIR"

# --- автообновление из GitHub раз в минуту ---
cat > /usr/local/bin/katurkina-update <<'EOF'
#!/usr/bin/env bash
set -e
cd /var/www/katurkina-center
git fetch -q --depth 1 origin main
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  git reset -q --hard origin/main
  chown -R www-data:www-data /var/www/katurkina-center
  logger -t katurkina-update "обновлено до $(git rev-parse --short HEAD)"
fi
EOF
chmod +x /usr/local/bin/katurkina-update

cat > /etc/systemd/system/katurkina-update.service <<'EOF'
[Unit]
Description=Обновление сайта katurkina.center из GitHub
[Service]
Type=oneshot
ExecStart=/usr/local/bin/katurkina-update
EOF

cat > /etc/systemd/system/katurkina-update.timer <<'EOF'
[Unit]
Description=Обновлять сайт katurkina.center каждую минуту
[Timer]
OnBootSec=30s
OnUnitActiveSec=60s
[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now katurkina-update.timer

# --- nginx ---
cat > /etc/nginx/sites-available/katurkina-center <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name katurkina.center www.katurkina.center _;

    root /var/www/katurkina-center/site;
    index index.html;
    charset utf-8;

    # служебные файлы репозитория не отдаём
    location ~ /\.(?!well-known) { deny all; }

    # /prices → prices.html, как было на Тильде
    location / {
        try_files $uri $uri.html $uri/ =404;
    }
    # старые адреса вида /index.html и /prices.html → без .html
    location ~ ^/(.+)\.html$ {
        try_files $uri =404;
    }

    location /assets/ {
        expires 30d;
        add_header Cache-Control "public";
        access_log off;
    }

    gzip on;
    gzip_comp_level 5;
    gzip_types text/css application/javascript application/json image/svg+xml text/plain;
}
EOF
ln -sf /etc/nginx/sites-available/katurkina-center /etc/nginx/sites-enabled/katurkina-center
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

# --- файрвол ---
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo
echo "ГОТОВО: сайт отвечает на http://$(curl -s -4 ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')/"

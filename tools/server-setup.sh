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
install -m 755 "$DIR/tools/server/updater.sh" /usr/local/bin/katurkina-update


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

# --- nginx, сервис заявок и прочие настройки ---
rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/katurkina-center /etc/nginx/sites-enabled/katurkina-center
bash "$DIR/tools/server/apply.sh"
mkdir -p /var/lib/katurkina && git -C "$DIR" rev-parse HEAD > /var/lib/katurkina/applied

# --- файрвол ---
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo
echo "ГОТОВО: сайт отвечает на http://$(curl -s -4 ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')/"

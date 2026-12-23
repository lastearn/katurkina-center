# общая часть сайта для http и https (подключается из nginx.conf и katurkina-ssl.conf)
root /var/www/katurkina-center/site;
index index.html;
charset utf-8;

location ~ /\.(?!well-known) { deny all; }

# приём заявок с форм → сервис katurkina-leads
location /api/ {
    include /var/www/katurkina-center/tools/server/nginx-cors.inc;
    proxy_pass http://127.0.0.1:8090;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header Host $host;
    client_max_body_size 32k;
}

location / {
    try_files $uri $uri.html $uri/ =404;
}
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

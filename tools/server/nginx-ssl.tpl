# создаётся apply.sh, когда есть сертификат для __HOST__
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name __HOST__;
    ssl_certificate /etc/letsencrypt/live/__HOST__/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/__HOST__/privkey.pem;
    root /var/www/katurkina-center/site;
    charset utf-8;
    location ~ /\.(?!well-known) { deny all; }
    location /api/ {
        include /var/www/katurkina-center/tools/server/nginx-cors.inc;
        proxy_pass http://127.0.0.1:8090;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header Host $host;
        client_max_body_size 32k;
    }
    location / { try_files $uri $uri.html $uri/ =404; }
}

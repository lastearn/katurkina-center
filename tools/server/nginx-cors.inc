# разрешаем тестовой копии на GitHub Pages отправлять заявки на сервер
if ($request_method = OPTIONS) {
    add_header Access-Control-Allow-Origin "https://lastearn.github.io" always;
    add_header Access-Control-Allow-Methods "POST, GET, OPTIONS" always;
    add_header Access-Control-Allow-Headers "Content-Type" always;
    add_header Access-Control-Max-Age 86400 always;
    return 204;
}
add_header Access-Control-Allow-Origin "https://lastearn.github.io" always;

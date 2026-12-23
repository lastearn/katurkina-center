# создаётся apply.sh: http → https для __DOMAIN__ и www
set $kr_r "";
if ($host ~* "(^|\.)__DOMAIN_RE__$") { set $kr_r "1"; }
if ($request_uri ~ "^/\.well-known/acme-challenge/") { set $kr_r ""; }
if ($kr_r = "1") { return 301 https://__DOMAIN__$request_uri; }

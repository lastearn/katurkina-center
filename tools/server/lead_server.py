#!/usr/bin/env python3
"""Приём заявок с сайта katurkina.center и отправка их в Telegram-бот.

- POST /api/lead (JSON) — заявка с формы «Обратная связь».
- Каждая заявка сохраняется в /var/lib/katurkina/leads.jsonl (на сервере в России).
- Сообщение уходит всем, кто подключён к боту (admins.json).
- Подключение к боту: первый, кто напишет боту /start, становится получателем заявок.
  Добавить ещё людей: в файле /etc/katurkina/bot.env задать BIND_CODE=секретное_слово,
  тогда человек пишет боту «/start секретное_слово».
  Или EXTRA_ADMINS=ID1,ID2 в том же файле (Telegram ID; человек должен один раз нажать /start в боте).
- Токен бота: /etc/katurkina/bot.env → BOT_TOKEN=123:ABC (в репозиторий не попадает).
Только стандартная библиотека Python.
"""
import json, os, re, time, threading, urllib.request, urllib.parse, html, logging
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DATA = '/var/lib/katurkina'
LEADS = os.path.join(DATA, 'leads.jsonl')
ADMINS = os.path.join(DATA, 'admins.json')
PORT = int(os.environ.get('LEAD_PORT', '8090'))
logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
log = logging.getLogger('leads')
os.makedirs(DATA, exist_ok=True)
lock = threading.Lock()


def token():
    return os.environ.get('BOT_TOKEN', '').strip()


def tg(method, params, timeout=20):
    url = 'https://api.telegram.org/bot%s/%s' % (token(), method)
    data = urllib.parse.urlencode(params).encode()
    with urllib.request.urlopen(urllib.request.Request(url, data=data), timeout=timeout) as r:
        return json.loads(r.read().decode())


def extra_admins():
    """Получатели из /etc/katurkina/bot.env: EXTRA_ADMINS=123,456 (Telegram ID через запятую)."""
    out = []
    for x in os.environ.get('EXTRA_ADMINS', '').replace(' ', '').split(','):
        if x.lstrip('-').isdigit():
            out.append(int(x))
    return out


def load_admins():
    try:
        with open(ADMINS) as f:
            a = json.load(f)
    except Exception:
        a = []
    for x in extra_admins():
        if x not in a:
            a.append(x)
    return a


def save_admins(a):
    with open(ADMINS, 'w') as f:
        json.dump(a, f)
    os.chmod(ADMINS, 0o600)


def esc(s):
    return html.escape(s or '', quote=False)


def lead_text(d):
    lines = ['<b>Новая заявка с сайта</b>']
    if d.get('name'):
        lines.append('👤 Имя: ' + esc(d['name']))
    if d.get('phone'):
        lines.append('📞 Телефон: ' + esc(d['phone']))
    if d.get('telegram'):
        u = d['telegram'].lstrip('@')
        if re.fullmatch(r'[A-Za-z0-9_]{4,32}', u):
            lines.append('✈️ Telegram: @' + u)
        else:
            lines.append('✈️ Telegram: ' + esc(d['telegram']))
    if d.get('message'):
        lines.append('💬 ' + esc(d['message']))
    if d.get('extra'):
        for k, v in d['extra'].items():
            lines.append('• %s: %s' % (esc(k), esc(v)))
    if d.get('page'):
        lines.append('🔗 Страница: ' + esc(d['page']))
    lines.append('🕒 ' + time.strftime('%d.%m.%Y %H:%M', time.localtime(d['ts'])))
    return '\n'.join(lines)


def send_pending():
    """Отправляет в Telegram все заявки, которые ещё не ушли."""
    if not token():
        return
    admins = load_admins()
    if not admins:
        return
    with lock:
        try:
            with open(LEADS) as f:
                rows = [json.loads(l) for l in f if l.strip()]
        except FileNotFoundError:
            return
        changed = False
        for d in rows:
            if d.get('sent') and 'sent_to' not in d:
                continue  # старые заявки до учёта по получателям
            if d.get('sent') and time.time() - d.get('ts', 0) > 86400:
                continue  # досылаем опоздавшим получателям только заявки за последние сутки
            # каждому получателю — один раз; кто ещё не нажал /start в боте, получит позже
            sent_to = d.setdefault('sent_to', [])
            for chat in admins:
                if chat in sent_to:
                    continue
                try:
                    tg('sendMessage', {'chat_id': chat, 'text': lead_text(d), 'parse_mode': 'HTML',
                                       'disable_web_page_preview': 'true'})
                    sent_to.append(chat)
                    changed = True
                except Exception as e:
                    log.warning('telegram send to %s failed: %s', chat, e)
            if sent_to and not d.get('sent'):
                d['sent'] = True
                changed = True
        if changed:
            tmp = LEADS + '.tmp'
            with open(tmp, 'w') as f:
                for d in rows:
                    f.write(json.dumps(d, ensure_ascii=False) + '\n')
            os.chmod(tmp, 0o600)
            os.replace(tmp, LEADS)


def poll_bot():
    """Слушает бота: /start подключает получателя заявок."""
    offset = 0
    while True:
        if not token():
            time.sleep(30)
            continue
        try:
            r = tg('getUpdates', {'offset': offset, 'timeout': 50}, timeout=60)
            for u in r.get('result', []):
                offset = u['update_id'] + 1
                m = u.get('message') or {}
                chat = (m.get('chat') or {}).get('id')
                text = (m.get('text') or '').strip()
                if not chat or not text.startswith('/start'):
                    continue
                admins = load_admins()
                code = os.environ.get('BIND_CODE', '').strip()
                arg = text[6:].strip()
                if chat in admins:
                    msg = 'Вы уже получаете заявки с сайта katurkina.center ✅'
                elif not admins or (code and arg == code):
                    admins.append(chat)
                    save_admins(admins)
                    msg = 'Готово! Сюда будут приходить заявки с сайта katurkina.center ✅'
                    log.info('admin added: %s', chat)
                else:
                    msg = 'Это служебный бот центра Katurkina Center.'
                tg('sendMessage', {'chat_id': chat, 'text': msg})
            send_pending()
        except Exception as e:
            log.warning('poll error: %s', e)
            time.sleep(10)


def retry_loop():
    while True:
        time.sleep(60)
        try:
            send_pending()
        except Exception as e:
            log.warning('retry error: %s', e)


hits = {}


def limited(ip):
    now = time.time()
    h = [t for t in hits.get(ip, []) if now - t < 600]
    h.append(now)
    hits[ip] = h
    return len(h) > 6


def clean(v, n):
    v = v if isinstance(v, str) else ''
    return re.sub(r'[\x00-\x08\x0b-\x1f]', '', v).strip()[:n]


class H(BaseHTTPRequestHandler):
    def reply(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_POST(self):
        if self.path.split('?')[0] != '/api/lead':
            return self.reply(404, {'ok': False})
        ip = self.headers.get('X-Real-IP') or self.client_address[0]
        try:
            n = int(self.headers.get('Content-Length') or 0)
            if n > 20000:
                return self.reply(413, {'ok': False})
            d = json.loads(self.rfile.read(n).decode() or '{}')
        except Exception:
            return self.reply(400, {'ok': False, 'error': 'bad json'})
        if clean(d.get('website'), 100):          # ловушка для спам-ботов
            return self.reply(200, {'ok': True})
        if limited(ip):
            return self.reply(429, {'ok': False, 'error': 'Слишком много заявок, попробуйте позже'})
        lead = {
            'ts': int(time.time()),
            'name': clean(d.get('name'), 100),
            'phone': clean(d.get('phone'), 40),
            'telegram': clean(d.get('telegram'), 64),
            'message': clean(d.get('message'), 2000),
            'page': clean(d.get('page'), 300),
            'form': clean(d.get('form'), 60),
            'ip': ip,
        }
        extra = d.get('extra') if isinstance(d.get('extra'), dict) else {}
        lead['extra'] = {clean(k, 40): clean(v, 300) for k, v in list(extra.items())[:8] if clean(v, 300)}
        if len(re.sub(r'\D', '', lead['phone'])) < 10 and not lead['telegram']:
            return self.reply(422, {'ok': False, 'error': 'Укажите телефон'})
        with lock:
            with open(LEADS, 'a') as f:
                f.write(json.dumps(lead, ensure_ascii=False) + '\n')
            os.chmod(LEADS, 0o600)
        threading.Thread(target=send_pending, daemon=True).start()
        log.info('lead saved from %s', ip)
        return self.reply(200, {'ok': True})

    def do_GET(self):
        if self.path.split('?')[0] == '/api/health':
            return self.reply(200, {'ok': True, 'bot': bool(token()), 'admins': len(load_admins())})
        return self.reply(404, {'ok': False})

    def log_message(self, *a):
        pass


if __name__ == '__main__':
    threading.Thread(target=poll_bot, daemon=True).start()
    threading.Thread(target=retry_loop, daemon=True).start()
    log.info('listening on 127.0.0.1:%d, bot token %s', PORT, 'set' if token() else 'NOT set')
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()

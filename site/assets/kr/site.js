/* Общие доработки сайта Katurkina Center (подключается на всех страницах). */
(function () {
  /* Телефон и планшет (до 980px): при прокрутке вниз шапка вместе с гирляндой
     и значком сертификата уезжает вверх, при прокрутке вверх — возвращается. */
  var css = document.createElement('style');
  css.textContent =
    '@media screen and (max-width:980px){' +
    '.kc-head,#rec556001028{transition:transform .3s ease,opacity .3s ease;will-change:transform}' +
    'html.kr-scrolled .kc-head{transform:translateY(calc(-100% - 50px))}' +
    'html.kr-scrolled #rec556001028{transform:translateY(-200px);opacity:0;pointer-events:none}' +
    '}';
  document.head.appendChild(css);

  var root = document.documentElement;
  var last = window.pageYOffset || 0;

  function menuOpen() {
    return !!document.querySelector('.kc-nav.kc-open, .kc-burger[aria-expanded="true"], .t-menuburger-opened');
  }

  function onScroll() {
    var y = window.pageYOffset || 0;
    if (y < 10 || menuOpen()) root.classList.remove('kr-scrolled');
    else if (y > last + 4) root.classList.add('kr-scrolled');
    else if (y < last - 4) root.classList.remove('kr-scrolled');
    last = y;
  }

  window.addEventListener('scroll', onScroll, { passive: true });
})();

/* Формы «Обратная связь»: заявки уходят в наш Telegram-бот через сервер (/api/lead),
   а не в Тильду. Добавляем необязательное поле «Telegram». */
(function () {
  var PHONE = '+7 919 960-55-99';
  // На тестовой копии (GitHub Pages) своего сервера нет — отправляем на сервер Beget по HTTPS
  var API = /github\.io$/.test(location.hostname)
    ? 'https://31-128-36-110.sslip.io/api/lead'
    : '/api/lead';

  function addTelegramField(form) {
    if (form.querySelector('[name="Telegram"]')) return;
    var name = form.querySelector('.t-input-group_nm');
    var phone = form.querySelector('.t-input-group_ph');
    var ref = phone || name;
    if (!name || !ref) return;
    var g = name.cloneNode(true);
    g.removeAttribute('data-input-lid');
    g.setAttribute('data-field-name', 'Telegram');
    g.className = g.className.replace('t-input-group_nm', 't-input-group_tg');
    var i = g.querySelector('input');
    i.name = 'Telegram';
    i.id = '';
    i.value = '';
    i.placeholder = 'Ваш Telegram, например @username (необязательно)';
    i.removeAttribute('data-tilda-req');
    i.removeAttribute('data-tilda-rule');
    i.removeAttribute('aria-required');
    i.removeAttribute('aria-describedby');
    i.setAttribute('autocomplete', 'off');
    i.classList.remove('js-tilda-rule');
    var err = g.querySelector('.t-input-error');
    if (err) err.remove();
    ref.parentNode.insertBefore(g, ref.nextSibling);
    // ловушка для спам-ботов: человек это поле не видит
    var hp = document.createElement('input');
    hp.type = 'text'; hp.name = 'website'; hp.tabIndex = -1; hp.autocomplete = 'off';
    hp.setAttribute('aria-hidden', 'true');
    hp.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.appendChild(hp);
  }

  function val(form, n) {
    var e = form.querySelector('[name="' + n + '"]');
    return e ? (e.value || '').trim() : '';
  }

  function phoneValue(form) {
    var v = val(form, 'Phone');
    var parts = form.querySelectorAll('[name="tildaspec-phone-part[]"]');
    if (parts.length) {
      var p = Array.prototype.map.call(parts, function (e) { return e.value; }).join('');
      if (p.replace(/\D/g, '').length > v.replace(/\D/g, '').length) v = p;
    }
    var code = form.querySelector('.t-input-phonemask__select-code');
    if (code && v && v.charAt(0) !== '+') v = code.textContent.trim() + ' ' + v;
    return v;
  }

  function showError(form, text) {
    var box = form.querySelector('.kr-form-msg');
    if (!box) {
      box = document.createElement('div');
      box.className = 'kr-form-msg';
      box.style.cssText = 'margin:10px 0;padding:10px 12px;border-radius:10px;background:#fdecea;font:600 14px/1.4 Montserrat,Arial,sans-serif;color:#c0392b';
      var submit = form.querySelector('.t-form__submit') || form.lastChild;
      submit.parentNode.insertBefore(box, submit);
    }
    box.textContent = text;
    box.style.display = text ? 'block' : 'none';
    if (text && box.scrollIntoView) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // При новом открытии окна снова показываем пустую форму, а не «Спасибо»
  function resetForm(form) {
    var inputs = form.querySelector('.t-form__inputsbox');
    var ok = form.querySelector('.js-successbox');
    if (inputs && inputs.style.display === 'none') {
      inputs.style.display = '';
      if (ok) ok.style.display = 'none';
    }
    showError(form, '');
  }
  window.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#popup:"], .kc-action, .t967__button, [href*="#popup"]');
    if (!a) return;
    Array.prototype.forEach.call(document.querySelectorAll('.t-popup form.t-form'), resetForm);
  }, true);

  function success(form) {
    var inputs = form.querySelector('.t-form__inputsbox');
    var ok = form.querySelector('.js-successbox');
    if (inputs) inputs.style.display = 'none';
    if (ok) {
      ok.textContent = 'Спасибо! Заявка отправлена, мы скоро свяжемся с вами.';
      ok.style.display = 'block';
    }
    form.reset && form.reset();
  }

  function submit(form) {
    var data = {
      name: val(form, 'Name'),
      phone: phoneValue(form),
      telegram: val(form, 'Telegram'),
      message: val(form, 'Textarea'),
      website: val(form, 'website'),
      page: location.pathname,
      form: form.id || '',
      extra: {}
    };
    Array.prototype.forEach.call(form.querySelectorAll('input[name],textarea[name],select[name]'), function (e) {
      if (/^(Name|Phone|Telegram|Textarea|website|formservices\[\]|tildaspec-.*|tildadelivery-.*|form-spec-.*)$/.test(e.name) || e.type === 'hidden') return;
      if (e.type === 'checkbox' && !e.checked) return;
      if (e.value) data.extra[e.name] = e.value;
    });
    var consent = form.querySelector('.kr-consent input[type="checkbox"]');
    if (consent && !consent.checked) {
      var lab = consent.closest('.kr-consent');
      if (lab) lab.classList.add('kr-consent_err');
      return showError(form, 'Отметьте согласие на обработку персональных данных');
    }
    if (!data.name) return showError(form, 'Укажите, пожалуйста, имя');
    if (data.phone.replace(/\D/g, '').length < 10) return showError(form, 'Укажите, пожалуйста, номер телефона полностью');
    var btn = form.querySelector('.t-submit');
    var label = btn && (btn.querySelector('.t-btnflex__text') || btn);
    var btnText = label ? label.innerHTML : '';
    if (btn) { btn.disabled = true; btn.style.opacity = '.7'; label.textContent = 'Отправляем…'; }
    showError(form, '');
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false }; }).then(function (j) {
        if (r.ok && j.ok) return success(form);
        showError(form, j.error || ('Не удалось отправить заявку. Позвоните нам: ' + PHONE));
      });
    }).catch(function () {
      showError(form, 'Не удалось отправить заявку. Позвоните нам: ' + PHONE);
    }).then(function () {
      clearTimeout(timer);
      if (btn) { btn.disabled = false; btn.style.opacity = ''; label.innerHTML = btnText; }
    });
  }

  // Перехватываем отправку раньше скриптов Тильды
  function intercept(e) {
    var form = e.target.closest ? e.target.closest('form.t-form') : null;
    if (!form) return;
    if (e.type === 'click' && !e.target.closest('.t-submit')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type === 'click' || e.type === 'submit') {
      if (form._krBusy && Date.now() - form._krBusy < 800) return;
      form._krBusy = Date.now();
      submit(form);
    }
  }
  window.addEventListener('click', intercept, true);
  window.addEventListener('submit', intercept, true);

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('form.t-form'), addTelegramField);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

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

/* Общие доработки сайта Katurkina Center (подключается на всех страницах). */
(function () {
  /* Значок подарочного сертификата в правом верхнем углу (блок #rec556001028).
     На телефоне при прокрутке вниз уезжает вверх, у самого верха страницы возвращается. */
  var css = document.createElement('style');
  css.textContent =
    '@media screen and (max-width:980px){' +
    '#rec556001028{transition:transform .3s ease,opacity .3s ease;will-change:transform}' +
    '#rec556001028.kr-up{transform:translateY(-160px);opacity:0;pointer-events:none}' +
    '}';
  document.head.appendChild(css);

  function onScroll() {
    var w = document.getElementById('rec556001028');
    if (!w) return;
    if ((window.pageYOffset || 0) > 40) w.classList.add('kr-up');
    else w.classList.remove('kr-up');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('DOMContentLoaded', onScroll);
})();

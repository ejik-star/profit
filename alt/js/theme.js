/* Цвет панели браузера под эту версию. Общая логика темы живёт в /js/main.js. */
(function () {
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  function paint() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    meta.setAttribute('content', dark ? '#101612' : '#f3f6f1');
  }
  var btns = document.querySelectorAll('.theme-btn');
  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', function () { setTimeout(paint, 0); });
  }
  paint();
})();

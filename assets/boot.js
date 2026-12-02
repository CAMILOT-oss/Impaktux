// Se carga en el <head> para marcar que hay JavaScript ANTES del primer pintado.
// Así los skeleton loaders reemplazan el contenido de respaldo sin parpadeos.
(function () {
  var d = document.documentElement;
  d.classList.add("js");
  // Si scripts.js no arrancó en 5 s, se muestra el contenido de respaldo del HTML
  setTimeout(function () {
    if (!d.classList.contains("js-ready")) d.classList.add("js-failed");
  }, 5000);
})();

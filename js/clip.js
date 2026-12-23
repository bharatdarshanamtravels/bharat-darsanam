/* Trip page clip: starts by itself (no sound) the first time it is on screen.
 * It waits for a tap instead when the visitor has "reduce motion" or a data saver on.
 * The normal video buttons are always there to pause it. */
(function () {
  var clip = document.querySelector('[data-clip]');
  var net = navigator.connection || {};
  if (!clip || !('IntersectionObserver' in window)) return;
  if (net.saveData || /2g/.test(net.effectiveType || '')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  new IntersectionObserver(function (entries, io) {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    var p = clip.play();
    if (p) p.catch(function () {}); // blocked by the browser: the play button still works
  }, { threshold: 0.5 }).observe(clip);
})();

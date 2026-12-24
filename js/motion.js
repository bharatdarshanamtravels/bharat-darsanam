/* Bharat Darshanam Travels: animations for the homepage and trip photos.
 * 1. Cards, headings and photos appear gently on scroll.
 * 2. The photo gallery becomes a fan you can swipe. It opens out from a stack.
 * 3. Headings rise word by word, and the story text lights up as you scroll.
 * No libraries. If this file fails to load, the page still shows everything
 * (the gallery stays a simple sideways strip). People who turn on "reduce
 * motion" on their phone get no scroll animations and no sliding.
 */
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Put every word of an element in its own span, so words can move one by one.
  function words(el, wrap) {
    var i = 0;
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(function (node) {
      var bits = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (t) {
        if (!t.trim()) { if (t) bits.appendChild(document.createTextNode(' ')); return; }
        var s = document.createElement('span');
        s.className = wrap;
        s.style.setProperty('--i', i++);
        if (wrap === 'w') s.appendChild(document.createElement('span')).textContent = t;
        else s.textContent = t;
        bits.appendChild(s);
      });
      node.replaceWith(bits);
    });
    el.style.setProperty('--n', i);
  }
  if (!calm) {
    document.querySelectorAll('.sec-head h2, .founder blockquote').forEach(function (h) { words(h, 'w'); });
    var story = document.querySelector('.founder blockquote + p');
    if (story && window.CSS && CSS.supports('animation-timeline: view()')) { words(story, 'lit'); story.classList.add('story'); }
  }

  // ── 1. Appear on scroll ──
  if (!calm && 'IntersectionObserver' in window) {
    var items = document.querySelectorAll(
      '#trips .group-title, .trip, .guide, .season, .founder > *, .why li, #about .sec-head, #gallery .sec-head, .contact-grid > *, .moments figure'
    );
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.style.setProperty('--wait', Math.min(n++, 3) * 90 + 'ms');
        e.target.classList.add('go');
      });
    }, { rootMargin: '100000px 0px -8% 0px' }); // the big top margin also shows anything a jump link skipped
    items.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen: leave it alone
      el.classList.add('pre');
      el.addEventListener('animationend', function (e) {
        // wait for the slower photo or last word inside before cleaning up
        var last = el.querySelector('.trip-img img, .g-main') || Array.prototype.slice.call(el.querySelectorAll('.w > span')).pop() || el;
        if (e.target !== last) return;
        el.classList.remove('pre', 'go');
        if (el.classList.contains('guide')) el.classList.add('met'); // the message button glows twice
      });
      io.observe(el);
    });
  }

  // ── 2. Fan gallery ──
  var strip = document.querySelector('#gallery .strip');
  if (!strip) return;
  var figs = Array.prototype.slice.call(strip.children);
  var total = figs.length;
  if (total < 6) return;
  var wide = window.matchMedia('(min-width: 760px)');
  var current = 0;

  // Hold back photos that are not showing yet, to save data.
  figs.forEach(function (f) {
    var img = f.querySelector('img');
    img.draggable = false;
    ['srcset', 'src'].forEach(function (a) {
      if (img.hasAttribute(a) && !img.complete) { img.setAttribute('data-' + a, img.getAttribute(a)); img.removeAttribute(a); }
    });
  });
  function load(f) {
    var img = f.querySelector('img');
    ['srcset', 'src'].forEach(function (a) {
      var v = img.getAttribute('data-' + a);
      if (v) { img.setAttribute(a, v); img.removeAttribute('data-' + a); }
    });
  }

  strip.classList.add('fan');
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', 'Trip photos');

  var bar = document.createElement('div');
  bar.className = 'fan-bar';
  function button(label, path, step) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fan-btn';
    b.setAttribute('aria-label', label);
    b.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
    b.addEventListener('click', function () { go(current + step); });
    return b;
  }
  var status = document.createElement('p');
  status.className = 'fan-status';
  status.setAttribute('aria-live', 'polite');
  bar.appendChild(button('Previous photo', 'M19 12H5M11 6l-6 6 6 6', -1));
  bar.appendChild(status);
  bar.appendChild(button('Next photo', 'M5 12h14M13 6l6 6-6 6', 1));
  strip.after(bar);

  function place(drag) {
    var side = wide.matches ? 2 : 1; // photos showing on each side
    figs.forEach(function (f, i) {
      var d = ((i - current) % total + total) % total;
      if (d >= total / 2) d -= total;
      var pos = d + (drag || 0);
      f.style.setProperty('--d', pos);
      f.style.setProperty('--a', Math.abs(pos));
      f.style.zIndex = 20 - Math.round(Math.abs(pos) * 2);
      f.classList.toggle('off', Math.abs(pos) > side + 0.5);
      f.classList.toggle('on', d === 0);
      f.setAttribute('aria-hidden', String(d !== 0));
      if (Math.abs(d) <= side + 1) load(f);
    });
  }
  function go(i) {
    current = (i % total + total) % total;
    place();
    status.textContent = figs[current].querySelector('figcaption').textContent + ' · ' + (current + 1) + ' of ' + total;
  }

  // Swipe or drag. Up and down scrolling still works as normal.
  var startX = null, moved = 0;
  strip.addEventListener('pointerdown', function (e) {
    if (!e.isPrimary || e.button) return;
    startX = e.clientX; moved = 0;
  });
  window.addEventListener('pointermove', function (e) {
    if (startX === null || !e.isPrimary) return;
    moved = e.clientX - startX;
    if (Math.abs(moved) < 6) return;
    strip.classList.add('drag');
    place(Math.max(-1.4, Math.min(1.4, moved / (figs[0].offsetWidth * 0.62))));
  });
  function end(e) {
    if (startX === null || !e.isPrimary) return;
    startX = null;
    strip.classList.remove('drag');
    if (e.type === 'pointerup' && Math.abs(moved) > 40) return go(current + (moved < 0 ? 1 : -1));
    if (Math.abs(moved) >= 6) return place();
    var f = e.type === 'pointerup' && e.target.closest && e.target.closest('.fan figure');
    if (f && !f.classList.contains('on')) go(figs.indexOf(f)); // tap a side photo to bring it forward
  }
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  if (wide.addEventListener) wide.addEventListener('change', function () { place(); });

  go(0);

  // Start as a stack of photos and fan out the first time it is on screen.
  if (!calm && 'IntersectionObserver' in window && strip.getBoundingClientRect().top > window.innerHeight) {
    strip.classList.add('stack');
    var opener = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      opener.disconnect();
      strip.classList.add('opening');
      strip.classList.remove('stack');
      setTimeout(function () { strip.classList.remove('opening'); }, 1000);
    }, { rootMargin: '100000px 0px -30% 0px' });
    opener.observe(strip);
  }
})();

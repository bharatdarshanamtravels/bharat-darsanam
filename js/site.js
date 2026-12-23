/* Bharat Darshanam Travels: small script for every page. */
(function () {
  var WA = '919511333174';

  // 1. Mobile menu
  var menuBtn = document.getElementById('menuBtn');
  var menu = document.getElementById('menu');
  if (menuBtn && menu) {
    var icon = menuBtn.querySelector('path');
    var bars = icon && icon.getAttribute('d');
    var setMenu = function (open) {
      if (icon) icon.setAttribute('d', open ? 'M6 6l12 12M18 6L6 18' : bars);
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open);
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  }

  // 2. Seasonally closed trips. Each one is shown as a short row in the
  //    "Opening in 2027" list. To reopen a trip, delete its line here and
  //    its full card comes back by itself.
  var CLOSED = {
    'The Grand Ladakh Circuit': { opens: 'May 2027', reason: "Ladakh's high passes are snowbound in winter and the Manali–Leh and Srinagar–Leh highways close. The road circuit runs roughly from May–June to September." },
    'The Wild Zanskar Expedition': { opens: 'June 2027', reason: 'Zanskar is cut off by heavy snow in winter and its mountain passes close. The season runs roughly from June to September.' },
    'The Great Spiti Journey': { opens: 'May 2027', reason: 'Kunzum Pass and the high roads into Spiti are snowbound in winter, so the full Spiti circuit is not possible. The season runs roughly from May to October.' },
    'The Sacred Char Dham Pilgrimage': { opens: 'April–May 2027', reason: 'The temples of Yamunotri, Gangotri, Kedarnath and Badrinath close for winter every year and reopen around Akshaya Tritiya (April–May).' },
    'Hampta Pass Trek': { opens: 'June 2027', reason: 'Hampta Pass is under deep snow in winter and the trail is not safe. The trek season runs roughly from June to early October.' },
    'Valley of Flowers Trek': { opens: 'June 2027', reason: 'Valley of Flowers National Park is open only from 1 June to 31 October each year.' }
  };
  var waLink = function (text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); };

  var el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  var list = null;

  document.querySelectorAll('.trip[data-trip]').forEach(function (card) {
    var name = card.getAttribute('data-trip');
    var btn = card.querySelector('.trip-wa');
    var info = CLOSED[name];
    if (btn) {
      btn.href = waLink(info
        ? "Hello Gajendra Singh! I'd like to pre-book the " + name.replace(/^The /, "") + ' for the ' + info.opens + ' season. Please share the dates and details.'
        : "Hello Gajendra Singh! I'm interested in the " + name.replace(/^The /, "") + '. Please share the itinerary, price and dates.');
      btn.target = '_blank';
      btn.rel = 'noopener';
    }
    if (!info || !card.parentElement) return;

    if (!list) {
      var box = el('div', 'season');
      box.appendChild(el('h3', '', 'Opening in 2027'));
      box.appendChild(el('p', 'season-sub', 'Closed for winter. Pre-booking is open.'));
      list = el('ul');
      box.appendChild(list);
      card.parentElement.appendChild(box);
    }
    var row = el('li');
    var text = el('div', 'season-text');
    text.appendChild(el('h4', '', name));
    var toggle = el('button', 'closed-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.appendChild(el('span', '', 'Opens ' + info.opens));
    var why = el('u', '', 'Why closed?');
    toggle.appendChild(why);
    text.appendChild(toggle);
    var note = el('p', 'closed-note', info.reason);
    note.hidden = true;
    toggle.addEventListener('click', function () {
      note.hidden = !note.hidden;
      why.textContent = note.hidden ? 'Why closed?' : 'Hide';
      toggle.setAttribute('aria-expanded', String(!note.hidden));
    });
    row.appendChild(text);
    if (btn) {
      btn.textContent = 'Pre-book';
      btn.setAttribute('aria-label', 'Pre-book ' + name);
      row.appendChild(btn);
    }
    row.appendChild(note);
    list.appendChild(row);
    card.remove();
  });
})();

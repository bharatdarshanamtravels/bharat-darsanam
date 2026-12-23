/* Bharat Darshanam Travels: customer reviews.
 *
 * How it works (no code change needed for new reviews):
 * 1. A traveller fills the form on reviews.html (#write). It is sent to the
 *    Google Form "BD Website Reviews Form" (Drive > Bharat Darshanam OS).
 * 2. Answers land in the Google Sheet "BD Website Reviews Form (Responses)".
 * 3. The team checks the review and picks "Yes" in the column
 *    "Show on website?". Only those rows reach the "Public" tab
 *    (name, city, trip, travel month, rating, review: never phone or email).
 * 4. The Public tab is published as CSV; this script reads it and shows the
 *    reviews. Google can take up to about 5 minutes to update the CSV.
 */
(function () {
  var REVIEWS_CSV = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTDgiteM-Tv2jDqAC9MV6fQRXCTkxs6E_WNoHNg9RwIWvrVnx8lDqfOuCrDB7-JiEXlgrJg5Q62rTm0/pub?gid=621202346&single=true&output=csv';
  var FORM_POST = 'https://docs.google.com/forms/d/e/1FAIpQLSeCparfcY9ywzBLHZqkLyuA3iknRG1J8w-36YgjmohX9nYTyA/formResponse';
  var ENTRY = {
    name: 'entry.1521643620',
    city: 'entry.466300325',
    trip: 'entry.118401310',
    travelled: 'entry.463598559',
    rating: 'entry.773314817',
    review: 'entry.2086299134',
    phone: 'entry.1886460745',
    email: 'entry.1913372054',
    consent: 'entry.680726251'
  };
  var WA = '919511333174';

  // ── Small helpers ──
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text; // textContent only: never innerHTML for reviews
    return e;
  }

  // CSV parser that handles quotes, commas and line breaks inside a review.
  function parseCSV(text) {
    var rows = [], row = [], field = '', i = 0, q = false, c;
    while (i < text.length) {
      c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else { q = false; }
        } else { field += c; }
      } else if (c === '"') { q = true; }
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else { field += c; }
      i++;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function toReviews(rows) {
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var col = function (name) { return head.indexOf(name); };
    var iDate = col('date'), iName = col('name'), iCity = col('city'), iTrip = col('trip'),
        iTrav = col('travelled'), iRate = col('rating'), iText = col('review');
    return rows.slice(1).map(function (r) {
      var g = function (i) { return i >= 0 && r[i] != null ? String(r[i]).trim() : ''; };
      var rating = Math.round(parseFloat(g(iRate)));
      return {
        date: g(iDate), name: g(iName), city: g(iCity), trip: g(iTrip),
        travelled: g(iTrav), rating: rating >= 1 && rating <= 5 ? rating : 0, text: g(iText)
      };
    }).filter(function (v) { return v.name && v.text; });
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function monthYear(iso) {
    var m = /^(\d{4})-(\d{2})/.exec(iso || '');
    return m ? MONTHS[parseInt(m[2], 10) - 1] + ' ' + m[1] : '';
  }

  function stars(n) {
    var s = el('div', 'stars');
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', n + ' out of 5 stars');
    for (var i = 1; i <= 5; i++) s.appendChild(el('span', i <= n ? '' : 'off', '★'));
    return s;
  }

  function card(v, clamp) {
    var c = el('article', 'review' + (clamp ? ' clamp' : ''));
    if (v.rating) c.appendChild(stars(v.rating));
    if (v.trip) c.appendChild(el('div', 'trip-tag', v.trip));
    c.appendChild(el('blockquote', '', v.text));
    var who = el('div', 'who');
    who.appendChild(el('span', 'av', v.name.charAt(0).toUpperCase()));
    var t = el('div');
    t.appendChild(el('b', '', v.name));
    var meta = [v.city, v.travelled ? 'Travelled ' + v.travelled : monthYear(v.date)].filter(Boolean).join(' · ');
    if (meta) t.appendChild(el('small', '', meta));
    who.appendChild(t);
    c.appendChild(who);
    return c;
  }

  function emptyState(box, home) {
    var d = el('div', 'rv-empty');
    d.appendChild(el('h3', '', home ? 'Travelled with us?' : 'No reviews yet'));
    d.appendChild(el('p', '', home
      ? 'Share your experience. Your review helps other travellers choose their trip.'
      : 'Travelled with us? Be the first to share your experience.'));
    var a = el('a', 'btn btn-accent', 'Write a review');
    a.href = home ? 'reviews.html#write' : '#write';
    d.appendChild(a);
    box.appendChild(d);
  }

  // ── Show reviews ──
  var boxes = document.querySelectorAll('[data-reviews]');
  var summaries = document.querySelectorAll('[data-reviews-summary]');
  if (boxes.length || summaries.length) {
    fetch(REVIEWS_CSV)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (text) {
        var list = toReviews(parseCSV(text));
        // Homepage: the whole section stays hidden until there is a real review.
        document.querySelectorAll('[data-reviews-section]').forEach(function (s) { s.hidden = !list.length; });
        boxes.forEach(function (box) {
          var limit = parseInt(box.getAttribute('data-limit') || '0', 10);
          var home = box.getAttribute('data-reviews') === 'latest';
          box.textContent = '';
          if (!list.length) { emptyState(box, home); return; }
          var grid = el('div', 'rv-grid');
          (limit ? list.slice(0, limit) : list).forEach(function (v) { grid.appendChild(card(v, home)); });
          box.appendChild(grid);
        });
        var rated = list.filter(function (v) { return v.rating; });
        summaries.forEach(function (s) {
          if (!rated.length) { s.hidden = true; return; }
          var avg = rated.reduce(function (a, v) { return a + v.rating; }, 0) / rated.length;
          s.textContent = '★ ' + avg.toFixed(1) + ' average · ' + rated.length + (rated.length === 1 ? ' review' : ' reviews');
          s.hidden = false;
        });
        document.querySelectorAll('[data-reviews-more]').forEach(function (a) { a.hidden = !list.length; });
      })
      .catch(function () {
        boxes.forEach(function (box) {
          box.textContent = '';
          box.appendChild(el('p', 'rv-status', 'Reviews could not load right now. Please refresh the page in a minute.'));
        });
      });
  }

  // ── Write a review ──
  var form = document.querySelector('form[data-review-form]');
  if (!form) return;
  var tripSel = form.elements.trip;
  var otherWrap = document.getElementById('rvOtherWrap');
  if (tripSel && otherWrap) {
    tripSel.addEventListener('change', function () {
      otherWrap.hidden = tripSel.value !== 'other';
      if (!otherWrap.hidden) form.elements.tripOther.focus();
    });
  }

  function msg(text, type, link) {
    var m = form.querySelector('.form-msg');
    if (!m) { m = el('div'); form.appendChild(m); }
    m.className = 'form-msg ' + type;
    m.textContent = text;
    if (link) { m.appendChild(document.createTextNode(' ')); var a = el('a', '', link.text); a.href = link.href; a.target = '_blank'; a.rel = 'noopener'; m.appendChild(a); }
    m.setAttribute('role', type === 'error' ? 'alert' : 'status');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    var get = function (n) { return f[n] && f[n].value ? f[n].value.trim() : ''; };
    if (f.botcheck && f.botcheck.checked) return; // spam bot
    var ratingEl = form.querySelector('input[name="rating"]:checked');
    var trip = get('trip') === 'other' ? get('tripOther') : get('trip');
    var data = {
      name: get('name'), city: get('city'), trip: trip, travelled: get('travelled'),
      rating: ratingEl ? ratingEl.value : '', review: get('review'),
      phone: get('phone'), email: get('email')
    };
    if (!data.name || !data.trip || !data.rating || !data.review || !data.phone) {
      return msg('Please fill in your name, trip, rating, review and phone number.', 'error');
    }
    if (data.review.length < 20) return msg('Please write a little more in your review (at least 20 characters).', 'error');
    if (!/^\d{10,15}$/.test(data.phone.replace(/[\s+\-()]/g, ''))) return msg('Please enter a valid phone number.', 'error');
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) return msg('Please enter a valid email address, or leave it empty.', 'error');
    if (!f.consent.checked) return msg('Please tick the box to let us show your review.', 'error');

    var body = new URLSearchParams();
    Object.keys(data).forEach(function (k) { body.append(ENTRY[k], data[k]); });
    body.append(ENTRY.consent, 'Yes');

    var btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Sending…';
    // Google Forms does not send a readable reply to other websites (no-cors),
    // so a finished request is treated as sent.
    fetch(FORM_POST, { method: 'POST', mode: 'no-cors', body: body })
      .then(function () {
        form.reset();
        if (otherWrap) otherWrap.hidden = true;
        msg('Thank you, ' + data.name.split(' ')[0] + '! Your review has been sent. It will appear on this page after our team checks it.', 'success');
      })
      .catch(function () {
        var wa = 'https://wa.me/' + WA + '?text=' + encodeURIComponent('Hello Gajendra Singh! My review for ' + data.trip + ' (' + data.rating + '/5):\n\n' + data.review + '\n\n' + data.name + (data.city ? ', ' + data.city : ''));
        msg('Sorry, your review could not be sent. Please check your internet and try again, or', 'error', { text: 'send it on WhatsApp', href: wa });
      })
      .then(function () { btn.disabled = false; btn.textContent = 'Submit review'; });
  });
})();

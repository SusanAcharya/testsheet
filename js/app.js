/* TestSheet app: renders certificate forms, autosaves in the browser, builds the PDF. */
(function () {
  'use strict';
  var SITE = 'https://susanacharya.github.io/testsheet';
  var NS = 'testsheet-uk';

  // ---------- anonymous counters (no personal data, no cookies) ----------
  var TEST = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /[?&]notrack/.test(location.search);
  try { if (/[?&]notrack/.test(location.search)) localStorage.setItem('ts-notrack', '1'); if (localStorage.getItem('ts-notrack')) TEST = true; } catch (e) {}
  function hit(key) {
    if (TEST) return;
    try { fetch('https://abacus.jasoncameron.dev/hit/' + NS + '/' + key, { keepalive: true, mode: 'cors' }).catch(function () {}); } catch (e) {}
  }
  function isoWeek(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var day = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - day);
    var y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var wk = Math.ceil(((d - y0) / 86400000 + 1) / 7);
    return d.getUTCFullYear() + '-w' + (wk < 10 ? '0' : '') + wk;
  }
  function onceAWeek(tag) {
    var wk = isoWeek(new Date()), k = 'ts-' + tag;
    try { if (localStorage.getItem(k) === wk) return; localStorage.setItem(k, wk); } catch (e) { return; }
    hit(tag + '-' + wk);
  }
  // short invite code from a link (?r=abc) so we can count visits per invite, not per person
  var REF = '';
  try {
    var rm = /[?&]r=([a-z0-9]{2,12})\b/i.exec(location.search);
    if (rm && !localStorage.getItem('ts-ref')) { localStorage.setItem('ts-ref', rm[1].toLowerCase()); hit('ref-' + rm[1].toLowerCase()); }
    REF = localStorage.getItem('ts-ref') || '';
  } catch (e) {}
  var page = document.body.getAttribute('data-page') || 'other';
  hit('view-' + page);
  onceAWeek('wk');
  Array.prototype.forEach.call(document.querySelectorAll('[data-track]'), function (el) {
    el.addEventListener('click', function () { hit('click-' + el.getAttribute('data-track')); });
  });

  var schema = window.TS_SCHEMAS && window.TS_SCHEMAS[document.body.getAttribute('data-cert')];
  var root = document.getElementById('form');
  if (!schema || !root) return;

  // ---------- helpers ----------
  function $(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { el.addEventListener(ev, attrs.on[ev]); });
      else if (attrs[k] !== undefined && attrs[k] !== null && attrs[k] !== false) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function pad2(x) { return (x < 10 ? '0' : '') + x; }
  function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function ukDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (s || ''); }
  function addMonths(s, months) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return '';
    var d = new Date(+m[1], +m[2] - 1 + months, +m[3]); return isoDate(d);
  }
  function certNo() {
    var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = '';
    for (var i = 0; i < 4; i++) r += c[Math.floor(Math.random() * c.length)];
    return schema.prefix + '-' + isoDate(new Date()).replace(/-/g, '') + '-' + r;
  }

  // ---------- state ----------
  var KEY = 'ts-draft-' + schema.id;
  var state;
  function fresh() {
    var s = { f: {}, checks: {}, tables: {}, sigs: {}, nextAuto: true };
    var remembered = {};
    try { remembered = JSON.parse(localStorage.getItem('ts-company') || '{}'); } catch (e) {}
    schema.sections.forEach(function (sec) {
      if (sec.fields) {
        s.f[sec.id] = {};
        sec.fields.forEach(function (fd) {
          var v = fd.value || '';
          if (fd.type === 'select' && fd.options[0]) v = fd.options[0];
          if (fd.auto === 'certno') v = certNo();
          if (fd.auto === 'today') v = isoDate(new Date());
          s.f[sec.id][fd.id] = v;
        });
        if (sec.remember) Object.keys(remembered).forEach(function (k) { s.f[sec.id][k] = remembered[k]; });
      }
      if (sec.type === 'table') s.tables[sec.id] = (sec.rows || []).map(function (r) { return Object.assign({}, r); });
      if (sec.type === 'signatures') sec.signers.forEach(function (sg) { s.sigs[sg.id] = { name: '', date: isoDate(new Date()), img: null }; });
    });
    var eng = localStorage.getItem('ts-engineer');
    if (eng && s.sigs.eng) s.sigs.eng.name = eng;
    var nd = schema.sections[0].fields.filter(function (x) { return x.auto === 'next'; })[0];
    if (nd) s.f.cert[nd.id] = addMonths(s.f.cert.visitDate, monthsFor(s));
    return s;
  }
  function monthsFor(s) {
    if (schema.id === 'el') return /Monthly/.test(s.f.cert.testType || '') ? 1 : 12;
    return 6;
  }
  try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { state = null; }
  if (!state || !state.f) state = fresh();
  var saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
        if (state.f.company) localStorage.setItem('ts-company', JSON.stringify(state.f.company));
        if (state.sigs.eng && state.sigs.eng.name) localStorage.setItem('ts-engineer', state.sigs.eng.name);
        var st = document.getElementById('savestate'); if (st) st.textContent = 'Saved on this device';
      } catch (e) {}
    }, 300);
  }

  // ---------- render ----------
  function fieldInput(sec, fd) {
    var val = state.f[sec.id][fd.id] || '';
    var id = sec.id + '-' + fd.id, input;
    if (fd.type === 'computed') {
      input = $('output', { id: id, class: 'computed' });
      input.textContent = compute(fd.compute) || 'Fill in false alarms and detectors above';
      return $('div', { class: 'f' + (fd.full ? ' full' : '') }, [$('span', { text: fd.label }), input]);
    }
    function onInput(e) {
      state.f[sec.id][fd.id] = e.target.value;
      if (sec.id === 'cert' && (fd.id === 'visitDate' || fd.id === 'testType') && state.nextAuto) {
        state.f.cert.nextDate = addMonths(state.f.cert.visitDate, monthsFor(state));
        var nd = document.getElementById('cert-nextDate'); if (nd) nd.value = state.f.cert.nextDate;
      }
      if (sec.id === 'cert' && fd.id === 'nextDate') state.nextAuto = false;
      updateComputed(); save();
    }
    if (fd.type === 'select') {
      input = $('select', { id: id, on: { change: onInput } }, fd.options.map(function (o) {
        var opt = $('option', { value: o, text: o || 'Select...' }); if (o === val) opt.selected = true; return opt;
      }));
    } else if (fd.type === 'textarea') {
      input = $('textarea', { id: id, rows: 2, placeholder: fd.placeholder, on: { input: onInput } }); input.value = val;
    } else {
      input = $('input', { id: id, type: fd.type === 'number' ? 'text' : (fd.type || 'text'), inputmode: fd.type === 'number' ? 'decimal' : null,
        placeholder: fd.placeholder, autocomplete: 'off', on: { input: onInput } });
      input.value = val;
    }
    return $('label', { class: 'f' + (fd.full || fd.type === 'textarea' ? ' full' : ''), for: id }, [$('span', { text: fd.label }), input]);
  }
  function compute(kind) {
    if (kind === 'farate') {
      var p = state.f.power2 || {}, a = parseFloat(p.faCount), d = parseFloat(p.detCount);
      if (isNaN(a) || !d) return '';
      var r = Math.round(100 * a / d * 100) / 100;
      return r + ' (' + a + ' false alarm' + (a === 1 ? '' : 's') + ' / ' + d + ' detectors x 100)';
    }
    return '';
  }
  function updateComputed() {
    schema.sections.forEach(function (sec) {
      (sec.fields || []).forEach(function (fd) {
        if (fd.type === 'computed') {
          var v = compute(fd.compute); state.f[sec.id][fd.id] = v;
          var el = document.getElementById(sec.id + '-' + fd.id); if (el) el.textContent = v || 'Fill in false alarms and detectors above';
        }
      });
    });
  }

  function renderChecks(sec, body) {
    var opts = sec.options;
    var allBtn = $('button', { type: 'button', class: 'btn small ghost', text: 'Set unanswered to "Yes"', on: { click: function () {
      sec.items.forEach(function (it) { var c = state.checks[it.id] || (state.checks[it.id] = {}); if (!c.r) c.r = 'Yes'; });
      save(); rerender();
    } } });
    body.appendChild($('div', { class: 'tools' }, [allBtn]));
    sec.items.forEach(function (it) {
      var c = state.checks[it.id] || (state.checks[it.id] = { r: '', c: '' });
      var seg = $('div', { class: 'seg', role: 'group', 'aria-label': it.text });
      opts.forEach(function (o) {
        var b = $('button', { type: 'button', class: 'opt opt-' + o.replace('/', '').toLowerCase() + (c.r === o ? ' on' : ''), 'aria-pressed': c.r === o ? 'true' : 'false', text: o,
          on: { click: function () {
            c.r = c.r === o ? '' : o; save();
            Array.prototype.forEach.call(seg.children, function (x) { var on = x.textContent === c.r; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
          } } });
        seg.appendChild(b);
      });
      var cm = $('input', { type: 'text', class: 'cmt', placeholder: 'Comment (optional)', on: { input: function (e) { c.c = e.target.value; save(); } } });
      cm.value = c.c || '';
      body.appendChild($('div', { class: 'chk' }, [$('p', { text: it.text }), seg, cm]));
    });
  }

  function renderTable(sec, body) {
    var rows = state.tables[sec.id] || (state.tables[sec.id] = []);
    var list = $('div', { class: 'rows' });
    rows.forEach(function (row, ri) {
      var cells = sec.columns.map(function (col) {
        var id = sec.id + '-' + ri + '-' + col.id, inp;
        function on(e) { row[col.id] = e.target.value; save(); }
        if (col.type === 'select') {
          inp = $('select', { id: id, on: { change: on } }, col.options.map(function (o) {
            var opt = $('option', { value: o, text: o || '-' }); if (o === (row[col.id] || '')) opt.selected = true; return opt;
          }));
        } else {
          inp = $('input', { id: id, type: 'text', inputmode: col.type === 'number' ? 'numeric' : null, autocomplete: 'off', on: { input: on } });
          inp.value = row[col.id] || '';
        }
        return $('label', { class: 'cell', for: id, style: '--w:' + col.w }, [$('span', { text: col.label }), inp]);
      });
      var del = $('button', { type: 'button', class: 'del', title: 'Remove row', 'aria-label': 'Remove row', text: '×', on: { click: function () { rows.splice(ri, 1); save(); rerender(); } } });
      list.appendChild($('div', { class: 'trow' }, cells.concat([del])));
    });
    if (!rows.length) list.appendChild($('p', { class: 'muted', text: sec.empty || 'No rows yet.' }));
    body.appendChild(list);
    var tools = [$('button', { type: 'button', class: 'btn small', text: '+ ' + (sec.addLabel || 'Add row'), on: { click: function () { rows.push({}); save(); rerender(); } } })];
    if (sec.bulk) {
      tools.push($('button', { type: 'button', class: 'btn small ghost', text: '+ Add 10 rows', on: { click: function () {
        var start = rows.length; for (var i = 1; i <= 10; i++) rows.push({ ref: String(start + i) }); save(); rerender();
      } } }));
      tools.push($('button', { type: 'button', class: 'btn small ghost', text: 'Mark empty results "Pass"', on: { click: function () {
        rows.forEach(function (r) { if (!r.res) r.res = 'Pass'; }); save(); rerender();
      } } }));
    }
    body.appendChild($('div', { class: 'tools' }, tools));
  }

  function renderSigs(sec, body) {
    body.appendChild($('p', { class: 'decl', text: sec.declaration }));
    var grid = $('div', { class: 'sigs' });
    sec.signers.forEach(function (sg) {
      var s = state.sigs[sg.id] || (state.sigs[sg.id] = { name: '', date: '', img: null });
      var name = $('input', { type: 'text', autocomplete: 'name', on: { input: function (e) { s.name = e.target.value; save(); } } }); name.value = s.name || '';
      var date = $('input', { type: 'date', on: { input: function (e) { s.date = e.target.value; save(); } } }); date.value = s.date || '';
      var cv = $('canvas', { class: 'pad', width: 600, height: 200, 'aria-label': 'Signature pad for ' + sg.label });
      var ctx = cv.getContext('2d');
      function paintBg() { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); }
      paintBg();
      if (s.img) { var im = new Image(); im.onload = function () { ctx.drawImage(im, 0, 0, cv.width, cv.height); }; im.src = s.img; }
      var drawing = false, last = null, dirty = false;
      function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; }
      cv.addEventListener('pointerdown', function (e) { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
      cv.addEventListener('pointermove', function (e) {
        if (!drawing) return; var p = pos(e);
        ctx.strokeStyle = '#0b1f4d'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; dirty = true; e.preventDefault();
      });
      function end() { if (!drawing) return; drawing = false; if (dirty) { s.img = cv.toDataURL('image/jpeg', 0.85); save(); } }
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
      var clr = $('button', { type: 'button', class: 'btn small ghost', text: 'Clear signature', on: { click: function () { paintBg(); s.img = null; dirty = false; save(); } } });
      grid.appendChild($('div', { class: 'sig' }, [
        $('h3', { text: sg.label }),
        $('label', { class: 'f full' }, [$('span', { text: 'Name' }), name]),
        $('label', { class: 'f full' }, [$('span', { text: 'Date' }), date]),
        $('div', { class: 'f full' }, [$('span', { text: 'Sign here (finger or mouse)' }), cv, clr])
      ]));
    });
    body.appendChild(grid);
  }

  function rerender() {
    var y = window.scrollY;
    root.innerHTML = '';
    schema.sections.forEach(function (sec, i) {
      var body = $('div', { class: 'body' });
      if (sec.fields) { var g = $('div', { class: 'grid' }); sec.fields.forEach(function (fd) { g.appendChild(fieldInput(sec, fd)); }); body.appendChild(g); }
      if (sec.type === 'checks') renderChecks(sec, body);
      if (sec.type === 'table') renderTable(sec, body);
      if (sec.type === 'signatures') renderSigs(sec, body);
      var head = $('h2', {}, [$('span', { class: 'num', text: String(i + 1) }), sec.title]);
      if (sec.remember) head.appendChild($('small', { text: 'remembered for next time' }));
      root.appendChild($('section', { class: 'card', id: 'sec-' + sec.id }, [head, body]));
    });
    window.scrollTo(0, y);
  }
  rerender();

  // ---------- PDF ----------
  var BRAND = [0.71, 0.11, 0.11], DARK = [0.13, 0.15, 0.2], GREY = [0.42, 0.44, 0.48], LINE = [0.8, 0.81, 0.84], HEAD = [0.94, 0.94, 0.95];
  var RES_COL = { 'Yes': [0.07, 0.48, 0.2], 'Pass': [0.07, 0.48, 0.2], 'No': [0.75, 0.1, 0.1], 'Fail': [0.75, 0.1, 0.1], 'N/A': GREY,
    'Satisfactory': [0.07, 0.48, 0.2], 'Satisfactory with recommendations': [0.75, 0.45, 0.02], 'Unsatisfactory: action required': [0.75, 0.1, 0.1],
    'Urgent': [0.75, 0.1, 0.1], 'Required': [0.75, 0.45, 0.02], 'Advisory': GREY };

  function buildPDF() {
    var doc = new window.PDFDoc(), W = doc.W, H = doc.H, M = 34, CW = W - 2 * M, BOTTOM = H - 54, y = 0;
    var cert = state.f.cert || {};
    var std = cert.standard || schema.std;

    function footer() {
      doc.line(M, H - 44, W - M, H - 44, { color: LINE });
      var disc = 'Independent certificate layout made with TestSheet (free). It is not a BSI model form and is not endorsed by BSI. The person signing is responsible for making sure the work and this record meet the current edition of ' + schema.std + ' and any certification scheme rules.';
      doc.wrap(disc, 6.3, false, CW - 70).forEach(function (l, i) { doc.text(M, H - 35 + i * 7.6, l, { size: 6.3, color: GREY }); });
      doc.text(M, H - 13, 'Free certificates: susanacharya.github.io/testsheet', { size: 6.3, color: BRAND, bold: true });
      doc.textFn(W - M, H - 35, function (i, t) { return 'Page ' + (i + 1) + ' of ' + t; }, { size: 7, align: 'right', color: GREY });
      doc.text(W - M, H - 26, cert.certNo || '', { size: 6.3, align: 'right', color: GREY });
    }
    function firstPage() {
      doc.addPage();
      doc.rect(0, 0, W, 70, { fill: BRAND });
      doc.text(M, 27, schema.title, { size: 15, bold: true, color: [1, 1, 1] });
      doc.text(M, 45, schema.subtitle, { size: 11.5, color: [1, 1, 1] });
      doc.text(M, 60, 'Recorded against the recommendations of ' + std, { size: 7.5, color: [1, 0.86, 0.86] });
      doc.text(W - M, 24, 'Certificate number', { size: 7, align: 'right', color: [1, 0.86, 0.86] });
      doc.text(W - M, 38, cert.certNo || '', { size: 11, bold: true, align: 'right', color: [1, 1, 1] });
      doc.text(W - M, 54, 'Date: ' + ukDate(cert.visitDate), { size: 8.5, align: 'right', color: [1, 1, 1] });
      footer(); y = 84;
    }
    function nextPage() {
      doc.addPage();
      doc.rect(0, 0, W, 30, { fill: BRAND });
      doc.text(M, 19, schema.title + ' - ' + schema.subtitle, { size: 9.5, bold: true, color: [1, 1, 1] });
      doc.text(W - M, 19, cert.certNo || '', { size: 8.5, align: 'right', color: [1, 1, 1] });
      footer(); y = 44;
    }
    function ensure(h) { if (y + h > BOTTOM) { nextPage(); return true; } return false; }
    function head(title) {
      ensure(48);
      doc.rect(M, y, CW, 16, { fill: HEAD });
      doc.rect(M, y, 3, 16, { fill: BRAND });
      doc.text(M + 9, y + 11.2, title, { size: 8.8, bold: true, color: DARK });
      y += 20;
    }
    function fieldRows(sec) {
      var cells = [];
      sec.fields.forEach(function (fd) {
        var v = state.f[sec.id][fd.id] || '';
        if (fd.type === 'date') v = ukDate(v);
        cells.push({ fd: fd, v: v, full: !!(fd.full || fd.type === 'textarea') });
      });
      var rows = [], buf = [];
      cells.forEach(function (c) {
        if (c.full) { if (buf.length) { rows.push(buf); buf = []; } rows.push([c]); }
        else { buf.push(c); if (buf.length === 2) { rows.push(buf); buf = []; } }
      });
      if (buf.length) rows.push(buf);
      rows.forEach(function (row) {
        var cw = row.length === 1 && row[0].full ? CW : CW / 2;
        var laid = row.map(function (c) { return { c: c, lines: c.v ? doc.wrap(c.v, 9, !!c.fd.result, cw - 10) : ['-'] }; });
        var h = 0; laid.forEach(function (l) { h = Math.max(h, 17 + l.lines.length * 11); });
        ensure(h);
        laid.forEach(function (l, i) {
          var x = M + i * cw;
          doc.rect(x, y, cw, h, { stroke: LINE, lw: 0.6 });
          doc.text(x + 5, y + 8.5, l.c.fd.label, { size: 6.4, color: GREY });
          var color = l.c.v ? (l.c.fd.result && RES_COL[l.c.v] ? RES_COL[l.c.v] : DARK) : LINE;
          l.lines.forEach(function (ln, k) { doc.text(x + 5, y + 19.5 + k * 11, ln, { size: 9, bold: !!l.c.fd.result, color: color }); });
        });
        y += h;
      });
      y += 8;
    }
    function tableHeader(cols) {
      doc.rect(M, y, CW, 14, { fill: HEAD });
      var x = M; cols.forEach(function (c) { doc.text(x + 4, y + 9.6, c.label, { size: 7, bold: true, color: DARK }); x += c.w * CW; });
      y += 14;
    }
    function table(cols, rows, resultCols) {
      tableHeader(cols);
      rows.forEach(function (r) {
        var laid = cols.map(function (c) { return doc.wrap(r[c.id] || '', 8, false, c.w * CW - 8); });
        var h = 6 + Math.max.apply(null, laid.map(function (l) { return l.length; })) * 10;
        if (ensure(h)) tableHeader(cols);
        var x = M;
        cols.forEach(function (c, i) {
          var isRes = resultCols && resultCols.indexOf(c.id) >= 0, v = r[c.id] || '';
          laid[i].forEach(function (ln, k) {
            doc.text(x + 4, y + 10.5 + k * 10, ln || (k === 0 && isRes ? '-' : ''), { size: 8, bold: isRes, color: isRes ? (RES_COL[v] || GREY) : DARK });
          });
          x += c.w * CW;
        });
        y += h;
        doc.line(M, y, M + CW, y, { color: LINE, lw: 0.4 });
      });
      y += 8;
    }

    firstPage();
    schema.sections.forEach(function (sec) {
      if (sec.fields) { head(sec.title); fieldRows(sec); }
      if (sec.type === 'checks') {
        head(sec.title);
        var rows = sec.items.map(function (it) { var c = state.checks[it.id] || {}; return { t: it.text, r: c.r || '', c: c.c || '' }; });
        table([{ id: 't', label: 'Check', w: 0.6 }, { id: 'r', label: 'Result', w: 0.1 }, { id: 'c', label: 'Comment', w: 0.3 }], rows, ['r']);
        ensure(12); doc.text(M, y, 'Yes = checked and satisfactory.   No = not satisfactory (see defects).   N/A = not applicable or not checked on this visit.', { size: 6.8, color: GREY }); y += 12;
      }
      if (sec.type === 'table') {
        var data = (state.tables[sec.id] || []).filter(function (r) {
          return sec.columns.some(function (c, i) { return (sec.fixedFirst && i === 0) ? false : String(r[c.id] || '').trim(); });
        });
        head(sec.title);
        if (!data.length) { ensure(16); doc.text(M + 4, y + 8, sec.empty || 'None recorded.', { size: 8, color: GREY }); y += 18; }
        else table(sec.columns, data, ['res', 'pri']);
      }
      if (sec.type === 'signatures') {
        var dl = doc.wrap(sec.declaration, 8.5, false, CW - 8);
        ensure(dl.length * 11 + 135);
        head(sec.title);
        dl.forEach(function (l) { doc.text(M + 4, y + 9, l, { size: 8.5, color: DARK }); y += 11; });
        y += 6;
        var bw = CW / sec.signers.length, bh = 96;
        sec.signers.forEach(function (sg, i) {
          var s = state.sigs[sg.id] || {}, x = M + i * bw;
          doc.rect(x, y, bw, bh, { stroke: LINE, lw: 0.6 });
          doc.text(x + 6, y + 12, sg.label, { size: 8, bold: true, color: DARK });
          doc.text(x + 6, y + 25, 'Name: ' + (s.name || ''), { size: 8.5, color: DARK });
          doc.text(x + 6, y + 37, 'Date: ' + ukDate(s.date), { size: 8.5, color: DARK });
          doc.text(x + 6, y + 50, 'Signature:', { size: 6.5, color: GREY });
          if (s.img) {
            var bin = atob(s.img.split(',')[1]);
            var id = doc.addJpeg(bin, 600, 200);
            doc.image(id, x + 6, y + 53, 120, 40);
          } else doc.line(x + 6, y + 88, x + bw - 12, y + 88, { color: LINE });
        });
        y += bh + 8;
      }
    });
    return doc.output({ title: schema.title + ' ' + schema.subtitle + ' ' + (cert.certNo || '') });
  }

  function download() {
    var btn = document.getElementById('dl');
    var missing = [];
    if (!state.f.premises.client && !state.f.premises.premisesName) missing.push('client or premises name');
    if (!(state.sigs.eng && state.sigs.eng.name)) missing.push('engineer name');
    if (missing.length && !confirm('Missing: ' + missing.join(', ') + '. Download the PDF anyway?')) return;
    try {
      var bytes = buildPDF();
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var name = schema.file + '-' + (state.f.cert.certNo || 'draft') + '.pdf';
      var url = URL.createObjectURL(blob);
      var a = $('a', { href: url, download: name }); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      hit('pdf-' + schema.id); onceAWeek('wkpdf'); if (REF) hit('refpdf-' + REF);
      try { var n = (+localStorage.getItem('ts-count') || 0) + 1; localStorage.setItem('ts-count', n); if (n === 1) hit('firstpdf'); if (n === 5) hit('fivepdf'); } catch (e) {}
      var done = document.getElementById('done'); if (done) done.hidden = false;
      if (btn) { btn.textContent = 'Downloaded ✓ Download again'; }
    } catch (e) {
      alert('Sorry, the PDF could not be created: ' + e.message);
    }
  }
  function newCert() {
    if (!confirm('Start a new certificate? Your company details and engineer name are kept; everything else is cleared.')) return;
    state = fresh(); save(); rerender(); window.scrollTo(0, 0);
    var done = document.getElementById('done'); if (done) done.hidden = true;
    var btn = document.getElementById('dl'); if (btn) btn.textContent = 'Download PDF';
  }
  document.getElementById('dl').addEventListener('click', download);
  document.getElementById('new').addEventListener('click', newCert);
  window.TS_buildPDF = buildPDF; // for testing
})();

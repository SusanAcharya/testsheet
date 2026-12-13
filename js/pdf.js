/* TestSheet mini PDF writer. No dependencies.
   Helvetica / Helvetica-Bold (built-in PDF fonts), lines, boxes, JPEG images.
   Coordinates are top-left based (y grows downwards), in points. A4 = 595.28 x 841.89. */
(function () {
  'use strict';
  // Glyph widths for chars 32..126 (Adobe core font metrics, per 1000 em)
  var W_REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  var W_BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];

  function clean(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/[‘’‚′]/g, "'").replace(/[“”„″]/g, '"')
         .replace(/[–—−]/g, '-').replace(/…/g, '...').replace(/[•·]/g, '-')
         .replace(/\t/g, ' ').replace(/\r/g, '');
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c === 10 || (c >= 32 && c <= 126) || (c >= 160 && c <= 255)) out += s[i];
      else out += '?';
    }
    return out;
  }
  function cw(c, bold) {
    var code = c.charCodeAt(0);
    if (code >= 32 && code <= 126) return (bold ? W_BOLD : W_REG)[code - 32];
    if (code === 176) return 400;
    return 556;
  }
  function esc(s) { return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
  function n(v) { return (Math.round(v * 100) / 100).toString(); }
  function col(c) { return n(c[0]) + ' ' + n(c[1]) + ' ' + n(c[2]); }

  function PDFDoc() {
    this.W = 595.28; this.H = 841.89;
    this.pages = []; this.images = []; this.cur = null;
  }
  PDFDoc.prototype.addPage = function () {
    var p = { ops: [], imgs: {} };
    this.pages.push(p); this.cur = p; return p;
  };
  PDFDoc.prototype.width = function (str, size, bold) {
    str = clean(str); var w = 0;
    for (var i = 0; i < str.length; i++) w += cw(str[i], bold);
    return w * size / 1000;
  };
  PDFDoc.prototype.wrap = function (str, size, bold, maxW) {
    var self = this, lines = [];
    clean(str).split('\n').forEach(function (para) {
      var words = para.split(/ +/), line = '';
      words.forEach(function (word) {
        // break very long words
        while (self.width(word, size, bold) > maxW && word.length > 1) {
          var k = word.length;
          while (k > 1 && self.width(word.slice(0, k), size, bold) > maxW) k--;
          if (line) { lines.push(line); line = ''; }
          lines.push(word.slice(0, k)); word = word.slice(k);
        }
        var test = line ? line + ' ' + word : word;
        if (self.width(test, size, bold) <= maxW) line = test;
        else { if (line) lines.push(line); line = word; }
      });
      lines.push(line);
    });
    return lines;
  };
  // y = baseline position from top
  PDFDoc.prototype.text = function (x, y, str, o) {
    o = o || {}; var size = o.size || 9, bold = !!o.bold, s = clean(str);
    if (o.align === 'right') x = x - this.width(s, size, bold);
    else if (o.align === 'center') x = x - this.width(s, size, bold) / 2;
    this.cur.ops.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + n(size) + ' Tf ' + col(o.color || [0, 0, 0]) + ' rg ' +
      n(x) + ' ' + n(this.H - y) + ' Td (' + esc(s) + ') Tj ET');
  };
  // deferred text, resolved at output time with (pageIndex, pageCount)
  PDFDoc.prototype.textFn = function (x, y, fn, o) {
    var self = this, page = this.cur;
    page.ops.push(function (i, total) {
      var keep = self.cur; self.cur = { ops: [] };
      self.text(x, y, fn(i, total), o);
      var op = self.cur.ops[0]; self.cur = keep; return op;
    });
  };
  PDFDoc.prototype.rect = function (x, y, w, h, o) {
    o = o || {}; var ops = 'q ';
    if (o.fill) ops += col(o.fill) + ' rg ';
    if (o.stroke) ops += col(o.stroke) + ' RG ' + n(o.lw || 0.5) + ' w ';
    ops += n(x) + ' ' + n(this.H - y - h) + ' ' + n(w) + ' ' + n(h) + ' re ';
    ops += (o.fill && o.stroke) ? 'B' : (o.fill ? 'f' : 'S');
    this.cur.ops.push(ops + ' Q');
  };
  PDFDoc.prototype.line = function (x1, y1, x2, y2, o) {
    o = o || {};
    this.cur.ops.push('q ' + col(o.color || [0, 0, 0]) + ' RG ' + n(o.lw || 0.5) + ' w ' +
      n(x1) + ' ' + n(this.H - y1) + ' m ' + n(x2) + ' ' + n(this.H - y2) + ' l S Q');
  };
  // jpeg: binary string of JPEG bytes
  PDFDoc.prototype.addJpeg = function (jpeg, w, h) {
    this.images.push({ data: jpeg, w: w, h: h });
    return this.images.length; // 1-based id
  };
  PDFDoc.prototype.image = function (id, x, y, w, h) {
    this.cur.imgs[id] = true;
    this.cur.ops.push('q ' + n(w) + ' 0 0 ' + n(h) + ' ' + n(x) + ' ' + n(this.H - y - h) + ' cm /Im' + id + ' Do Q');
  };
  PDFDoc.prototype.output = function (meta) {
    meta = meta || {};
    var objs = [], self = this, total = this.pages.length;
    function add(s) { objs.push(s); return objs.length; }
    add('<< /Type /Catalog /Pages 2 0 R >>');
    add(null); // pages, filled later
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    var imgObj = {};
    this.images.forEach(function (im, i) {
      imgObj[i + 1] = add('<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.data.length + ' >>\nstream\n' + im.data + '\nendstream');
    });
    var kids = [];
    this.pages.forEach(function (p, i) {
      var content = p.ops.map(function (op) { return typeof op === 'function' ? op(i, total) : op; }).join('\n');
      var cId = add('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
      var xo = Object.keys(p.imgs).map(function (k) { return '/Im' + k + ' ' + imgObj[k] + ' 0 R'; }).join(' ');
      var pId = add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + n(self.W) + ' ' + n(self.H) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' +
        (xo ? ' /XObject << ' + xo + ' >>' : '') + ' >> /Contents ' + cId + ' 0 R >>');
      kids.push(pId + ' 0 R');
    });
    objs[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + total + ' >>';
    var info = add('<< /Title (' + esc(clean(meta.title || 'Certificate')) + ') /Producer (TestSheet) /Creator (TestSheet) >>');
    var out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', offsets = [];
    objs.forEach(function (o, i) { offsets.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    offsets.forEach(function (off) { out += ('0000000000' + off).slice(-10) + ' 00000 n \n'; });
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    var bytes = new Uint8Array(out.length);
    for (var i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return bytes;
  };
  window.PDFDoc = PDFDoc;
})();

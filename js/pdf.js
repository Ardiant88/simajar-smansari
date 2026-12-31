/* ============================================================================
 * pdf.js — pembuat PDF ringan di browser (tanpa pustaka luar, bekerja saat luring)
 * Memakai huruf bawaan PDF (Helvetica). Satuan milimeter. Lebar huruf dari metrik resmi Helvetica.
 * ========================================================================== */
'use strict';
var LEBAR_HURUF = [[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,278,556,278,222,556,333,1000,556,556,333,1000,667,333,1000,278,611,278,278,222,222,333,333,350,556,1000,333,1000,500,333,944,278,500,500,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],
[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,278,556,278,278,556,500,1000,556,556,333,1000,667,333,1000,278,611,278,278,278,278,500,500,350,556,1000,333,1000,556,333,944,278,500,556,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]];

var CP1252 = { 8364: 128, 8218: 130, 402: 131, 8222: 132, 8230: 133, 8224: 134, 8225: 135, 710: 136, 8240: 137, 352: 138, 8249: 139, 338: 140, 381: 142, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 732: 152, 8482: 153, 353: 154, 8250: 155, 339: 156, 382: 158, 376: 159 };
function kodePdf(s) { var o = []; String(s === null || s === undefined ? '' : s).normalize('NFC').replace(/\s+/g, ' ').split('').forEach(function (c) { var n = c.charCodeAt(0); if (n >= 32 && n < 127 || n >= 160 && n < 256) o.push(n); else if (CP1252[n]) o.push(CP1252[n]); else { var d = c.normalize('NFD').charCodeAt(0); o.push(d >= 32 && d < 127 ? d : n === 8722 ? 45 : 63); } }); return o; }

function Pdf(o) { this.w = o.w; this.h = o.h; this.judul = o.judul || ''; this.hal = []; this.c = null; }
Pdf.prototype = {
  halaman: function () { this.c = []; this.c.g = []; this.hal.push(this.c); return this; },
  lebar: function (s, u, b) { var W = LEBAR_HURUF[b ? 1 : 0], n = 0; kodePdf(s).forEach(function (c) { n += W[c - 32]; }); return n * u / 1000 * 25.4 / 72; },
  _x: function (v) { return (v * 72 / 25.4).toFixed(2); }, _y: function (v) { return ((this.h - v) * 72 / 25.4).toFixed(2); },
  /** y = garis dasar huruf. o: {u: ukuran pt, b: tebal, r: rata ('t' tengah, 'k' kanan), l: lebar kotak} */
  teks: function (x, y, s, o) {
    o = o || {}; var u = o.u || 9, k = kodePdf(s), L = this.lebar(s, u, o.b); if (o.r === 't') x += ((o.l || 0) - L) / 2; if (o.r === 'k') x += (o.l || 0) - L;
    this.c.g.push(['t', x, y, s, u, o.b]); this.c.push('BT /F' + (o.b ? 2 : 1) + ' ' + u + ' Tf ' + this._x(x) + ' ' + this._y(y) + ' Td <' + k.map(function (n) { return ('0' + n.toString(16)).slice(-2); }).join('') + '> Tj ET');
    if (o.garis) this.garis(x, y + .8, x + L, y + .8, .2); return this;
  },
  garis: function (x1, y1, x2, y2, t) { this.c.g.push(['l', x1, y1, x2, y2, t || .2]); this.c.push((t || .2) * 72 / 25.4 + ' w ' + this._x(x1) + ' ' + this._y(y1) + ' m ' + this._x(x2) + ' ' + this._y(y2) + ' l S'); return this; },
  kotak: function (x, y, w, h, isi) { this.c.g.push(['r', x, y, w, h, isi]); this.c.push(isi === undefined ? '0.43 w ' + this._x(x) + ' ' + this._y(y + h) + ' ' + this._x(w) + ' ' + this._x(h) + ' re S' : isi + ' g ' + this._x(x) + ' ' + this._y(y + h) + ' ' + this._x(w) + ' ' + this._x(h) + ' re f 0 g'); return this; },
  /** Pecah teks menjadi baris yang muat pada lebar tertentu. */
  bungkus: function (s, l, u, b) {
    var me = this, out = [], baris = ''; String(s === null || s === undefined ? '' : s).split(/\n/).forEach(function (p) {
      p.split(/\s+/).forEach(function (kata) { while (me.lebar(kata, u, b) > l && kata.length > 1) { var n = kata.length; while (n > 1 && me.lebar(kata.slice(0, n), u, b) > l) n--; if (baris) { out.push(baris); baris = ''; } out.push(kata.slice(0, n)); kata = kata.slice(n); } var c = baris ? baris + ' ' + kata : kata; if (me.lebar(c, u, b) > l) { out.push(baris); baris = kata; } else baris = c; });
      out.push(baris); baris = '';
    }); return out.length ? out : [''];
  },
  /** Pratinjau halaman sebagai SVG (Arial memiliki lebar huruf yang sama dengan Helvetica). */
  svg: function (i) { return '<svg viewBox="0 0 ' + this.w + ' ' + this.h + '" role="img" aria-label="Pratinjau halaman ' + (i + 1) + '" font-family="Helvetica,Arial,sans-serif">' + this.hal[i].g.map(function (g) { return g[0] === 't' ? '<text x="' + g[1].toFixed(2) + '" y="' + g[2].toFixed(2) + '" font-size="' + (g[4] * 25.4 / 72).toFixed(2) + '"' + (g[5] ? ' font-weight="700"' : '') + ' xml:space="preserve">' + esc(g[3]) + '</text>' : g[0] === 'l' ? '<path d="M' + g[1] + ' ' + g[2] + 'L' + g[3] + ' ' + g[4] + '" stroke="#000" stroke-width="' + g[5] + '"/>' : '<rect x="' + g[1] + '" y="' + g[2] + '" width="' + g[3] + '" height="' + g[4] + '" ' + (g[5] === undefined ? 'fill="none" stroke="#000" stroke-width=".15"' : 'fill="#EDEDED"') + '/>'; }).join('') + '</svg>'; },
  blob: async function () {
    var enc = new TextEncoder(), bag = [], pos = [], n = 0, tulis = function (d) { var b = typeof d === 'string' ? enc.encode(d) : d; bag.push(b); n += b.length; }, H = this.hal.length, me = this;
    var obj = function (i, s) { pos[i] = n; tulis(i + ' 0 obj\n' + s + '\nendobj\n'); }, zip = typeof CompressionStream !== 'undefined';
    tulis('%PDF-1.4\n'); obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Count ' + H + ' /Kids [' + this.hal.map(function (x, i) { return (6 + i * 2) + ' 0 R'; }).join(' ') + '] >>');
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'); obj(5, '<< /Title <' + kodePdf(this.judul).map(function (c) { return ('0' + c.toString(16)).slice(-2); }).join('') + '> /Creator (SIMAJAR SMANSARI) >>');
    for (var i = 0; i < H; i++) {
      var s = enc.encode(me.hal[i].join('\n')); if (zip) s = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
      obj(6 + i * 2, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + me._x(me.w) + ' ' + me._x(me.h) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (7 + i * 2) + ' 0 R >>');
      pos[7 + i * 2] = n; tulis((7 + i * 2) + ' 0 obj\n<< /Length ' + s.length + (zip ? ' /Filter /FlateDecode' : '') + ' >>\nstream\n'); tulis(s); tulis('\nendstream\nendobj\n');
    }
    var x = n, J = 6 + H * 2; tulis('xref\n0 ' + J + '\n0000000000 65535 f \n'); for (var j = 1; j < J; j++) tulis(('0000000000' + pos[j]).slice(-10) + ' 00000 n \n'); tulis('trailer\n<< /Size ' + J + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + x + '\n%%EOF'); return new Blob(bag, { type: 'application/pdf' });
  }
};
/** Tabel dengan judul berulang. o: {x, y, kolom:[{j,w,r}], baris:[[...]], u, atas, bawah, halamanBaru(), abu} → y akhir */
Pdf.prototype.tabel = function (o) {
  var me = this, u = o.u || 7.5, lh = u * .43, pad = 1, y = o.y, W = o.kolom.reduce(function (a, k) { return a + k.w; }, 0);
  var gambar = function (sel, b, isi) {
    var L = sel.map(function (s, i) { return me.bungkus(s, o.kolom[i].w - pad * 2, u, b); }), n = Math.max.apply(null, L.map(function (l) { return l.length; })), h = n * lh + 2;
    if (!isi && y + h > o.bawah) { y = o.halamanBaru(); kepala(); }
    if (isi) me.kotak(o.x, y, W, h, .93); var x = o.x;
    L.forEach(function (l, i) { var k = o.kolom[i], y0 = y + 1 + lh * .8 + (b ? (n - l.length) * lh / 2 : 0); l.forEach(function (s, q) { me.teks(x + pad, y0 + q * lh, s, { u: u, b: b, r: b ? 't' : k.r, l: k.w - pad * 2 }); }); me.kotak(x, y, k.w, h); x += k.w; }); y += h;
  }, kepala = function () { gambar(o.kolom.map(function (k) { return k.j; }), true, true); };
  kepala(); o.baris.forEach(function (r) { gambar(r, false); }); return y;
};

/* ---------------------------------------------------------------- dokumen SIMAJAR: F4 mendatar 330 × 215 mm */
var KET_HADIR = 'Keterangan: H = Hadir, S = Sakit, I = Izin, A = Alpa, D = Dispensasi, L = Lainnya. Persentase kehadiran = (Hadir + Dispensasi) : Jumlah siswa.';
function kopPdf(p, sub, kiri, kanan) { p.halaman(); p.teks(20, 15, atur('nama_sekolah', 'SMA Negeri 1 Wonogiri').toUpperCase(), { u: 13, b: 1, r: 't', l: 300 }); p.teks(20, 20.5, sub, { u: 10, r: 't', l: 300 }); p.garis(20, 23, 320, 23, .6); kiri.forEach(function (s, i) { p.teks(20, 28.5 + i * 4.4, s, { u: 9 }); }); kanan.forEach(function (s, i) { p.teks(20, 28.5 + i * 4.4, s, { u: 9, r: 'k', l: 300 }); }); return 28.5 + Math.max(kiri.length, kanan.length) * 4.4; }
function nomorHalaman(p) { p.hal.forEach(function (c, i) { p.c = c; p.teks(20, 209, 'SIMAJAR SMANSARI', { u: 7 }); p.teks(20, 209, 'Halaman ' + (i + 1) + ' dari ' + p.hal.length, { u: 7, r: 'k', l: 300 }); }); }
function pengesahan(p, y, per, tanggal, namaKanan, nipKanan, jabatan, baru) {
  if (y + 36 > 203) y = baru() + 2; else y += 7;
  p.teks(28, y, 'Mengetahui,', { u: 9 }); p.teks(28, y + 4.4, 'Kepala Sekolah', { u: 9 }); p.teks(232, y, 'Wonogiri, ' + tgl(tanggal), { u: 9 }); p.teks(232, y + 4.4, jabatan, { u: 9 });
  p.teks(28, y + 26, (per && per.nama_ks) || '.....................................', { u: 9, b: 1, garis: !!(per && per.nama_ks) }); p.teks(28, y + 30.4, 'NIP ' + ((per && per.nip_ks) || ''), { u: 9 });
  p.teks(232, y + 26, namaKanan || '.....................................', { u: 9, b: 1, garis: !!namaKanan }); p.teks(232, y + 30.4, 'NIP ' + (nipKanan || ''), { u: 9 }); return y + 32;
}
/** Jurnal mengajar satu guru atau satu kelas. jurnal: bentuk ringkas dari server. */
function pdfJurnal(jurnal, o) {
  var p = new Pdf({ w: 330, h: 215, judul: 'Jurnal Mengajar ' + (o.nama || o.kelas) }), T = { n: 0, h: 0, s: 0, i: 0, a: 0, d: 0, l: 0 }, per = o.periode;
  var kiri = o.nama ? ['Nama Guru: ' + o.nama, 'NIP: ' + (o.nip || '-')] : ['Kelas: ' + o.kelas], kanan = ['Tahun Ajaran: ' + o.ta + (o.semester ? ' - Semester ' + o.semester : ''), 'Periode: ' + o.rentang];
  var baru = function () { return kopPdf(p, 'JURNAL MENGAJAR HARIAN GURU', kiri, kanan); }, y = baru();
  jurnal.forEach(function (j) { Object.keys(T).forEach(function (k) { T[k] += j[k]; }); });
  y = p.tabel({
    x: 20, y: y, bawah: 200, halamanBaru: baru, u: 7.5,
    kolom: [{ j: 'No', w: 8, r: 't' }, { j: 'Hari, tanggal', w: 30 }, { j: 'Jam ke-', w: 14, r: 't' }, { j: 'Kelas', w: 18, r: 't' }, { j: o.nama ? 'Mata pelajaran' : 'Mata pelajaran / Guru', w: 36 }, { j: 'Materi pembelajaran', w: 62 }, { j: 'Jml', w: 10, r: 't' }, { j: 'H', w: 10, r: 't' }, { j: 'S', w: 8, r: 't' }, { j: 'I', w: 8, r: 't' }, { j: 'A', w: 8, r: 't' }, { j: 'D', w: 8, r: 't' }, { j: 'L', w: 8, r: 't' }, { j: 'Siswa tidak hadir', w: 47 }, { j: 'Catatan', w: 25 }],
    baris: jurnal.map(function (j, i) { return [i + 1, HARI[hariKe(j.tgl)] + ', ' + tgl(j.tgl, 'p'), jamKe(j.jm, j.js), j.k, o.nama ? j.m : j.m + '\n' + j.g, j.mt, j.n, j.h, j.s, j.i, j.a, j.d, j.l, j.td.map(function (t) { return t[2] + ' (' + t[3] + (t[4] ? ': ' + t[4] : '') + ')'; }).join('; ') || '-', j.c || '-']; })
  });
  if (y + 14 > 203) y = baru();
  p.teks(20, y + 5, 'Jumlah pertemuan: ' + jurnal.length + '  |  Rekap kehadiran: H ' + T.h + ', S ' + T.s + ', I ' + T.i + ', A ' + T.a + ', D ' + T.d + ', L ' + T.l + '  |  Rata-rata kehadiran: ' + persen(T.h + T.d, T.n), { u: 8.5, b: 1 }); p.teks(20, y + 9.5, KET_HADIR, { u: 7.5 });
  pengesahan(p, y + 11, per, o.tanggal, o.nama || o.wali, o.nama ? o.nip : o.nipWali, o.nama ? 'Guru Mata Pelajaran' : 'Wali Kelas', baru); nomorHalaman(p); return p;
}
/** Rekap untuk Kepala Sekolah: tabel bebas. */
function pdfRekap(o) {
  var p = new Pdf({ w: 330, h: 215, judul: o.judul }), baru = function () { return kopPdf(p, o.judul.toUpperCase(), o.kiri, o.kanan); }, y = p.tabel({ x: 20, y: baru(), bawah: 200, halamanBaru: baru, u: 8, kolom: o.kolom, baris: o.baris });
  if (y + 8 > 203) y = baru(); p.teks(20, y + 5, KET_HADIR, { u: 7.5 }); var u = S.awal && saya(); pengesahan(p, y + 6, o.periode, hariIni(), u && u.nama, '', punya('ADMIN') ? 'Admin Kurikulum' : 'Pembuat Laporan', baru); nomorHalaman(p); return p;
}
function unduhBlob(b, nama) { var a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = nama.replace(/[^\w\d .()_-]+/g, '-'); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 20000); }

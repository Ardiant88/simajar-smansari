/* ============================================================================
 * inti.js — alat bantu, sesi, komunikasi server, cache data, dan komponen layar
 * ========================================================================== */
'use strict';
var VERSI = '2.0.0', HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'], BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var KAT = { H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Alpa', D: 'Dispensasi', L: 'Lainnya' }, PERAN = { GURU: 'Guru', ADMIN: 'Admin Kurikulum', KS: 'Kepala Sekolah' };
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(f, ms) {
  var t, a = null, jalan = function () { clearTimeout(t); if (!a) return; var x = a; a = null; f.apply(null, x); };
  var g = function () { a = arguments; clearTimeout(t); t = setTimeout(jalan, ms); };
  g.segera = jalan; g.batal = function () { clearTimeout(t); a = null; }; return g;
}
/* Simpanan perangkat yang masih tertunda dituntaskan saat aplikasi ditutup atau disembunyikan (HP sering langsung mematikan aplikasi). */
var TUNTAS = [];
function tuntaskan() { TUNTAS.forEach(function (g) { try { g.segera(); } catch (e) { } }); }
window.addEventListener('pagehide', tuntaskan);
document.addEventListener('visibilitychange', function () { if (document.hidden) tuntaskan(); });
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function idBaru(awalan) { var a = new Uint8Array(12), s = ''; crypto.getRandomValues(a); a.forEach(function (b) { s += ('0' + b.toString(16)).slice(-2); }); return awalan + s; }
function kn(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function angka(n) { return Number(n || 0).toLocaleString('id-ID'); }
function persen(a, b) { return b ? (Math.round(a / b * 1000) / 10).toLocaleString('id-ID') + '%' : '–'; }
function inisial(n) { var p = String(n || '?').split(',')[0].split(' ').filter(Boolean); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); }

/* ---- tanggal (selalu WIB) */
var FMT_HARI = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }), _hr = ['', 0];
function hariIni() { var n = Date.now(); if (n - _hr[1] > 5000 || n < _hr[1]) _hr = [FMT_HARI.format(n), n]; return _hr[0]; }
var KOL = new Intl.Collator('id', { numeric: true });
function jamIni() { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).format(new Date()); }
function geser(t, n) { return new Date(Date.parse(t + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
function selisih(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
function hariKe(t) { return new Date(t + 'T00:00:00Z').getUTCDay() || 7; }
function geserBulan(b, n) { var y = +b.slice(0, 4), m = +b.slice(5) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + ('0' + (m + 1)).slice(-2); }
function akhirBulan(b) { return geser(geserBulan(b, 1) + '-01', -1); }
function tgl(t, g) { if (!t) return '–'; var d = +t.slice(8, 10), b = BULAN[+t.slice(5, 7) - 1], y = t.slice(0, 4); return g === 'p' ? d + ' ' + b.slice(0, 3) + ' ' + y : g === 'h' ? HARI[hariKe(t)] + ', ' + d + ' ' + b + ' ' + y : g === 's' ? ('0' + d).slice(-2) + '/' + t.slice(5, 7) + '/' + y.slice(2) : d + ' ' + b + ' ' + y; }
function waktu(w) { return w ? tgl(w.slice(0, 10), 'p') + ' · ' + w.slice(11, 16).replace(':', '.') : '–'; }
function blnTeks(b) { return BULAN[+b.slice(5, 7) - 1] + ' ' + b.slice(0, 4); }
function daftarBulan(a, z) { var o = []; for (var b = a.slice(0, 7); b <= z.slice(0, 7); b = geserBulan(b, 1)) o.push(b); return o; }
function jamKe(a, b) { return a === b ? String(a) : a + '–' + b; }

/* ---- penyimpanan perangkat (gagal diam-diam bila diblokir) */
var Simpan = {
  ambil: function (k, sesi) { try { return JSON.parse((sesi ? sessionStorage : localStorage).getItem(k) || 'null'); } catch (e) { return null; } },
  taruh: function (k, v, sesi) { try { (sesi ? sessionStorage : localStorage).setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  hapus: function (k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { } }
};

/* ---- sesi */
var Sesi = {
  token: '', uid: '', ingat: false,
  pulih: function () { var s = Simpan.ambil('sj_sesi', true) || Simpan.ambil('sj_sesi'); if (!s) return false; this.token = s.token; this.uid = s.uid; this.ingat = s.ingat; return !!s.token; },
  tulis: function () { Simpan.taruh('sj_sesi', { token: this.token, uid: this.uid, ingat: this.ingat }, !this.ingat); },
  perbarui: function (t) { this.token = t; this.tulis(); },
  hapus: function () { Simpan.hapus('sj_sesi'); Simpan.hapus('sj_awal_' + this.uid); Simpan.hapus('sj_swr_' + this.uid); Simpan.hapus('sj_siswa_' + this.uid); Data.c = {}; Data.epoch++; Toko.t = {}; S.awal = S.guru = null; this.token = ''; }
};
var S = { awal: null, guru: null, jurnal: {}, hst: {} };
function saya() { return S.awal ? S.awal.saya : null; }
function punya(r) { return !!S.awal && S.awal.saya.peran.indexOf(r) >= 0; }
function atur(k, d) { var v = S.awal && S.awal.atur[k]; return v === undefined || v === '' ? d : v; }

/* ---- komunikasi server: POST text/plain (tanpa preflight), satu alamat */
function Galat(kode, pesan, data) { this.code = kode || 'SERVER'; this.message = pesan || 'Terjadi kesalahan.'; this.data = data || {}; } Galat.prototype = Object.create(Error.prototype);
var BACA = {}; 'awal jurnal.saya jurnal.riwayat kelas.siswa dash.sekolah rekap.jurnal rekap.siswa pantau.bulan cetak.bulan master.siswa master.riwayat pengguna.daftar atur.baca log.daftar notif.config notif.antrean blast.daftar crm.daftar crm.detail'.split(' ').forEach(function (a) { BACA[a] = 1; });
var Muat = { n: 0, mulai: function () { this.n++; var b = $('.bilah'); if (b) { b.classList.add('on'); b.style.width = '35%'; clearTimeout(this.t); this.t = setTimeout(function () { b.style.width = '80%'; }, 300); } }, selesai: function () { if (--this.n > 0) return; this.n = 0; clearTimeout(this.t); var b = $('.bilah'); if (b) { b.style.width = '100%'; setTimeout(function () { if (!Muat.n) { b.classList.remove('on'); setTimeout(function () { if (!Muat.n) b.style.width = '0'; }, 200); } }, 120); } } };
var API = {
  panggil: function (aksi, isi, o) {
    o = o || {}; var p = Object.assign({}, isi || {}); if (o.sesudah) p._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim({ action: aksi, token: Sesi.token, payload: p }, o, 0).then(function (r) {
      if (!o.diam) Muat.selesai();
      if (r.tokenBaru && Sesi.token) Sesi.perbarui(r.tokenBaru);
      if (r.nq > 0) kurasNotif();
      if (r.ubah) { Toko.terap(r.ubah); App.simpanAwal(); if (punya('GURU')) segarNanti(); Data.usang(/^(master|dash|pantau|kelas|crm|pengguna|log)/); }
      if (!r.ok) { var g = r.error || {}; if (g.code === 'AUTH' && aksi !== 'auth.login') App.sesiHabis(g.message); throw new Galat(g.code, g.message, g.data); }
      return o.lengkap ? r : r.data;
    }, function (e) { if (!o.diam) Muat.selesai(); throw e; });
  },
  _kirim: function (req, o, n) {
    var me = this, ab = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ab) ab.abort(); }, o.batas || 60000), ulang = BACA[req.action] || req.action === 'batch' || o.amanUlang;
    var f = window.DEMO ? window.DEMO(req) : fetch(CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ab ? ab.signal : undefined }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (s) { try { return JSON.parse(s); } catch (e) { throw new Error('Balasan server tidak dikenali. Periksa alamat di js/config.js dan akses Web App.'); } });
    return f.then(function (r) { clearTimeout(t); Jaringan.set(true); if (!r.ok && r.error && r.error.code === 'SIBUK' && n < 4) return jeda(600 * (n + 1) + Math.random() * 900).then(function () { return me._kirim(req, o, n + 1); }); return r; }, function (e) {
      clearTimeout(t); if (ulang && n < 2 && navigator.onLine !== false) return jeda(700 * (n + 1)).then(function () { return me._kirim(req, o, n + 1); });
      Jaringan.set(false); throw new Galat('JARINGAN', /Balasan server/.test(e.message) ? e.message : e.name === 'AbortError' ? 'Server terlalu lama merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
    });
  }
};
var Jaringan = { ok: true, set: function (v) { if (v === this.ok) return; this.ok = v; var b = $('#luring'); if (b) b.hidden = v; if (v && window.Antre) Antre.jalan(); } };
window.addEventListener('online', function () { Jaringan.set(true); if (window.Antre) Antre.jalan(); }); window.addEventListener('offline', function () { Jaringan.set(false); });
var segarNanti = debounce(function () { App.segarAwal(); }, 2000);
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 800);

/* ---- lapisan data: tampilkan dulu, segarkan di latar; baca pada saat yang sama digabung satu panggilan */
var Data = {
  c: {}, jalan: {}, epoch: 0, q: null, SEGAR: 45000,
  k: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  /** Nilai siap pakai atau undefined. Bila lama, disegarkan diam-diam. */
  lihat: function (a, p) { var k = this.k(a, p), e = this.c[k]; if (!e || e.wajib) return undefined; if (e.basi || Date.now() - e.t > this.SEGAR) this._net(a, p, k, true); return e.d; },
  ambil: function (a, p, o) { var d = o && o.paksa ? undefined : this.lihat(a, p); return d !== undefined ? Promise.resolve(d) : this._net(a, p, this.k(a, p), !!(o && o.diam)); },
  _net: function (a, p, k, diam) {
    var me = this, ep = this.epoch; if (this.jalan[k]) return this.jalan[k];
    var pr = new Promise(function (ok, no) { if (!me.q) { me.q = []; setTimeout(function () { me._kirim(); }, 0); } me.q.push({ a: a, p: p || {}, ok: ok, no: no, diam: diam }); }).then(function (d) {
      delete me.jalan[k]; if (ep !== me.epoch) return d;
      var h = JSON.stringify(d), l = me.c[k], beda = !l || l.h !== h.length + h.slice(0, 200) + h.slice(-400); me.c[k] = { d: d, t: Date.now(), h: h.length + h.slice(0, 200) + h.slice(-400) }; me.catat();
      if (diam && beda && l) App.segarkan(); return d;
    }, function (e) { delete me.jalan[k]; if (diam) return undefined; throw e; });
    return (this.jalan[k] = pr);
  },
  _kirim: function () {
    var q = this.q, berat = { 'rekap.jurnal': 1, 'rekap.siswa': 1, 'cetak.bulan': 1, 'master.siswa': 1 }, ringan = q.filter(function (j) { return !berat[j.a]; }); this.q = null;
    q.filter(function (j) { return berat[j.a]; }).forEach(function (j) { API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.no); });
    while (ringan.length) (function (g) {
      if (g.length === 1) return API.panggil(g[0].a, g[0].p, { diam: g[0].diam }).then(g[0].ok, g[0].no);
      API.panggil('batch', { calls: g.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: g.every(function (j) { return j.diam; }) }).then(function (h) { g.forEach(function (j, i) { var r = h[i] || {}; if (r.ok) j.ok(r.data); else { var e = r.error || {}; if (e.code === 'AUTH') App.sesiHabis(e.message); j.no(new Galat(e.code, e.message, e.data)); } }); }, function (e) { g.forEach(function (j) { j.no(e); }); });
    })(ringan.splice(0, 10));
  },
  isi: function (a, p, d) { var h = JSON.stringify(d); this.c[this.k(a, p)] = { d: d, t: Date.now(), h: h.length + h.slice(0, 200) + h.slice(-400) }; },
  /** Setelah menulis: cache terkait ditampilkan dulu lalu disegarkan (basi), atau wajib diambil ulang (wajib=true). */
  usang: function (re, wajib) { var c = this.c; this.epoch++; this.jalan = {}; Object.keys(c).forEach(function (k) { if (re.test(k)) { c[k].basi = true; if (wajib) c[k].wajib = true; } }); },
  siapkan: function (l) { var me = this; l.forEach(function (x) { var k = me.k(x[0], x[1]); if (!me.c[k] && !me.jalan[k]) me._net(x[0], x[1], k, true); }); },
  catat: debounce(function () { var o = {}; Object.keys(Data.c).filter(function (k) { return !/^(master\.siswa|cetak|rekap)/.test(k) && !Data.c[k].wajib; }).slice(-20).forEach(function (k) { o[k] = Data.c[k]; }); Simpan.taruh('sj_swr_' + Sesi.uid, o, true); }, 1500),
  pulih: function () { var o = Simpan.ambil('sj_swr_' + Sesi.uid, true) || {}; Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); }
};
function T(aksi, isi, o) { return API.panggil(aksi, isi, o); }

/* ---- Toko: salinan tabel sekolah di memori. Semua daftar & pilihan digambar dari sini tanpa menunggu server. */
var KUNCI = { GURU: 'id_guru', SISWA: 'id_siswa', KELAS: 'id_kelas', MAPEL: 'id_mapel', PERIODE: 'id_periode', PENEMPATAN_SISWA: 'id_penempatan', JADWAL: 'id_jadwal', KALENDER: 'id_kalender', DISPENSASI: 'id_dispensasi' };
var Toko = {
  t: {}, v: 0, _m: {},
  isi: function (tabel) { var me = this; Object.keys(tabel).forEach(function (n) { var o = {}, h = tabel[n].h, k = h.indexOf(KUNCI[n]); tabel[n].r.forEach(function (r) { var b = {}; for (var i = 0; i < h.length; i++) b[h[i]] = r[i]; o[r[k]] = b; }); me.t[n] = o; }); this.v++; },
  terap: function (ubah) { var me = this; Object.keys(ubah).forEach(function (n) { if (!me.t[n]) return; ubah[n].forEach(function (r) { me.t[n][r[KUNCI[n]]] = Object.assign({}, r); }); }); this.v++; },
  get: function (n, id) { return (this.t[n] || {})[id] || null; },
  semua: function (n) { var o = this.t[n] || {}; return Object.keys(o).map(function (k) { return o[k]; }); },
  memo: function (k, f) { var m = this._m[k]; if (!m || m[0] !== this.v) m = this._m[k] = [this.v, f()]; return m[1]; },
  /** Tampilkan perubahan seketika, kirim di latar, kembalikan bila server menolak. */
  optimis: function (n, baris, janji, pesan) {
    var me = this, lama = {}; baris.forEach(function (r) { var id = r[KUNCI[n]]; lama[id] = me.t[n][id]; me.t[n][id] = Object.assign({}, me.t[n][id], r); }); this.v++; App.segarkan(true);
    return janji().then(function (d) { if (pesan) roti(pesan, 'ok'); App.segarkan(true); return d; }, function (e) { Object.keys(lama).forEach(function (id) { if (lama[id]) me.t[n][id] = lama[id]; else delete me.t[n][id]; }); me.v++; App.segarkan(true); roti(e.message, 'x'); throw e; });
  }
};
function nmK(id) { var k = Toko.get('KELAS', id); return k ? k.nama_rombel : '–'; }
function nmM(id) { var m = Toko.get('MAPEL', id); return m ? m.nama : '–'; }
function nmG(id) { var g = Toko.get('GURU', id); return g ? g.nama : '–'; }
function urutNama(a, b) { return KOL.compare(a.nama, b.nama); }
function urutKelas(a, b) { return a.tingkat.length - b.tingkat.length || (a.jenis === 'kelompok') - (b.jenis === 'kelompok') || KOL.compare(a.nama_rombel, b.nama_rombel); }
function periodeSemua() { return Toko.semua('PERIODE').sort(function (a, b) { return a.tanggal_mulai < b.tanggal_mulai ? 1 : -1; }); }
function periodeUntuk(t) { return Toko.semua('PERIODE').filter(function (p) { return p.tanggal_mulai <= t && t <= p.tanggal_selesai; })[0] || null; }
function periodeKini() { var t = hariIni(), a = Toko.semua('PERIODE').filter(function (p) { return p.status === 'aktif'; }).sort(function (x, y) { return x.tanggal_mulai < y.tanggal_mulai ? -1 : 1; }); return a.filter(function (p) { return p.tanggal_selesai >= t; })[0] || a[a.length - 1] || null; }
/** Semester yang dipilih di bilah atas. */
function periode() { return Toko.get('PERIODE', S.periode) || periodeKini(); }
function kelasTA(ta, semua) { return Toko.memo('kelas' + ta + !!semua, function () { return Toko.semua('KELAS').filter(function (k) { return k.tahun_ajaran === ta && (semua || k.status === 'aktif'); }).sort(urutKelas); }); }
function guruAktif() { return Toko.memo('guruA', function () { return Toko.semua('GURU').filter(function (g) { return g.status === 'aktif'; }).sort(urutNama); }); }
function mapelAktif() { return Toko.memo('mapelA', function () { return Toko.semua('MAPEL').filter(function (g) { return g.status === 'aktif'; }).sort(urutNama); }); }
function waktuJp(jm, js, h) { var w = String((h === 5 && atur('waktu_jp_jumat', '')) || atur('waktu_jp', '')).split(','), a = (w[jm - 1] || '').split('-')[0], z = (w[js - 1] || '').split('-')[1]; return a && z ? a.trim().replace(':', '.') + '–' + z.trim().replace(':', '.') : ''; }

/* ---- komponen layar */
function roti(pesan, j, lama) { var r = $('.roti'); if (!r) { r = document.createElement('div'); r.className = 'roti'; r.setAttribute('role', 'status'); r.setAttribute('aria-live', 'polite'); document.body.appendChild(r); } var d = document.createElement('div'); d.className = j || ''; d.innerHTML = ik(j === 'ok' ? 'ok' : j === 'x' ? 'salah' : j === 'q' ? 'awas' : 'info') + '<span>' + esc(pesan) + '</span>'; r.appendChild(d); while (r.children.length > 3) r.firstChild.remove(); setTimeout(function () { d.remove(); }, lama || (j === 'x' ? 6500 : 3200)); }
function lc(t, j) { return '<span class="lc ' + (j || '') + '">' + esc(t) + '</span>'; }
function hd(k, n) { return '<span class="hd ' + k + '" title="' + KAT[k] + '">' + k + (n === undefined ? '' : ' ' + n) + '</span>'; }
function kosong(i, pesan, tombol) { return '<div class="kosong"><div class="bl">' + ik(i, 'b') + '</div><p>' + esc(pesan) + '</p>' + (tombol || '') + '</div>'; }
function kerangka(n, t) { var s = ''; for (var i = 0; i < (n || 4); i++) s += '<div class="kr" style="height:' + (t || 84) + 'px"></div>'; return s; }
function opsi(d, pilih, awal) { return (awal === undefined ? '' : '<option value="">' + esc(awal) + '</option>') + d.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(pilih) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
function opGuru(p, a) { return opsi(guruAktif().map(function (g) { return [g.id_guru, g.nama]; }), p, a); }
function opKelas(p, a, ta, saring) { return opsi(kelasTA(ta || (periode() || {}).tahun_ajaran).filter(saring || Boolean).map(function (k) { return [k.id_kelas, k.nama_rombel]; }), p, a); }
function opMapel(p, a) { return opsi(mapelAktif().map(function (m) { return [m.id_mapel, m.nama]; }), p, a); }
function opAngka(a, z, p, s) { var o = []; for (var i = a; i <= z; i++) o.push([i, i + (s || '')]); return opsi(o, p); }
/** Isian berlabel. o: {tipe, nilai, wajib, ket, ph, opsi, attr} */
function fi(nm, label, o) {
  o = o || {}; var id = 'f_' + nm, at = ' id="' + id + '" name="' + nm + '" class="in"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.attr ? ' ' + o.attr : ''), v = o.nilai === undefined || o.nilai === null ? '' : o.nilai, x;
  if (o.opsi !== undefined) x = '<select' + at + '>' + o.opsi + '</select>'; else if (o.tipe === 'area') x = '<textarea' + at + '>' + esc(v) + '</textarea>';
  else if (o.tipe === 'sandi') x = '<div class="sdi"><input type="password"' + at + ' value="' + esc(v) + '"><button type="button" class="ib" data-aksi="lihatSandi" aria-label="Tampilkan sandi">' + ik('mata') + '</button></div>';
  else x = '<input type="' + (o.tipe || 'text') + '"' + at + ' value="' + esc(v) + '">';
  return '<div class="fi" data-f="' + nm + '"><label for="' + id + '"' + (o.wajib ? ' class="wj"' : '') + '>' + esc(label) + '</label>' + x + (o.ket ? '<span class="ket">' + esc(o.ket) + '</span>' : '') + '</div>';
}
function salahDi(akar, nm, pesan) { $$('.fi.err', akar).forEach(function (f) { f.classList.remove('err'); var s = $('.sal', f); if (s) s.remove(); }); if (!nm) return false; var f = $('[data-f="' + nm + '"]', akar); if (!f) return false; f.classList.add('err'); var s = document.createElement('span'); s.className = 'sal'; s.setAttribute('role', 'alert'); s.textContent = pesan; f.appendChild(s); var i = $('.in', f) || $('input', f); if (i) i.focus(); return true; }
function tampilGalat(akar, e) { if (!salahDi(akar, e.data && e.data.kolom, e.message)) roti(e.message, 'x'); }
function nilaiForm(akar) { var o = {}; $$('input[name],select[name],textarea[name]', akar).forEach(function (i) { if (i.type === 'checkbox') { if (i.value !== 'on') (o[i.name] = o[i.name] || []).push.apply(o[i.name], i.checked ? [i.value] : []); else o[i.name] = i.checked; } else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; } else o[i.name] = i.value.trim(); }); return o; }
/** Jendela. o: {judul, sub, isi, aksi:[[teks,kelas,fn(root,btn)]], lebar, siap(root), kejadian:{}} */
var Dialog = {
  buka: function (o) {
    Dialog.tutup(true); var t = document.createElement('div'), asal = document.activeElement; t.className = 'tirai'; t._o = o;
    t.innerHTML = '<div class="dlg ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="kh"><div class="tumpuk"><h2>' + esc(o.judul) + '</h2>' + (o.sub ? '<p class="cap">' + esc(o.sub) + '</p>' : '') + '</div><button class="ib" type="button" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div><div class="kol dlg-isi">' + o.isi + '</div>' + (o.aksi ? '<div class="akx">' + o.aksi.map(function (a, i) { return '<button type="button" class="btn ' + a[1] + '" data-i="' + i + '">' + esc(a[0]) + '</button>'; }).join('') + '</div>' : '') + '</div>';
    t.addEventListener('click', function (e) { if (e.target === t || e.target.closest('[data-tutup]')) return Dialog.tutup(); var b = e.target.closest('.akx [data-i]'); if (b) { var f = o.aksi[+b.dataset.i][2]; if (!f) return Dialog.tutup(); f($('.dlg', t), b); } });
    t.addEventListener('keydown', function (e) { if (e.key === 'Escape') Dialog.tutup(); if (e.key === 'Enter' && e.target.tagName === 'INPUT' && o.aksi && !e.target.closest('.chipin')) { e.preventDefault(); $('.akx .btn:last-child', t).click(); } if (e.key === 'Tab') { var q = $$('button,input,select,textarea,a[href]', t).filter(function (x) { return x.offsetParent && !x.disabled; }), a = q[0], z = q[q.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
    document.body.appendChild(t); document.body.style.overflow = 'hidden'; Dialog.asal = asal; if (o.siap) o.siap($('.dlg', t)); var f = $('.dlg-isi input:not([type=checkbox]):not([type=radio]),.dlg-isi select,.dlg-isi textarea', t); (f && window.innerWidth >= 700 ? f : $('[data-tutup]', t)).focus({ preventScroll: true }); return $('.dlg', t);
  },
  tutup: function (diam) { var t = $('.tirai'); if (!t) return; t.remove(); document.body.style.overflow = ''; if (!diam && Dialog.asal && Dialog.asal.isConnected) Dialog.asal.focus({ preventScroll: true }); if (!diam && t._o.tutup) t._o.tutup(); },
  tanya: function (judul, pesan, ya, kelas) { return new Promise(function (ok) { var d = false; Dialog.buka({ judul: judul, isi: '<p>' + esc(pesan) + '</p>', aksi: [['Batal', 'n'], [ya, kelas || 'p', function () { d = true; Dialog.tutup(true); ok(true); }]], tutup: function () { if (!d) ok(false); } }); }); }
};
/** Jalankan aksi sambil menandai tombol sibuk; galat tampil di kolom terkait. */
function sibuk(b, janji, akar) { if (b) b.classList.add('sibuk'); return janji.then(function (d) { if (b) b.classList.remove('sibuk'); return d; }, function (e) { if (b) b.classList.remove('sibuk'); if (akar) tampilGalat(akar, e); else roti(e.message, 'x'); throw e; }); }
function salinTeks(t, pesan) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { roti(pesan || 'Tersalin', 'ok'); }, function () { Dialog.buka({ judul: 'Salin teks', isi: '<textarea class="in" readonly>' + esc(t) + '</textarea>', siap: function (r) { $('textarea', r).select(); } }); }); }
/** Bagi halaman tabel. Mengembalikan [baris, htmlNavigasi]. */
function halaman(d, st, per, satuan) { per = per || 50; var n = Math.max(1, Math.ceil(d.length / per)); st.hal = Math.min(st.hal || 1, n); var a = (st.hal - 1) * per; return [d.slice(a, a + per), d.length > per || satuan ? '<div class="hal"><span>Menampilkan ' + (d.length ? angka(a + 1) + '–' + angka(Math.min(a + per, d.length)) : 0) + ' dari ' + angka(d.length) + ' ' + (satuan || 'baris') + '</span>' + (n > 1 ? '<span class="baris"><button class="btn n" data-aksi="ke" data-n="' + (st.hal - 1) + '"' + (st.hal < 2 ? ' disabled' : '') + '>Sebelumnya</button><span class="num">' + st.hal + ' / ' + n + '</span><button class="btn n" data-aksi="ke" data-n="' + (st.hal + 1) + '"' + (st.hal >= n ? ' disabled' : '') + '>Berikutnya</button></span>' : '') + '</div>' : '']; }

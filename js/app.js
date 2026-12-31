/* ============================================================================
 * app.js — perpindahan layar, kerangka, masuk/keluar, dan pemasangan PWA
 * ========================================================================== */
'use strict';
var LAYAR = {};
function layar(id, def) { LAYAR[id] = def; }
var NAV_GURU = [['beranda', 'beranda', 'Beranda'], ['isi', 'isi', 'Isi Jurnal'], ['jurnal', 'buku', 'Jurnal Saya'], ['jadwal', 'jadwal', 'Jadwal'], ['lainnya', 'menu', 'Lainnya']];
var NAV_GURU2 = [['rekap-saya', 'grafik', 'Rekap Saya'], ['cetak', 'cetak', 'Cetak & Unduh']];
var NAV_ADMIN = [
  ['Monitoring', [['dashboard', 'dash', 'Dashboard'], ['rekap', 'grafik', 'Rekap & Monitoring'], ['pantau', 'cekKotak', 'Kelengkapan Guru'], ['cetak-jurnal', 'cetak', 'Cetak Jurnal']]],
  ['Kurikulum', [['jadwal-mengajar', 'jam', 'Jadwal Mengajar'], ['dispensasi', 'dispen', 'Dispensasi'], ['mutasi', 'mutasi', 'Mutasi Siswa', 'A'], ['alih', 'alih', 'Alih Jadwal Guru', 'A'], ['kalender', 'jadwal', 'Kalender Sekolah', 'A']]],
  ['Data', [['data', 'data', 'Data Master', 'A'], ['tahun', 'ta', 'Tahun Ajaran Baru', 'A'], ['pengguna', 'pengguna', 'Pengguna', 'A']]],
  ['Komunikasi', [['notifikasi', 'wa', 'WhatsApp & Notifikasi', 'A'], ['crm', 'kontak', 'CRM Kontak', 'A']]],
  ['Sistem', [['pengaturan', 'atur', 'Pengaturan', 'A'], ['migrasi', 'pindah', 'Migrasi Data Lama', 'A'], ['log', 'riwayat', 'Log Perubahan', 'A']]]
];
function navAdmin() { var a = punya('ADMIN'); return NAV_ADMIN.map(function (g) { return [g[0], g[1].filter(function (m) { return a || m[3] !== 'A'; })]; }).filter(function (g) { return g[1].length; }); }
function pengelola() { return punya('ADMIN') || punya('KS'); }

var App = {
  id: '', q: {}, seq: 0, html: '',
  mulai: function () {
    document.body.insertAdjacentHTML('afterbegin', '<div class="bilah"></div>');
    window.addEventListener('hashchange', function () { App.tampil(); });
    if (Sesi.pulih()) {
      var a = Simpan.ambil('sj_awal_' + Sesi.uid, !Sesi.ingat);
      if (a && a.versi === VERSI) { this.terapkan(a); Data.pulih(); var s = Simpan.ambil('sj_siswa_' + Sesi.uid, true); if (s) Toko.isi(s); this.tampil(); this.segarAwal(); return; }
      $('#app').innerHTML = '<div class="isi" style="padding-top:32px">' + kerangka(4, 96) + '</div>';
      API.panggil('awal').then(function (d) { App.terapkan(d); App.tampil(); }, function (e) { if (e.code !== 'AUTH') $('#app').innerHTML = '<div class="masukp"><div class="kartu">' + kosong('luring', e.message, '<button class="btn p" onclick="location.reload()">Coba Lagi</button>') + '</div></div>'; });
      return;
    }
    this.tampil();
  },
  /** Pasang paket data pembuka ke memori dan simpan agar pembukaan berikutnya seketika. */
  terapkan: function (d) {
    S.awal = d; Sesi.uid = d.saya.id; Sesi.tulis();
    if (d.tabel) { var sis = Toko.t.SISWA, pen = Toko.t.PENEMPATAN_SISWA; Toko.isi(d.tabel); if (sis) { Toko.t.SISWA = sis; Toko.t.PENEMPATAN_SISWA = pen; } }
    if (d.guru) pasangGuru(d.guru);
    if (!S.mode) S.mode = Simpan.ambil('sj_mode_' + d.saya.id) || (punya('GURU') && (!pengelola() || window.innerWidth < 1024) ? 'GURU' : pengelola() ? 'ADMIN' : 'GURU');
    this.simpanAwal();
  },
  simpanAwal: debounce(function () {
    if (!S.awal || S.awal.saya.wajib || !Sesi.token) return; var tb = S.awal.tabel || {};
    Object.keys(tb).forEach(function (n) { if (Toko.t[n]) tb[n] = { h: tb[n].h, r: Toko.semua(n).map(function (r) { return tb[n].h.map(function (k) { return r[k]; }); }) }; });
    Simpan.taruh('sj_awal_' + Sesi.uid, S.awal, !Sesi.ingat);
  }, 300),
  segarAwal: function () { if (!Sesi.token) return; this._awal = Date.now(); var gen = Antre.gen; API.panggil('awal', {}, { diam: true }).then(function (d) { if (gen !== Antre.gen) return App.segarAwal(); var ep = JSON.stringify(d); if (ep !== App._h) { App._h = ep; App.terapkan(d); App.segarkan(); } if (window.Antre) Antre.jalan(); App.siapkan(); }).catch(function () { }); },
  /** Ambil lebih dulu data layar yang hampir pasti dibuka. */
  siapkan: function () { if (!pengelola() || !S.awal || S.awal.saya.wajib) return; var f = function () { Data.siapkan([['dash.sekolah', {}], ['pantau.bulan', { bulan: hariIni().slice(0, 7) }], ['rekap.jurnal', { bulan: hariIni().slice(0, 7) }]].concat(punya('ADMIN') ? [['pengguna.daftar', {}]] : [])); muatSiswa(true); }; window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 600); },
  beranda: function () { return S.mode === 'GURU' && punya('GURU') ? 'beranda' : pengelola() ? 'dashboard' : 'beranda'; },
  ke: function (h, ganti) { h = '#/' + h; if (ganti) { history.replaceState(null, '', h); this.tampil(); } else if (location.hash === h) this.tampil(); else location.hash = h; },
  tampil: function () {
    if (!Sesi.token || !S.awal) return this.masuk(); if (S.awal.saya.wajib) { this.id = 'sandi'; this.q = {}; return this.gambar(++this.seq); }
    var h = location.hash.replace(/^#\/?/, '').split('?'), id = h[0], q = {}; (h[1] || '').split('&').forEach(function (p) { if (p) { var i = p.indexOf('='); q[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); } });
    var L = LAYAR[id]; if (!L || (L.peran && !L.peran.some(punya))) { id = this.beranda(); q = {}; history.replaceState(null, '', '#/' + id); }
    if (id !== this.id) window.scrollTo(0, 0); Dialog.tutup(true); this.baru = id !== this.id || JSON.stringify(q) !== JSON.stringify(this.q); this.id = id; this.q = q; this.html = '';
    if (LAYAR[id].masuk && this.baru) LAYAR[id].masuk(q, this.st()); this.gambar(++this.seq);
  },
  st: function () { return (S.hst[this.id] = S.hst[this.id] || {}); },
  gambar: function (seq) {
    var me = this, L = LAYAR[this.id], q = this.q, st = this.st(), perlu = L.butuh ? L.butuh(q, st) : [], janji = [], tunggu;
    if (L.siswa && !Toko.t.SISWA) janji.push(muatSiswa());
    var d = perlu.map(function (x) { var v = Data.lihat(x[0], x[1]); if (v === undefined) janji.push(Data.ambil(x[0], x[1])); return v; });
    if (!janji.length) return this.pasang(L.gambar(q, st, d));
    tunggu = setTimeout(function () { if (seq === me.seq) me.pasang(kerangka(5), true); }, 90);
    Promise.all(janji).then(function () { clearTimeout(tunggu); if (seq !== me.seq) return; me.pasang(L.gambar(q, st, perlu.map(function (x) { return Data.lihat(x[0], x[1]); }))); }, function (e) { clearTimeout(tunggu); if (seq !== me.seq || e.code === 'AUTH') return; me.pasang('<div class="kartu">' + kosong('luring', e.message, '<button class="btn p" data-aksi="muatUlang">Coba Lagi</button>') + '</div>', true); });
  },
  /** Gambar ulang tanpa kedip: posisi gulir, fokus, dan kursor dipertahankan. */
  segarkan: function (paksa) { var L = LAYAR[this.id]; if (!L || !S.awal || (L.tahan && L.tahan(this.st()) && !paksa)) return; if (this._sg) return; var me = this; this._sg = true; Promise.resolve().then(function () { me._sg = false; if (S.awal && LAYAR[me.id]) me.gambar(++me.seq); }); },
  pasang: function (html, sementara) {
    var L = LAYAR[this.id], st = this.st(), u = saya(), judul = typeof L.judul === 'function' ? L.judul(this.q, st) : L.judul, admin = L.peran && L.peran.indexOf('GURU') < 0, kanan = !sementara && L.kanan ? L.kanan(this.q, st) : '', app = $('#app');
    if (!$('#layar')) { app.className = 'rangka'; app.innerHTML = '<aside class="sisi"></aside><div style="min-width:0"><div id="luring" class="luring"' + (Jaringan.ok ? ' hidden' : '') + ' role="status">' + ik('luring', 'k') + '<span>Tidak terhubung. Jurnal tetap dapat diisi dan akan dikirim saat daring.</span></div><div id="layar"></div></div><nav class="bawah" aria-label="Navigasi utama"></nav>'; }
    this.gambarNav(); document.title = judul + ' — SIMAJAR SMANSARI';
    var per = admin && L.periode !== false && Toko.semua('PERIODE').length > 1 ? '<select class="in" style="width:auto;background-color:var(--bg)" aria-label="Semester" data-ubah="periode">' + opsi(periodeSemua().map(function (p) { return [p.id_periode, p.tahun_ajaran + ' ' + p.semester + (p.status === 'arsip' ? ' (arsip)' : '')]; }), (periode() || {}).id_periode) + '</select>' : '';
    var kepala = '<header class="atas"><div class="baris apit lentur">' + (L.kembali ? '<div class="baris"><button class="ib" data-aksi="kembali" aria-label="Kembali" style="margin-left:-10px">' + ik('kembali') + '</button><h1 style="font-size:18px;line-height:26px">' + esc(judul) + '</h1></div>' : '<h1>' + esc(judul) + '</h1>') + '<div class="baris bungkus" style="justify-content:flex-end">' + kanan + '<span class="hanya-l">' + per + '</span></div></div>' + (u ? '<div class="baris hanya-l" style="border-left:1px solid var(--line);padding-left:16px"><span class="av">' + inisial(u.nama) + '</span><div class="tumpuk"><span class="lab">' + esc(u.nama) + '</span><span class="baris" style="gap:4px">' + u.peran.map(function (r) { return '<span class="lc ' + (r === 'ADMIN' ? 'am' : 'b') + '" style="padding:0 8px;font-size:12px">' + PERAN[r] + '</span>'; }).join('') + '</span></div></div>' : '') + '</header>';
    if (L.kepala && !sementara) kepala = L.kepala(this.q, st, kepala);
    var semua = kepala + '<main class="isi' + (L.sempit ? ' sempit' : '') + (L.form ? ' form' : '') + (this.baru && !sementara ? ' masuk' : '') + '">' + html + '</main>', banding = kepala + html;
    if (banding === this.html) return; var y = window.scrollY, ak = document.activeElement, fid = ak && ak.id && ak.closest('#layar') ? ak.id : '', sel = null; try { sel = [ak.selectionStart, ak.selectionEnd]; } catch (e) { }
    $('#layar').innerHTML = semua; this.html = banding; if (!this.baru) window.scrollTo(0, y); if (!sementara) this.baru = false;
    if (fid) { var f = document.getElementById(fid); if (f) { f.focus({ preventScroll: true }); try { if (sel && sel[0] !== null) f.setSelectionRange(sel[0], sel[1]); } catch (e) { } } }
    if (!sementara && L.siap) L.siap($('#layar'), this.q, st);
  },
  gambarNav: function () {
    var id = (LAYAR[this.id] || {}).nav || this.id, wajib = S.awal.saya.wajib, a = function (m) { return '<a href="#/' + m[0] + '"' + (m[0] === id ? ' class="on" aria-current="page"' : '') + '>' + ik(m[1]) + '<span>' + m[2] + '</span></a>'; }, g = S.mode === 'GURU' || !pengelola(), n = window.Antre ? Antre.jumlah() : 0;
    var sisi = '<div class="merek"><span class="bl">' + ik('bukuBuka') + '</span><span>SIMAJAR<small>' + esc(atur('nama_sekolah', 'SMA Negeri 1 Wonogiri').replace('SMA Negeri', 'SMAN')) + '</small></span></div><nav aria-label="Menu utama">' + (wajib ? '' : (punya('GURU') ? (pengelola() ? '<div class="grup">Mengajar</div>' : '') + NAV_GURU.slice(0, 4).concat(NAV_GURU2).map(a).join('') : '') + (pengelola() ? navAdmin().map(function (k) { return '<div class="grup">' + k[0] + '</div>' + k[1].map(a).join(''); }).join('') : '') + '<div class="grup">Akun</div>' + a(['sandi', 'saku', 'Ganti Sandi'])) + '</nav><div class="bw">' + (this.pasangPwa ? '<button class="kel" data-aksi="pasangApp">' + ik('pasang') + 'Pasang Aplikasi</button>' : '') + '<button class="kel" data-aksi="keluar">' + ik('keluar') + 'Keluar</button></div>';
    var bw = g ? NAV_GURU : [['dashboard', 'dash', 'Dashboard'], ['rekap', 'grafik', 'Rekap'], ['pantau', 'cekKotak', 'Kelengkapan'], punya('ADMIN') ? ['jadwal-mengajar', 'jam', 'Jadwal'] : ['cetak-jurnal', 'cetak', 'Cetak'], ['menu', 'menu', 'Menu']];
    var akt = bw.some(function (m) { return m[0] === id; }) ? id : bw[4][0], bawah = bw.map(function (m) { return '<a href="#/' + m[0] + '"' + (m[0] === akt ? ' class="on" aria-current="page"' : '') + '>' + ik(m[1]) + '<span>' + m[2] + '</span>' + (m[0] === 'jurnal' && n ? '<b class="titik">' + n + '</b>' : '') + '</a>'; }).join('');
    var s = $('.sisi'), b = $('.bawah'); if (s._h !== sisi) { var y = $('nav', s) ? $('nav', s).scrollTop : 0; s.innerHTML = s._h = sisi; var nv = $('nav', s), on = $('a.on', nv); nv.scrollTop = y; if (on && (on.offsetTop - nv.offsetTop < nv.scrollTop || on.offsetTop - nv.offsetTop + 40 > nv.scrollTop + nv.clientHeight)) nv.scrollTop = on.offsetTop - nv.offsetTop - nv.clientHeight / 2; } if (b._h !== bawah) b.innerHTML = b._h = bawah; b.hidden = wajib || !!(LAYAR[this.id] || {}).form;
  },

  /* ---- masuk & keluar */
  masuk: function (pesan) {
    this.id = ''; this.html = ''; var app = $('#app'); app.className = ''; var n = Simpan.ambil('sj_nama') || '';
    app.innerHTML = '<main class="masukp"><form class="kartu" id="fMasuk" novalidate><div class="kosong" style="padding:0;color:inherit"><span class="av m" style="width:64px;height:64px">' + ik('bukuBuka', 'b') + '</span><h1 class="biru">SIMAJAR SMANSARI</h1><p class="lab mut">Jurnal Mengajar SMA Negeri 1 Wonogiri</p></div>' + (pesan ? '<div class="pita q">' + ik('info') + '<span>' + esc(pesan) + '</span></div>' : '') + (!window.DEMO && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(CONFIG.GAS_URL) && !/localhost|127\.0\.0\.1/.test(CONFIG.GAS_URL) ? '<div class="pita x">' + ik('salah') + '<span>Alamat server belum diisi di js/config.js.</span></div>' : '') + fi('username', 'Nama pengguna', { nilai: n, attr: 'autocomplete="username" autocapitalize="none" spellcheck="false"' }) + fi('sandi', 'Kata sandi', { tipe: 'sandi', attr: 'autocomplete="current-password"' }) + '<label class="pil"><input type="checkbox" name="ingat"' + (window.innerWidth < 1024 ? ' checked' : '') + '> Tetap masuk di perangkat ini</label><button class="btn p w" type="submit" style="min-height:48px">Masuk</button><p class="cap" style="text-align:center;border-top:1px solid var(--line);padding-top:14px">Lupa sandi? <b class="biru">Hubungi Admin Kurikulum</b></p></form></main>';
    $(n ? '#f_sandi' : '#f_username').focus({ preventScroll: true }); if (!window.DEMO) fetch(CONFIG.GAS_URL + '?w=1', { mode: 'no-cors' }).catch(function () { });
    $('#fMasuk').onsubmit = function (e) {
      e.preventDefault(); var v = nilaiForm(this), b = $('[type=submit]', this), f = this; if (!v.username) return salahDi(f, 'username', 'Isi nama pengguna.'); if (!v.sandi) return salahDi(f, 'sandi', 'Isi kata sandi.');
      sibuk(b, API.panggil('auth.login', { username: v.username, sandi: $('#f_sandi').value, ingat: v.ingat }, { lengkap: true, sesudah: [['awal', {}], ['dash.sekolah', {}]] }).then(function (r) { Simpan.taruh('sj_nama', v.username.toLowerCase()); return App.sudahMasuk(r, v.ingat); })).catch(function (e) { $$('.roti > div').forEach(function (x) { x.remove(); }); salahDi(f, 'sandi', e.message); });
    };
  },
  sudahMasuk: function (r, ingat) {
    Sesi.token = r.data.token; Sesi.ingat = !!ingat; var a = r.sesudah && r.sesudah[0], d = r.sesudah && r.sesudah[1]; if (a && !a.ok) throw new Galat(a.error.code, a.error.message);
    return (a ? Promise.resolve(a.data) : API.panggil('awal')).then(function (w) { S.mode = ''; App.terapkan(w); if (d && d.ok) Data.isi('dash.sekolah', {}, d.data); if (/^#\/?(sandi)?$/.test(location.hash || '#')) history.replaceState(null, '', '#/' + App.beranda()); App.tampil(); App.siapkan(); Antre.jalan(); });
  },
  sesiHabis: function (pesan) { if (!Sesi.token) return; Sesi.hapus(); Dialog.tutup(true); this.masuk(pesan || 'Sesi berakhir. Silakan masuk kembali.'); },
  aksi: {
    kembali: function () { var k = LAYAR[App.id].kembali; history.length > 1 && k === true ? history.back() : App.ke(k === true ? App.beranda() : k); },
    muatUlang: function () { App.tampil(); }, tutupDialog: function () { Dialog.tutup(); },
    lihatSandi: function (b) { var i = $('input', b.parentNode), t = i.type === 'password'; i.type = t ? 'text' : 'password'; b.innerHTML = ik(t ? 'tutupMata' : 'mata'); b.setAttribute('aria-label', t ? 'Sembunyikan sandi' : 'Tampilkan sandi'); },
    ke: function (b) { App.st().hal = +b.dataset.n; App.segarkan(true); },
    mode: function (b) { S.mode = b.dataset.m; Simpan.taruh('sj_mode_' + Sesi.uid, S.mode); App.ke(App.beranda()); },
    keluar: function () { var n = Antre.jumlah(), lanjut = function () { var u = Sesi.uid; Sesi.hapus(); Simpan.hapus('sj_awal_' + u); S.hst = {}; S.mode = ''; history.replaceState(null, '', '#/'); App.masuk(); }; if (n) Dialog.tanya('Keluar dari SIMAJAR?', n + ' jurnal belum terkirim. Jurnal itu tetap aman di perangkat ini dan akan dikirim setelah Anda masuk kembali.', 'Keluar', 'd').then(function (y) { if (y) lanjut(); }); else lanjut(); },
    pasangApp: function () {
      if (App.pasangPwa) { App.pasangPwa.prompt(); App.pasangPwa.userChoice.then(function (r) { if (r.outcome === 'accepted') { App.pasangPwa = null; App.segarkan(true); } }); return; }
      var ios = /iphone|ipad|ipod/i.test(navigator.userAgent); Dialog.buka({ judul: 'Pasang di layar utama', isi: ios ? '<ol style="margin:0;padding-left:20px"><li>Buka alamat ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> ' + ik('bagi', 'k') + '.</li><li>Pilih <b>Tambahkan ke Layar Utama</b>, lalu <b>Tambah</b>.</li></ol>' : '<ol style="margin:0;padding-left:20px"><li>Buka alamat ini di <b>Chrome</b> atau <b>Edge</b>.</li><li>Buka menu browser (⋮).</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li></ol>', aksi: [['Mengerti', 'p']] });
    }
  }
};
/** Data seluruh siswa (admin & kepala sekolah): sekali muat, lalu semua pencarian terjadi di perangkat. */
function muatSiswa(diam) { if (muatSiswa.j) return muatSiswa.j; if (Toko.t.SISWA && Date.now() - (muatSiswa.t || 0) < 300000) return Promise.resolve(); return (muatSiswa.j = API.panggil('master.siswa', {}, { diam: diam }).then(function (d) { muatSiswa.j = null; muatSiswa.t = Date.now(); Toko.isi(d); Simpan.taruh('sj_siswa_' + Sesi.uid, d, true); if (diam) App.segarkan(); }, function (e) { muatSiswa.j = null; if (!diam) throw e; })); }

/* ---- satu pendengar untuk semua tombol dan isian */
document.addEventListener('click', function (e) { var b = e.target.closest('[data-aksi]'); if (!b || b.disabled) return; var n = b.dataset.aksi, L = LAYAR[App.id] || {}, f = (L.aksi && L.aksi[n]) || App.aksi[n]; if (f) { if (b.tagName === 'A') e.preventDefault(); f(b, e, App.st()); } });
document.addEventListener('input', function (e) { var n = e.target.dataset.isi, L = LAYAR[App.id]; if (n && L && L.isi && L.isi[n]) L.isi[n](e.target.value, e.target, App.st()); });
document.addEventListener('change', function (e) { var n = e.target.dataset.ubah, L = LAYAR[App.id]; if (n === 'periode') { S.periode = e.target.value; S.hst = {}; return App.tampil(); } if (n && L && L.isi && L.isi[n]) L.isi[n](e.target.type === 'checkbox' ? e.target.checked : e.target.value, e.target, App.st()); });
document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('tr[data-aksi]')) { e.preventDefault(); e.target.click(); } });
/* niat pengguna: kursor atau jari mendekati menu → data disiapkan lebih dulu */
['pointerover', 'touchstart', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) { var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !S.awal) return; var id = a.getAttribute('href').slice(2).split('?')[0], L = LAYAR[id]; if (!L || !L.butuh || (L.peran && !L.peran.some(punya)) || Date.now() - (L._s || 0) < 20000) return; L._s = Date.now(); Data.siapkan(L.butuh({}, S.hst[id] || {})); }, { passive: true }); });
document.addEventListener('visibilitychange', function () { if (document.hidden || !Sesi.token) return; if (Date.now() - (App._awal || 0) > 180000) App.segarAwal(); else if (window.Antre) Antre.jalan(); });
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.pasangPwa = e; if (S.awal) App.segarkan(); });
window.addEventListener('appinstalled', function () { App.pasangPwa = null; });

/* ---- layar umum */
layar('sandi', {
  judul: 'Ganti Sandi', sempit: true, nav: 'sandi', tahan: function (st) { return st.k; },
  gambar: function () { return (saya().wajib ? '<div class="pita am">' + ik('perisai') + '<span>Ganti sandi awal sebelum melanjutkan.</span></div>' : '') + '<form class="kartu kol" id="fSandi" novalidate><input type="text" autocomplete="username" value="' + esc(saya().username) + '" hidden>' + fi('lama', 'Sandi lama', { tipe: 'sandi', attr: 'autocomplete="current-password" data-isi="cek"' }) + fi('baru', 'Sandi baru', { tipe: 'sandi', attr: 'autocomplete="new-password" data-isi="cek"' }) + fi('ulang', 'Ulangi sandi baru', { tipe: 'sandi', attr: 'autocomplete="new-password" data-isi="cek"' }) + '<div id="syarat" class="tumpuk" style="border-top:1px solid var(--line);padding-top:12px"></div><button class="btn p w" type="submit">Simpan Sandi</button></form>' + (saya().wajib ? '<button class="btn" data-aksi="keluar">Keluar</button>' : ''); },
  siap: function (el) { LAYAR.sandi.isi.cek(); $('#fSandi', el).onsubmit = function (e) { e.preventDefault(); var v = nilaiForm(this), f = this; if (!LAYAR.sandi.isi.cek()) return roti('Sandi baru belum memenuhi syarat.', 'x'); sibuk($('[type=submit]', f), API.panggil('auth.sandi', { lama: v.lama, baru: v.baru, ingat: Sesi.ingat }, { lengkap: true, sesudah: [['awal', {}]] }), f).then(function (r) { App.st().k = false; roti('Sandi berhasil diganti.', 'ok'); App.sudahMasuk(r, Sesi.ingat); }).catch(function () { }); }; },
  isi: { cek: function (v, el, st) { if (st) st.k = true; var a = $('#f_baru').value, b = $('#f_ulang').value, s = [['Minimal 8 karakter', a.length >= 8], ['Mengandung huruf dan angka', /[a-z]/i.test(a) && /\d/.test(a)], ['Sandi baru cocok', !!a && a === b]]; $('#syarat').innerHTML = s.map(function (x) { return '<span class="baris lab ' + (x[1] ? 'hij' : 'mut') + '">' + ik('ok') + x[0] + '</span>'; }).join(''); return s.every(function (x) { return x[1]; }); } }
});
function kartuAkun() { var u = saya(); return '<div class="kartu baris"><span class="av">' + inisial(u.nama) + '</span><div class="tumpuk lentur"><h3 class="elip">' + esc(u.nama) + '</h3><span class="cap">' + u.peran.map(function (r) { return PERAN[r]; }).join(' · ') + '</span></div></div>' + (punya('GURU') && pengelola() ? '<div class="kartu"><p class="lab" style="margin-bottom:8px">Tampilan menu</p><div class="tab rt"><button data-aksi="mode" data-m="GURU"' + (S.mode === 'GURU' ? ' class="on"' : '') + '>Guru</button><button data-aksi="mode" data-m="ADMIN"' + (S.mode !== 'GURU' ? ' class="on"' : '') + '>' + (punya('ADMIN') ? 'Admin Kurikulum' : 'Kepala Sekolah') + '</button></div></div>' : ''); }
function kakiMenu() { return '<div class="kartu menu-l" style="padding-block:4px"><a href="#/sandi">' + ik('saku') + 'Ganti Sandi</a>' + (window.matchMedia('(display-mode: standalone)').matches ? '' : '<button data-aksi="pasangApp">' + ik('pasang') + 'Pasang Aplikasi</button>') + '<button data-aksi="keluar">' + ik('keluar') + 'Keluar</button></div><p class="cap" style="text-align:center">SIMAJAR SMANSARI ' + VERSI + '</p>'; }
layar('menu', { judul: 'Menu', sempit: true, peran: ['ADMIN', 'KS'], periode: false, gambar: function () { return kartuAkun() + '<div class="kartu"><div class="fi"><label for="spr">Semester yang ditampilkan</label><select class="in" id="spr" data-ubah="periode">' + opsi(periodeSemua().map(function (p) { return [p.id_periode, p.tahun_ajaran + ' ' + p.semester]; }), (periode() || {}).id_periode) + '</select></div></div>' + navAdmin().map(function (g) { return '<div class="kartu menu-l" style="padding-block:10px 4px"><span class="grup mut">' + g[0] + '</span>' + g[1].map(function (m) { return '<a href="#/' + m[0] + '">' + ik(m[1]) + m[2] + '</a>'; }).join('') + '</div>'; }).join('') + kakiMenu(); } });
if ('serviceWorker' in navigator && !window.DEMO && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });

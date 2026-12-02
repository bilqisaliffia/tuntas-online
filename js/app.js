/* TUNTAS - aplikasi (versi statis). Semua halaman dirender di browser. */
(function (w) {
  'use strict';

  var C = w.TUNTAS_CONFIG, DB = w.TuntasDB;
  var U = null;
  var S = { flash: null, kuisHasil: null };

  /* ---------- pembantu ---------- */
  function e(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nl2br(s) { return e(s).replace(/\n/g, '<br>'); }
  function labelPeran(r) { return { admin: 'Admin', guru: 'Guru BK', siswa: 'Siswa' }[r] || r; }
  function tgl(s) { return DB.tglId(s); }
  function jamDari(s) { return String(s || '').substr(11, 5); }
  function mine(t) { return DB.d[t].filter(function (r) { return r.user_id === U.id; }); }
  function byIdDesc(a, b) { return b.id - a.id; }
  function ada(t) { return mine(t).length > 0; }
  function akt(kode) { return mine('aktivitas').some(function (r) { return r.kode === kode; }); }
  function catat(uid, kode) {
    var d = DB.d;
    if (!d.aktivitas.some(function (r) { return r.user_id === uid && r.kode === kode; })) {
      d.aktivitas.push({ id: DB.nextId('aktivitas'), user_id: uid, kode: kode, dibuat: DB.now() });
    }
  }
  function flash(type, msg) { S.flash = { type: type, msg: msg }; }
  function siswaList() {
    return DB.d.users.filter(function (u) { return u.role === 'siswa'; }).sort(function (a, b) { return a.nama.localeCompare(b.nama); });
  }
  function userById(id) {
    var d = DB.d.users;
    for (var i = 0; i < d.length; i++) { if (d[i].id === id) { return d[i]; } }
    return null;
  }
  function namaUser(id) { var u = userById(id); return u ? u.nama : '(dihapus)'; }
  function terakhir(arr, uid) {
    var hasil = null;
    arr.forEach(function (r) { if (r.user_id === uid && (!hasil || r.id > hasil.id)) { hasil = r; } });
    return hasil;
  }

  var MOODS = { senang: ['😄', 'Senang'], biasa: ['😐', 'Biasa'], cemas: ['😟', 'Cemas'], sedih: ['😢', 'Sedih'] };
  var JENIS = ['Stres Akademik', 'Masalah Belajar', 'Manajemen Waktu', 'Refleksi Diri', 'Lainnya'];
  var STATUS = ['Menunggu', 'Dijadwalkan', 'Selesai'];

  function badge(s) {
    var k = { Menunggu: 'st-tunggu', Dijadwalkan: 'st-jadwal', Selesai: 'st-selesai' }[s] || '';
    return '<span class="st ' + k + '">' + e(s) + '</span>';
  }
  function banner(judul, sub) {
    return '<section class="banner"><div><h1>' + e(judul) + '</h1><p>' + e(sub) + '</p></div><span class="daun">🌿</span></section>';
  }
  function grafik(data) {
    var max = 1;
    data.forEach(function (d) { if (d.n > max) { max = d.n; } });
    var h = '<div class="grafik">';
    data.forEach(function (d) {
      h += '<div class="kolom"><span class="nilai">' + d.n + '</span><div class="batang" style="height:' + Math.round(d.n / max * 100) + '%"></div><span class="tgl">' + e(d.label) + '</span></div>';
    });
    return h + '</div>';
  }
  function kuis7() {
    var out = [], i;
    for (i = 6; i >= 0; i--) {
      var t = DB.ymdHari(-i);
      var n = DB.d.hasil.filter(function (r) { return String(r.dibuat).slice(0, 10) === t; }).length;
      out.push({ label: t.slice(8, 10) + '/' + t.slice(5, 7), n: n });
    }
    return out;
  }
  function batang(obj, maks) {
    var h = '<div class="grafik">';
    Object.keys(obj).forEach(function (k) {
      var n = obj[k];
      h += '<div class="kolom"><span class="nilai">' + n + '</span><div class="batang" style="height:' + (maks > 0 ? Math.round(n / maks * 100) : 0) + '%"></div><span class="tgl">' + e(k) + '</span></div>';
    });
    return h + '</div>';
  }
  function hapusForm(act, id, label, konfirm, extra) {
    return '<button class="btn btn-kecil btn-danger" type="button" data-act="' + act + '" data-id="' + id + '"' +
      (konfirm ? ' data-konfirm="' + e(konfirm) + '"' : '') + (extra || '') + '>' + label + '</button>';
  }
  function jumlah(arr, fn) { return arr.filter(fn).length; }

  /* ---------- menu ---------- */
  var MENU = {
    admin: [['beranda', 'Dashboard', '🏠'], ['pengguna', 'Kelola Pengguna', '👥'], ['siswa', 'Data Siswa', '🎓'], ['kuis', 'Hasil Kuis', '🎮'], ['konseling', 'Konseling', '💬'], ['soal', 'Kelola Soal Kuis', '📝'], ['laporan', 'Laporan', '📄'], ['profil', 'Profil Admin', '👤']],
    guru: [['beranda', 'Beranda', '🏠'], ['siswa', 'Data Siswa', '🎓'], ['kuis', 'Hasil Kuis', '🎮'], ['panduan', 'Cara Mengatasi', '📖'], ['konseling', 'Layanan Konseling', '💬'], ['jadwal', 'Jadwal Konseling', '🗓️'], ['evaluasi', 'Evaluasi', '📊'], ['profil', 'Profil', '👤']],
    siswa: [['beranda', 'Beranda', '🏠'], ['materi', 'Materi TUNTAS', '📖'], ['kuis', 'Kuis', '🎮'], ['jurnal', 'Jurnal & Refleksi', '✍️'], ['latihan', 'Latihan Tenang', '🧘'], ['jadwal', 'Jadwal Belajar', '🗓️'], ['konsultasi', 'Konsultasi BK', '💬'], ['profil', 'Profil', '👤']]
  };

  /* =====================================================================
     HALAMAN SISWA
     ===================================================================== */
  var Siswa = {};

  Siswa.beranda = function () {
    var d = DB.d, today = DB.today();
    var sudah = {
      materi: akt('materi'), jurnal: ada('jurnal'), kuis: ada('hasil'),
      latihan: akt('latihan'), jadwal: ada('jadwal'), konsultasi: ada('konsultasi')
    };
    var tahap = [
      ['Temukan', 'Kenali sumber stresmu', '🔍', 'materi', 'materi'],
      ['Ungkapkan', 'Ekspresikan perasaanmu', '❤️', 'jurnal', 'jurnal'],
      ['Nilai', 'Refleksi dan evaluasi diri', '📋', 'kuis', 'kuis'],
      ['Terapkan', 'Latihan mengelola stres', '🌱', 'latihan', 'latihan'],
      ['Atur', 'Kelola waktu belajarmu', '🗓️', 'jadwal', 'jadwal'],
      ['Sampaikan', 'Hubungi guru BK', '📣', 'konsultasi', 'konsultasi']
    ];
    var selesai = jumlah(tahap, function (t) { return sudah[t[4]]; });
    var hasilTerakhir = terakhir(d.hasil, U.id);
    var moodHariIni = null;
    mine('mood').sort(byIdDesc).some(function (m) { if (String(m.dibuat).slice(0, 10) >= today) { moodHariIni = m.mood; return true; } return false; });
    var jadwal = mine('jadwal').filter(function (j) { return j.tanggal === today; }).sort(function (a, b) { return a.mulai < b.mulai ? -1 : 1; });
    var motivasi = [
      'Kamu lebih kuat dari yang kamu kira. Terus berusaha, kamu pasti bisa!',
      'Istirahat sejenak bukan berarti menyerah. Itu bagian dari belajar.',
      'Satu langkah kecil hari ini lebih baik daripada menunggu sempurna.',
      'Kamu tidak harus melewati semuanya sendirian. Bercerita itu berani.'
    ];
    var awal = new Date(new Date().getFullYear(), 0, 0);
    var hariKe = Math.floor((new Date() - awal) / 86400000);
    var m = motivasi[hariKe % motivasi.length];

    var h = '';
    h += '<section class="banner"><div><h1>Selamat Datang di TUNTAS!</h1><p>Halo, ' + e(U.nama) + '. Yuk, kenali dirimu dan kelola stres dengan baik 💚</p></div>' +
      '<div class="motivasi"><b>💡 Motivasi Hari Ini</b><br>“' + e(m) + '”</div></section>';
    h += '<div class="dua-kolom"><div class="card"><div class="atas-kartu"><h2>🚩 Perjalanan TUNTAS Kamu</h2><span class="badge">' + selesai + ' dari 6 tahap selesai</span></div><div class="langkah">';
    tahap.forEach(function (t, i) {
      h += '<a class="lg" href="#/' + t[3] + '"><span class="bulat ' + (sudah[t[4]] ? '' : 'belum') + '">' + (sudah[t[4]] ? '✓' : (i + 1)) + '</span><b>' + e(t[0]) + '</b></a>';
    });
    h += '</div></div>';
    h += '<div class="card"><h2>😊 Bagaimana perasaanmu hari ini?</h2>';
    if (moodHariIni && MOODS[moodHariIni]) {
      h += '<p>Perasaanmu hari ini: <b>' + MOODS[moodHariIni][0] + ' ' + e(MOODS[moodHariIni][1]) + '</b>. Kamu bisa mengubahnya kapan saja.</p>';
    } else { h += '<p>Pilih satu yang paling menggambarkanmu:</p>'; }
    h += '<div class="moodrow">';
    Object.keys(MOODS).forEach(function (k) {
      h += '<button type="button" class="moodbtn" data-act="mood" data-val="' + k + '"><span>' + MOODS[k][0] + '</span><small>' + e(MOODS[k][1]) + '</small></button>';
    });
    h += '</div></div></div>';
    h += '<h2 class="sub">🌿 Jelajahi TUNTAS</h2><div class="grid3">';
    tahap.forEach(function (t) {
      h += '<a class="kartu-menu" href="#/' + t[3] + '"><span class="ikon-besar">' + t[2] + '</span><span><b>' + e(t[0]) + '</b><br><small>' + e(t[1]) + '</small></span></a>';
    });
    h += '</div>';
    h += '<div class="dua-kolom"><div class="card"><div class="atas-kartu"><h2>🗓️ Jadwal Belajar Hari Ini</h2><a href="#/jadwal">Lihat semua</a></div>';
    if (!jadwal.length) { h += '<p>Belum ada jadwal hari ini. <a href="#/jadwal">Buat jadwal</a>.</p>'; }
    jadwal.forEach(function (j) { h += '<div class="baris"><span>' + e(j.mulai) + ' - ' + e(j.selesai) + '</span><b>' + e(j.mapel) + '</b></div>'; });
    h += '</div><div class="card ungu-muda"><h2>🎮 Kuis Stres Akademik</h2>';
    h += hasilTerakhir ? '<p>Skor terakhirmu: <b>' + hasilTerakhir.skor + ' dari ' + hasilTerakhir.total + '</b>.</p>' : '<p>Uji pemahamanmu tentang cara mengelola stres!</p>';
    h += '<a class="btn btn-primary" href="#/kuis">Mulai Kuis</a></div></div>';
    h += '<div class="card hijau-muda"><h2>🤝 Butuh Bantuan?</h2><p>Kamu bisa mengajukan konsultasi ke guru BK kapan saja lewat menu Konsultasi BK.</p><a class="btn btn-primary" href="#/konsultasi">Hubungi Guru BK</a></div>';
    return { t: 'Beranda', a: 'beranda', h: h };
  };

  Siswa.materi = function () {
    catat(U.id, 'materi'); DB.simpan();
    var h = banner('Materi Stres Akademik', 'Pelajari dulu, lalu uji pemahamanmu lewat kuis.');
    h += '<details open><summary>Apa itu stres akademik?</summary><div class="isi">' +
      '<p>Stres akademik adalah tekanan yang muncul karena tuntutan belajar, seperti tugas yang menumpuk, ujian, target nilai, atau persaingan dengan teman.</p>' +
      '<p>Sedikit tekanan bisa membuat kita lebih siap. Masalah muncul ketika tekanan itu terlalu besar dan berlangsung lama, sampai mengganggu tidur, makan, dan semangat belajar.</p></div></details>';
    h += '<details><summary>Penyebab yang sering terjadi</summary><div class="isi"><ul>' +
      '<li>Beban tugas dan jadwal ujian yang padat.</li><li>Takut gagal atau mengecewakan orang tua dan guru.</li><li>Membandingkan diri dengan nilai teman.</li>' +
      '<li>Cara belajar dan pengaturan waktu yang belum cocok.</li><li>Kurang tidur, jarang istirahat, dan jarang bercerita ke orang lain.</li></ul></div></details>';
    h += '<details><summary>Tanda-tanda stres akademik</summary><div class="isi"><ul>' +
      '<li><b>Tubuh:</b> sakit kepala, perut tidak enak, mudah lelah, sulit tidur.</li><li><b>Perasaan:</b> cemas, mudah marah, sedih, merasa tidak mampu.</li>' +
      '<li><b>Pikiran:</b> sulit konsentrasi, mudah lupa, selalu memikirkan yang terburuk.</li><li><b>Perilaku:</b> menunda tugas, menghindari sekolah, menarik diri dari teman.</li></ul></div></details>';
    h += '<details><summary>Dampak jika dibiarkan</summary><div class="isi"><ul>' +
      '<li>Nilai dan motivasi belajar menurun.</li><li>Kesehatan terganggu karena pola tidur dan makan berantakan.</li>' +
      '<li>Hubungan dengan teman dan keluarga menjadi renggang.</li><li>Rasa cemas dan sedih berkepanjangan.</li></ul></div></details>';
    h += '<details><summary>Tips cepat untuk menenangkan diri</summary><div class="isi"><ul>' +
      '<li>Tarik napas dalam 4 hitungan, tahan 4 hitungan, hembuskan pelan 6 hitungan. Ulangi beberapa kali.</li>' +
      '<li>Pecah tugas besar menjadi langkah kecil, lalu selesaikan satu per satu.</li><li>Beri jeda istirahat singkat di sela belajar dan tidur cukup.</li>' +
      '<li>Ceritakan perasaanmu kepada teman, keluarga, atau guru BK.</li></ul></div></details>';
    h += '<details><summary>Kapan harus minta bantuan?</summary><div class="isi">' +
      '<p>Segera temui guru BK jika tanda-tanda di atas berlangsung lebih dari dua minggu, mengganggu kegiatan sehari-hari, atau kamu merasa tidak sanggup lagi.</p>' +
      '<div class="catatan">Jika kamu sempat berpikir untuk menyakiti diri sendiri, jangan dipendam. Segera cerita ke guru BK, orang tua, atau orang dewasa yang kamu percaya, atau hubungi tenaga profesional kesehatan jiwa.</div></div></details>';
    return { t: 'Materi', a: 'materi', h: h };
  };

  Siswa.kuis = function () {
    var soal = DB.d.soal.slice().sort(function (a, b) { return a.id - b.id; });
    var total = soal.length, h = '';
    var hasil = S.kuisHasil;
    if (hasil) {
      h += '<div class="judul-halaman"><h1>Hasil Kuis</h1></div>';
      h += '<div class="card" style="text-align:center"><div class="skor-besar">' + hasil.skor + '<span style="font-size:24px;color:var(--muted)"> / ' + hasil.total + '</span></div><p style="margin-top:10px">';
      var p = hasil.total > 0 ? hasil.skor / hasil.total : 0;
      h += p >= 0.8 ? 'Hebat! Pemahamanmu tentang stres akademik sudah baik.' : (p >= 0.5 ? 'Lumayan. Baca lagi materi yang belum tepat, lalu coba lagi.' : 'Jangan menyerah. Pelajari materinya sekali lagi, lalu coba kuisnya lagi.');
      h += '</p><button class="btn btn-primary" type="button" data-act="ulang-kuis">Ulangi Kuis</button> <a class="btn" href="#/materi">Kembali ke Materi</a></div>';
      h += '<h2>Pembahasan</h2>';
      hasil.review.forEach(function (r, i) {
        var s = r.soal;
        h += '<div class="review ' + (r.betul ? 'benar' : 'salah') + '"><div><b>' + (i + 1) + '. ' + e(s.pertanyaan) + '</b></div>';
        h += '<div class="jawab">Jawabanmu: ' + (r.pilih ? e(r.pilih.toUpperCase() + '. ' + s[r.pilih]) : 'tidak dijawab') + ' (' + (r.betul ? 'benar' : 'kurang tepat') + ')</div>';
        if (!r.betul) { h += '<div class="jawab">Jawaban benar: ' + e(s.benar.toUpperCase() + '. ' + s[s.benar]) + '</div>'; }
        h += '<div class="jawab">' + e(s.pembahasan) + '</div></div>';
      });
    } else {
      h += '<div class="judul-halaman"><h1>Kuis Stres Akademik</h1><p>' + total + ' pertanyaan pilihan ganda. Pilih satu jawaban untuk setiap pertanyaan.</p></div>';
      if (!total) { h += '<div class="card">Belum ada soal kuis.</div>'; }
      else {
        h += '<form data-act="kirim-kuis">';
        soal.forEach(function (s, i) {
          h += '<div class="card soal"><div class="tanya">' + (i + 1) + '. ' + e(s.pertanyaan) + '</div>';
          ['a', 'b', 'c', 'd'].forEach(function (k) {
            h += '<label class="pilihan"><input type="radio" name="j_' + s.id + '" value="' + k + '" required> ' + e(s[k]) + '</label>';
          });
          h += '</div>';
        });
        h += '<button class="btn btn-primary" type="submit">Kirim Jawaban</button></form>';
      }
    }
    return { t: 'Kuis', a: 'kuis', h: h };
  };

  Siswa.jurnal = function () {
    var rows = mine('jurnal').sort(byIdDesc).slice(0, 30);
    var h = banner('Jurnal & Refleksi', 'Tuliskan perasaan dan pikiranmu. Jurnal ini hanya bisa dibaca olehmu.');
    h += '<div class="dua-kolom"><div class="card"><h2>✍️ Tulis jurnal hari ini</h2><form data-act="tambah-jurnal">' +
      '<div class="field"><label>Bagaimana perasaanmu?</label><div class="moodpilih">';
    Object.keys(MOODS).forEach(function (k) {
      h += '<label><input type="radio" name="mood" value="' + k + '" required><span>' + MOODS[k][0] + '<br><small>' + e(MOODS[k][1]) + '</small></span></label>';
    });
    h += '</div></div><div class="field"><label for="isi">Ceritakan apa yang kamu rasakan atau pikirkan</label>' +
      '<textarea id="isi" name="isi" rows="5" maxlength="1000" required placeholder="Contoh: Hari ini tugas menumpuk dan aku merasa cemas karena..."></textarea></div>' +
      '<div class="field"><b>Pertanyaan pemandu:</b><ul class="kecil"><li>Apa yang paling membuatku tertekan hari ini?</li><li>Apa satu hal kecil yang berhasil kulakukan?</li><li>Apa yang bisa kulakukan besok agar lebih tenang?</li></ul></div>' +
      '<button class="btn btn-primary" type="submit">Simpan Jurnal</button></form></div>';
    h += '<div class="card"><h2>📚 Jurnalku</h2>';
    if (!rows.length) { h += '<p>Belum ada jurnal. Yuk mulai menulis.</p>'; }
    rows.forEach(function (r) {
      var m = MOODS[r.mood] || ['', ''];
      h += '<div class="entri"><div class="entri-atas"><span>' + m[0] + ' <b>' + e(m[1]) + '</b></span><small>' + e(tgl(r.dibuat)) + ', ' + e(jamDari(r.dibuat)) + '</small></div><p>' + nl2br(r.isi) + '</p>' +
        hapusForm('hapus-jurnal', r.id, 'Hapus', 'Hapus jurnal ini?') + '</div>';
    });
    h += '</div></div>';
    return { t: 'Jurnal & Refleksi', a: 'jurnal', h: h };
  };

  Siswa.latihan = function () {
    var h = banner('Latihan Tenang', 'Latihan singkat untuk meredakan tegang sebelum belajar atau ujian.');
    h += '<div class="dua-kolom"><div class="card" style="text-align:center"><h2>🧘 Latihan Pernapasan</h2>' +
      '<p>Ikuti lingkaran: tarik napas, tahan, lalu hembuskan pelan. Ulangi sekitar 5 kali.</p>' +
      '<div id="lingkar" class="lingkar">Siap?</div><button class="btn btn-primary" id="mulai" type="button">Mulai</button>' +
      '<div style="margin-top:14px"><button class="btn" type="button" data-act="latihan-selesai">Sudah kulakukan ✔</button></div></div>' +
      '<div class="card"><h2>Teknik lain yang bisa dicoba</h2><ul class="kecil">' +
      '<li><b>Relaksasi otot:</b> kepalkan tangan 5 detik, lepaskan. Lanjutkan ke bahu, lalu kaki.</li>' +
      '<li><b>5-4-3-2-1:</b> sebutkan 5 benda yang kamu lihat, 4 yang kamu sentuh, 3 suara, 2 aroma, 1 rasa.</li>' +
      '<li><b>Pecah tugas:</b> tulis tugas besar, bagi jadi langkah 20 menit, selesaikan satu per satu.</li>' +
      '<li><b>Teknik Pomodoro:</b> belajar 25 menit, istirahat 5 menit.</li>' +
      '<li><b>Bercerita:</b> hubungi teman tepercaya atau ajukan konsultasi ke guru BK.</li></ul></div></div>';
    return {
      t: 'Latihan Tenang', a: 'latihan', h: h, init: function () {
        var el = document.getElementById('lingkar'), tb = document.getElementById('mulai'), jalan = false, timer;
        var fase = [['Tarik napas…', 4, 1.35], ['Tahan…', 4, 1.35], ['Hembuskan pelan…', 6, 1]];
        function langkah(i, ulang) {
          if (!jalan) { return; }
          if (i >= fase.length) { i = 0; ulang++; }
          if (ulang >= 5) { selesai('Selesai. Bagaimana rasanya?'); return; }
          var f = fase[i];
          el.textContent = f[0];
          el.style.transition = 'transform ' + f[1] + 's ease-in-out';
          el.style.transform = 'scale(' + f[2] + ')';
          timer = setTimeout(function () { langkah(i + 1, ulang); }, f[1] * 1000);
        }
        function selesai(teks) { jalan = false; clearTimeout(timer); el.textContent = teks; el.style.transform = 'scale(1)'; tb.textContent = 'Mulai lagi'; }
        tb.addEventListener('click', function () {
          if (jalan) { selesai('Siap?'); tb.textContent = 'Mulai'; return; }
          jalan = true; tb.textContent = 'Berhenti'; langkah(0, 0);
        });
        w.__hentikanLatihan = function () { jalan = false; clearTimeout(timer); };
      }
    };
  };

  Siswa.jadwal = function () {
    var today = DB.today();
    var akan = mine('jadwal').filter(function (r) { return r.tanggal >= today; }).sort(function (a, b) { return (a.tanggal + a.mulai) < (b.tanggal + b.mulai) ? -1 : 1; });
    var lalu = mine('jadwal').filter(function (r) { return r.tanggal < today; }).sort(function (a, b) { return (b.tanggal + a.mulai) > (a.tanggal + b.mulai) ? 1 : -1; }).slice(0, 10);
    var h = banner('Jadwal Belajar', 'Atur waktu belajar dan istirahatmu supaya tugas tidak menumpuk.');
    h += '<div class="dua-kolom"><div class="card"><h2>🗓️ Jadwal yang akan datang</h2>';
    if (!akan.length) { h += '<p>Belum ada jadwal. Tambahkan di sebelah.</p>'; }
    else {
      h += '<div class="tabel-scroll"><table><thead><tr><th>Tanggal</th><th>Jam</th><th>Kegiatan</th><th></th></tr></thead><tbody>';
      akan.forEach(function (r) {
        h += '<tr' + (r.tanggal === today ? ' class="hari-ini"' : '') + '><td>' + e(tgl(r.tanggal)) + (r.tanggal === today ? ' <span class="badge">Hari ini</span>' : '') + '</td><td>' + e(r.mulai) + ' - ' + e(r.selesai) + '</td><td>' + e(r.mapel) + '</td><td>' + hapusForm('hapus-jadwal', r.id, 'Hapus') + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    if (lalu.length) {
      h += '<h3 style="margin-top:18px">Sudah lewat</h3>';
      lalu.forEach(function (r) { h += '<div class="baris"><span>' + e(tgl(r.tanggal)) + ', ' + e(r.mulai) + '-' + e(r.selesai) + '</span><span>' + e(r.mapel) + '</span></div>'; });
    }
    h += '</div><div class="card"><h2>Tambah jadwal</h2><form data-act="tambah-jadwal">' +
      '<div class="field"><label for="j-tgl">Tanggal</label><input type="date" id="j-tgl" name="tanggal" value="' + e(today) + '" required></div>' +
      '<div class="field"><label for="j-m">Jam mulai</label><input type="time" id="j-m" name="mulai" value="15:00" required></div>' +
      '<div class="field"><label for="j-s">Jam selesai</label><input type="time" id="j-s" name="selesai" value="16:00" required></div>' +
      '<div class="field"><label for="j-p">Kegiatan (mata pelajaran, istirahat, dll.)</label><input type="text" id="j-p" name="mapel" maxlength="60" required placeholder="Contoh: Matematika"></div>' +
      '<button class="btn btn-primary btn-blok" type="submit">Tambahkan</button><p class="catatan-kecil">Tips: sisakan waktu istirahat 10 menit setiap 50 menit belajar.</p></form></div></div>';
    return { t: 'Jadwal Belajar', a: 'jadwal', h: h };
  };

  Siswa.konsultasi = function () {
    var rows = mine('konsultasi').sort(byIdDesc), today = DB.today();
    var h = banner('Konsultasi BK', 'Ceritakan masalahmu kepada guru BK. Kamu tidak sendirian.');
    h += '<div class="card"><h2>🧭 Tahapan Konseling</h2><div class="langkah">';
    ['Pengajuan', 'Penjadwalan', 'Sesi Konseling', 'Tindak Lanjut', 'Evaluasi'].forEach(function (x, i) {
      h += '<div class="lg"><span class="bulat">' + (i + 1) + '</span><b>' + e(x) + '</b></div>';
    });
    h += '</div><p class="catatan-kecil">1) Kamu mengajukan. 2) Guru BK menjadwalkan. 3) Kalian bertemu dan berbincang. 4) Ada langkah yang dilakukan setelahnya. 5) Dilihat lagi apakah sudah membaik.</p></div>';
    h += '<div class="dua-kolom"><div class="card"><h2>📋 Permintaanku</h2>';
    if (!rows.length) { h += '<p>Belum ada permintaan konsultasi.</p>'; }
    rows.forEach(function (r) {
      h += '<div class="entri"><div class="entri-atas"><b>' + e(r.jenis) + '</b>' + badge(r.status) + '</div><small>' + e(tgl(r.tanggal)) + ', ' + e(r.jam) + ' WIB</small><p>' + nl2br(r.keluhan) + '</p>';
      if (r.tanggapan) { h += '<div class="catatan"><b>Tanggapan guru BK:</b><br>' + nl2br(r.tanggapan) + '</div>'; }
      if (r.status === 'Menunggu') { h += '<div style="margin-top:8px">' + hapusForm('batal-konsultasi', r.id, 'Batalkan', 'Batalkan permintaan ini?') + '</div>'; }
      h += '</div>';
    });
    h += '</div><div class="card"><h2>Ajukan konsultasi</h2><form data-act="ajukan-konsultasi"><div class="field"><label for="k-j">Jenis konsultasi</label><select id="k-j" name="jenis">';
    JENIS.forEach(function (j) { h += '<option>' + e(j) + '</option>'; });
    h += '</select></div><div class="field"><label for="k-t">Tanggal yang kamu inginkan</label><input type="date" id="k-t" name="tanggal" value="' + e(today) + '" min="' + e(today) + '" required></div>' +
      '<div class="field"><label for="k-m">Jam</label><input type="time" id="k-m" name="jam" value="09:00" required></div>' +
      '<div class="field"><label for="k-k">Ceritakan singkat masalahmu</label><textarea id="k-k" name="keluhan" rows="4" maxlength="800" required></textarea></div>' +
      '<button class="btn btn-primary btn-blok" type="submit">Kirim Permintaan</button><p class="catatan-kecil">Ceritamu hanya dibaca guru BK. Jadwal akhir ditentukan guru BK.</p></form></div></div>';
    return { t: 'Konsultasi BK', a: 'konsultasi', h: h };
  };

  /* =====================================================================
     HALAMAN GURU BK (sebagian juga dipakai admin)
     ===================================================================== */
  var Guru = {};

  function konsultasiGabung() {
    return DB.d.konsultasi.slice().sort(byIdDesc).map(function (k) {
      var c = {}; for (var x in k) { c[x] = k[x]; } c.nama = namaUser(k.user_id); return c;
    });
  }

  Guru.beranda = function () {
    var d = DB.d, today = DB.today();
    var totalSiswa = siswaList().length;
    var menunggu = jumlah(d.konsultasi, function (k) { return k.status === 'Menunggu'; });
    var hariIni = d.konsultasi.filter(function (k) { return k.status === 'Dijadwalkan' && k.tanggal === today; });
    var baru = konsultasiGabung().slice(0, 5);
    var h = banner('Selamat Datang, ' + U.nama + ' 👋', 'Mari bersama mendampingi siswa menuju versi terbaik dirinya.');
    h += '<div class="stats"><div class="stat"><div class="label">👥 Total Siswa</div><div class="angka">' + totalSiswa + '</div></div>' +
      '<div class="stat"><div class="label">💬 Permintaan Konsultasi</div><div class="angka">' + menunggu + '</div></div>' +
      '<div class="stat"><div class="label">🗓️ Jadwal Hari Ini</div><div class="angka">' + hariIni.length + '</div></div>' +
      '<div class="stat"><div class="label">📝 Kuis Dikerjakan</div><div class="angka">' + d.hasil.length + '</div></div></div>';
    h += '<div class="dua-kolom"><div class="card"><h2>📊 Aktivitas Kuis Siswa (7 hari)</h2>' + grafik(kuis7()) + '</div>' +
      '<div class="card"><div class="atas-kartu"><h2>🗓️ Jadwal Konseling Hari Ini</h2><a href="#/jadwal">Lihat semua</a></div>';
    if (!hariIni.length) { h += '<p>Tidak ada sesi hari ini.</p>'; }
    hariIni.sort(function (a, b) { return a.jam < b.jam ? -1 : 1; }).forEach(function (j) {
      h += '<div class="baris"><span><b>' + e(j.jam) + '</b> · ' + e(namaUser(j.user_id)) + '<br><small>' + e(j.jenis) + '</small></span><span class="st st-jadwal">Dijadwalkan</span></div>';
    });
    h += '</div></div><div class="card"><div class="atas-kartu"><h2>🎮 Hasil Kuis Terbaru</h2><a href="#/kuis">Lihat semua</a></div>';
    var kb = d.hasil.slice().sort(byIdDesc).slice(0, 5);
    if (!kb.length) { h += '<p>Belum ada hasil kuis.</p>'; }
    kb.forEach(function (r) { h += '<div class="baris"><span>' + e(namaUser(r.user_id)) + '<br><small>' + e(tgl(r.dibuat)) + '</small></span><b>' + r.skor + ' / ' + r.total + '</b></div>'; });
    h += '</div><div class="dua-kolom"><div class="card"><div class="atas-kartu"><h2>💬 Permintaan Konsultasi Terbaru</h2><a href="#/konseling">Lihat semua</a></div>';
    if (!baru.length) { h += '<p>Belum ada permintaan.</p>'; }
    else {
      h += '<div class="tabel-scroll"><table><thead><tr><th>Siswa</th><th>Jenis</th><th>Status</th><th></th></tr></thead><tbody>';
      baru.forEach(function (r) { h += '<tr><td>' + e(r.nama) + '</td><td>' + e(r.jenis) + '</td><td>' + badge(r.status) + '</td><td><a class="btn btn-kecil btn-primary" href="#/konseling?id=' + r.id + '">Proses</a></td></tr>'; });
      h += '</tbody></table></div>';
    }
    h += '</div><div class="card hijau-muda"><h2>📖 Cara Mengatasi Stres Akademik</h2><p>Langkah penanganan, dan cara mengatasi berdasarkan jenis masalah siswa: ujian, tugas menumpuk, tekanan orang tua, dan lainnya.</p>' +
      '<a class="btn btn-primary" href="#/panduan">Buka Panduan</a> <a class="btn" href="#/evaluasi">Lihat Evaluasi</a></div></div>';
    return { t: 'Beranda', a: 'beranda', h: h };
  };

  Guru.siswa = function () {
    var rows = siswaList();
    var h = banner('Data Siswa', 'Pantau perkembangan siswa: kuis, perasaan terakhir, dan konsultasi.');
    h += '<div class="card"><h2>🎓 Daftar siswa (' + rows.length + ')</h2>';
    if (!rows.length) { h += '<p>Belum ada siswa terdaftar.</p>'; }
    else {
      h += '<div class="tabel-scroll"><table><thead><tr><th>Nama</th><th>Username</th><th>Kuis</th><th>Skor terakhir</th><th>Perasaan</th><th>Konsultasi</th><th></th></tr></thead><tbody>';
      rows.forEach(function (s) {
        var hs = terakhir(DB.d.hasil, s.id), mo = terakhir(DB.d.mood, s.id);
        h += '<tr><td>' + e(s.nama) + '</td><td>' + e(s.username) + '</td><td>' + jumlah(DB.d.hasil, function (r) { return r.user_id === s.id; }) + 'x</td><td>' +
          (hs ? hs.skor + ' / ' + hs.total : '-') + '</td><td>' + (mo && MOODS[mo.mood] ? MOODS[mo.mood][0] + ' ' + e(MOODS[mo.mood][1]) : '-') + '</td><td>' +
          jumlah(DB.d.konsultasi, function (r) { return r.user_id === s.id; }) + '</td><td><a class="btn btn-kecil" href="#/siswa_detail?id=' + s.id + '">Lihat</a></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</div>';
    return { t: 'Data Siswa', a: 'siswa', h: h };
  };


  Guru.kuis = function () {
    var rows = DB.d.hasil.slice().sort(byIdDesc).map(function (r) {
      return { id: r.id, nama: namaUser(r.user_id), uid: r.user_id, skor: r.skor, total: r.total, dibuat: r.dibuat };
    });
    var tot = 0, n = 0;
    rows.forEach(function (r) { if (r.total > 0) { tot += r.skor * 100 / r.total; n++; } });
    var rata = n ? Math.round(tot / n) : 0;
    var h = banner('Hasil Kuis Siswa', 'Nilai kuis yang dikerjakan siswa, dari yang terbaru.');
    h += '<div class="stats"><div class="stat"><div class="label">📝 Kuis Dikerjakan</div><div class="angka">' + rows.length + '</div></div>' +
      '<div class="stat"><div class="label">📊 Rata-rata Skor</div><div class="angka">' + rata + '%</div></div></div>';
    h += '<div class="card"><h2>🎮 Daftar hasil kuis</h2>';
    if (!rows.length) { h += '<p>Belum ada siswa yang mengerjakan kuis.</p>'; }
    else {
      h += '<div class="tabel-scroll"><table><thead><tr><th>Siswa</th><th>Skor</th><th>Nilai</th><th>Penilaian</th><th>Waktu</th><th></th></tr></thead><tbody>';
      rows.forEach(function (r) {
        var p = r.total > 0 ? Math.round(r.skor * 100 / r.total) : 0;
        var ket = p >= 80 ? 'Baik' : (p >= 50 ? 'Cukup' : 'Perlu pendampingan');
        h += '<tr><td>' + e(r.nama) + '</td><td>' + r.skor + ' / ' + r.total + '</td><td><b>' + p + '</b></td><td>' + ket + '</td><td>' + e(tgl(r.dibuat)) + ', ' + e(jamDari(r.dibuat)) + '</td>' +
          '<td><a class="btn btn-kecil" href="#/siswa_detail?id=' + r.uid + '">Lihat siswa</a></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</div>';
    return { t: 'Hasil Kuis', a: 'kuis', h: h };
  };

  Guru.siswa_detail = function (p) {
    var s = userById(parseInt(p.id, 10));
    if (!s || s.role !== 'siswa') { flash('error', 'Siswa tidak ditemukan.'); w.location.hash = '#/siswa'; return null; }
    var d = DB.d;
    function milik(t) { return d[t].filter(function (r) { return r.user_id === s.id; }).sort(byIdDesc).slice(0, 10); }
    var kuis = milik('hasil'), mood = milik('mood'), kons = milik('konsultasi');
    var h = banner(s.nama, 'Username: ' + s.username + ' · Bergabung ' + tgl(s.dibuat));
    h += '<p><a href="#/siswa">← Kembali ke Data Siswa</a></p><div class="dua-kolom"><div class="card"><h2>📝 Riwayat kuis</h2>';
    if (!kuis.length) { h += '<p>Belum mengerjakan kuis.</p>'; }
    kuis.forEach(function (r) { h += '<div class="baris"><span>' + e(tgl(r.dibuat)) + '</span><b>' + r.skor + ' / ' + r.total + '</b></div>'; });
    h += '</div><div class="card"><h2>😊 Riwayat perasaan</h2>';
    if (!mood.length) { h += '<p>Belum mencatat perasaan.</p>'; }
    mood.forEach(function (r) { var m = MOODS[r.mood] || ['', '']; h += '<div class="baris"><span>' + e(tgl(r.dibuat)) + '</span><b>' + m[0] + ' ' + e(m[1]) + '</b></div>'; });
    h += '</div></div><div class="card"><h2>💬 Konsultasi</h2>';
    if (!kons.length) { h += '<p>Belum ada konsultasi.</p>'; }
    kons.forEach(function (r) { h += '<div class="baris"><span>' + e(r.jenis) + ' · ' + e(tgl(r.tanggal)) + ', ' + e(r.jam) + '</span><span>' + badge(r.status) + ' <a href="#/konseling?id=' + r.id + '">Buka</a></span></div>'; });
    h += '</div><p class="catatan-kecil">Jurnal pribadi siswa tidak ditampilkan untuk menjaga kerahasiaan.</p>';
    return { t: 'Detail Siswa', a: 'siswa', h: h };
  };

  Guru.panduan = function () {
    function ul(items) { return '<ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
    var h = banner('Cara Mengatasi Stres Akademik', 'Langkah penanganan dan cara mengatasi berdasarkan jenis masalah siswa.');
    h += '<h2>Langkah penanganan</h2>';
    h += '<details open><summary>1. Kenali dan dengarkan siswa</summary><div class="isi">' + ul(['Ajak bicara di tempat yang tenang dan privat.', 'Dengarkan dulu tanpa menyela atau menghakimi.', 'Tanyakan sumber tekanan: tugas, ujian, keluarga, atau pertemanan.', 'Catat tingkat keluhan dan sudah berapa lama berlangsung.']) + '</div></details>';
    h += '<details><summary>2. Ajarkan teknik mengelola waktu belajar</summary><div class="isi">' + ul(['Bantu siswa membuat daftar tugas dan mengurutkan berdasarkan tenggat.', 'Pecah tugas besar menjadi langkah kecil yang bisa selesai dalam satu sesi.', 'Susun jadwal belajar yang menyisakan waktu istirahat dan tidur cukup.']) + '</div></details>';
    h += '<details><summary>3. Latih relaksasi dan pengelolaan pikiran</summary><div class="isi">' + ul(['Pernapasan dalam: tarik napas 4 hitungan, tahan 4, hembuskan 6, ulangi beberapa kali.', 'Peregangan ringan atau jalan singkat di sela belajar.', 'Ajak siswa menuliskan pikiran yang membebani, lalu menilai apakah pikiran itu benar-benar terbukti.', 'Ganti kalimat "aku pasti gagal" dengan kalimat yang lebih seimbang.']) + '</div></details>';
    h += '<details><summary>4. Libatkan lingkungan siswa</summary><div class="isi">' + ul(['Komunikasikan dengan wali kelas agar beban tugas bisa diatur lebih seimbang.', 'Beri pemahaman kepada orang tua tentang harapan yang realistis.', 'Dorong dukungan teman sebaya, misalnya kelompok belajar yang saling menguatkan.']) + '</div></details>';
    h += '<details><summary>5. Tindak lanjut dan rujukan</summary><div class="isi">' + ul(['Jadwalkan pertemuan lanjutan untuk melihat perkembangan siswa.', 'Jaga kerahasiaan, kecuali ada risiko keselamatan.', 'Rujuk ke psikolog atau layanan kesehatan jiwa bila keluhan berat atau tidak membaik.']) +
      '<div class="catatan">Bila siswa menyebut keinginan menyakiti diri sendiri, tetap dampingi, libatkan orang tua dan tenaga profesional segera.</div></div></details>';
    h += '<h2 class="sub">Cara mengatasi berdasarkan masalah</h2>';
    h += '<details><summary>Cemas menghadapi ujian</summary><div class="isi">' + ul(['Bantu siswa membuat jadwal belajar bertahap, bukan belajar semalam suntuk.', 'Latih pernapasan dan relaksasi sebelum ujian.', 'Ubah pikiran "aku pasti gagal" menjadi "aku sudah mempersiapkan diri sebaik mungkin".', 'Ingatkan tidur cukup dan sarapan sebelum ujian.']) + '</div></details>';
    h += '<details><summary>Tugas menumpuk dan sulit membagi waktu</summary><div class="isi">' + ul(['Buat daftar semua tugas lalu urutkan berdasarkan tenggat dan tingkat kesulitan.', 'Ajarkan teknik Pomodoro: belajar 25 menit, istirahat 5 menit.', 'Dorong siswa memakai fitur Jadwal Belajar di TUNTAS.']) + '</div></details>';
    h += '<details><summary>Tekanan dari orang tua atau tuntutan nilai</summary><div class="isi">' + ul(['Dengarkan perasaan siswa tanpa membela salah satu pihak.', 'Ajak orang tua berdiskusi tentang harapan yang realistis sesuai kemampuan siswa.', 'Bantu siswa menyampaikan perasaannya dengan kalimat yang tenang.']) + '</div></details>';
    h += '<details><summary>Membandingkan diri dengan teman</summary><div class="isi">' + ul(['Ajak siswa menuliskan kekuatan dan kemajuannya sendiri.', 'Tetapkan target pribadi yang kecil dan terukur.', 'Rayakan setiap kemajuan, sekecil apa pun.']) + '</div></details>';
    h += '<details><summary>Kehilangan semangat dan menarik diri</summary><div class="isi">' + ul(['Dekati dengan hangat, tanyakan apa yang berubah akhir-akhir ini.', 'Libatkan wali kelas dan teman dekat yang bisa mendukung.', 'Jadwalkan pertemuan rutin dan pantau perkembangannya.', 'Rujuk ke tenaga profesional bila berlangsung lama atau memberat.']) +
      '<div class="catatan">Bila siswa menyebut keinginan menyakiti diri sendiri, jangan tinggalkan sendirian, segera libatkan orang tua dan tenaga profesional.</div></div></details>';
    return { t: 'Panduan Penanganan', a: 'panduan', h: h };
  };

  Guru.konseling = function (p) {
    var id = parseInt(p.id, 10) || 0;
    var detail = null;
    DB.d.konsultasi.forEach(function (k) { if (k.id === id) { detail = k; } });
    var filter = STATUS.indexOf(p.status) >= 0 ? p.status : '';
    var rows = konsultasiGabung().filter(function (r) { return !filter || r.status === filter; });
    var h = banner('Layanan Konseling', 'Proses permintaan konsultasi siswa: jadwalkan, beri tanggapan, lalu tandai selesai.');
    if (detail) {
      h += '<div class="card"><h2>Proses: ' + e(namaUser(detail.user_id)) + ' — ' + e(detail.jenis) + '</h2><p><b>Keluhan siswa:</b><br>' + nl2br(detail.keluhan) + '</p>' +
        '<form data-act="simpan-konseling"><input type="hidden" name="id" value="' + detail.id + '"><div class="grid3">' +
        '<div class="field"><label>Status</label><select name="status">' + STATUS.map(function (s) { return '<option' + (s === detail.status ? ' selected' : '') + '>' + e(s) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>Tanggal</label><input type="date" name="tanggal" value="' + e(detail.tanggal) + '" required></div>' +
        '<div class="field"><label>Jam</label><input type="time" name="jam" value="' + e(detail.jam) + '" required></div></div>' +
        '<div class="field"><label>Tanggapan / catatan untuk siswa</label><textarea name="tanggapan" rows="4" maxlength="800">' + e(detail.tanggapan) + '</textarea></div>' +
        '<button class="btn btn-primary" type="submit">Simpan</button> <a class="btn" href="#/konseling">Tutup</a></form></div>';
    }
    h += '<div class="card"><div class="atas-kartu"><h2>💬 Permintaan konsultasi</h2><span><a class="btn btn-kecil" href="#/konseling">Semua</a>';
    STATUS.forEach(function (s) { h += ' <a class="btn btn-kecil" href="#/konseling?status=' + s + '">' + e(s) + '</a>'; });
    h += '</span></div>';
    if (!rows.length) { h += '<p>Tidak ada data.</p>'; }
    else {
      h += '<div class="tabel-scroll"><table><thead><tr><th>Siswa</th><th>Jenis</th><th>Tanggal</th><th>Status</th><th></th></tr></thead><tbody>';
      rows.forEach(function (r) { h += '<tr><td>' + e(r.nama) + '</td><td>' + e(r.jenis) + '</td><td>' + e(tgl(r.tanggal)) + ', ' + e(r.jam) + '</td><td>' + badge(r.status) + '</td><td><a class="btn btn-kecil btn-primary" href="#/konseling?id=' + r.id + '">Proses</a></td></tr>'; });
      h += '</tbody></table></div>';
    }
    h += '</div>';
    return { t: 'Layanan Konseling', a: 'konseling', h: h };
  };

  Guru.jadwal = function () {
    var today = DB.today();
    var rows = konsultasiGabung().filter(function (k) { return k.status === 'Dijadwalkan' && k.tanggal >= today; })
      .sort(function (a, b) { return (a.tanggal + a.jam) < (b.tanggal + b.jam) ? -1 : 1; });
    var h = banner('Jadwal Konseling', 'Sesi konseling yang sudah dijadwalkan.');
    h += '<div class="card"><h2>🗓️ Jadwal mendatang</h2>';
    if (!rows.length) { h += '<p>Belum ada sesi terjadwal. Atur jadwal lewat menu <a href="#/konseling">Layanan Konseling</a>.</p>'; }
    else {
      h += '<div class="tabel-scroll"><table><thead><tr><th>Tanggal</th><th>Jam</th><th>Siswa</th><th>Jenis</th><th></th></tr></thead><tbody>';
      rows.forEach(function (r) {
        h += '<tr' + (r.tanggal === today ? ' class="hari-ini"' : '') + '><td>' + e(tgl(r.tanggal)) + (r.tanggal === today ? ' <span class="badge">Hari ini</span>' : '') + '</td><td>' + e(r.jam) + '</td><td>' + e(r.nama) + '</td><td>' + e(r.jenis) + '</td>' +
          '<td><button class="btn btn-kecil btn-primary" type="button" data-act="tandai-selesai" data-id="' + r.id + '">Tandai selesai</button></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</div>';
    return { t: 'Jadwal Konseling', a: 'jadwal', h: h };
  };

  Guru.evaluasi = function () {
    var tinggi = 0, sedang = 0, rendah = 0, perhatian = [];
    var jml = { senang: 0, biasa: 0, cemas: 0, sedih: 0 };
    siswaList().forEach(function (s) {
      var alasan = [], hs = terakhir(DB.d.hasil, s.id), mo = terakhir(DB.d.mood, s.id);
      if (hs && hs.total > 0) {
        var p = hs.skor / hs.total;
        if (p >= 0.8) { tinggi++; } else if (p >= 0.5) { sedang++; } else { rendah++; alasan.push('skor kuis rendah (' + hs.skor + '/' + hs.total + ')'); }
      }
      if (mo && jml.hasOwnProperty(mo.mood)) {
        jml[mo.mood]++;
        if (mo.mood === 'cemas' || mo.mood === 'sedih') { alasan.push('perasaan terakhir: ' + MOODS[mo.mood][1].toLowerCase()); }
      }
      if (alasan.length) { perhatian.push({ id: s.id, nama: s.nama, alasan: alasan.join(', ') }); }
    });
    var lab = {}; Object.keys(jml).forEach(function (k) { lab[MOODS[k][0] + ' ' + MOODS[k][1]] = jml[k]; });
    var h = banner('Evaluasi', 'Gambaran pemahaman dan perasaan siswa berdasarkan data terbaru.');
    h += '<div class="dua-kolom"><div class="card"><h2>📈 Pemahaman (skor kuis terakhir)</h2>' + batang({ 'Tinggi (≥80%)': tinggi, 'Sedang': sedang, 'Rendah (<50%)': rendah }, Math.max(tinggi, sedang, rendah, 1)) + '</div>' +
      '<div class="card"><h2>😊 Perasaan terakhir siswa</h2>' + batang(lab, Math.max(jml.senang, jml.biasa, jml.cemas, jml.sedih, 1)) + '</div></div>';
    h += '<div class="card"><h2>⚠️ Siswa yang perlu diperhatikan</h2>';
    if (!perhatian.length) { h += '<p>Belum ada siswa yang perlu perhatian khusus berdasarkan data saat ini.</p>'; }
    perhatian.forEach(function (p) { h += '<div class="baris"><span><b>' + e(p.nama) + '</b> — ' + e(p.alasan) + '</span><a class="btn btn-kecil" href="#/siswa_detail?id=' + p.id + '">Lihat</a></div>'; });
    h += '</div>';
    return { t: 'Evaluasi', a: 'evaluasi', h: h };
  };

  /* =====================================================================
     HALAMAN ADMIN
     ===================================================================== */
  var Admin = {};

  Admin.beranda = function () {
    var d = DB.d, today = DB.today();
    var jml = { siswa: 0, guru: 0, admin: 0 };
    d.users.forEach(function (u) { jml[u.role] = (jml[u.role] || 0) + 1; });
    var hariIni = jumlah(d.konsultasi, function (k) { return k.status === 'Dijadwalkan' && k.tanggal === today; });
    var baru = d.users.slice().sort(byIdDesc).slice(0, 5);
    var kBaru = konsultasiGabung().slice(0, 4);
    var h = banner('Dashboard Admin', 'Selamat datang, ' + U.nama + '! 👋');
    h += '<div class="stats"><div class="stat"><div class="label">👥 Total Siswa</div><div class="angka">' + jml.siswa + '</div></div>' +
      '<div class="stat"><div class="label">🧑‍🏫 Guru BK</div><div class="angka">' + jml.guru + '</div></div>' +
      '<div class="stat"><div class="label">💬 Total Konsultasi</div><div class="angka">' + d.konsultasi.length + '</div></div>' +
      '<div class="stat"><div class="label">✅ Konseling Hari Ini</div><div class="angka">' + hariIni + '</div></div>' +
      '<div class="stat"><div class="label">📝 Soal Kuis</div><div class="angka">' + d.soal.length + '</div></div></div>';
    h += '<div class="dua-kolom"><div class="card"><h2>📊 Aktivitas Kuis (7 hari terakhir)</h2>' + grafik(kuis7()) + '</div><div class="card"><h2>🔔 Aktivitas Terbaru</h2>';
    kBaru.forEach(function (k) { h += '<div class="baris"><span>Konsultasi baru dari <b>' + e(k.nama) + '</b><br><small>' + e(k.jenis) + '</small></span>' + badge(k.status) + '</div>'; });
    baru.forEach(function (b) { h += '<div class="baris"><span>Pengguna: ' + e(b.nama) + '</span><span class="badge ' + e(b.role) + '">' + e(labelPeran(b.role)) + '</span></div>'; });
    h += '</div></div><h2 class="sub">⚡ Manajemen Data Cepat</h2><div class="grid3">' +
      '<a class="kartu-menu" href="#/pengguna"><span class="ikon-besar">👥</span><span><b>Kelola Pengguna</b><br><small>Tambah / hapus akun</small></span></a>' +
      '<a class="kartu-menu" href="#/siswa"><span class="ikon-besar">🎓</span><span><b>Data Siswa</b><br><small>Perkembangan siswa</small></span></a>' +
      '<a class="kartu-menu" href="#/konseling"><span class="ikon-besar">💬</span><span><b>Konseling</b><br><small>Pantau permintaan</small></span></a>' +
      '<a class="kartu-menu" href="#/soal"><span class="ikon-besar">📝</span><span><b>Kelola Soal Kuis</b><br><small>Tambah / ubah soal</small></span></a>' +
      '<a class="kartu-menu" href="#/laporan"><span class="ikon-besar">📄</span><span><b>Lihat Laporan</b><br><small>Ringkasan seluruh data</small></span></a></div>';
    h += '<div class="card"><h2>🗂️ Data demo</h2><p>Data TUNTAS tersimpan online di database bersama, jadi akun, hasil kuis, dan konsultasi bisa dilihat dari perangkat mana pun. Tombol di bawah mengembalikan semua data ke contoh awal untuk SEMUA pengguna, jadi pakai hanya saat perlu mengulang dari awal.</p>' +
      '<button class="btn btn-danger" type="button" data-act="reset-data" data-konfirm="Kembalikan semua data ke contoh awal? Semua akun dan data yang sudah ditambahkan, dari perangkat mana pun, akan hilang.">Kembalikan data contoh</button></div>';
    return { t: 'Dashboard Admin', a: 'beranda', h: h };
  };

  Admin.pengguna = function () {
    var users = DB.d.users.slice().sort(function (a, b) { return a.id - b.id; });
    var h = banner('Kelola Pengguna', 'Tambah atau hapus siswa, guru BK, dan admin.');
    h += '<div class="dua-kolom"><div class="card"><h2>Daftar pengguna</h2><div class="tabel-scroll"><table><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th></th></tr></thead><tbody>';
    users.forEach(function (r) {
      h += '<tr><td>' + e(r.nama) + '</td><td>' + e(r.username) + '</td><td><span class="badge ' + e(r.role) + '">' + e(labelPeran(r.role)) + '</span></td><td>' +
        (r.id !== U.id ? hapusForm('hapus-user', r.id, 'Hapus', 'Hapus ' + r.nama + '? Semua datanya (kuis, jurnal, konsultasi) ikut terhapus.') : '') + '</td></tr>';
    });
    h += '</tbody></table></div></div><div class="card"><h2>Tambah pengguna</h2><form data-act="tambah-user">' +
      '<div class="field"><label for="t-nama">Nama lengkap</label><input type="text" id="t-nama" name="nama" maxlength="60" required></div>' +
      '<div class="field"><label for="t-user">Username</label><input type="text" id="t-user" name="username" maxlength="20" required></div>' +
      '<div class="field"><label for="t-pass">Password</label><input type="password" id="t-pass" name="password" autocomplete="new-password" required></div>' +
      '<div class="field"><label for="t-role">Peran</label><select id="t-role" name="role"><option value="siswa">Siswa</option><option value="guru">Guru BK</option><option value="admin">Admin</option></select></div>' +
      '<button class="btn btn-primary btn-blok" type="submit">Tambahkan</button></form></div></div>';
    return { t: 'Kelola Pengguna', a: 'pengguna', h: h };
  };

  Admin.soal = function (p) {
    var id = parseInt(p.id, 10) || 0, edit = null;
    DB.d.soal.forEach(function (s) { if (s.id === id) { edit = s; } });
    var rows = DB.d.soal.slice().sort(function (a, b) { return a.id - b.id; });
    function v(k) { return edit ? e(edit[k]) : ''; }
    var h = banner('Kelola Soal Kuis', 'Tambah, ubah, atau hapus soal yang dikerjakan siswa.');
    h += '<div class="dua-kolom"><div class="card"><h2>📝 Daftar soal (' + rows.length + ')</h2>';
    rows.forEach(function (r, i) {
      h += '<div class="baris"><span>' + (i + 1) + '. ' + e(r.pertanyaan) + ' <small>(jawaban: ' + e(r.benar.toUpperCase()) + ')</small></span><span style="white-space:nowrap"><a class="btn btn-kecil" href="#/soal?id=' + r.id + '">Ubah</a> ' +
        hapusForm('hapus-soal', r.id, 'Hapus', 'Hapus soal ini?') + '</span></div>';
    });
    h += '</div><div class="card"><h2>' + (edit ? 'Ubah soal' : 'Tambah soal') + '</h2><form data-act="simpan-soal">' + (edit ? '<input type="hidden" name="id" value="' + edit.id + '">' : '') +
      '<div class="field"><label>Pertanyaan</label><textarea name="pertanyaan" rows="2" maxlength="255" required>' + v('pertanyaan') + '</textarea></div>';
    ['a', 'b', 'c', 'd'].forEach(function (k) { h += '<div class="field"><label>Pilihan ' + k.toUpperCase() + '</label><input type="text" name="' + k + '" maxlength="255" value="' + v(k) + '" required></div>'; });
    h += '<div class="field"><label>Jawaban benar</label><select name="benar">' + ['a', 'b', 'c', 'd'].map(function (k) { return '<option value="' + k + '"' + (edit && edit.benar === k ? ' selected' : '') + '>' + k.toUpperCase() + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Pembahasan</label><textarea name="pembahasan" rows="2" maxlength="400" required>' + v('pembahasan') + '</textarea></div>' +
      '<button class="btn btn-primary" type="submit">' + (edit ? 'Simpan Perubahan' : 'Tambahkan') + '</button>' + (edit ? ' <a class="btn" href="#/soal">Batal</a>' : '') + '</form></div></div>';
    return { t: 'Kelola Soal Kuis', a: 'soal', h: h };
  };

  Admin.laporan = function () {
    var d = DB.d, tot = 0;
    d.hasil.forEach(function (r) { if (r.total > 0) { tot += r.skor * 100 / r.total; } });
    var rata = d.hasil.length ? Math.round(tot / d.hasil.length) : 0;
    function hitungPer(arr, key) { var o = {}; arr.forEach(function (r) { o[r[key]] = (o[r[key]] || 0) + 1; }); return o; }
    var perStatus = hitungPer(d.konsultasi, 'status'), perJenis = hitungPer(d.konsultasi, 'jenis'), perMood = hitungPer(d.mood, 'mood');
    var h = banner('Laporan', 'Ringkasan seluruh data TUNTAS per ' + tgl(DB.today()) + '.');
    h += '<div class="stats"><div class="stat"><div class="label">Siswa</div><div class="angka">' + siswaList().length + '</div></div>' +
      '<div class="stat"><div class="label">Guru BK</div><div class="angka">' + jumlah(d.users, function (u) { return u.role === 'guru'; }) + '</div></div>' +
      '<div class="stat"><div class="label">Kuis dikerjakan</div><div class="angka">' + d.hasil.length + '</div></div>' +
      '<div class="stat"><div class="label">Rata-rata skor</div><div class="angka">' + rata + '%</div></div>' +
      '<div class="stat"><div class="label">Jurnal ditulis</div><div class="angka">' + d.jurnal.length + '</div></div></div>';
    h += '<div class="dua-kolom"><div class="card"><h2>💬 Konsultasi menurut status</h2>';
    if (!Object.keys(perStatus).length) { h += '<p>Belum ada data.</p>'; }
    Object.keys(perStatus).forEach(function (k) { h += '<div class="baris"><span>' + badge(k) + '</span><b>' + perStatus[k] + '</b></div>'; });
    h += '<h3 style="margin-top:16px">Menurut jenis</h3>';
    Object.keys(perJenis).sort(function (a, b) { return perJenis[b] - perJenis[a]; }).forEach(function (k) { h += '<div class="baris"><span>' + e(k) + '</span><b>' + perJenis[k] + '</b></div>'; });
    h += '</div><div class="card"><h2>😊 Catatan perasaan siswa</h2>';
    if (!Object.keys(perMood).length) { h += '<p>Belum ada data.</p>'; }
    Object.keys(perMood).forEach(function (k) { var m = MOODS[k] || ['', k]; h += '<div class="baris"><span>' + m[0] + ' ' + e(m[1]) + '</span><b>' + perMood[k] + '</b></div>'; });
    h += '</div></div><p><button class="btn" type="button" onclick="window.print()">🖨️ Cetak laporan</button></p>';
    return { t: 'Laporan', a: 'laporan', h: h };
  };

  /* ---------- profil (semua peran) ---------- */
  function profil() {
    var h = banner('Profil', 'Kelola data akunmu.');
    h += '<div class="dua-kolom"><div class="card"><h2>👤 Data akun</h2><p>Username: <b>' + e(U.username) + '</b> <span class="badge ' + e(U.role) + '">' + e(labelPeran(U.role)) + '</span></p>' +
      '<form data-act="ganti-nama"><div class="field"><label for="p-n">Nama lengkap</label><input type="text" id="p-n" name="nama" maxlength="60" value="' + e(U.nama) + '" required></div>' +
      '<button class="btn btn-primary" type="submit">Simpan Nama</button></form></div>' +
      '<div class="card"><h2>🔒 Ganti password</h2><form data-act="ganti-password">' +
      '<div class="field"><label for="p-l">Password lama</label><input type="password" id="p-l" name="lama" autocomplete="current-password" required></div>' +
      '<div class="field"><label for="p-b">Password baru</label><input type="password" id="p-b" name="baru" autocomplete="new-password" required></div>' +
      '<div class="field"><label for="p-u">Ulangi password baru</label><input type="password" id="p-u" name="ulang" autocomplete="new-password" required></div>' +
      '<button class="btn btn-primary" type="submit">Ganti Password</button></form></div></div>';
    return { t: 'Profil', a: 'profil', h: h };
  }
  Siswa.profil = Guru.profil = Admin.profil = profil;

  var VIEWS = {
    siswa: Siswa,
    guru: Guru,
    admin: {
      beranda: Admin.beranda, pengguna: Admin.pengguna, soal: Admin.soal, laporan: Admin.laporan, profil: profil,
      siswa: Guru.siswa, kuis: Guru.kuis, siswa_detail: Guru.siswa_detail, konseling: Guru.konseling, jadwal: Guru.jadwal, evaluasi: Guru.evaluasi
    }
  };

  /* =====================================================================
     TINDAKAN (formulir dan tombol)
     ===================================================================== */
  function dataForm(f) {
    var o = {}, i, el;
    for (i = 0; i < f.elements.length; i++) {
      el = f.elements[i];
      if (!el.name) { continue; }
      if ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) { continue; }
      o[el.name] = el.value;
    }
    return o;
  }
  function tp(s) { return String(s == null ? '' : s).trim(); }
  function go(hash) {
    if (w.location.hash === hash) { render(); } else { w.location.hash = hash; }
  }

  var ACT = {
    logout: function () { DB.setSesi(0); w.location.replace('index.html'); },

    mood: function (b) {
      var m = b.getAttribute('data-val');
      if (!MOODS[m]) { return; }
      DB.d.mood.push({ id: DB.nextId('mood'), user_id: U.id, mood: m, dibuat: DB.now() });
      catat(U.id, 'mood'); DB.simpan();
      flash('ok', 'Perasaanmu hari ini tercatat: ' + MOODS[m][1] + '.'); render();
    },

    'kirim-kuis': function (f) {
      var j = dataForm(f), soal = DB.d.soal.slice().sort(function (a, b) { return a.id - b.id; }), skor = 0, review = [];
      soal.forEach(function (s) {
        var pilih = j['j_' + s.id] || '';
        if (['a', 'b', 'c', 'd'].indexOf(pilih) < 0) { pilih = ''; }
        var betul = pilih === s.benar;
        if (betul) { skor++; }
        review.push({ soal: s, pilih: pilih, betul: betul });
      });
      DB.d.hasil.push({ id: DB.nextId('hasil'), user_id: U.id, skor: skor, total: soal.length, dibuat: DB.now() });
      DB.simpan();
      S.kuisHasil = { skor: skor, total: soal.length, review: review };
      render(); w.scrollTo(0, 0);
    },
    'ulang-kuis': function () { S.kuisHasil = null; render(); w.scrollTo(0, 0); },

    'tambah-jurnal': function (f) {
      var d = dataForm(f), isi = tp(d.isi);
      if (!MOODS[d.mood]) { flash('error', 'Pilih dulu perasaanmu.'); }
      else if (isi.length < 3 || isi.length > 1000) { flash('error', 'Isi jurnal 3 sampai 1000 huruf.'); }
      else {
        DB.d.jurnal.push({ id: DB.nextId('jurnal'), user_id: U.id, mood: d.mood, isi: isi, dibuat: DB.now() });
        DB.simpan(); flash('ok', 'Jurnal tersimpan. Terima kasih sudah bercerita.');
      }
      render();
    },
    'hapus-jurnal': function (b) {
      var id = parseInt(b.getAttribute('data-id'), 10);
      DB.d.jurnal = DB.d.jurnal.filter(function (r) { return !(r.id === id && r.user_id === U.id); });
      DB.simpan(); flash('ok', 'Jurnal dihapus.'); render();
    },

    'latihan-selesai': function () {
      catat(U.id, 'latihan'); DB.simpan();
      flash('ok', 'Bagus! Latihan tenang tercatat di perjalanan TUNTAS-mu.'); render();
    },

    'tambah-jadwal': function (f) {
      var d = dataForm(f), mapel = tp(d.mapel);
      if (!DB.tanggalValid(d.tanggal)) { flash('error', 'Tanggal belum benar.'); }
      else if (!DB.jamValid(d.mulai) || !DB.jamValid(d.selesai) || d.selesai <= d.mulai) { flash('error', 'Jam mulai dan selesai belum benar. Jam selesai harus setelah jam mulai.'); }
      else if (mapel.length < 2 || mapel.length > 60) { flash('error', 'Nama kegiatan 2 sampai 60 huruf.'); }
      else {
        DB.d.jadwal.push({ id: DB.nextId('jadwal'), user_id: U.id, tanggal: d.tanggal, mulai: d.mulai, selesai: d.selesai, mapel: mapel });
        DB.simpan(); flash('ok', 'Jadwal ditambahkan.');
      }
      render();
    },
    'hapus-jadwal': function (b) {
      var id = parseInt(b.getAttribute('data-id'), 10);
      DB.d.jadwal = DB.d.jadwal.filter(function (r) { return !(r.id === id && r.user_id === U.id); });
      DB.simpan(); flash('ok', 'Jadwal dihapus.'); render();
    },

    'ajukan-konsultasi': function (f) {
      var d = dataForm(f), keluhan = tp(d.keluhan);
      var menunggu = jumlah(mine('konsultasi'), function (k) { return k.status === 'Menunggu'; });
      if (JENIS.indexOf(d.jenis) < 0) { flash('error', 'Pilih jenis konsultasi.'); }
      else if (!DB.tanggalValid(d.tanggal) || d.tanggal < DB.today()) { flash('error', 'Pilih tanggal hari ini atau sesudahnya.'); }
      else if (!DB.jamValid(d.jam)) { flash('error', 'Jam belum benar.'); }
      else if (keluhan.length < 5 || keluhan.length > 800) { flash('error', 'Ceritakan singkat keluhanmu (5 sampai 800 huruf).'); }
      else if (menunggu >= 3) { flash('error', 'Kamu masih punya 3 permintaan yang menunggu. Tunggu guru BK memprosesnya dulu.'); }
      else {
        DB.d.konsultasi.push({ id: DB.nextId('konsultasi'), user_id: U.id, jenis: d.jenis, tanggal: d.tanggal, jam: d.jam, keluhan: keluhan, status: 'Menunggu', tanggapan: '', dibuat: DB.now() });
        DB.simpan(); flash('ok', 'Permintaan konsultasi terkirim. Guru BK akan memprosesnya.');
      }
      render();
    },
    'batal-konsultasi': function (b) {
      var id = parseInt(b.getAttribute('data-id'), 10);
      DB.d.konsultasi = DB.d.konsultasi.filter(function (r) { return !(r.id === id && r.user_id === U.id && r.status === 'Menunggu'); });
      DB.simpan(); flash('ok', 'Permintaan dibatalkan.'); render();
    },

    'simpan-konseling': function (f) {
      var d = dataForm(f), id = parseInt(d.id, 10), tang = tp(d.tanggapan);
      if (STATUS.indexOf(d.status) < 0 || !DB.tanggalValid(d.tanggal) || !DB.jamValid(d.jam) || tang.length > 800) {
        flash('error', 'Data belum benar. Periksa status, tanggal, jam, dan tanggapan (maksimal 800 huruf).'); render(); return;
      }
      DB.d.konsultasi.forEach(function (k) { if (k.id === id) { k.status = d.status; k.tanggal = d.tanggal; k.jam = d.jam; k.tanggapan = tang; } });
      DB.simpan(); flash('ok', 'Konsultasi diperbarui.'); go('#/konseling');
    },
    'tandai-selesai': function (b) {
      var id = parseInt(b.getAttribute('data-id'), 10);
      DB.d.konsultasi.forEach(function (k) { if (k.id === id && k.status === 'Dijadwalkan') { k.status = 'Selesai'; } });
      DB.simpan(); flash('ok', 'Konsultasi ditandai selesai.'); render();
    },

    'tambah-user': function (f) {
      var d = dataForm(f), nama = tp(d.nama), username = tp(d.username), pw = d.password || '';
      var salah = null;
      if (nama.length < 3 || nama.length > 60) { salah = 'Nama lengkap harus 3 sampai 60 huruf.'; }
      else if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) { salah = 'Username 3 sampai 20 karakter, hanya huruf, angka, dan garis bawah.'; }
      else if (pw.length < 6) { salah = 'Password minimal 6 karakter.'; }
      else if (['siswa', 'guru', 'admin'].indexOf(d.role) < 0) { salah = 'Pilih peran pengguna.'; }
      else if (DB.d.users.some(function (u) { return u.username.toLowerCase() === username.toLowerCase(); })) { salah = 'Username sudah dipakai. Pilih username lain.'; }
      if (salah) { flash('error', salah); }
      else {
        DB.d.users.push({ id: DB.nextId('users'), nama: nama, username: username, password: DB.hashPw(username, pw), role: d.role, dibuat: DB.now() });
        DB.simpan(); flash('ok', nama + ' ditambahkan sebagai ' + labelPeran(d.role) + '.');
      }
      render();
    },
    'hapus-user': function (b) {
      var id = parseInt(b.getAttribute('data-id'), 10), t = userById(id);
      if (id === U.id) { flash('error', 'Akun yang sedang kamu pakai tidak bisa dihapus.'); }
      else if (!t) { flash('error', 'Pengguna tidak ditemukan.'); }
      else {
        ['hasil', 'mood', 'jurnal', 'jadwal', 'konsultasi', 'aktivitas'].forEach(function (k) { DB.d[k] = DB.d[k].filter(function (r) { return r.user_id !== id; }); });
        DB.d.users = DB.d.users.filter(function (u) { return u.id !== id; });
        DB.simpan(); flash('ok', t.nama + ' dihapus.');
      }
      render();
    },

    'simpan-soal': function (f) {
      var d = dataForm(f), salah = ['a', 'b', 'c', 'd'].indexOf(d.benar) < 0;
      var isi = { pertanyaan: tp(d.pertanyaan), a: tp(d.a), b: tp(d.b), c: tp(d.c), d: tp(d.d), pembahasan: tp(d.pembahasan) };
      Object.keys(isi).forEach(function (k) { if (!isi[k] || isi[k].length > (k === 'pembahasan' ? 400 : 255)) { salah = true; } });
      if (salah) { flash('error', 'Semua kolom wajib diisi (maksimal 255 huruf, pembahasan 400), dan pilih jawaban benar.'); render(); return; }
      if (d.id) {
        var id = parseInt(d.id, 10);
        DB.d.soal.forEach(function (s) { if (s.id === id) { for (var k in isi) { s[k] = isi[k]; } s.benar = d.benar; } });
        flash('ok', 'Soal diperbarui.');
      } else {
        isi.id = DB.nextId('soal'); isi.benar = d.benar; DB.d.soal.push(isi);
        flash('ok', 'Soal ditambahkan.');
      }
      DB.simpan(); go('#/soal');
    },
    'hapus-soal': function (b) {
      var id = parseInt(b.getAttribute('data-id'), 10);
      DB.d.soal = DB.d.soal.filter(function (s) { return s.id !== id; });
      DB.simpan(); flash('ok', 'Soal dihapus.'); go('#/soal');
    },

    'ganti-nama': function (f) {
      var nama = tp(dataForm(f).nama);
      if (nama.length < 3 || nama.length > 60) { flash('error', 'Nama 3 sampai 60 huruf.'); }
      else { DB.d.users.forEach(function (u) { if (u.id === U.id) { u.nama = nama; } }); DB.simpan(); flash('ok', 'Nama diperbarui.'); }
      render();
    },
    'ganti-password': function (f) {
      var d = dataForm(f);
      if (DB.hashPw(U.username, d.lama || '') !== U.password) { flash('error', 'Password lama salah.'); }
      else if ((d.baru || '').length < 6) { flash('error', 'Password baru minimal 6 karakter.'); }
      else if (d.baru !== d.ulang) { flash('error', 'Ulangi password baru dengan sama persis.'); }
      else { DB.d.users.forEach(function (u) { if (u.id === U.id) { u.password = DB.hashPw(u.username, d.baru); } }); DB.simpan(); flash('ok', 'Password berhasil diganti.'); }
      render();
    },

    'reset-data': function () {
      DB.reset();
      var a = DB.d.users[0]; DB.setSesi(a.id);
      flash('ok', 'Data dikembalikan ke contoh awal. Kamu masuk sebagai Administrator.'); go('#/beranda');
    }
  };

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    var act = f.getAttribute && f.getAttribute('data-act');
    if (!act || !ACT[act]) { return; }
    ev.preventDefault();
    ACT[act](f);
  });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button[data-act]') : null;
    if (!b || b.form) { return; }
    var act = b.getAttribute('data-act');
    if (!ACT[act]) { return; }
    var k = b.getAttribute('data-konfirm');
    if (k && !w.confirm(k)) { return; }
    ACT[act](b);
  });

  /* =====================================================================
     RENDER
     ===================================================================== */
  function parseHash() {
    var h = (w.location.hash || '').replace(/^#\/?/, '');
    var q = h.indexOf('?'), nama = q < 0 ? h : h.slice(0, q), params = {};
    if (q >= 0) {
      h.slice(q + 1).split('&').forEach(function (kv) {
        var p = kv.split('='); if (p[0]) { params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }
      });
    }
    return { name: nama || 'beranda', params: params };
  }

  function render() {
    if (w.__hentikanLatihan) { w.__hentikanLatihan(); w.__hentikanLatihan = null; }
    U = DB.userAktif();
    if (!U) { w.location.replace('index.html'); return; }
    var r = parseHash();
    var set = VIEWS[U.role] || {};
    var fn = set[r.name];
    if (!fn) { go('#/beranda'); return; }
    var out = fn(r.params);
    if (!out) { return; }
    U = DB.userAktif();

    var pesan = S.flash; S.flash = null;
    if (!pesan && DB.galat()) { pesan = { type: 'error', msg: 'Perubahan belum tersimpan ke database. Periksa koneksi internet, lalu muat ulang halaman.' }; }
    var h = '<div class="app"><aside class="side"><a class="side-logo" href="#/beranda"><img src="assets/logo-ikon.png" alt=""><b>TUNTAS</b><small>Kenali Diri, Kelola Stres, Raih Potensi</small></a><nav class="side-menu">';
    (MENU[U.role] || MENU.siswa).forEach(function (m) {
      h += '<a href="#/' + m[0] + '" class="' + (m[0] === out.a ? 'aktif' : '') + '"><span class="ik">' + m[2] + '</span>' + e(m[1]) + '</a>';
    });
    h += '</nav><div class="side-bawah"><div class="side-user">' + e(U.nama) + '<br><span class="badge ' + e(U.role) + '">' + e(labelPeran(U.role)) + '</span></div>' +
      '<button class="btn-keluar" type="button" data-act="logout">Keluar</button></div></aside>' +
      '<div class="isi-app"><main class="container">' +
      (pesan ? '<div class="alert ' + (pesan.type === 'ok' ? 'alert-ok' : 'alert-error') + '">' + e(pesan.msg) + '</div>' : '') +
      out.h + '</main><footer class="foot">&copy; ' + new Date().getFullYear() + ' TUNTAS. Layanan Bimbingan dan Konseling.<br>Dikembangkan oleh <b>' + e(C.PENGEMBANG) + '</b>, ' + e(C.KAMPUS) + '.' +
      (C.TELEPON ? '<br>Telepon: ' + e(C.TELEPON) : '') + '<span class="proyek">Situs ini adalah proyek tugas kuliah dan bukan layanan resmi sekolah.</span></footer></div></div>';
    document.getElementById('app').innerHTML = h;
    document.title = 'TUNTAS | ' + out.t;
    if (out.init) { out.init(); }
  }

  var SIAP = false;
  w.addEventListener('hashchange', function () { if (!SIAP) { return; } S.kuisHasil = null; render(); w.scrollTo(0, 0); });
  var wadah = document.getElementById('app');
  wadah.innerHTML = '<p style="padding:40px 16px;text-align:center">Menyambungkan ke database…</p>';
  DB.siap().then(function () { SIAP = true; render(); }, function (err) {
    wadah.innerHTML = '<p style="padding:40px 16px;text-align:center;color:#b91c1c">Tidak bisa terhubung ke database. Periksa koneksi internet lalu muat ulang halaman.<br><small>' + e(err && err.message ? err.message : err) + '</small></p>';
  });
})(window);

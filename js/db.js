/* TUNTAS - versi online: data disimpan di Firebase Firestore (dipakai bersama semua perangkat). */
(function (w) {
  'use strict';

  var SESI = 'tuntas_sesi_v1';

  /* ---------- SHA-256 sederhana (tanpa pustaka luar) ---------- */
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var mathPow = Math.pow, maxWord = mathPow(2, 32), i, j, result = '';
    var words = [], bitLen = ascii.length * 8;
    var hash = sha256.h = sha256.h || [], k = sha256.k = sha256.k || [], pc = k.length;
    var comp = {};
    for (var cand = 2; pc < 64; cand++) {
      if (!comp[cand]) {
        for (i = 0; i < 313; i += cand) { comp[i] = cand; }
        hash[pc] = (mathPow(cand, 0.5) * maxWord) | 0;
        k[pc++] = (mathPow(cand, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) { ascii += '\x00'; }
    for (i = 0; i < ascii.length; i++) {
      j = ascii.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((bitLen / maxWord) | 0);
    words[words.length] = bitLen;
    for (j = 0; j < words.length;) {
      var wd = words.slice(j, j += 16);
      var old = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = wd[i - 15], w2 = wd[i - 2];
        var a = hash[0], e = hash[4];
        var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (wd[i] = (i < 16) ? wd[i] : (wd[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + wd[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash);
        hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) { hash[i] = (hash[i] + old[i]) | 0; }
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? 0 : '') + b.toString(16);
      }
    }
    return result;
  }

  function utf8(s) { return unescape(encodeURIComponent(s)); }
  function hashPw(username, pw) { return 's256:' + sha256(utf8('tuntas|' + String(username).toLowerCase() + '|' + pw)); }

  /* ---------- tanggal ---------- */
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function stamp(d) { return ymd(d) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); }
  function now() { return stamp(new Date()); }
  function today() { return ymd(new Date()); }
  function geser(hari, jam, menit) {
    var d = new Date();
    d.setDate(d.getDate() + hari);
    d.setHours(jam || 9, menit || 0, 0, 0);
    return d;
  }
  function stampHari(hari, jam, menit) { return stamp(geser(hari, jam, menit)); }
  function ymdHari(hari) { return ymd(geser(hari, 9, 0)); }

  var BULAN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function tglId(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    if (!m) { return String(s || ''); }
    return parseInt(m[3], 10) + ' ' + BULAN[parseInt(m[2], 10)] + ' ' + m[1];
  }
  function tanggalValid(t) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || '');
    if (!m) { return false; }
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
  }
  function jamValid(j) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(j || ''); }

  /* ---------- data awal ---------- */
  function soalAwal() {
    return [
      ['Apa yang dimaksud dengan stres akademik?', 'Tekanan yang muncul karena tuntutan belajar, seperti tugas dan ujian', 'Rasa lapar yang muncul saat jam pelajaran', 'Kebiasaan bermain game setelah pulang sekolah', 'Rasa senang saat mendapat nilai bagus', 'a', 'Stres akademik adalah tekanan akibat tuntutan belajar, misalnya tugas yang menumpuk, ujian, dan target nilai.'],
      ['Manakah yang termasuk tanda stres akademik pada tubuh?', 'Mudah tertawa dan bersemangat', 'Sakit kepala dan sulit tidur', 'Nafsu makan selalu bertambah tanpa sebab', 'Tubuh terasa sangat bugar', 'b', 'Sakit kepala, perut tidak enak, mudah lelah, dan sulit tidur adalah tanda stres yang muncul di tubuh.'],
      ['Manakah penyebab stres akademik yang paling sering terjadi?', 'Terlalu banyak waktu istirahat', 'Mendapat pujian dari guru', 'Beban tugas yang padat dan takut gagal', 'Belajar bersama teman yang saling mendukung', 'c', 'Beban tugas yang padat, jadwal ujian, dan rasa takut gagal adalah penyebab yang paling umum.'],
      ['Tugasmu menumpuk dan tenggatnya berdekatan. Langkah pertama yang tepat adalah...', 'Menunda semuanya sampai hari terakhir', 'Membuat daftar tugas dan mengurutkannya berdasarkan tenggat', 'Tidak mengerjakan tugas sama sekali', 'Begadang setiap malam tanpa jadwal', 'b', 'Daftar tugas yang diurutkan berdasarkan tenggat membuat pekerjaan terlihat jelas dan lebih mudah dimulai.'],
      ['Apa manfaat latihan napas dalam (tarik, tahan, hembuskan perlahan)?', 'Membuat tugas selesai dengan sendirinya', 'Membuat kita lupa semua pelajaran', 'Membuat tubuh semakin tegang', 'Membantu menenangkan tubuh dan pikiran', 'd', 'Napas dalam yang pelan membantu tubuh rileks sehingga rasa cemas dan tegang berkurang.'],
      ['Kamu merasa cemas dan tidak sanggup menghadapi ujian. Sebaiknya kamu...', 'Bercerita kepada guru BK atau orang yang kamu percaya', 'Memendamnya sendiri', 'Menyalahkan diri sendiri terus-menerus', 'Menghindari sekolah', 'a', 'Bercerita kepada guru BK atau orang tepercaya membuat beban terasa lebih ringan dan solusi lebih mudah ditemukan.'],
      ['Apa dampak stres akademik yang dibiarkan terlalu lama?', 'Nilai pasti selalu naik', 'Tidur menjadi lebih nyenyak', 'Motivasi dan nilai menurun, kesehatan terganggu', 'Hubungan dengan teman semakin dekat', 'c', 'Stres yang berkepanjangan dapat menurunkan motivasi dan nilai, mengganggu kesehatan, dan merenggangkan hubungan.'],
      ['Manakah kebiasaan yang membantu mencegah stres akademik?', 'Belajar sepanjang malam tanpa istirahat', 'Melewatkan makan agar hemat waktu', 'Membandingkan nilai dengan semua teman', 'Tidur cukup dan beristirahat sebentar di sela belajar', 'd', 'Tidur cukup dan jeda istirahat membuat otak lebih siap belajar dan mengurangi tekanan.'],
      ['Nilaimu jelek di satu ujian. Pikiran yang paling sehat adalah...', 'Aku pasti gagal selamanya', 'Aku bisa belajar dari kesalahan ini dan memperbaikinya', 'Semua usahaku sia-sia', 'Lebih baik aku tidak belajar lagi', 'b', 'Melihat kesalahan sebagai bahan belajar membantu kita bangkit, bukan menyerah.'],
      ['Kapan sebaiknya seseorang mencari bantuan profesional?', 'Saat tanda stres berlangsung lama (lebih dari dua minggu) dan mengganggu kegiatan sehari-hari', 'Hanya setelah nilai raport keluar', 'Tidak perlu, semua stres hilang sendiri', 'Hanya jika teman menyuruh', 'a', 'Jika tanda stres berlangsung lebih dari dua minggu atau mengganggu aktivitas, segera temui guru BK atau tenaga profesional.']
    ];
  }

  function buatAwal() {
    var d = { users: [], soal: [], hasil: [], mood: [], jurnal: [], jadwal: [], konsultasi: [], aktivitas: [], seq: {} };
    function id(t) { d.seq[t] = (d.seq[t] || 0) + 1; return d.seq[t]; }
    function user(nama, username, pw, role, hari) {
      var u = { id: id('users'), nama: nama, username: username, password: hashPw(username, pw), role: role, dibuat: stampHari(hari, 8, 0) };
      d.users.push(u);
      return u;
    }
    user('Administrator', 'admin', 'admin123', 'admin', -30);
    user('Guru BK Contoh', 'gurubk', 'guru123', 'guru', -30);
    var s0 = user('Siswa Contoh', 'siswa', 'siswa123', 'siswa', -20);
    var s1 = user('Aulia Rahma', 'aulia', 'siswa123', 'siswa', -14);
    var s2 = user('Budi Santoso', 'budi', 'siswa123', 'siswa', -12);
    var s3 = user('Citra Dewi', 'citra', 'siswa123', 'siswa', -9);

    soalAwal().forEach(function (r) {
      d.soal.push({ id: id('soal'), pertanyaan: r[0], a: r[1], b: r[2], c: r[3], d: r[4], benar: r[5], pembahasan: r[6] });
    });

    function hasil(u, hari, skor, jam) { d.hasil.push({ id: id('hasil'), user_id: u.id, skor: skor, total: 10, dibuat: stampHari(hari, jam || 10, 15) }); }
    hasil(s0, -5, 6, 10); hasil(s0, -1, 8, 14);
    hasil(s1, -6, 9, 9); hasil(s1, -3, 9, 15); hasil(s1, 0, 10, 8);
    hasil(s2, -4, 4, 11); hasil(s2, -2, 4, 16);
    hasil(s3, -2, 7, 13); hasil(s3, -1, 6, 19);

    function mood(u, hari, m, jam) { d.mood.push({ id: id('mood'), user_id: u.id, mood: m, dibuat: stampHari(hari, jam || 7, 30) }); }
    mood(s0, -2, 'biasa'); mood(s0, 0, 'senang');
    mood(s1, -1, 'senang'); mood(s1, 0, 'senang');
    mood(s2, -2, 'cemas'); mood(s2, 0, 'cemas');
    mood(s3, -1, 'biasa'); mood(s3, 0, 'sedih');

    d.jurnal.push({ id: id('jurnal'), user_id: s0.id, mood: 'cemas', isi: 'Minggu ini ada dua ujian dan satu tugas kelompok. Aku merasa cemas karena belum mulai belajar.', dibuat: stampHari(-2, 20, 10) });
    d.jurnal.push({ id: id('jurnal'), user_id: s0.id, mood: 'senang', isi: 'Hari ini aku sudah membuat jadwal belajar dan merasa lebih tenang. Satu langkah kecil berhasil.', dibuat: stampHari(0, 19, 45) });

    function jad(u, hari, mulai, selesai, mapel) { d.jadwal.push({ id: id('jadwal'), user_id: u.id, tanggal: ymdHari(hari), mulai: mulai, selesai: selesai, mapel: mapel }); }
    jad(s0, 0, '15:00', '16:00', 'Matematika'); jad(s0, 0, '16:10', '17:00', 'Bahasa Inggris');
    jad(s0, 1, '15:30', '16:30', 'Biologi'); jad(s0, 2, '19:00', '20:00', 'Latihan soal ujian');
    jad(s0, -1, '15:00', '16:00', 'Fisika');

    function kon(u, jenis, hari, jam, keluhan, status, tanggapan, buat) {
      d.konsultasi.push({ id: id('konsultasi'), user_id: u.id, jenis: jenis, tanggal: ymdHari(hari), jam: jam, keluhan: keluhan, status: status, tanggapan: tanggapan || '', dibuat: stampHari(buat, 10, 0) });
    }
    kon(s2, 'Stres Akademik', 1, '09:00', 'Aku cemas sekali menghadapi ujian dan sulit tidur beberapa hari ini.', 'Menunggu', '', 0);
    kon(s3, 'Manajemen Waktu', 0, '10:30', 'Tugas menumpuk dan aku bingung mengatur waktu belajar.', 'Dijadwalkan', 'Kita bertemu hari ini ya. Bawa daftar tugasmu supaya bisa kita susun bersama.', -1);
    kon(s0, 'Refleksi Diri', -4, '13:00', 'Aku sering membandingkan nilaiku dengan teman.', 'Selesai', 'Terima kasih sudah bercerita. Coba tuliskan satu kemajuan kecilmu tiap hari, dan kita evaluasi lagi bulan depan.', -6);

    ['materi', 'latihan'].forEach(function (k) { d.aktivitas.push({ id: id('aktivitas'), user_id: s0.id, kode: k, dibuat: stampHari(-3, 16, 0) }); });
    d.aktivitas.push({ id: id('aktivitas'), user_id: s1.id, kode: 'materi', dibuat: stampHari(-6, 9, 0) });
    return d;
  }

  /* ---------- penyimpanan online (Firebase Firestore) ---------- */
  var COLS = ['users', 'soal', 'hasil', 'mood', 'jurnal', 'jadwal', 'konsultasi', 'aktivitas'];
  var D = kosong();
  var S = {};          // salinan terakhir dari server (untuk mencari perubahan)
  var db = null, siapP = null, antrian = Promise.resolve(), terakhirP = null, galat = null;

  function kosong() {
    var d = { seq: {} };
    COLS.forEach(function (c) { d[c] = []; });
    return d;
  }
  COLS.forEach(function (c) { S[c] = {}; });

  function siap() {
    if (siapP) { return siapP; }
    siapP = new Promise(function (resolve, reject) {
      var cfg = w.FIREBASE_CONFIG;
      if (!w.firebase || !cfg || !cfg.apiKey || /^ISI/i.test(cfg.apiKey)) {
        reject(new Error('Pengaturan Firebase belum diisi atau pustaka Firebase gagal dimuat.')); return;
      }
      try {
        if (!w.firebase.apps.length) { w.firebase.initializeApp(cfg); }
        db = w.firebase.firestore();
      } catch (e) { reject(e); return; }
      var sisa = COLS.length;
      COLS.forEach(function (c) {
        var pertama = true;
        db.collection(c).onSnapshot(function (snap) {
          var arr = [], m = {};
          snap.forEach(function (doc) { var r = doc.data(); arr.push(r); m[doc.id] = JSON.stringify(r); });
          D[c] = arr; S[c] = m;
          if (pertama) {
            pertama = false; sisa--;
            if (sisa === 0) { mulai(resolve, reject); }
          }
        }, function (err) {
          galat = err;
          if (pertama) { pertama = false; reject(err); }
        });
      });
    });
    return siapP;
  }

  function mulai(resolve, reject) {
    if (D.users.length > 0) { resolve(); return; }
    // database masih kosong: isi dengan data contoh
    D = buatAwal();
    simpan();
    tunggu().then(resolve, reject);
  }

  function simpan() {
    if (!db) { return; }
    var ops = [];
    COLS.forEach(function (c) {
      var baru = {};
      D[c].forEach(function (r) {
        var k = String(r.id), j = JSON.stringify(r);
        baru[k] = j;
        if (S[c][k] !== j) { ops.push(['set', c, k, j]); }
      });
      Object.keys(S[c] || {}).forEach(function (k) { if (!(k in baru)) { ops.push(['del', c, k]); } });
      S[c] = baru;
    });
    if (!ops.length) { return; }
    var p = antrian.then(function () {
      var chunks = [], i;
      for (i = 0; i < ops.length; i += 400) { chunks.push(ops.slice(i, i + 400)); }
      return chunks.reduce(function (pr, ch) {
        return pr.then(function () {
          var batch = db.batch();
          ch.forEach(function (o) {
            var ref = db.collection(o[1]).doc(o[2]);
            if (o[0] === 'set') { batch.set(ref, JSON.parse(o[3])); } else { batch.delete(ref); }
          });
          return batch.commit();
        });
      }, Promise.resolve());
    });
    terakhirP = p;
    antrian = p.catch(function (e) { galat = e; });
  }
  function tunggu() { return terakhirP || Promise.resolve(); }

  function muat() { return D; }
  function reset() { D = buatAwal(); simpan(); return tunggu(); }
  function nextId(t) {
    var id, ada;
    do {
      id = Date.now() * 1000 + Math.floor(Math.random() * 1000);
      ada = D[t].some(function (r) { return r.id === id; });
    } while (ada);
    return id;
  }

  /* ---------- sesi (per perangkat) ---------- */
  function sesiId() {
    try { return parseInt(w.localStorage.getItem(SESI), 10) || 0; } catch (e) { return w.__sesi || 0; }
  }
  function setSesi(id) {
    w.__sesi = id;
    try { if (id) { w.localStorage.setItem(SESI, String(id)); } else { w.localStorage.removeItem(SESI); } } catch (e) { /* diabaikan */ }
  }
  function userAktif() {
    var id = sesiId() || w.__sesi || 0;
    for (var i = 0; i < D.users.length; i++) { if (D.users[i].id === id) { return D.users[i]; } }
    return null;
  }

  function homeFor() { return 'app.html#/beranda'; }

  function login(peran, username, password) {
    username = String(username || '').trim();
    if (['siswa', 'guru', 'admin'].indexOf(peran) < 0 || !username || !password) {
      return { ok: false, pesan: 'Pilih peran, lalu isi username dan password.', peran: peran };
    }
    var u = null;
    for (var i = 0; i < D.users.length; i++) { if (D.users[i].username.toLowerCase() === username.toLowerCase()) { u = D.users[i]; } }
    if (!u || u.password !== hashPw(u.username, password)) {
      return { ok: false, pesan: 'Username atau password salah. Periksa lagi lalu coba masuk.', peran: peran };
    }
    if (u.role !== peran) {
      var lab = { admin: 'Admin', guru: 'Guru BK', siswa: 'Siswa' };
      return { ok: false, pesan: 'Akun ini bukan akun ' + lab[peran] + '. Pilih peran yang sesuai.', peran: u.role };
    }
    setSesi(u.id);
    return { ok: true, user: u };
  }

  function daftar(nama, username, password, password2) {
    nama = String(nama || '').trim(); username = String(username || '').trim();
    if (nama.length < 3 || nama.length > 60) { return { ok: false, pesan: 'Nama lengkap harus 3 sampai 60 huruf.' }; }
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) { return { ok: false, pesan: 'Username 3 sampai 20 karakter, hanya huruf, angka, dan garis bawah.' }; }
    if (String(password || '').length < 6) { return { ok: false, pesan: 'Password minimal 6 karakter.' }; }
    if (password !== password2) { return { ok: false, pesan: 'Password dan ulangi password belum sama.' }; }
    for (var i = 0; i < D.users.length; i++) {
      if (D.users[i].username.toLowerCase() === username.toLowerCase()) { return { ok: false, pesan: 'Username sudah dipakai. Pilih username lain.' }; }
    }
    D.users.push({ id: nextId('users'), nama: nama, username: username, password: hashPw(username, password), role: 'siswa', dibuat: now() });
    simpan();
    return { ok: true, pesan: 'Akun berhasil dibuat. Silakan masuk.' };
  }

  w.TuntasDB = {
    muat: muat, simpan: simpan, reset: reset, nextId: nextId, siap: siap, tunggu: tunggu, galat: function () { return galat; },
    get d() { return D; },
    userAktif: userAktif, setSesi: setSesi, login: login, daftar: daftar, hashPw: hashPw, sha256: sha256,
    now: now, today: today, tglId: tglId, tanggalValid: tanggalValid, jamValid: jamValid, ymd: ymd, ymdHari: ymdHari, homeFor: homeFor
  };
})(window);

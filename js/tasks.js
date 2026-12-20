/* Tamadien — katalog kegiatan bawaan (32 kegiatan: ibadah, sekolah, rumah). */
(function () {
  'use strict';
  var CATS = [
    { id: 'ibadah', name: 'Ibadah', icon: '🕌', color: '#2E9E6B' },
    { id: 'sekolah', name: 'Sekolah', icon: '🎒', color: '#3B82C4' },
    { id: 'rumah', name: 'Rumah', icon: '🏠', color: '#E08A2C' }
  ];

  var SEED = [
    { title: 'Sholat Subuh tepat waktu', category: 'ibadah', points: 20 },
    { title: "Mengaji 1 halaman Al-Qur'an", category: 'ibadah', points: 20 },
    { title: 'Sedekah hari ini', category: 'ibadah', points: 20 },
    { title: 'Sholat Dzuhur', category: 'ibadah', points: 15 },
    { title: 'Sholat Ashar', category: 'ibadah', points: 15 },
    { title: 'Sholat Maghrib', category: 'ibadah', points: 15 },
    { title: 'Sholat Isya', category: 'ibadah', points: 15 },
    { title: 'Sholat Dhuha', category: 'ibadah', points: 15 },
    { title: 'Murojaah hafalan lama', category: 'ibadah', points: 15 },
    { title: 'Menghafal 1 doa harian baru', category: 'ibadah', points: 15 },
    { title: 'Dzikir pagi / petang', category: 'ibadah', points: 10 },
    { title: 'Menjawab adzan & berdoa sesudahnya', category: 'ibadah', points: 10 },
    { title: 'Berwudhu dengan tertib & benar', category: 'ibadah', points: 10 },
    { title: 'Menghafal 1 ayat Al-Qur\'an', category: 'ibadah', points: 15 },

    { title: 'Mengerjakan PR sekolah', category: 'sekolah', points: 20 },
    { title: 'Latihan soal matematika 10 nomor', category: 'sekolah', points: 20 },
    { title: 'Membaca buku cerita 20 menit', category: 'sekolah', points: 15 },
    { title: 'Belajar 30 menit', category: 'sekolah', points: 15 },
    { title: 'Menghafal 5 kosakata Inggris / Arab', category: 'sekolah', points: 15 },
    { title: 'Membaca buku 15 menit', category: 'sekolah', points: 10 },
    { title: 'Menyiapkan tas & buku untuk besok', category: 'sekolah', points: 10 },
    { title: 'Menyiapkan seragam untuk besok', category: 'sekolah', points: 10 },
    { title: 'Merapikan meja belajar', category: 'sekolah', points: 10 },

    { title: 'Menyapu halaman / ruang tamu', category: 'rumah', points: 15 },
    { title: 'Membantu mencuci piring', category: 'rumah', points: 15 },
    { title: 'Melipat pakaian sendiri', category: 'rumah', points: 15 },
    { title: 'Membantu Ayah/Ibu di dapur', category: 'rumah', points: 15 },
    { title: 'Merapikan tempat tidur', category: 'rumah', points: 10 },
    { title: 'Merapikan mainan sendiri', category: 'rumah', points: 10 },
    { title: 'Membuang sampah pada tempatnya', category: 'rumah', points: 10 },
    { title: 'Menyiram tanaman di rumah', category: 'rumah', points: 10 },
    { title: 'Memberi makan hewan peliharaan', category: 'rumah', points: 10 },
    { title: 'Menyiapkan meja makan untuk keluarga', category: 'rumah', points: 10 }
  ];

  window.TD_TASKS = {
    CATS: CATS,
    SEED: SEED,
    cat: function (id) {
      for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i];
      return CATS[0];
    }
  };
})();

/* =====================================================================
   CONFIG HALL OF FAME PANITIA
   ---------------------------------------------------------------------
   Semua data panitia diatur di file ini. Tidak perlu menyentuh script.js.

   Field tiap anggota:
     name    : nama yang tampil di bawah frame + di popup
     role    : "Ketua" / "Wakil Ketua" / "" (anggota biasa)
               Untuk Badan Pengurus Harian pakai nama jabatannya.
               Urutan frame = urutan baris anggota di bawah ini, dari atas ke bawah,
               dan benang merah mengikuti urutan itu (dari frame pertama).
     photo   : path foto, contoh "img/fauzan.jpg". Kosong = foto dummy.
     message : pesan dari panitia (tampil di popup)
     spotify : link Spotify (track / album / playlist / episode),
               contoh "https://open.spotify.com/track/xxxxxxxx"
               Kosong = popup menampilkan "Belum ada lagu".
     instagram : username atau link Instagram, contoh "fauzan" / "@fauzan" /
               "https://instagram.com/fauzan". Kosong = tidak ditampilkan.

   Lineup 3D (opsional, field "lineup" di dalam sebuah group):
     sport : "football" (formasi 4-3-3), "badminton" (2 vs 2) atau "balloon" (balon udara;
             anggota pertama = kapten, tampil di dek bawah paling tengah)
     title : judul bagian,  info : keterangan kecil
     count : jumlah anggota yang masuk bagian ini (dihitung berurutan dari atas)
     Urutan posisi sepak bola : ST, LW, RW, CM, CM, CM, LB, CB, CB, RB, GK, cadangan...
     Urutan badminton         : 1-2 = Tim A, 3-4 = Tim B, sisanya cadangan.
   ===================================================================== */

window.HOF_CONFIG = {
  site: {
    title: "Hall Of Fame",
    event: "ICOSA 14 : The First Wings",
    subtitle: "mereka yang membuatnya terjadi",
    footer: "Terima kasih untuk semua panitia ICOSA 14 : The First Wings."
  },

  groups: [
    {
      id: "bph",
      name: "Badan Pengurus Harian",
      // Klik papan ini untuk melihat balon udara. Anggota pertama (Ahmad Fauzan Nurarifin) jadi kapten penerbangan.
      lineup: [
        { sport: "balloon", title: "Balon Udara ICOSA 14", info: "Kapten penerbangan: {kapten}", count: 8 }
      ],
      members: [
        { name: "Ahmad Fauzan Nurarifin", role: "Ketua Pelaksana", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Sherin Annisa Sahlan", role: "Ketua Pelaksana", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Muhammad Khoirul Ummam", role: "Wakil Ketua Pelaksana", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Nayli Husnayain", role: "Wakil Ketua Pelaksana", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Akmal Abdus Syakur", role: "Sekretaris", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Keola Salsabila Putri Ramadhan", role: "Sekretaris", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Malik Tito Abdullah", role: "Bendahara", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Alya Nabila Nurhasna", role: "Bendahara", photo: "", message: "", spotify: "", instagram: "" }
      ]
    },

    {
      id: "lomba",
      name: "Divisi Lomba & Administrasi",
      // Klik papan divisi ini di web untuk membuka lineup 3D.
      // Anggota dibagi berurutan sesuai "count": 13 pertama = sepak bola, 12 berikutnya = badminton.
      lineup: [
        { sport: "football",  title: "Sepak Bola",       info: "formasi 4-3-3 · 11 inti + 2 cadangan", count: 13 },
        { sport: "badminton", title: "Badminton Ganda",  info: "2 vs 2 · 4 pemain + 8 cadangan",       count: 12, callout: "Gentlemen's time is done, move up to the ladies, click me!" }
      ],
      members: [
        { name: "M. Raihaan Irvansyah", role: "Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Zahran Afifi", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Muhammad Rizky", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Alfiansyah Putra", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Muhammad Al-Fatih", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Gaza Abdurrahman", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Ihsan Said", role: "", photo: "Ihsan.webp", message: "Its ok to be like this. thanks all.", spotify: "https://open.spotify.com/track/0BxE4FqsDD1Ot4YuBXwAPp", instagram: "@hsn_said2410" },
        { name: "M. Jundullah Zamzamy", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Kaysan Ahmad Arrayyan", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Faza Ariyus", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Omar Al Farizi", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Hudzaifah Zuhdi", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Erland Abdul Fattaah", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Nayla Husnayain", role: "Wakil Ketua", photo: "", message: "it feels way too high school, wanna run it back?", spotify: "https://open.spotify.com/intl-id/track/6Qyc6fS4DsZjB2mRW9DsQs?si=1e7a1a9c633c47a9", instagram: "@naylaayain" },
        { name: "Kirana Adelia Wijaya", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Azka Tsaabitah", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Ihda Himmatun Aliyah", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Nabilah Raidah", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Salma Yumna", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Nasyifa Audia Rahma", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Rabiah Rahmaningtyas", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Zahirah Hurun 'Iyn", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Aruna Muntaha Kamaludin", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Al Hawa Qurrotayuna", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Atikah Al-Ghozali", role: "", photo: "", message: "", spotify: "", instagram: "" }
      ]
    },

    {
      id: "acara",
      name: "Divisi Acara",
      members: [
        { name: "M. Arrasi Robbi", role: "Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Akif Al-Muttaqi", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Ridwan A. Dyananta", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Naufal Syahdan Ananta", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Gibran Juliano Umar", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Hamizan Aufa Raqilla", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Samirah Faisal A. A. A.", role: "Wakil Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Kamilah Raudhatul Jannah", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Khansa Izdihaar", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Nadha Khaliza", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Nailah Fitriyani", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Safa Aulia", role: "", photo: "", message: "", spotify: "", instagram: "" }
      ]
    },

    {
      id: "konsumsi",
      name: "Divisi Konsumsi & Bazar",
      members: [
        { name: "M. Fawwaz Alhafizhi", role: "Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Rifqi Juliorenee", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Haykal Ghaffari", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Ghoutsi A. Haq Rosyadi", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Fauzan Makarim", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Muhammad Nizamuddin", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Daffa Ahmad Zaghlul. A", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Aira Tazkia", role: "Wakil Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Hanum Fathinah", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Hilwa Radiva", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Shofia Activist", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Reffany Afnan Jannati", role: "", photo: "", message: "", spotify: "", instagram: "" }
      ]
    },

    {
      id: "logistik",
      name: "Divisi Logistik",
      members: [
        { name: "Rifano Aulia Syafiq", role: "Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Hafidz Ramadhan", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Gholib Harridhi", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Wildan Tsabitul Khoir", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Faiz Ibadurrahman", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Fatih Salim", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Raisya Khairul Hakim", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Revaldo Hendrian Saputra", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Izyan Kriswanto", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Fakhri Haikal", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Aurelia Khanza N.", role: "Wakil Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Husna Zahirah", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Najwa Tsaqiif Nur H.", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Sheilavanny Hanifah N.", role: "", photo: "", message: "", spotify: "", instagram: "" }
      ]
    },

    {
      id: "k4",
      name: "Divisi K4",
      members: [
        { name: "Angkasa Izzat Suryanto", role: "Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Muhammad Naufal", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Rafif Musyaffa Irsyad", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Fathan Alyusran", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Haidar Arrasyid", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. As'ad Al Khalil", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Imam Hidayat", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Khadijah Khairan", role: "Wakil Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Anisa Zahira", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Atania Mumtaz", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Khalish Ameena", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Nova Assolaika", role: "", photo: "", message: "", spotify: "", instagram: "" }
      ]
    },

    {
      id: "media",
      name: "Divisi Media",
      members: [
        { name: "Syabil Altair Wibowo", role: "Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Sandika A. Siregar", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Raffif Octa Ardhya", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Akhtar Narayana Erawan", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Zhonna Widi Satria", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Muhammad Aditya", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Azalya Zydnie Fathin", role: "Wakil Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Rafifah Kamilah", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Naura Hasna Ufaira", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Farras Farzana Azzakira", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Zaura Gladysca Wororosidi", role: "", photo: "", message: "", spotify: "", instagram: "" }
      ]
    },

    {
      id: "dekorasi",
      name: "Divisi Dekorasi",
      members: [
        { name: "Muhammad Abimanyu", role: "Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Yusuf Taruna Ramadhani", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Hammam Mufti Dzakiy", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Abdul Malik Furqon", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Abdul Latif Haydar", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Alif Nur Hisyam", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Rayyan Izzudin Almahy", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Athiyya Hanim Alfatiha", role: "Wakil Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Ayesha Zahratusyita W", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Zakiyah Fakhrunnisa Ghozali", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Muthia Dwi Anisa Anaid", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Arfiza Ghaissani Setiawan", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Khalifatul Aira", role: "", photo: "", message: "", spotify: "", instagram: "" }
      ]
    },

    {
      id: "sponsor",
      name: "Divisi Sponsor & Humas",
      members: [
        { name: "Al-Hajrah Ulin Nuh", role: "Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Achmeed Devan R.A.A", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Fadhlan Khoiri", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Fauzan Abdussyakur", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "M. Abduh Falah Mulyatno", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Tranggana Minawa R. M.", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Ali nafi Al farabi", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Abdurrahman Syafiq", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Shafyra Andinitha", role: "Wakil Ketua", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Ghina Aufa", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Tengku Khairunnisa", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Salsabila Yaser", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Ayatul Husna", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Rasya Alicea", role: "", photo: "", message: "", spotify: "", instagram: "" },
        { name: "Nada Savaira", role: "", photo: "", message: "", spotify: "", instagram: "" }
      ]
    }
  ]
};

/* =========================================================
   Petualangan Angka, duel matematika SD
   Tanpa audio, tanpa emoji. Alur: pilih kelas, pilih petarung,
   duel, hasil. Jawaban benar menyerang lawan, jawaban salah
   membuat petarung sendiri kena serangan.
   ========================================================= */
(() => {
  "use strict";

  // Jumlah soal naik tiap kali menang supaya duel makin panjang,
  // nyawa bos ikut membesar, dan serangan petarung tetap kecil
  // sehingga butuh runtutan jawaban benar untuk merobohkan bos.
  const TOTAL_BASE = 18;
  const TOTAL_STEP = 4;
  const TOTAL_MAX = 34;
  const DOT_LIMIT = 60;
  const HERO_HP = 120;
  const DMG_BASE = 12;
  const DMG_COMBO = 2;
  const DMG_SKIP = 10;
  const BOSS_HP_STEP = 0.4;
  const BOSS_DMG_STEP = 1;
  const HERO_DMG_STEP = 2;
  const STREAK_MAX = 4;

  // Runtutan benar yang menyalakan efek tepi arena. Angkanya sama
  // dengan batas tambahan kekuatan serangan supaya anak langsung
  // melihat kapan serangannya sedang penuh.
  const ULTIMATE_RUN = 3;

  const MODE_MATH = ["tambah", "kurang", "kali", "bagi", "kpk", "fpb", "pecahan", "campur"];
  const MODE_ENG = ["kosakata", "terjemah", "ejaan", "kalimat", "campur"];

  // Jenis soal yang hanya ditawarkan di kelas tertentu. KPK dan FPB
  // mulai kelas 4, pecahan hanya kelas 6.
  const MODE_GRADE = {
    kpk: [4, 5, 6],
    fpb: [4, 5, 6],
    pecahan: [6],
  };

  // Batas angka per kelas: add/sub untuk penjumlahan-pengurangan,
  // mul/div untuk tabel perkalian dan pembagian. neg menyalakan
  // bilangan negatif pada tambah dan kurang (kelas 5 ke atas),
  // negMul menyalakannya pada perkalian.
  const LEVEL = {
    1: { add: 10, sub: 10, mul: 5, div: 4, twoDigit: false, advanced: false, neg: false, negMul: false, faktor: false, pecahan: false },
    2: { add: 20, sub: 20, mul: 6, div: 6, twoDigit: false, advanced: false, neg: false, negMul: false, faktor: false, pecahan: false },
    3: { add: 50, sub: 50, mul: 10, div: 10, twoDigit: false, advanced: false, neg: false, negMul: false, faktor: false, pecahan: false },
    4: { add: 100, sub: 100, mul: 10, div: 10, twoDigit: true, advanced: false, neg: false, negMul: false, faktor: true, pecahan: false },
    5: { add: 500, sub: 500, mul: 12, div: 12, twoDigit: true, advanced: false, neg: true, negMul: true, faktor: true, pecahan: false },
    6: { add: 1000, sub: 1000, mul: 20, div: 15, twoDigit: true, advanced: true, neg: true, negMul: true, faktor: true, pecahan: true },
  };

  /* ================= PETARUNG ================= */

  // Sprite dari paket gratis CraftPix: Free 2D Knight Sprite Sheets
  // untuk petarung, Free 2D Orcs Sprite Sheets untuk lawan. Lisensi
  // royalty free, boleh dipakai di proyek apa pun tanpa atribusi.
  // Tiap berkas berisi empat baris animasi: idle, attack, hurt, die.
  const SHEETS = {
    "hero-pedang": {
      w: 250, h: 180, max: 8,
      rows: { idle: { row: 0, frames: 7 }, attack: { row: 1, frames: 8 }, hurt: { row: 2, frames: 7 }, die: { row: 3, frames: 7 } },
    },
    "hero-kapak": {
      w: 222, h: 180, max: 7,
      rows: { idle: { row: 0, frames: 7 }, attack: { row: 1, frames: 7 }, hurt: { row: 2, frames: 7 }, die: { row: 3, frames: 7 } },
    },
    "hero-tombak": {
      w: 215, h: 180, max: 7,
      rows: { idle: { row: 0, frames: 7 }, attack: { row: 1, frames: 7 }, hurt: { row: 2, frames: 7 }, die: { row: 3, frames: 7 } },
    },
    "lawan-gada": {
      w: 221, h: 180, max: 7,
      rows: { idle: { row: 0, frames: 7 }, attack: { row: 1, frames: 7 }, hurt: { row: 2, frames: 7 }, die: { row: 3, frames: 7 } },
    },
    "lawan-pedang": {
      w: 212, h: 180, max: 7,
      rows: { idle: { row: 0, frames: 7 }, attack: { row: 1, frames: 7 }, hurt: { row: 2, frames: 7 }, die: { row: 3, frames: 7 } },
    },
    "lawan-kapak": {
      w: 213, h: 180, max: 7,
      rows: { idle: { row: 0, frames: 7 }, attack: { row: 1, frames: 7 }, hurt: { row: 2, frames: 7 }, die: { row: 3, frames: 7 } },
    },
    // Paket Free Pixel Art Tiny Hero: bingkai 32 piksel yang dinaikkan
    // empat kali, jadi selnya 128 dan tetap tajam. Cuma 5 KB per berkas.
    "hero-gembul": {
      w: 128, h: 128, max: 8,
      rows: { idle: { row: 0, frames: 4 }, attack: { row: 1, frames: 6 }, hurt: { row: 2, frames: 4 }, die: { row: 3, frames: 8 } },
    },
    "hero-bulu": {
      w: 128, h: 128, max: 8,
      rows: { idle: { row: 0, frames: 4 }, attack: { row: 1, frames: 6 }, hurt: { row: 2, frames: 4 }, die: { row: 3, frames: 8 } },
    },
    "hero-bocah": {
      w: 128, h: 128, max: 8,
      rows: { idle: { row: 0, frames: 4 }, attack: { row: 1, frames: 6 }, hurt: { row: 2, frames: 4 }, die: { row: 3, frames: 8 } },
    },
    // Paket Free Predator Plant Mobs: bingkai 64 piksel dinaikkan empat
    // kali. Sheet sudah dipotong sampai garis alas tanaman, jadi
    // tingginya tidak persegi seperti paket aslinya.
    "lawan-kuncup": {
      w: 256, h: 152, max: 10,
      rows: { idle: { row: 0, frames: 4 }, attack: { row: 1, frames: 7 }, hurt: { row: 2, frames: 5 }, die: { row: 3, frames: 10 } },
    },
    "lawan-bunga": {
      w: 256, h: 148, max: 10,
      rows: { idle: { row: 0, frames: 4 }, attack: { row: 1, frames: 7 }, hurt: { row: 2, frames: 5 }, die: { row: 3, frames: 10 } },
    },
    "lawan-akar": {
      w: 256, h: 156, max: 10,
      rows: { idle: { row: 0, frames: 4 }, attack: { row: 1, frames: 7 }, hurt: { row: 2, frames: 5 }, die: { row: 3, frames: 10 } },
    },
  };

  const SPRITE_DIR = "assets/sprites/";
  const ANIM_MS = { idle: 120, attack: 80, hurt: 85, die: 120 };

  // Dua kelompok petarung: ksatria berzirah dan makhluk kecil.
  const FIGHTER_GROUPS = [
    ["ksatria", "Ksatria"],
    ["kecil", "Makhluk kecil"],
  ];

  const FIGHTERS = {
    pedang: { name: "Satria Pedang", meta: "pedang dan perisai", sheet: "hero-pedang", group: "ksatria" },
    kapak: { name: "Satria Kapak", meta: "kapak besar", sheet: "hero-kapak", group: "ksatria" },
    tombak: { name: "Satria Tombak", meta: "tombak dan perisai", sheet: "hero-tombak", group: "ksatria" },
    gembul: { name: "Si Gembul", meta: "tubuh bulat, lompatan tinggi", sheet: "hero-gembul", group: "kecil" },
    bulu: { name: "Si Bulu", meta: "sayap kecil, serangan cepat", sheet: "hero-bulu", group: "kecil" },
    bocah: { name: "Si Bocah", meta: "gerak lincah, pukulan pendek", sheet: "hero-bocah", group: "kecil" },
  };

  const ENEMIES = [
    {
      id: "gada",
      name: "Orc Gada",
      meta: "pukulannya berat, nyawanya banyak",
      hp: 150,
      damage: 14,
      sheet: "lawan-gada",
    },
    {
      id: "kapak",
      name: "Orc Kapak",
      meta: "cepat, tapi nyawanya sedikit",
      hp: 110,
      damage: 16,
      sheet: "lawan-kapak",
    },
    {
      id: "pedang",
      name: "Orc Pedang",
      meta: "imbang antara serangan dan nyawa",
      hp: 130,
      damage: 15,
      sheet: "lawan-pedang",
    },
    {
      id: "kuncup",
      name: "Kuncup Gigit",
      meta: "gigitannya cepat, nyawanya tipis",
      hp: 125,
      damage: 17,
      sheet: "lawan-kuncup",
    },
    {
      id: "bunga",
      name: "Bunga Cakar",
      meta: "nyawanya tebal, serangannya menyebar",
      hp: 155,
      damage: 14,
      sheet: "lawan-bunga",
    },
    {
      id: "akar",
      name: "Akar Lilit",
      meta: "melilit dari bawah, serangan rata",
      hp: 140,
      damage: 16,
      sheet: "lawan-akar",
    },
  ];

  const state = {
    subject: "mtk",
    grade: 3,
    mode: "campur",
    modes: { mtk: "campur", eng: "kosakata" },
    hero: "pedang",
    heroSprite: null,
    enemySprite: null,
    enemy: ENEMIES[0],
    lastEnemy: "",
    index: 0,
    correct: 0,
    wrong: 0,
    skipped: 0,
    heroHp: HERO_HP,
    enemyHp: ENEMIES[0].hp,
    enemyMax: ENEMIES[0].hp,
    enemyDamage: ENEMIES[0].damage,
    total: TOTAL_BASE,
    streak: 0,
    bossLevel: 1,
    run: 0,
    log: [],
    locked: false,
    over: false,
    current: null,
    questions: [],
    aidOpen: false,
    step: 0,
    aidDots: [],
    aidRows: 0,
    lastFocus: null,
  };

  const $ = (id) => document.getElementById(id);

  const el = {
    screens: { home: $("screen-home"), select: $("screen-select"), battle: $("screen-battle"), result: $("screen-result") },
    gradeInputs: [...document.querySelectorAll('input[name="grade"]')],
    subjectInputs: [...document.querySelectorAll('input[name="subject"]')],
    modeInputs: [...document.querySelectorAll('input[name="mode-mtk"], input[name="mode-eng"]')],
    groupMtk: $("group-mtk"),
    groupEng: $("group-eng"),
    toSelect: $("to-select"),
    fighterCards: $("fighter-cards"),
    previewHero: $("preview-hero"),
    previewHeroName: $("preview-hero-name"),
    previewHeroMeta: $("preview-hero-meta"),
    previewEnemy: $("preview-enemy"),
    previewEnemyName: $("preview-enemy-name"),
    previewEnemyMeta: $("preview-enemy-meta"),
    previewEnemyStat: $("preview-enemy-stat"),
    duelBtn: $("duel-btn"),
    selectBack: $("select-back"),
    heroName: $("hero-name"),
    enemyName: $("enemy-name"),
    enemyLevel: $("enemy-level"),
    heroHp: $("hero-hp"),
    heroHpFill: $("hero-hp-fill"),
    heroHpNum: $("hero-hp-num"),
    enemyHp: $("enemy-hp"),
    enemyHpFill: $("enemy-hp-fill"),
    enemyHpNum: $("enemy-hp-num"),
    arena: $("arena"),
    aura: $("aura"),
    streakBadge: $("streak-badge"),
    hero: $("hero"),
    heroBody: $("hero-body"),
    enemy: $("enemy"),
    enemyBody: $("enemy-body"),
    roundCount: $("round-count"),
    equation: $("equation"),
    answers: $("answers"),
    verdict: $("verdict"),
    aid: $("aid"),
    aidHint: $("aid-hint"),
    aidModel: $("aid-model"),
    aidSteps: $("aid-steps"),
    aidTally: $("aid-tally"),
    aidControls: $("aid-controls"),
    aidBtn: $("aid-btn"),
    skipBtn: $("skip-btn"),
    quitBtn: $("quit-btn"),
    resStamp: $("result-stamp"),
    resCorrect: $("res-correct"),
    resWrong: $("res-wrong"),
    resSkip: $("res-skip"),
    resultCopy: $("result-copy"),
    reviewList: $("review-list"),
    againBtn: $("again-btn"),
    homeBtn: $("home-btn"),
    overlay: $("quit-overlay"),
    quitCancel: $("quit-cancel"),
    quitConfirm: $("quit-confirm"),
    burst: $("burst"),
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Tanda minus tampil memakai karakter − (U+2212) supaya sama dengan
  // operator di soal, bukan tanda hubung biasa.
  const fmt = (value) => (typeof value === "number" ? String(value).replace("-", "−") : value);

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function node(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* ================= SOAL BAHASA INGGRIS ================= */

  // Bank kata per kelas. Pasangan pertama bahasa Indonesia, kedua bahasa
  // Inggris. Pengecoh diambil dari bank yang sama supaya soalnya tidak
  // bisa dijawab hanya dengan melihat bentuk kata.
  const ENGLISH = {
    1: {
      kata: [
        ["kucing", "cat"], ["anjing", "dog"], ["ikan", "fish"], ["burung", "bird"],
        ["bola", "ball"], ["susu", "milk"], ["ibu", "mother"], ["ayah", "father"],
        ["mata", "eye"], ["buku", "book"], ["merah", "red"], ["biru", "blue"],
        ["hijau", "green"], ["satu", "one"], ["dua", "two"], ["tiga", "three"],
      ],
      kalimat: [
        { q: "I ___ a student.", a: "am", w: ["is", "are", "be"], s: "Kata ganti I selalu berpasangan dengan am." },
        { q: "This ___ a cat.", a: "is", w: ["am", "are", "be"], s: "Satu benda tunggal memakai is." },
        { q: "They ___ my friends.", a: "are", w: ["is", "am", "be"], s: "Jumlah lebih dari satu memakai are." },
        { q: "Kata warna untuk daun adalah", a: "green", w: ["blue", "red", "black"], s: "Daun berwarna hijau, dalam bahasa Inggris green." },
        { q: "Sapaan yang dipakai pagi hari adalah good", a: "morning", w: ["night", "bye", "dog"], s: "Pagi hari dalam bahasa Inggris adalah morning." },
        { q: "Angka setelah two adalah", a: "three", w: ["one", "ten", "five"], s: "Urutan angka: one, two, three." },
      ],
    },
    2: {
      kata: [
        ["apel", "apple"], ["pisang", "banana"], ["jeruk", "orange"], ["anggur", "grape"],
        ["meja", "table"], ["kursi", "chair"], ["pensil", "pencil"], ["tas", "bag"],
        ["tangan", "hand"], ["kaki", "foot"], ["hujan", "rain"], ["panas", "hot"],
        ["dingin", "cold"], ["guru", "teacher"], ["topi", "hat"], ["sepatu", "shoes"],
      ],
      kalimat: [
        { q: "She ___ a new bag.", a: "has", w: ["have", "is", "are"], s: "Untuk she dan he, kata have berubah menjadi has." },
        { q: "I ___ two pencils.", a: "have", w: ["has", "is", "are"], s: "Kata ganti I memakai have." },
        { q: "My shoes ___ new.", a: "are", w: ["is", "am", "be"], s: "Sepatu jumlahnya dua, jadi memakai are." },
        { q: "Rasa gula dalam bahasa Inggris adalah", a: "sweet", w: ["sour", "bitter", "salty"], s: "Gula rasanya manis, dalam bahasa Inggris sweet." },
        { q: "Kata Inggris untuk cuaca berawan adalah", a: "cloudy", w: ["sunny", "rainy", "windy"], s: "Awan dalam bahasa Inggris cloud, cuaca berawan cloudy." },
        { q: "The teacher is ___ the classroom.", a: "in", w: ["on", "under", "at"], s: "Berada di dalam ruangan memakai in." },
      ],
    },
    3: {
      kata: [
        ["makan", "eat"], ["minum", "drink"], ["tidur", "sleep"], ["berlari", "run"],
        ["menulis", "write"], ["membaca", "read"], ["dapur", "kitchen"], ["kamar", "bedroom"],
        ["sekolah", "school"], ["kebun", "garden"], ["cepat", "fast"], ["lambat", "slow"],
        ["senang", "happy"], ["sedih", "sad"], ["pintar", "clever"], ["ramai", "crowded"],
      ],
      kalimat: [
        { q: "My mother ___ in the kitchen.", a: "cooks", w: ["cook", "cooking", "cooked"], s: "Untuk orang ketiga tunggal, kata kerja ditambah s." },
        { q: "We ___ to school every day.", a: "go", w: ["goes", "going", "went"], s: "We memakai kata kerja bentuk dasar, tanpa tambahan s." },
        { q: "The rabbit ___ very fast.", a: "runs", w: ["run", "running", "ran"], s: "Rabbit itu satu, jadi kata kerjanya ditambah s." },
        { q: "I ___ a book every night.", a: "read", w: ["reads", "reading", "readed"], s: "I memakai bentuk dasar read." },
        { q: "Kata Inggris untuk pekerjaan guru adalah", a: "teacher", w: ["farmer", "doctor", "driver"], s: "Teach berarti mengajar, pelakunya teacher." },
        { q: "She is very ___ because she gets a gift.", a: "happy", w: ["sad", "angry", "tired"], s: "Mendapat hadiah membuat perasaan senang, dalam bahasa Inggris happy." },
      ],
    },
    4: {
      kata: [
        ["dokter", "doctor"], ["petani", "farmer"], ["nelayan", "fisherman"], ["polisi", "police"],
        ["pasar", "market"], ["rumah sakit", "hospital"], ["perpustakaan", "library"], ["gunung", "mountain"],
        ["sungai", "river"], ["tinggi", "tall"], ["pendek", "short"], ["mahal", "expensive"],
        ["murah", "cheap"], ["ramah", "friendly"], ["pagi", "morning"], ["malam", "night"],
      ],
      kalimat: [
        { q: "The book is ___ the table.", a: "on", w: ["in", "under", "between"], s: "Benda yang menempel di permukaan datar memakai on." },
        { q: "She is ___ than her brother.", a: "taller", w: ["tall", "tallest", "more tall"], s: "Membandingkan dua orang memakai bentuk taller, bukan more tall." },
        { q: "We go to school ___ Monday.", a: "on", w: ["in", "at", "by"], s: "Nama hari memakai on." },
        { q: "The students ___ in the library.", a: "study", w: ["studies", "studying", "studied"], s: "The students jumlahnya banyak, jadi kata kerjanya tanpa s." },
        { q: "I go to school ___ bicycle.", a: "by", w: ["on", "in", "with"], s: "Naik kendaraan memakai by, seperti by bicycle." },
        { q: "The opposite of expensive is", a: "cheap", w: ["rich", "big", "heavy"], s: "Lawan kata mahal adalah murah, dalam bahasa Inggris cheap." },
      ],
    },
    5: {
      kata: [
        ["memasak", "cooking"], ["berenang", "swimming"], ["menggambar", "drawing"], ["bernyanyi", "singing"],
        ["pesawat", "airplane"], ["kereta", "train"], ["kapal", "ship"], ["waktu", "time"],
        ["minggu", "week"], ["bulan", "month"], ["selalu", "always"], ["jarang", "seldom"],
        ["kadang", "sometimes"], ["hobi", "hobby"], ["piala", "trophy"], ["juara", "champion"],
      ],
      kalimat: [
        { q: "He ___ football every Sunday.", a: "plays", w: ["play", "playing", "played"], s: "He adalah orang ketiga tunggal, kata kerjanya ditambah s." },
        { q: "They ___ watching television now.", a: "are", w: ["is", "am", "be"], s: "They memakai are untuk kegiatan yang sedang berlangsung." },
        { q: "My hobby ___ reading.", a: "is", w: ["are", "am", "be"], s: "Hobi hanya satu, jadi memakai is." },
        { q: "She ___ to the market yesterday.", a: "went", w: ["go", "goes", "going"], s: "Yesterday menandakan kejadian lampau, bentuk lampau dari go adalah went." },
        { q: "This bag is ___ than that bag.", a: "cheaper", w: ["cheap", "cheapest", "more cheap"], s: "Membandingkan dua benda memakai cheaper." },
        { q: "We usually ___ our homework after dinner.", a: "do", w: ["does", "doing", "did"], s: "We memakai bentuk dasar do." },
      ],
    },
    6: {
      kata: [
        ["penemuan", "invention"], ["kemerdekaan", "independence"], ["pahlawan", "hero"], ["candi", "temple"],
        ["budaya", "culture"], ["lingkungan", "environment"], ["sampah", "waste"], ["masyarakat", "society"],
        ["laut", "sea"], ["hutan", "forest"], ["kesempatan", "opportunity"], ["menjelaskan", "explain"],
        ["menghemat", "save"], ["menjaga", "protect"], ["sederhana", "simple"], ["beragam", "diverse"],
      ],
      kalimat: [
        { q: "The students ___ the experiment yesterday.", a: "did", w: ["do", "does", "doing"], s: "Yesterday menandakan lampau, bentuk lampau dari do adalah did." },
        { q: "She ___ been studying since morning.", a: "has", w: ["have", "is", "was"], s: "She memakai has untuk kegiatan yang dimulai di masa lalu dan masih berlanjut." },
        { q: "If it rains, we ___ at home.", a: "will stay", w: ["stayed", "staying", "stays"], s: "Kalimat pengandaian tipe pertama memakai will untuk akibatnya." },
        { q: "The temple ___ built in the ninth century.", a: "was", w: ["is", "were", "been"], s: "Candi dibangun di masa lampau, jadi memakai was." },
        { q: "We should ___ plastic waste to keep the river clean.", a: "reduce", w: ["reduces", "reducing", "reduced"], s: "Setelah should, kata kerja tetap bentuk dasar." },
        { q: "He asked me where I ___ from.", a: "came", w: ["come", "coming", "comes"], s: "Kalimat tidak langsung mengikuti kejadian lampau, jadi memakai came." },
      ],
    },
  };

  const ENGLISH_MODE_LABEL = {
    kosakata: "Kosakata",
    terjemah: "Arti kata",
    ejaan: "Ejaan",
    kalimat: "Kalimat",
    campur: "Campur",
  };

  function makeWordOptions(answer, pool) {
    const set = new Set([answer]);
    shuffle(pool).forEach((word) => {
      if (set.size >= 4) return;
      if (word !== answer) set.add(word);
    });
    return shuffle([...set]);
  }

  // Petunjuk kata: jumlah huruf dan huruf pertama. Cukup untuk
  // membimbing, belum membocorkan jawaban utuh.
  function wordSteps(answer) {
    const letters = answer.replace(/\s/g, "");
    return [
      `Kata yang dicari terdiri dari ${letters.length} huruf.`,
      `Huruf pertamanya "${answer[0]}".`,
      "Baca setiap pilihan dengan suara pelan, lalu pilih yang paling kamu kenal.",
    ];
  }

  // Ejaan salah dibuat dengan menukar dua huruf atau membuang satu huruf,
  // jadi bentuknya mirip dan tidak bisa ditebak dari panjangnya saja.
  function misspell(word) {
    const wrong = new Set();
    const pairs = shuffle(Array.from({ length: Math.max(word.length - 1, 0) }, (_, i) => i));
    for (const i of pairs) {
      if (word[i] === word[i + 1] || word[i] === " ") continue;
      const letters = [...word];
      [letters[i], letters[i + 1]] = [letters[i + 1], letters[i]];
      const cand = letters.join("");
      if (cand !== word) wrong.add(cand);
    }
    const spots = shuffle(Array.from({ length: word.length }, (_, i) => i));
    for (const i of spots) {
      if (word[i] === " " || word.length < 3) continue;
      const cand = word.slice(0, i) + word.slice(i + 1);
      if (cand !== word) wrong.add(cand);
    }
    return shuffle([...wrong]).slice(0, 3);
  }

  function makeEnglish(grade, mode) {
    const bank = ENGLISH[grade];
    const bentuk = mode === "campur" ? pick(["kosakata", "terjemah", "ejaan", "kalimat"]) : mode;

    if (bentuk === "kalimat") {
      const item = pick(bank.kalimat);
      return {
        kind: "english",
        expr: item.q,
        answer: item.a,
        options: shuffle([item.a, ...item.w]),
        steps: [item.s, "Coba setiap pilihan pada bagian kosong, lalu baca kalimatnya utuh."],
      };
    }

    const pair = pick(bank.kata);
    const [kata, english] = pair;

    if (bentuk === "terjemah") {
      return {
        kind: "english",
        expr: `Arti kata "${english}" dalam bahasa Indonesia adalah`,
        answer: kata,
        options: makeWordOptions(kata, bank.kata.map((item) => item[0])),
        steps: wordSteps(kata),
      };
    }

    if (bentuk === "ejaan") {
      // Pengecoh ejaan diambil dari kata yang sama (huruf ditukar atau
      // dibuang) supaya pilihannya mirip semua. Kata lain hanya dipakai
      // kalau variasi yang terbentuk belum cukup tiga.
      const options = [english, ...misspell(english)];
      if (options.length < 4) {
        shuffle(bank.kata.map((item) => item[1])).forEach((word) => {
          if (options.length < 4 && !options.includes(word)) options.push(word);
        });
      }
      return {
        kind: "english",
        expr: `Ejaan yang benar untuk "${kata}" adalah`,
        answer: english,
        options: shuffle(options),
        steps: wordSteps(english),
      };
    }

    return {
      kind: "english",
      expr: `Bahasa Inggris dari "${kata}" adalah`,
      answer: english,
      options: makeWordOptions(english, bank.kata.map((item) => item[1])),
      steps: wordSteps(english),
    };
  }

  /* ================= SOAL ================= */

  function makeAdd(d) {
    // Sejak kelas 4, sesekali muncul penjumlahan dengan bilangan
    // negatif supaya anak mengenal arah hitung melewati nol.
    if (d.neg && Math.random() < 0.34) {
      const batas = Math.min(d.add, 20);
      const a = -rnd(2, batas);
      const b = rnd(2, batas);
      const hasil = a + b;
      return {
        kind: "tambah",
        a,
        b,
        neg: true,
        expr: `${fmt(a)} + ${b}`,
        answer: hasil,
        steps: [
          `Mulai dari ${fmt(a)}, lalu hitung maju ${b} langkah melewati nol.`,
          `Angka negatif ditambah angka positif berarti bergerak ke kanan pada garis bilangan.`,
          `Hasilnya ${hasil}.`,
        ],
      };
    }

    const a = rnd(1, d.add - 1);
    const b = rnd(1, d.add - a);
    return {
      kind: "tambah",
      a,
      b,
      expr: `${a} + ${b}`,
      answer: a + b,
      steps: [
        `Mulai dari ${a}, lalu hitung maju ${b} langkah.`,
        `${a} + ${b} = ${a + b}.`,
        `Periksa dengan urutan terbalik: ${b} + ${a} hasilnya sama.`,
      ],
    };
  }

  function makeSub(d) {
    if (d.neg && Math.random() < 0.38) {
      const batas = Math.min(d.sub, 25);
      const bentuk = pick(["hasil-negatif", "kurang-negatif"]);
      if (bentuk === "kurang-negatif") {
        const a = rnd(1, batas);
        const b = -rnd(2, batas);
        return {
          kind: "kurang",
          a,
          b,
          neg: true,
          expr: `${a} − (${fmt(b)})`,
          answer: a - b,
          steps: [
            "Mengurangi bilangan negatif sama dengan menambah.",
            `${a} − (${fmt(b)}) = ${a} + ${Math.abs(b)}.`,
            `Hasilnya ${a - b}.`,
          ],
        };
      }
      const a = rnd(1, batas);
      const b = a + rnd(1, batas);
      return {
        kind: "kurang",
        a,
        b,
        neg: true,
        expr: `${a} − ${b}`,
        answer: a - b,
        steps: [
          `Mulai dari ${a}, lalu hitung mundur ${b} langkah.`,
          `Hitungannya melewati nol, jadi hasilnya bilangan negatif.`,
          `Jarak dari ${b} ke ${a} adalah ${b - a}, jadi hasilnya −${b - a}.`,
        ],
      };
    }

    const a = rnd(2, d.sub);
    const b = rnd(1, a - 1);
    return {
      kind: "kurang",
      a,
      b,
      expr: `${a} − ${b}`,
      answer: a - b,
      steps: [
        `Mulai dari ${a}, lalu hitung mundur ${b} langkah.`,
        `${a} − ${b} = ${a - b}.`,
        `Periksa: ${a - b} + ${b} = ${a}.`,
      ],
    };
  }

  function makeMul(d) {
    if (d.negMul && Math.random() < 0.32) {
      const batas = Math.min(d.mul, 10);
      const negatif = rnd(2, batas);
      const positif = rnd(2, batas);
      return {
        kind: "kali",
        a: -negatif,
        b: positif,
        neg: true,
        expr: `(−${negatif}) × ${positif}`,
        answer: -negatif * positif,
        steps: [
          `${negatif} × ${positif} = ${negatif * positif}.`,
          "Bilangan negatif dikali bilangan positif hasilnya negatif.",
          `Jadi hasilnya −${negatif * positif}.`,
        ],
      };
    }

    const a = d.twoDigit ? rnd(11, 25) : rnd(2, d.mul);
    const b = rnd(2, d.mul);
    const steps = [
      `${a} × ${b} berarti ${b} kelompok berisi ${a}.`,
      `${a} × ${b} = ${a * b}.`,
      `Periksa dengan pembagian: ${a * b} ÷ ${b} = ${a}.`,
    ];
    return { kind: "kali", a, b, expr: `${a} × ${b}`, answer: a * b, steps };
  }

  function makeDiv(d) {
    const b = rnd(2, d.div);
    const hasil = rnd(2, d.div);
    return {
      kind: "bagi",
      a: b * hasil,
      b,
      expr: `${b * hasil} ÷ ${b}`,
      answer: hasil,
      steps: [
        `Pembagian adalah kebalikan perkalian: ${b} × ? = ${b * hasil}.`,
        `Coba kelipatan ${b}: ${b} × ${hasil} = ${b * hasil}.`,
        `Jadi ${b * hasil} ÷ ${b} = ${hasil}.`,
      ],
    };
  }

  function makeSquare(d) {
    const a = rnd(2, d.mul > 12 ? 15 : 10);
    const steps =
      a > 10
        ? [
            `Kuadrat berarti angka dikali dirinya sendiri: ${a} × ${a}.`,
            `Pecah: ${a} × 10 = ${a * 10}, lalu ${a} × ${a - 10} = ${a * (a - 10)}.`,
            `${a * 10} + ${a * (a - 10)} = ${a * a}.`,
          ]
        : [
            `Kuadrat berarti angka dikali dirinya sendiri: ${a} × ${a}.`,
            `${a} × ${a - 1} = ${a * (a - 1)}, lalu tambah ${a} lagi.`,
            `${a * (a - 1)} + ${a} = ${a * a}.`,
          ];
    return { kind: "kuadrat", a, b: null, expr: `${a}²`, answer: a * a, steps };
  }

  function makePercent() {
    const persen = pick([10, 20, 25, 50]);
    const basis = pick([20, 40, 60, 80, 100, 120, 200, 400, 800]);
    const answer = (basis * persen) / 100;
    if (!Number.isInteger(answer)) return makePercent();
    const tips = {
      10: "10% sama dengan membagi 10.",
      20: "20% sama dengan seperlima, atau 10% dikali 2.",
      25: "25% sama dengan membagi 4.",
      50: "50% sama dengan membagi 2.",
    };
    return {
      kind: "persen",
      a: basis,
      b: persen,
      expr: `${persen}% dari ${basis}`,
      answer,
      steps: [
        `Persen artinya per seratus: ${persen}% = ${persen}/100.`,
        tips[persen],
        `${basis} × ${persen}/100 = ${answer}.`,
      ],
    };
  }

  function makeMixed() {
    const bentuk = pick(["tambah-kali", "kali-kurang", "kali-tambah", "kurung-kali"]);
    const a = rnd(2, 9);
    const b = rnd(2, 9);
    const c = rnd(2, 9);

    if (bentuk === "tambah-kali") {
      return {
        kind: "campuran",
        a,
        b,
        expr: `${a} + ${b} × ${c}`,
        answer: a + b * c,
        steps: [
          "Perkalian dikerjakan lebih dulu daripada penjumlahan.",
          `${b} × ${c} = ${b * c}.`,
          `${a} + ${b * c} = ${a + b * c}.`,
        ],
      };
    }
    if (bentuk === "kali-kurang") {
      return {
        kind: "campuran",
        a,
        b,
        expr: `${a} × ${b} − ${c}`,
        answer: a * b - c,
        steps: [
          "Perkalian dikerjakan lebih dulu daripada pengurangan.",
          `${a} × ${b} = ${a * b}.`,
          `${a * b} − ${c} = ${a * b - c}.`,
        ],
      };
    }
    if (bentuk === "kali-tambah") {
      return {
        kind: "campuran",
        a,
        b,
        expr: `${a} × ${b} + ${c}`,
        answer: a * b + c,
        steps: [
          "Perkalian dikerjakan lebih dulu daripada penjumlahan.",
          `${a} × ${b} = ${a * b}.`,
          `${a * b} + ${c} = ${a * b + c}.`,
        ],
      };
    }
    return {
      kind: "campuran",
      a,
      b,
      expr: `(${a} + ${b}) × ${c}`,
      answer: (a + b) * c,
      steps: [
        "Kerjakan yang di dalam tanda kurung lebih dulu.",
        `${a} + ${b} = ${a + b}.`,
        `${a + b} × ${c} = ${(a + b) * c}.`,
      ],
    };
  }

  /* ---------- KPK, FPB, dan pecahan (kelas 4 sampai 6) ---------- */

  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const kelipatan = (n, batas) => {
    const list = [];
    for (let m = n; m <= batas; m += n) list.push(m);
    return list;
  };
  const faktor = (n) => {
    const list = [];
    for (let d = 1; d <= n; d++) if (n % d === 0) list.push(d);
    return list;
  };

  // Daftar pasangan angka untuk KPK dan FPB, dibuat sekali lalu diundi
  // tanpa mengulang beberapa pasangan terakhir supaya soal tidak terasa
  // sama terus dalam satu duel.
  const daftarPasangan = { kpk: [], fpb: [] };
  const pasanganBaru = { kpk: [], fpb: [] };

  function isiPasangan(jenis) {
    if (daftarPasangan[jenis].length) return;
    const batas = jenis === "kpk" ? 15 : 48;
    for (let a = 2; a <= batas; a++) {
      for (let b = 2; b <= batas; b++) {
        if (a === b) continue;
        const g = gcd(a, b);
        if (jenis === "kpk") {
          const k = lcm(a, b);
          if (k <= 60 && k > Math.max(a, b)) daftarPasangan[jenis].push([a, b]);
        } else if (g > 1 && Math.min(a, b) >= 6) {
          daftarPasangan[jenis].push([Math.min(a, b), Math.max(a, b)]);
        }
      }
    }
  }

  function ambilPasangan(jenis) {
    isiPasangan(jenis);
    const daftar = daftarPasangan[jenis];
    const baru = pasanganBaru[jenis];
    for (let coba = 0; coba < 30; coba++) {
      const pasangan = pick(daftar);
      const kunci = `${pasangan[0]}-${pasangan[1]}`;
      if (baru.includes(kunci)) continue;
      baru.push(kunci);
      if (baru.length > 8) baru.shift();
      return pasangan;
    }
    return pick(daftar);
  }

  function makeKpk() {
    const [a, b] = ambilPasangan("kpk");
    const kpk = lcm(a, b);
    const daftarA = kelipatan(a, kpk);
    const daftarB = kelipatan(b, kpk);
    return {
      kind: "kpk",
      verbal: true,
      a,
      b,
      expr: `KPK dari ${a} dan ${b} adalah`,
      answer: kpk,
      steps: [
        `Kelipatan ${a}: ${daftarA.join(", ")}.`,
        `Kelipatan ${b}: ${daftarB.join(", ")}.`,
        `Kelipatan terkecil yang sama adalah ${kpk}, jadi KPK-nya ${kpk}.`,
      ],
    };
  }

  function makeFpb() {
    const [a, b] = ambilPasangan("fpb");
    const fpb = gcd(a, b);
    const faktorA = faktor(a);
    const faktorB = faktor(b);
    const sama = faktorA.filter((f) => faktorB.includes(f));
    return {
      kind: "fpb",
      verbal: true,
      a,
      b,
      expr: `FPB dari ${a} dan ${b} adalah`,
      answer: fpb,
      steps: [
        `Faktor ${a}: ${faktorA.join(", ")}.`,
        `Faktor ${b}: ${faktorB.join(", ")}.`,
        `Faktor persekutuan: ${sama.join(", ")}. Yang terbesar ${fpb}, jadi FPB-nya ${fpb}.`,
      ],
    };
  }

  // Bentuk pecahan paling sederhana, misalnya 4/8 menjadi 1/2.
  function pecahanStr(pembilang, penyebut) {
    const g = gcd(pembilang, penyebut);
    const p = pembilang / g;
    const q = penyebut / g;
    return q === 1 ? String(p) : `${p}/${q}`;
  }

  // Pilihan jawaban pecahan: jawaban benar ditambah tiga pecahan lain
  // yang masuk akal, misalnya salah pembilang atau salah penyebut.
  function pecahanOptions(pembilang, penyebut) {
    const answer = pecahanStr(pembilang, penyebut);
    const nilai = (s) => {
      const [p, q] = s.split("/").map(Number);
      return q ? p / q : p;
    };
    const unik = new Set();
    const tambah = (p, q) => {
      if (q < 2 || p < 1 || p >= q) return;
      const s = pecahanStr(p, q);
      if (s === answer || unik.has(s)) return;
      if (Math.abs(nilai(s) - nilai(answer)) < 1e-9) return;
      unik.add(s);
    };

    tambah(pembilang + 1, penyebut);
    tambah(pembilang - 1, penyebut);
    tambah(pembilang, penyebut + 1);
    tambah(pembilang, penyebut + 2);
    tambah(pembilang + 1, penyebut + 1);
    tambah(pembilang + 2, penyebut);
    tambah(pembilang, penyebut * 2);

    let coba = 0;
    while (unik.size < 3 && coba < 80) {
      coba++;
      const q = rnd(2, 12);
      tambah(rnd(1, q - 1), q);
    }

    return shuffle([answer, ...[...unik].slice(0, 3)]);
  }

  function makePecahan() {
    const jenis = pick(["sama", "beda", "kali"]);

    if (jenis === "sama") {
      const d = pick([4, 5, 6, 8, 10, 12]);
      const a = rnd(1, d - 3);
      const b = rnd(1, d - 1 - a);
      const p = a + b;
      const answer = pecahanStr(p, d);
      return {
        kind: "pecahan",
        expr: `${a}/${d} + ${b}/${d}`,
        answer,
        options: pecahanOptions(p, d),
        steps: [
          `Penyebutnya sudah sama, jadi pembilang tinggal dijumlahkan: ${a} + ${b} = ${p}.`,
          `Hasilnya ${p}/${d}.`,
          answer === `${p}/${d}`
            ? "Pecahan itu sudah paling sederhana."
            : `Pembilang dan penyebut sama-sama dibagi ${gcd(p, d)}, jadi hasilnya ${answer}.`,
        ],
      };
    }

    if (jenis === "beda") {
      // Penyebut yang satu kelipatan penyebut yang lain, jadi mudah disamakan.
      const kecil = pick([2, 3, 4, 5]);
      const besar = kecil * pick([2, 3]);
      const a = 1;
      // Pembilang dipilih yang sudah paling sederhana supaya soalnya rapi.
      let b = rnd(1,besar - 2);
      let p = a * (besar / kecil) + b;
      for (let coba = 0; coba < 40 && (gcd(b, besar) !== 1 || p >= besar); coba++) {
        b = rnd(1, besar - 1);
        p = a * (besar / kecil) + b;
      }
      if (p >= besar) return makePecahan();
      const answer = pecahanStr(p, besar);
      return {
        kind: "pecahan",
        expr: `${a}/${kecil} + ${b}/${besar}`,
        answer,
        options: pecahanOptions(p, besar),
        steps: [
          `Samakan penyebutnya dulu. ${besar} dibagi ${kecil} sama dengan ${besar / kecil}, jadi ${a}/${kecil} = ${(a * besar) / kecil}/${besar}.`,
          `Jumlahkan pembilangnya: ${(a * besar) / kecil} + ${b} = ${p}.`,
          `Hasilnya ${p}/${besar}${answer === `${p}/${besar}` ? "." : `, disederhanakan menjadi ${answer}.`}`,
        ],
      };
    }

    const b = pick([2, 3, 4, 5]);
    const d = pick([2, 3, 4, 5]);
    const a = rnd(1, b - 1);
    const c = rnd(1, d - 1);
    const p = a * c;
    const q = b * d;
    const answer = pecahanStr(p, q);
    return {
      kind: "pecahan",
      expr: `${a}/${b} × ${c}/${d}`,
      answer,
      options: pecahanOptions(p, q),
      steps: [
        "Perkalian pecahan: pembilang dikali pembilang, penyebut dikali penyebut.",
        `${a} × ${c} = ${p} dan ${b} × ${d} = ${q}, jadi ${p}/${q}.`,
        answer === `${p}/${q}`
          ? "Pecahan itu sudah paling sederhana."
          : `Pembilang dan penyebut sama-sama dibagi ${gcd(p, q)}, jadi hasilnya ${answer}.`,
      ],
    };
  }

  function makeQuestion(subject, grade, mode) {
    if (subject === "eng") return makeEnglish(grade, mode);
    const d = LEVEL[grade];
    if (mode === "tambah") return makeAdd(d);
    if (mode === "kurang") return makeSub(d);
    if (mode === "kali") return makeMul(d);
    if (mode === "bagi") return makeDiv(d);
    if (mode === "kpk") return makeKpk();
    if (mode === "fpb") return makeFpb();
    if (mode === "pecahan") return makePecahan();

    const pool = [makeAdd, makeSub, makeMul, makeDiv];
    if (d.faktor) pool.push(makeKpk, makeFpb);
    if (d.pecahan) pool.push(makePecahan, makePecahan);
    if (d.advanced) pool.push(makeSquare, makeSquare, makePercent, makeMixed, makeMixed);
    return pick(pool)(d);
  }

  // Pengecoh selalu bilangan bulat dan tidak pernah sama dengan jawaban.
  // Saat soal memakai bilangan negatif, pilihan negatif ikut ditampilkan,
  // tetapi dua pengecoh pertama dibuat bertanda sama dengan jawaban agar
  // soal tidak bisa dijawab hanya dengan melihat tanda minusnya.
  function makeOptions(answer, allowNeg) {
    const set = new Set([answer]);
    const boleh = (v) => Number.isInteger(v) && (allowNeg || v >= 0);
    const offsets = shuffle([1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 10, -10, 20, -20]);
    const tanda = answer < 0 ? -1 : 1;

    for (const off of offsets) {
      if (set.size >= 3) break;
      const v = answer + off;
      if (boleh(v) && v * tanda > 0) set.add(v);
    }
    for (const off of offsets) {
      if (set.size >= 4) break;
      const v = answer + off;
      if (boleh(v)) set.add(v);
    }
    let extra = 5;
    while (set.size < 4) {
      if (boleh(answer + extra)) set.add(answer + extra);
      extra++;
    }
    return shuffle([...set]);
  }

  /* ================= LAYAR ================= */

  function showScreen(name) {
    Object.entries(el.screens).forEach(([key, section]) => {
      section.classList.toggle("is-active", key === name);
    });
    // aura hanya hidup selama duel berjalan
    if (name !== "battle") setAura(false);
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function activeScreen() {
    return Object.entries(el.screens).find(([, section]) => section.classList.contains("is-active"))[0];
  }

  /* ================= PILIH ================= */

  function buildFighterCards() {
    el.fighterCards.textContent = "";
    let grupAktif = "";

    Object.entries(FIGHTERS).forEach(([id, fighter]) => {
      // Judul kelompok ditulis sekali setiap kelompok berganti, jadi
      // kartu ksatria dan makhluk kecil tetap terpisah dengan jelas.
      if (fighter.group !== grupAktif) {
        grupAktif = fighter.group;
        const judul = FIGHTER_GROUPS.find(([key]) => key === grupAktif);
        if (judul) el.fighterCards.appendChild(node("p", "fighter-group", judul[1]));
      }

      const label = node("label", "fighter-card");

      const input = document.createElement("input");
      input.type = "radio";
      input.name = "fighter";
      input.value = id;
      input.checked = id === state.hero;
      input.addEventListener("change", () => {
        state.hero = id;
        savePrefs();
        preloadSheet(fighter.sheet);
        renderPreview();
      });

      const inner = node("div", "fighter-card__inner");
      const art = node("div", "fighter-card__art");
      art.appendChild(spriteImg(fighter.sheet, false));
      inner.appendChild(art);
      inner.appendChild(node("strong", "fighter-card__name", fighter.name));
      inner.appendChild(node("span", "fighter-card__meta", fighter.meta));

      label.appendChild(input);
      label.appendChild(inner);
      el.fighterCards.appendChild(label);
    });
  }

  // Lembar animasi lebih besar dari kartu, jadi mulai diunduh saat
  // petarung dipilih supaya arena tidak berkedip kosong.
  const preloaded = new Set();
  function preloadSheet(sheet) {
    if (!sheet || preloaded.has(sheet)) return;
    preloaded.add(sheet);
    new Image().src = `${SPRITE_DIR}${sheet}.png`;
  }

  function spriteImg(sheet, flip) {
    const img = document.createElement("img");
    img.src = `${SPRITE_DIR}${sheet}-kartu.png`;
    img.alt = "";
    img.decoding = "async";
    img.className = flip ? "fighter-card__img sprite-img--flip" : "fighter-card__img";
    return img;
  }

  function renderPreview() {
    const hero = FIGHTERS[state.hero];
    el.previewHero.textContent = "";
    const heroImg = spriteImg(hero.sheet, false);
    heroImg.className = "matchup__img";
    el.previewHero.appendChild(heroImg);
    el.previewHeroName.textContent = hero.name;
    el.previewHeroMeta.textContent = hero.meta;

    el.previewEnemy.textContent = "";
    const enemyImg = spriteImg(state.enemy.sheet, true);
    enemyImg.className = "matchup__img sprite-img--flip";
    el.previewEnemy.appendChild(enemyImg);
    el.previewEnemyName.textContent = state.enemy.name;
    el.previewEnemyMeta.textContent = state.enemy.meta;
    const boss = bossStats();
    el.previewEnemyStat.textContent = `nyawa ${boss.hp}, serangan ${boss.damage}, bos tingkat ${boss.level}`;
  }

  function rollEnemy() {
    const pool = ENEMIES.filter((enemy) => enemy.id !== state.lastEnemy);
    state.enemy = pick(pool.length ? pool : ENEMIES);
    state.lastEnemy = state.enemy.id;
  }

  // Tiap kemenangan membuat bos berikutnya jauh lebih besar:
  // nyawanya bertambah setengah dari nilai dasar per tingkat,
  // serangannya naik satu, dan jumlah soalnya bertambah dua.
  function bossStats() {
    const naik = Math.min(state.streak, STREAK_MAX);
    return {
      hp: Math.round((state.enemy.hp * (1 + BOSS_HP_STEP * naik)) / 5) * 5,
      damage: state.enemy.damage + BOSS_DMG_STEP * naik,
      level: naik + 1,
    };
  }

  function soalTotal() {
    return Math.min(TOTAL_BASE + TOTAL_STEP * Math.min(state.streak, STREAK_MAX), TOTAL_MAX);
  }

  function heroDamage() {
    const naik = Math.min(state.streak, STREAK_MAX);
    return DMG_BASE + HERO_DMG_STEP * naik + Math.min(Math.max(state.run - 1, 0), 3) * DMG_COMBO;
  }

  /* ================= HUD ================= */

  function setHp(side) {
    const max = side === "hero" ? HERO_HP : state.enemyMax;
    const value = side === "hero" ? state.heroHp : state.enemyHp;
    const pct = Math.max(0, Math.min(100, (value / max) * 100));
    const bar = side === "hero" ? el.heroHp : el.enemyHp;
    const fill = side === "hero" ? el.heroHpFill : el.enemyHpFill;
    const num = side === "hero" ? el.heroHpNum : el.enemyHpNum;

    fill.style.width = `${pct}%`;
    bar.setAttribute("aria-valuenow", String(value));
    bar.setAttribute("aria-valuemax", String(max));
    num.textContent = String(value);

    bar.classList.remove("is-hit");
    void bar.offsetWidth;
    bar.classList.add("is-hit");
  }

  function makeSprite(sheet, flip) {
    const span = node("span", flip ? "sprite sprite--flip" : "sprite");
    span.dataset.sheet = sheet;
    span.setAttribute("aria-hidden", "true");
    return span;
  }

  // Ukuran sprite mengikuti tinggi arena supaya tetap terbaca di layar
  // sempit maupun lebar, tanpa nilai piksel tetap di CSS.
  function sizeSprite(sprite, height) {
    const info = SHEETS[sprite.dataset.sheet];
    const k = height / info.h;
    sprite.dataset.scale = String(k);
    sprite.style.width = `${Math.round(info.w * k)}px`;
    sprite.style.height = `${Math.round(info.h * k)}px`;
    sprite.style.backgroundImage = `url("${SPRITE_DIR}${sprite.dataset.sheet}.png")`;
    sprite.style.backgroundSize = `${Math.round(info.w * info.max * k)}px ${Math.round(
      info.h * 4 * k,
    )}px`;
    sprite.style.setProperty("--step", `${info.w * k}px`);
    playAnim(sprite, sprite.dataset.anim || "idle");
  }

  function playAnim(sprite, anim) {
    const info = SHEETS[sprite.dataset.sheet];
    const row = info.rows[anim];
    const k = Number(sprite.dataset.scale || 1);

    sprite.dataset.anim = anim;
    sprite.style.backgroundPositionY = `${Math.round(-row.row * info.h * k)}px`;
    sprite.style.setProperty("--frames", String(row.frames));

    // durasi total = jumlah bingkai kali tempo per bingkai
    const total = ANIM_MS[anim] * row.frames;
    window.clearTimeout(sprite._kembali);
    sprite._kembali = 0;

    if (reduceMotion) {
      sprite.style.animation = "none";
      sprite.style.backgroundPositionX = "0px";
      return;
    }

    sprite.style.animation = "none";
    void sprite.offsetWidth;
    const count = anim === "idle" ? "infinite" : "1";
    sprite.style.animation = `sprite-frames ${total}ms steps(${row.frames}, end) ${count} both`;

    // serangan dan luka kembali ke idle sendiri. Animasi tumbang tidak,
    // karena petarung yang kalah harus tetap tergeletak di akhir duel.
    // Timer dipakai, bukan animationend, supaya tetap pulih walau
    // animasi CSS dihentikan peramban.
    if (anim === "attack" || anim === "hurt") {
      sprite._kembali = window.setTimeout(() => playAnim(sprite, "idle"), total + 40);
    }
  }

  function layoutFighters() {
    if (!state.heroSprite || !state.enemySprite) return;
    const arenaH = el.arena.clientHeight;
    sizeSprite(state.heroSprite, Math.max(84, Math.round(arenaH * 0.62)));
    sizeSprite(state.enemySprite, Math.max(96, Math.round(arenaH * 0.76)));
  }

  function pulseClass(target, className, ms) {
    target.classList.remove(className);
    void target.offsetWidth;
    target.classList.add(className);
    window.setTimeout(() => target.classList.remove(className), ms);
  }

  function floatNumber(side, text) {
    const target = side === "enemy" ? el.enemy : el.hero;
    const arena = el.arena.getBoundingClientRect();
    const box = target.getBoundingClientRect();

    const label = node("span", "dmg", text);
    label.setAttribute("aria-hidden", "true");
    label.style.left = `${box.left - arena.left + box.width / 2}px`;
    label.style.top = `${box.top - arena.top + 10}px`;
    el.arena.appendChild(label);
    window.setTimeout(() => label.remove(), 950);
  }

  /* ================= SOAL TAMPIL ================= */

  function renderQuestion() {
    const q = state.questions[state.index];
    state.current = q;
    state.locked = false;
    state.step = 0;
    state.aidDots = [];
    state.aidRows = 0;

    closeAid();
    updateUltimate();

    el.verdict.textContent = "";
    el.verdict.className = "verdict";
    el.roundCount.textContent = `soal ${state.index + 1} dari ${state.total}`;

    renderEquation(q);
    renderAnswers(q);
    buildAid(q);
  }

  function renderEquation(q) {
    el.equation.textContent = "";
    if (q.kind === "english" || q.verbal) {
      el.equation.className = "equation equation--word";
      el.equation.textContent = q.expr;
      return;
    }

    el.equation.className = "equation";
    const tokens = `${q.expr} = ?`.split(" ");
    tokens.forEach((token, i) => {
      const span = node("span", "tok", token);
      if (/^[+\-−×÷=]$/.test(token)) span.classList.add("tok--op");
      if (token === "?") span.classList.add("tok--ask");
      span.style.setProperty("--i", String(i));
      el.equation.appendChild(span);
    });
  }

  function renderAnswers(q) {
    el.answers.textContent = "";
    // Soal kata dan pecahan sudah membawa daftar pilihannya sendiri.
    const wordy = Array.isArray(q.options);
    const options = wordy ? q.options : makeOptions(q.answer, Boolean(q.neg));
    el.answers.classList.toggle("answers--words", wordy);

    options.forEach((value, i) => {
      const btn = node("button", wordy ? "answer answer--word" : "answer", fmt(value));
      btn.type = "button";
      btn.dataset.value = String(value);
      btn.dataset.key = String(i + 1);
      btn.setAttribute("aria-label", `Jawaban ${fmt(value)}`);
      btn.addEventListener("click", () => answer(btn, value));
      el.answers.appendChild(btn);
    });
  }

  /* ================= EFEK RUNTUTAN ================= */

  /* ================= AURA RUNTUTAN ================= */

  // Petir dan bara di tepi arena, menyala setelah tiga jawaban benar
  // berturut-turut. Digambar di kanvas sendiri supaya tidak berebut
  // properti animasi dengan getaran arena dan sprite petarung.
  // Semua gambar berhenti begitu runtutan padam.

  const AURA_BOLT = 90; // jarak antar percabangan petir, milidetik
  const AURA_EMBER = 26; // jumlah bara paling banyak
  const AURA_MARGIN = 4;

  const aura = {
    ctx: null,
    raf: 0,
    nyala: false,
    w: 0,
    h: 0,
    dpr: 1,
    bolts: [],
    embers: [],
    nextBolt: 0,
    terakhir: 0,
  };

  // Titik pada keliling arena, t dari 0 sampai 1.
  function tepiArena(w, h, t) {
    const keliling = 2 * (w + h);
    let d = ((t % 1) + 1) % 1 * keliling;
    if (d < w) return [d, 0];
    d -= w;
    if (d < h) return [w, d];
    d -= h;
    if (d < w) return [w - d, h];
    d -= w;
    return [0, h - d];
  }

  function siapkanAura() {
    const c = el.aura;
    if (!c) return false;
    if (!aura.ctx) aura.ctx = c.getContext("2d");
    const w = el.arena.clientWidth;
    const h = el.arena.clientHeight;
    if (!w || !h) return false;
    if (w === aura.w && h === aura.h) return true;
    aura.w = w;
    aura.h = h;
    aura.dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(w * aura.dpr);
    c.height = Math.round(h * aura.dpr);
    aura.ctx.setTransform(aura.dpr, 0, 0, aura.dpr, 0, 0);
    return true;
  }

  function buatPetir(now) {
    const mulai = Math.random();
    const panjang = 0.06 + Math.random() * 0.1;
    const langkah = 6;
    const titik = [];
    for (let i = 0; i <= langkah; i++) {
      const [x, y] = tepiArena(aura.w, aura.h, mulai + (panjang * i) / langkah);
      const acak = i === 0 || i === langkah ? 0 : 7;
      titik.push([
        Math.min(aura.w - AURA_MARGIN, Math.max(AURA_MARGIN, x + (Math.random() - 0.5) * acak)),
        Math.min(aura.h - AURA_MARGIN, Math.max(AURA_MARGIN, y + (Math.random() - 0.5) * acak)),
      ]);
    }
    aura.bolts.push({ titik, lahir: now, umur: 150 + Math.random() * 200 });
  }

  function buatBara() {
    const sisi = Math.random();
    const [x, y] = tepiArena(aura.w, aura.h, sisi);
    aura.embers.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: -18 - Math.random() * 26,
      umur: 500 + Math.random() * 500,
      lahir: performance.now(),
      r: 1 + Math.random() * 1.4,
    });
  }

  function gambarAura(now) {
    const ctx = aura.ctx;
    if (!ctx) return;
    const lalu = aura.terakhir || now;
    const dt = Math.min(48, now - lalu) / 1000;
    aura.terakhir = now;

    ctx.clearRect(0, 0, aura.w, aura.h);

    if (now >= aura.nextBolt) {
      aura.nextBolt = now + AURA_BOLT * (0.5 + Math.random());
      buatPetir(now);
      if (Math.random() < 0.5) buatPetir(now);
    }

    aura.bolts = aura.bolts.filter((b) => now - b.lahir < b.umur);
    for (const b of aura.bolts) {
      const sisa = 1 - (now - b.lahir) / b.umur;
      ctx.beginPath();
      b.titik.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      // dua lapis: sapuan lebar yang lembut, lalu inti tipis yang terang
      ctx.globalAlpha = sisa * 0.35;
      ctx.strokeStyle = "#f0a93b";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.globalAlpha = sisa;
      ctx.strokeStyle = "#fff3c4";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    if (aura.embers.length < AURA_EMBER && Math.random() < 0.6) buatBara();
    aura.embers = aura.embers.filter((e) => now - e.lahir < e.umur);
    for (const e of aura.embers) {
      const sisa = 1 - (now - e.lahir) / e.umur;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy += 14 * dt;
      ctx.globalAlpha = Math.max(0, sisa) * 0.9;
      ctx.fillStyle = sisa > 0.6 ? "#fff3c4" : "#f0a93b";
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  function putarAura() {
    aura.raf = window.requestAnimationFrame((now) => {
      aura.raf = 0;
      if (!aura.nyala) return;
      if (siapkanAura()) gambarAura(now);
      putarAura();
    });
  }

  function setAura(nyala) {
    if (!el.aura) return;
    if (nyala === aura.nyala) return;
    aura.nyala = nyala;

    window.cancelAnimationFrame(aura.raf);
    aura.raf = 0;
    aura.bolts = [];
    aura.embers = [];
    aura.terakhir = 0;
    aura.nextBolt = 0;

    if (!nyala) {
      if (aura.ctx) aura.ctx.clearRect(0, 0, aura.w, aura.h);
      return;
    }
    // Dengan pengurangan gerak, cukup satu kilatan diam: petir digambar
    // sekali lalu kanvas dibiarkan, tanpa permintaan bingkai berulang.
    if (reduceMotion) {
      if (siapkanAura() && aura.ctx) {
        buatPetir(0);
        for (const b of aura.bolts) {
          aura.ctx.beginPath();
          b.titik.forEach(([x, y], i) => (i ? aura.ctx.lineTo(x, y) : aura.ctx.moveTo(x, y)));
          aura.ctx.strokeStyle = "rgba(240, 169, 59, 0.55)";
          aura.ctx.lineWidth = 3;
          aura.ctx.stroke();
        }
      }
      return;
    }
    putarAura();
  }

  // Tiga jawaban benar berturut-turut menyalakan tepi arena dan
  // cahaya di sekitar petarung. Efeknya murni hiasan, kekuatan
  // serangan tetap mengikuti aturan runtutan di heroDamage().
  function updateUltimate() {
    const nyala = state.run >= ULTIMATE_RUN;
    el.arena.classList.toggle("is-ultimate", nyala);
    setAura(nyala);
    el.streakBadge.hidden = state.run < 2;
    // teksnya sengaja pendek supaya tidak bertabrakan dengan nomor soal
    // di sudut kiri arena pada layar sempit
    el.streakBadge.textContent = `runtutan ${state.run}`;
  }

  /* ================= JAWAB ================= */

  function answer(btn, value) {
    if (state.locked || state.over) return;
    const q = state.current;
    const isCorrect = value === q.answer;

    state.locked = true;
    state.log.push({ expr: q.expr, answer: q.answer, chosen: value, word: q.kind === "english" || Boolean(q.verbal) });

    // Hanya tombol yang dipilih yang diberi tanda. Jawaban benar
    // tidak ditampilkan, supaya anak mencoba sendiri dulu.
    el.answers.querySelectorAll(".answer").forEach((b) => {
      b.disabled = true;
    });
    btn.classList.add(isCorrect ? "is-ok" : "is-bad");

    let delay = 1200;

    if (isCorrect) {
      state.correct++;
      state.run++;
      const damage = heroDamage();
      state.enemyHp = Math.max(0, state.enemyHp - damage);
      setHp("enemy");
      playAnim(state.heroSprite, "attack");
      playAnim(state.enemySprite, "hurt");
      pulseClass(el.arena, "is-shaking", 280);
      floatNumber("enemy", `−${damage}`);
      updateUltimate();
      setVerdict(
        "ok",
        "Tepat",
        state.run >= ULTIMATE_RUN
          ? `Serangan penuh ${damage} karena runtutan ${state.run} benar.`
          : state.run > 1
            ? `Serangan ${damage} karena runtutan ${state.run} benar.`
            : `Serangan ${damage} ke lawan.`,
      );
      delay = 1150;
    } else {
      state.wrong++;
      state.run = 0;
      const damage = state.enemyDamage;
      state.heroHp = Math.max(0, state.heroHp - damage);
      setHp("hero");
      playAnim(state.enemySprite, "attack");
      playAnim(state.heroSprite, "hurt");
      pulseClass(el.arena, "is-shaking", 280);
      floatNumber("hero", `−${damage}`);
      updateUltimate();
      setVerdict("bad", "Belum tepat", `Kamu kena ${damage}. ${aidLabel()} kalau ragu.`);
      delay = 1650;
    }

    window.setTimeout(afterRound, delay);
  }

  function skipQuestion() {
    if (state.locked || state.over) return;
    const q = state.current;

    state.locked = true;
    state.skipped++;
    state.run = 0;
    state.log.push({ expr: q.expr, answer: q.answer, chosen: null, word: q.kind === "english" || Boolean(q.verbal) });

    el.answers.querySelectorAll(".answer").forEach((b) => {
      b.disabled = true;
    });

    state.heroHp = Math.max(0, state.heroHp - DMG_SKIP);
    setHp("hero");
    floatNumber("hero", `−${DMG_SKIP}`);
    updateUltimate();
    setVerdict("bad", "Dilewati", `Kamu kehilangan ${DMG_SKIP} nyawa.`);

    window.setTimeout(afterRound, 1500);
  }

  function setVerdict(kind, tag, text) {
    el.verdict.className = `verdict is-on verdict--${kind}`;
    el.verdict.textContent = "";
    el.verdict.appendChild(node("span", "tag", tag));
    // spasi dipisah sendiri supaya pembaca layar tidak menyambung
    // label dan kalimatnya menjadi satu kata
    el.verdict.appendChild(document.createTextNode(` ${text}`));
  }

  function afterRound() {
    if (state.enemyHp <= 0) {
      endDuel("menang");
      return;
    }
    if (state.heroHp <= 0) {
      endDuel("kalah");
      return;
    }
    state.index++;
    if (state.index >= state.total) {
      const heroShare = state.heroHp / HERO_HP;
      const enemyShare = state.enemyHp / state.enemyMax;
      endDuel(heroShare > enemyShare ? "menang" : heroShare < enemyShare ? "kalah" : "seri");
      return;
    }
    renderQuestion();
  }

  /* ================= BANTUAN HITUNG ================= */

  function closeAid() {
    state.aidOpen = false;
    el.aid.hidden = true;
    el.aidBtn.setAttribute("aria-expanded", "false");
  }

  function toggleAid() {
    state.aidOpen = !state.aidOpen;
    el.aid.hidden = !state.aidOpen;
    el.aidBtn.setAttribute("aria-expanded", String(state.aidOpen));
    if (state.aidOpen) el.aid.focus();
  }

  function clearAidPanel() {
    el.aidModel.textContent = "";
    el.aidControls.textContent = "";
    el.aidSteps.textContent = "";
    el.aidSteps.hidden = true;
    el.aidTally.textContent = "";
    el.aidModel.hidden = false;
  }

  function buildAid(q) {
    clearAidPanel();
    state.step = 0;
    state.aidDots = [];
    state.aidRows = 0;

    if (q.kind === "english") {
      buildSteps(q, "Petunjuk kata, bukan jawaban lengkapnya.");
      return;
    }
    if (q.kind === "kpk" || q.kind === "fpb") {
      buildSteps(q, "Tulis daftar kelipatan atau faktornya, lalu cari yang cocok.");
      return;
    }
    if (q.kind === "pecahan") {
      buildSteps(q, "Periksa penyebutnya dulu, lalu ikuti langkahnya.");
      return;
    }
    // Titik dan tabel nilai tempat tidak cocok untuk bilangan negatif,
    // jadi soal seperti itu dibimbing lewat langkah hitung.
    if (q.neg) {
      buildSteps(q, "Bayangkan garis bilangan, lalu ikuti langkahnya.");
      return;
    }
    if ((q.kind === "tambah" || q.kind === "kurang") && q.a + q.b <= DOT_LIMIT) {
      buildDots(q);
      return;
    }
    if (q.kind === "tambah" || q.kind === "kurang") {
      // Tabel nilai tempat hanya untuk pengurangan yang tiap kolomnya tidak perlu meminjam.
      if (q.kind === "kurang" && !canSubtractByColumn(q)) {
        buildSteps(q);
        return;
      }
      buildPlaces(q);
      return;
    }
    if (q.kind === "kali" && q.a * q.b <= 48 && q.b <= 12) {
      buildGrid(q);
      return;
    }
    if (q.kind === "bagi") {
      buildMultiples(q);
      return;
    }
    buildSteps(q);
  }

  function dot() {
    return node("span", "dot");
  }

  function controlBtn(label, onClick, variant) {
    const btn = node("button", variant === "quiet" ? "quiet" : "cta cta--small", label);
    btn.type = "button";
    btn.addEventListener("click", onClick);
    el.aidControls.appendChild(btn);
    return btn;
  }

  function buildDots(q) {
    if (q.kind === "tambah") {
      el.aidHint.textContent = "Titik kuning dihitung satu per satu. Ketuk tombol untuk menghitung.";
      const g1 = node("div", "aid__group");
      for (let i = 0; i < q.a; i++) g1.appendChild(dot());
      const g2 = node("div", "aid__group");
      for (let i = 0; i < q.b; i++) g2.appendChild(dot());

      const wrap = node("div", "aid__dots");
      wrap.appendChild(g1);
      wrap.appendChild(node("span", "aid__plus", "+"));
      wrap.appendChild(g2);
      el.aidModel.appendChild(wrap);

      state.aidDots = [...wrap.querySelectorAll(".dot")];
      el.aidTally.textContent = tallyAdd(0, q);

      const next = controlBtn("Hitung satu titik", () => {
        if (state.step >= state.aidDots.length) return;
        state.aidDots[state.step].classList.add("is-counted");
        state.step++;
        el.aidTally.textContent = tallyAdd(state.step, q);
        if (state.step >= state.aidDots.length) next.disabled = true;
      });
      controlBtn("Ulangi", () => rebuildAid(), "quiet");
      return;
    }

    el.aidHint.textContent = `Coret ${q.b} titik. Titik yang tersisa adalah hasil pengurangannya.`;
    const group = node("div", "aid__group");
    for (let i = 0; i < q.a; i++) group.appendChild(dot());
    const wrap = node("div", "aid__dots");
    wrap.appendChild(group);
    el.aidModel.appendChild(wrap);

    state.aidDots = [...wrap.querySelectorAll(".dot")];
    el.aidTally.textContent = tallySub(0, q);

    const next = controlBtn("Coret satu titik", () => {
      if (state.step >= q.b) return;
      state.aidDots[state.step].classList.add("is-crossed");
      state.step++;
      el.aidTally.textContent = tallySub(state.step, q);
      if (state.step >= q.b) next.disabled = true;
    });
    controlBtn("Ulangi", () => rebuildAid(), "quiet");
  }

  function tallyAdd(n, q) {
    const total = q.a + q.b;
    if (n >= total) return `Semua ${total} titik sudah dihitung. Hasilnya ${total}.`;
    return `Terhitung ${n} dari ${total} titik.`;
  }

  function tallySub(n, q) {
    if (n >= q.b) return `Sudah dicoret ${n} titik. Sisa ${q.a - n} titik, itu jawabannya.`;
    return `Sudah dicoret ${n} dari ${q.b} titik. Sisa ${q.a - n} titik.`;
  }

  function buildGrid(q) {
    el.aidHint.textContent = `${q.a} baris, setiap baris berisi ${q.b} titik. Isi satu baris setiap kali mengetuk.`;
    const wrap = node("div", "aid__dots aid__dots--mul");
    wrap.style.gridTemplateColumns = `repeat(${q.b}, 14px)`;
    for (let i = 0; i < q.a * q.b; i++) wrap.appendChild(dot());
    el.aidModel.appendChild(wrap);

    state.aidDots = [...wrap.querySelectorAll(".dot")];
    el.aidTally.textContent = tallyGrid(0, q);

    const next = controlBtn("Isi satu baris", () => {
      if (state.aidRows >= q.a) return;
      const start = state.aidRows * q.b;
      for (let i = start; i < start + q.b; i++) state.aidDots[i].classList.add("is-counted");
      state.aidRows++;
      el.aidTally.textContent = tallyGrid(state.aidRows, q);
      if (state.aidRows >= q.a) next.disabled = true;
    });
    controlBtn("Ulangi", () => rebuildAid(), "quiet");
  }

  function tallyGrid(rows, q) {
    if (rows >= q.a) return `Semua ${q.a} baris terisi. ${q.a} × ${q.b} = ${q.a * q.b}.`;
    return `${rows} dari ${q.a} baris terisi. ${rows} × ${q.b} = ${rows * q.b}.`;
  }

  function buildMultiples(q) {
    el.aidHint.textContent = `Periksa kelipatan ${q.b}. Cari baris yang hasilnya ${q.a}.`;
    const wrap = node("div", "multiples");
    const maxRow = Math.min(Math.max(12, q.answer), 20);
    for (let i = 1; i <= maxRow; i++) {
      const btn = node("button", "", `${q.b} × ${i} = ${q.b * i}`);
      btn.type = "button";
      btn.addEventListener("click", () => {
        wrap.querySelectorAll("button").forEach((b) => b.classList.remove("is-shown"));
        btn.classList.add("is-shown");
        el.aidTally.textContent =
          q.b * i === q.a
            ? `${q.b} × ${i} = ${q.a}. Jadi ${q.a} ÷ ${q.b} = ${i}.`
            : `${q.b} × ${i} = ${q.b * i}, belum sama dengan ${q.a}.`;
      });
      wrap.appendChild(btn);
    }
    el.aidModel.appendChild(wrap);
    el.aidTally.textContent = "";
    controlBtn("Ulangi", () => rebuildAid(), "quiet");
  }

  function canSubtractByColumn(q) {
    const places = Math.max(String(q.a).length, String(q.b).length);
    const A = String(q.a).padStart(places, "0").split("").map(Number);
    const B = String(q.b).padStart(places, "0").split("").map(Number);
    return A.every((digit, i) => digit >= B[i]);
  }

  function buildPlaces(q) {
    const places = Math.max(String(q.a).length, String(q.b).length);
    const names = ["ribuan", "ratusan", "puluhan", "satuan"];
    const labels = names.slice(names.length - places);
    const digits = (n) => String(n).padStart(places, "0").split("").map(Number);
    const A = digits(q.a);
    const B = digits(q.b);

    el.aidHint.textContent =
      q.kind === "kurang"
        ? "Kurangi per kolom, mulai dari satuan. Ketuk kotak untuk melihat hasil tiap kolom."
        : "Jumlahkan per kolom, mulai dari satuan. Ketuk kotak untuk melihat hasil tiap kolom.";

    const table = node("table", "places");
    const head = node("tr");
    head.appendChild(node("th", "", "angka"));
    labels.forEach((label) => head.appendChild(node("th", "", label)));
    table.appendChild(head);

    [A, B].forEach((row) => {
      const tr = node("tr");
      tr.appendChild(node("td", "", row.join("")));
      row.forEach((digit) => tr.appendChild(node("td", "", String(digit))));
      table.appendChild(tr);
    });

    const sums = node("tr");
    sums.appendChild(node("td", "", q.kind === "kurang" ? "kurang" : "jumlah"));
    A.forEach((digit, i) => {
      const td = node("td");
      const btn = node("button", "", `${digit}${q.kind === "kurang" ? "−" : "+"}${B[i]}`);
      btn.type = "button";
      btn.setAttribute("aria-label", `Kolom ${labels[i]}, ${digit} ${q.kind === "kurang" ? "dikurangi" : "ditambah"} ${B[i]}`);
      btn.addEventListener("click", () => {
        const value = q.kind === "kurang" ? digit - B[i] : digit + B[i];
        btn.textContent = String(value);
        btn.classList.add("is-shown");
        el.aidTally.textContent = `Kolom ${labels[i]}: ${digit} ${q.kind === "kurang" ? "−" : "+"} ${B[i]} = ${value}.`;
      });
      td.appendChild(btn);
      sums.appendChild(td);
    });
    table.appendChild(sums);
    el.aidModel.appendChild(table);
    controlBtn("Ulangi", () => rebuildAid(), "quiet");
  }

  function buildSteps(q, hint) {
    el.aidHint.textContent = hint || "Kerjakan berurutan dari langkah pertama.";
    el.aidModel.hidden = true;
    el.aidSteps.hidden = false;
    q.steps.forEach((line) => el.aidSteps.appendChild(node("li", "", line)));
    el.aidTally.textContent = "";
  }

  function rebuildAid() {
    const wasOpen = state.aidOpen;
    buildAid(state.current);
    if (wasOpen) el.aid.hidden = false;
  }

  /* ================= HASIL ================= */

  function endDuel(outcome) {
    if (state.over) return;
    state.over = true;
    state.locked = true;
    closeAid();

    // menang menaikkan tingkat bos berikutnya, kalah atau seri
    // mengembalikannya ke tingkat satu
    state.streak =
      outcome === "menang" ? Math.min(state.streak + 1, STREAK_MAX) : 0;
    savePrefs();

    if (outcome === "menang") playAnim(state.enemySprite, "die");
    if (outcome === "kalah") playAnim(state.heroSprite, "die");

    window.setTimeout(() => showResult(outcome), outcome === "seri" ? 0 : 950);
  }

  function showResult(outcome) {
    showScreen("result");

    const bantuan = state.subject === "eng" ? "bantuan kata" : "bantuan hitung";
    const copy = {
      menang: `Bos tingkat ${state.bossLevel} tumbang. Duel berikutnya bosnya lebih besar: nyawanya bertambah dan jumlah soalnya lebih banyak.`,
      kalah: `Nyawamu habis lebih dulu, jadi tingkat bos kembali ke satu. Buka ${bantuan} saat ragu, lalu coba lagi.`,
      seri: "Soal sudah habis dan sisa nyawa kalian hampir sama. Ulangi duel untuk menentukan pemenang.",
    };

    el.resStamp.textContent = outcome === "menang" ? "Menang" : outcome === "kalah" ? "Kalah" : "Seri";
    el.resStamp.className = `stamp${outcome === "kalah" ? " stamp--lose" : outcome === "seri" ? " stamp--draw" : ""}`;
    el.resultCopy.textContent = copy[outcome];

    el.reviewList.textContent = "";
    state.log.forEach((entry) => {
      const li = node("li");
      li.appendChild(node("span", "review__eq", entry.word ? entry.expr : `${entry.expr} = ?`));
      if (entry.chosen === null) {
        li.appendChild(node("span", "review__mark review__mark--bad", "dilewati"));
      } else if (entry.chosen === entry.answer) {
        li.appendChild(node("span", "review__mark review__mark--ok", "tepat"));
      } else {
        li.appendChild(
          node("span", "review__mark review__mark--bad", `kamu pilih ${fmt(entry.chosen)}`),
        );
      }
      el.reviewList.appendChild(li);
    });

    countUp(el.resCorrect, state.correct);
    countUp(el.resWrong, state.wrong);
    countUp(el.resSkip, state.skipped);

    if (outcome === "menang") spark();
  }

  function countUp(target, value) {
    if (reduceMotion) {
      target.textContent = String(value);
      return;
    }
    const start = performance.now();
    const duration = 520;
    const frame = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      target.textContent = String(Math.round(value * eased));
      if (progress < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /* percikan kertas saat menang, berhenti sendiri */
  const ctx = el.burst.getContext("2d");
  let scraps = [];
  let raf = null;

  function sizeBurst() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.burst.width = window.innerWidth * dpr;
    el.burst.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spark() {
    if (reduceMotion) return;
    const colors = ["#f0a93b", "#1b6b49", "#22302e"];
    for (let i = 0; i < 24; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 4;
      scraps.push({
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.32,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        size: 6 + Math.random() * 6,
        color: pick(colors),
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.24,
        life: 1,
      });
    }
    if (!raf) raf = requestAnimationFrame(drawScraps);
  }

  function drawScraps() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    scraps = scraps.filter((s) => s.life > 0);
    scraps.forEach((s) => {
      s.vy += 0.18;
      s.vx *= 0.99;
      s.x += s.vx;
      s.y += s.vy;
      s.rot += s.spin;
      s.life -= 0.018;
      ctx.save();
      ctx.globalAlpha = Math.max(s.life, 0);
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = s.color;
      ctx.fillRect(-s.size / 2, -s.size / 2, s.size, s.size * 0.6);
      ctx.restore();
    });
    if (scraps.length) {
      raf = requestAnimationFrame(drawScraps);
    } else {
      raf = null;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  /* ================= ALUR ================= */

  function goSelect() {
    rollEnemy();
    renderPreview();
    preloadSheet(FIGHTERS[state.hero].sheet);
    preloadSheet(state.enemy.sheet);
    showScreen("select");
  }

  function startDuel() {
    state.index = 0;
    state.correct = 0;
    state.wrong = 0;
    state.skipped = 0;
    const boss = bossStats();
    state.bossLevel = boss.level;
    state.total = soalTotal();
    state.enemyMax = boss.hp;
    state.enemyDamage = boss.damage;
    state.heroHp = HERO_HP;
    state.enemyHp = boss.hp;
    state.run = 0;
    state.log = [];
    state.locked = false;
    state.over = false;
    state.questions = [];
    const dipakai = new Set();
    for (let i = 0; i < state.total; i++) {
      // Soal yang sama persis tidak diulang dalam satu duel. Kalau bank
      // soalnya habis, soal lama boleh muncul lagi supaya duel tetap jalan.
      let q = makeQuestion(state.subject, state.grade, state.mode);
      for (let coba = 0; coba < 24 && dipakai.has(q.expr); coba++) {
        q = makeQuestion(state.subject, state.grade, state.mode);
      }
      dipakai.add(q.expr);
      state.questions.push(q);
    }

    state.heroSprite = makeSprite(FIGHTERS[state.hero].sheet, false);
    state.enemySprite = makeSprite(state.enemy.sheet, true);
    el.heroBody.textContent = "";
    el.enemyBody.textContent = "";
    el.heroBody.appendChild(state.heroSprite);
    el.enemyBody.appendChild(state.enemySprite);
    el.heroName.textContent = FIGHTERS[state.hero].name;
    el.enemyName.textContent = state.enemy.name;
    el.enemyLevel.textContent = `bos tingkat ${boss.level}`;
    el.enemyLevel.hidden = false;

    el.heroHpNum.textContent = String(HERO_HP);
    el.heroHpFill.style.width = "100%";
    el.heroHp.setAttribute("aria-valuemax", String(HERO_HP));
    el.heroHp.setAttribute("aria-valuenow", String(HERO_HP));
    el.enemyHpNum.textContent = String(state.enemyMax);
    el.enemyHpFill.style.width = "100%";
    el.enemyHp.setAttribute("aria-valuemax", String(state.enemyMax));
    el.enemyHp.setAttribute("aria-valuenow", String(state.enemyMax));

    showScreen("battle");
    layoutFighters();
    renderQuestion();
  }

  function goHome() {
    closeAid();
    showScreen("home");
  }

  /* ================= DIALOG ================= */

  function openQuit() {
    if (activeScreen() !== "battle" || state.over) return;
    state.lastFocus = document.activeElement;
    el.overlay.hidden = false;
    el.quitCancel.focus();
  }

  function closeQuit() {
    el.overlay.hidden = true;
    const back = state.lastFocus;
    if (back && back !== document.body && document.contains(back) && typeof back.focus === "function") {
      back.focus();
    } else {
      el.quitBtn.focus();
    }
  }

  /* ================= PREFERENSI ================= */

  const modeList = (subject) => (subject === "eng" ? MODE_ENG : MODE_MATH);

  // Jenis soal yang terbatas kelasnya hanya ditawarkan di kelas itu.
  const modeBoleh = (mode, grade) => {
    const daftar = MODE_GRADE[mode];
    return !daftar || daftar.includes(grade);
  };

  // Label tombol bantuan mengikuti pelajaran yang sedang dimainkan.
  const aidLabel = () => (state.subject === "eng" ? "Buka bantuan kata" : "Buka bantuan hitung");

  function setSubject(next) {
    if (next === state.subject) return;
    state.modes[state.subject] = state.mode;
    state.subject = next;
    state.mode = state.modes[next] || modeList(next)[0];
    savePrefs();
    syncInputs();
    el.aidBtn.textContent = state.subject === "eng" ? "Bantuan kata" : "Bantuan hitung";
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        "petualangan-angka",
        JSON.stringify({
          subject: state.subject,
          grade: state.grade,
          mode: state.mode,
          modes: state.modes,
          hero: state.hero,
          streak: state.streak,
        }),
      );
    } catch (err) {
      /* localStorage diblokir, lanjut tanpa menyimpan */
    }
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem("petualangan-angka");
      if (!raw) return;
      const prefs = JSON.parse(raw);

      if (prefs.subject === "eng" || prefs.subject === "mtk") state.subject = prefs.subject;

      if (prefs.modes && typeof prefs.modes === "object") {
        Object.keys(state.modes).forEach((key) => {
          if (modeList(key).includes(prefs.modes[key])) state.modes[key] = prefs.modes[key];
        });
      }

      const grade = Number(prefs.grade);
      if (grade >= 1 && grade <= 6) state.grade = grade;

      // mode lama (sebelum ada dua pelajaran) tetap dipakai kalau cocok
      const mode = prefs.mode;
      if (modeList(state.subject).includes(mode)) state.modes[state.subject] = mode;
      state.mode = state.modes[state.subject];

      if (Object.prototype.hasOwnProperty.call(FIGHTERS, prefs.hero)) state.hero = prefs.hero;
      const streak = Number(prefs.streak);
      if (Number.isInteger(streak) && streak >= 0 && streak <= STREAK_MAX) state.streak = streak;
    } catch (err) {
      /* data rusak, pakai bawaan */
    }
  }

  function syncInputs() {
    // Kalau pilihan tersimpan tidak berlaku untuk kelas ini, kembali ke campur.
    if (!modeBoleh(state.modes.mtk, state.grade)) {
      state.modes.mtk = "campur";
      if (state.subject === "mtk") state.mode = "campur";
      savePrefs();
    }
    el.gradeInputs.forEach((input) => {
      input.checked = Number(input.value) === state.grade;
    });
    el.subjectInputs.forEach((input) => {
      input.checked = input.value === state.subject;
    });
    el.modeInputs.forEach((input) => {
      const cocok =
        input.name === (state.subject === "eng" ? "mode-eng" : "mode-mtk") &&
        input.value === state.mode;
      input.checked = cocok;
      // tombol jenis soal yang tidak ada di kelas ini disembunyikan
      const label = input.closest(".tile");
      if (label) label.hidden = !modeBoleh(input.value, state.grade);
    });
    el.groupMtk.hidden = state.subject !== "mtk";
    el.groupEng.hidden = state.subject !== "eng";
    el.aidBtn.textContent = state.subject === "eng" ? "Bantuan kata" : "Bantuan hitung";
  }

  function bindInputs() {
    el.gradeInputs.forEach((input) => {
      input.addEventListener("change", () => {
        state.grade = Number(input.value);
        syncInputs();
        savePrefs();
      });
    });
    el.subjectInputs.forEach((input) => {
      input.addEventListener("change", () => setSubject(input.value));
    });
    el.modeInputs.forEach((input) => {
      input.addEventListener("change", () => {
        state.mode = input.value;
        state.modes[state.subject] = input.value;
        savePrefs();
      });
    });
  }

  /* ================= EVENT ================= */

  el.toSelect.addEventListener("click", goSelect);
  el.selectBack.addEventListener("click", goHome);
  el.duelBtn.addEventListener("click", startDuel);
  el.againBtn.addEventListener("click", () => {
    rollEnemy();
    startDuel();
  });
  el.homeBtn.addEventListener("click", () => {
    buildFighterCards();
    rollEnemy();
    renderPreview();
    showScreen("home");
  });
  el.skipBtn.addEventListener("click", skipQuestion);
  el.aidBtn.addEventListener("click", toggleAid);
  el.quitBtn.addEventListener("click", openQuit);
  el.quitCancel.addEventListener("click", closeQuit);
  el.quitConfirm.addEventListener("click", () => {
    closeQuit();
    goHome();
  });
  el.overlay.addEventListener("click", (event) => {
    if (event.target === el.overlay) closeQuit();
  });

  window.addEventListener("resize", () => {
    sizeBurst();
    layoutFighters();
    // kanvas aura ikut ukuran arena, jadi disiapkan ulang saat layar berubah
    if (aura.nyala && siapkanAura()) {
      aura.terakhir = 0;
      gambarAura(performance.now());
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!el.overlay.hidden) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeQuit();
      }
      if (event.key === "Tab") {
        const buttons = [el.quitCancel, el.quitConfirm];
        const index = buttons.indexOf(document.activeElement);
        event.preventDefault();
        const next = event.shiftKey ? index - 1 : index + 1;
        buttons[(next + buttons.length) % buttons.length].focus();
      }
      return;
    }

    const screen = activeScreen();

    if (screen === "battle") {
      if (event.key === "Escape") {
        event.preventDefault();
        openQuit();
        return;
      }
      if (state.locked || state.over) return;
      const slot = Number(event.key) - 1;
      if (slot >= 0 && slot < 4) {
        const btn = el.answers.children[slot];
        if (btn && !btn.disabled) btn.click();
      }
    }
  });

  /* ================= MULAI ================= */

  loadPrefs();
  bindInputs();
  syncInputs();
  buildFighterCards();
  rollEnemy();
  renderPreview();
  sizeBurst();
})();

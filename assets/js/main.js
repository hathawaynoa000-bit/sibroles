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
  const TOTAL_BASE = 12;
  const TOTAL_STEP = 2;
  const TOTAL_MAX = 20;
  const DOT_LIMIT = 60;
  const HERO_HP = 120;
  const DMG_BASE = 10;
  const DMG_COMBO = 2;
  const DMG_SKIP = 10;
  const BOSS_HP_STEP = 0.5;
  const BOSS_DMG_STEP = 1;
  const HERO_DMG_STEP = 2;
  const STREAK_MAX = 4;

  const MODE_IDS = ["tambah", "kurang", "kali", "bagi", "campur"];

  // Batas angka per kelas: add/sub untuk penjumlahan-pengurangan,
  // mul/div untuk tabel perkalian dan pembagian.
  const LEVEL = {
    1: { add: 10, sub: 10, mul: 5, div: 4, twoDigit: false, advanced: false },
    2: { add: 20, sub: 20, mul: 6, div: 6, twoDigit: false, advanced: false },
    3: { add: 50, sub: 50, mul: 10, div: 10, twoDigit: false, advanced: false },
    4: { add: 100, sub: 100, mul: 10, div: 10, twoDigit: true, advanced: false },
    5: { add: 500, sub: 500, mul: 12, div: 12, twoDigit: true, advanced: false },
    6: { add: 1000, sub: 1000, mul: 20, div: 15, twoDigit: true, advanced: true },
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
  };

  const SPRITE_DIR = "assets/sprites/";
  const ANIM_MS = { idle: 120, attack: 80, hurt: 85, die: 120 };

  const FIGHTERS = {
    pedang: { name: "Satria Pedang", meta: "pedang dan perisai", sheet: "hero-pedang" },
    kapak: { name: "Satria Kapak", meta: "kapak besar", sheet: "hero-kapak" },
    tombak: { name: "Satria Tombak", meta: "tombak dan perisai", sheet: "hero-tombak" },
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
  ];

  const state = {
    grade: 3,
    mode: "campur",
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
    modeInputs: [...document.querySelectorAll('input[name="mode"]')],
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

  /* ================= SOAL ================= */

  function makeAdd(d) {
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

  function makeQuestion(grade, mode) {
    const d = LEVEL[grade];
    if (mode === "tambah") return makeAdd(d);
    if (mode === "kurang") return makeSub(d);
    if (mode === "kali") return makeMul(d);
    if (mode === "bagi") return makeDiv(d);

    const pool = [makeAdd, makeSub, makeMul, makeDiv];
    if (d.advanced) pool.push(makeSquare, makeSquare, makePercent, makeMixed, makeMixed);
    return pick(pool)(d);
  }

  function makeOptions(answer) {
    const set = new Set([answer]);
    const offsets = shuffle([1, -1, 2, -2, 3, -3, 4, -4, 10, -10, 20, -20]);
    for (const off of offsets) {
      if (set.size >= 4) break;
      const v = answer + off;
      if (v >= 0 && Number.isInteger(v)) set.add(v);
    }
    let extra = 5;
    while (set.size < 4) {
      if (!set.has(answer + extra)) set.add(answer + extra);
      extra++;
    }
    return shuffle([...set]);
  }

  /* ================= LAYAR ================= */

  function showScreen(name) {
    Object.entries(el.screens).forEach(([key, section]) => {
      section.classList.toggle("is-active", key === name);
    });
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function activeScreen() {
    return Object.entries(el.screens).find(([, section]) => section.classList.contains("is-active"))[0];
  }

  /* ================= PILIH ================= */

  function buildFighterCards() {
    el.fighterCards.textContent = "";
    Object.entries(FIGHTERS).forEach(([id, fighter]) => {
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

    el.verdict.textContent = "";
    el.verdict.className = "verdict";
    el.roundCount.textContent = `soal ${state.index + 1} dari ${state.total}`;

    renderEquation(q);
    renderAnswers(q);
    buildAid(q);
  }

  function renderEquation(q) {
    el.equation.textContent = "";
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
    makeOptions(q.answer).forEach((value, i) => {
      const btn = node("button", "answer", String(value));
      btn.type = "button";
      btn.dataset.value = String(value);
      btn.dataset.key = String(i + 1);
      btn.setAttribute("aria-label", `Jawaban ${value}`);
      btn.addEventListener("click", () => answer(btn, value));
      el.answers.appendChild(btn);
    });
  }

  /* ================= JAWAB ================= */

  function answer(btn, value) {
    if (state.locked || state.over) return;
    const q = state.current;
    const isCorrect = value === q.answer;

    state.locked = true;
    state.log.push({ expr: q.expr, answer: q.answer, chosen: value });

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
      setVerdict(
        "ok",
        "Tepat",
        state.run > 1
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
      setVerdict("bad", "Belum tepat", `Kamu kena ${damage}. Buka bantuan hitung kalau ragu.`);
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
    state.log.push({ expr: q.expr, answer: q.answer, chosen: null });

    el.answers.querySelectorAll(".answer").forEach((b) => {
      b.disabled = true;
    });

    state.heroHp = Math.max(0, state.heroHp - DMG_SKIP);
    setHp("hero");
    floatNumber("hero", `−${DMG_SKIP}`);
    setVerdict("bad", "Dilewati", `Kamu kehilangan ${DMG_SKIP} nyawa.`);

    window.setTimeout(afterRound, 1500);
  }

  function setVerdict(kind, tag, text) {
    el.verdict.className = `verdict is-on verdict--${kind}`;
    el.verdict.textContent = "";
    el.verdict.appendChild(node("span", "tag", tag));
    el.verdict.appendChild(document.createTextNode(text));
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

  function buildSteps(q) {
    el.aidHint.textContent = "Kerjakan berurutan dari langkah pertama.";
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

    const copy = {
      menang: `Bos tingkat ${state.bossLevel} tumbang. Duel berikutnya bosnya lebih besar: nyawanya bertambah dan jumlah soalnya lebih banyak.`,
      kalah:
        "Nyawamu habis lebih dulu, jadi tingkat bos kembali ke satu. Buka bantuan hitung saat ragu, lalu coba lagi.",
      seri: "Soal sudah habis dan sisa nyawa kalian hampir sama. Ulangi duel untuk menentukan pemenang.",
    };

    el.resStamp.textContent = outcome === "menang" ? "Menang" : outcome === "kalah" ? "Kalah" : "Seri";
    el.resStamp.className = `stamp${outcome === "kalah" ? " stamp--lose" : outcome === "seri" ? " stamp--draw" : ""}`;
    el.resultCopy.textContent = copy[outcome];

    el.reviewList.textContent = "";
    state.log.forEach((entry) => {
      const li = node("li");
      li.appendChild(node("span", "review__eq", `${entry.expr} = ?`));
      if (entry.chosen === null) {
        li.appendChild(node("span", "review__mark review__mark--bad", "dilewati"));
      } else if (entry.chosen === entry.answer) {
        li.appendChild(node("span", "review__mark review__mark--ok", "tepat"));
      } else {
        li.appendChild(node("span", "review__mark review__mark--bad", `kamu pilih ${entry.chosen}`));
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
    for (let i = 0; i < state.total; i++) {
      state.questions.push(makeQuestion(state.grade, state.mode));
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

  function savePrefs() {
    try {
      localStorage.setItem(
        "petualangan-angka",
        JSON.stringify({
          grade: state.grade,
          mode: state.mode,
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
      const grade = Number(prefs.grade);
      if (grade >= 1 && grade <= 6) state.grade = grade;
      if (MODE_IDS.includes(prefs.mode)) state.mode = prefs.mode;
      if (Object.prototype.hasOwnProperty.call(FIGHTERS, prefs.hero)) state.hero = prefs.hero;
      const streak = Number(prefs.streak);
      if (Number.isInteger(streak) && streak >= 0 && streak <= STREAK_MAX) state.streak = streak;
    } catch (err) {
      /* data rusak, pakai bawaan */
    }
  }

  function syncInputs() {
    el.gradeInputs.forEach((input) => {
      input.checked = Number(input.value) === state.grade;
      input.addEventListener("change", () => {
        state.grade = Number(input.value);
        savePrefs();
      });
    });
    el.modeInputs.forEach((input) => {
      input.checked = input.value === state.mode;
      input.addEventListener("change", () => {
        state.mode = input.value;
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
  syncInputs();
  buildFighterCards();
  rollEnemy();
  renderPreview();
  sizeBurst();
})();

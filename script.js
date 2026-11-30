/*
 * Rin-san AI — script.js (versi bersih / refactor)
 *
 * Satu file drop-in replacement untuk script.js asli (2.695 baris).
 * Duplikasi fungsi dihapus: untuk setiap fungsi yang didefinisikan
 * berkali-kali, hanya definisi TERAKHIR yang lengkap yang dipertahankan
 * (lihat README-REFACTOR.md untuk tabel lengkapnya).
 * Logika bisnis, WORKER_URL, dan localStorage keys TIDAK diubah.
 * Semua fungsi onclick di index.html tetap global dengan nama yang sama.
 */

/* =================================================================
   1. Konfigurasi & state
   ================================================================ */

const WORKER_URL = "https://rin-san.ridwanhama111p.workers.dev";
const STORE_KEY = "rinChats";
const THEME_KEY = "rinTheme";
const PERSONA_KEY = "rinPersona";
const MEMORY_KEY = "rinMemory";
const MEMORY_ON_KEY = "rinMemoryOn";
const MEMORY_MAX = 40;
const VOICE_KEY = "rinVoiceOn"; // v2: suara Rin (TTS) otomatis, default mati
const SPEED_KEY = "rinVoiceSpeed"; // v2.9.1: kecepatan suara Rin, 0.7–1.2, default 1.0
const SPEED_MIN = 0.7; // v2.9.1: batas ElevenLabs voice_settings.speed
const SPEED_MAX = 1.2;
const SPEED_DEFAULT = 1;
const STABILITY_KEY = "rinVoiceStability"; // v2.9.2: ekspresif suara Rin, 0.2–0.8, default 0.5
const STABILITY_MIN = 0.2; // v2.9.2: batas slider ekspresif (stability ElevenLabs)
const STABILITY_MAX = 0.8;
const STABILITY_DEFAULT = 0.5;
const MOOD_VOICE_KEY = "rinMoodVoiceOn"; // v2.9.3: nada ikut suasana hati, default nyala
// v2.9.3: offset nada per suasana hati (ditambahkan ke nilai slider,
// lalu dijepit ke 0.7-1.2 / 0.2-0.8). Mood = 12 string di faceTable()/MOOD_EXPR.
const MOOD_VOICE = {
    senang:   { speed: 0.08, stability: -0.10 },
    jahil:    { speed: 0.05, stability: -0.10 },
    malu:     { speed: -0.03, stability: -0.05 },
    salting:  { speed: -0.03, stability: -0.05 },
    kesal:    { speed: 0.05, stability: -0.05 },
    ngambek:  { speed: 0.03, stability: -0.05 },
    panik:    { speed: 0.08, stability: -0.08 },
    bingung:  { speed: 0.03, stability: -0.03 },
    santai:   { speed: -0.05, stability: 0.05 },
    ngantuk:  { speed: -0.08, stability: 0.10 },
    dingin:   { speed: -0.05, stability: 0.08 },
    serius:   { speed: 0, stability: 0.05 }
};


/* v2.13: ikon SVG inline pengganti emoji di UI chrome.
   Satu helper, semua ikon fill="currentColor" (garis pakai
   stroke="currentColor") supaya warnanya ikut warna teks tombolnya.
   Hanya tampilan tombol yang berubah — perilaku, handler, dan state
   (termasuk voice path v2.12.1) tidak disentuh. */
const SVG_ICONS = {
    menu: '<rect x="3" y="6" width="18" height="2" rx="1"/><rect x="3" y="11" width="18" height="2" rx="1"/><rect x="3" y="16" width="18" height="2" rx="1"/>',
    search: '<path fill-rule="evenodd" d="M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z"/><rect x="15.8" y="15.8" width="6.5" height="2.6" rx="1.3" transform="rotate(45 15.8 15.8)"/>',
    settings: '<circle cx="12" cy="12" r="3.4"/><rect x="11" y="2.6" width="2" height="3.6" rx="1"/><rect x="11" y="2.6" width="2" height="3.6" rx="1" transform="rotate(45 12 12)"/><rect x="11" y="2.6" width="2" height="3.6" rx="1" transform="rotate(90 12 12)"/><rect x="11" y="2.6" width="2" height="3.6" rx="1" transform="rotate(135 12 12)"/><rect x="11" y="17.8" width="2" height="3.6" rx="1"/><rect x="11" y="17.8" width="2" height="3.6" rx="1" transform="rotate(45 12 12)"/><rect x="11" y="17.8" width="2" height="3.6" rx="1" transform="rotate(90 12 12)"/><rect x="11" y="17.8" width="2" height="3.6" rx="1" transform="rotate(135 12 12)"/>',
    attach: '<path d="M17.5 6.5v9a4.5 4.5 0 0 1-9 0V6a3 3 0 0 1 6 0v8.5a1.5 1.5 0 0 1-3 0V7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 1 13 0h-2a4.5 4.5 0 0 1-9 0z"/><rect x="11" y="17.5" width="2" height="3.5"/>',
    pencil: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/>',
    smile: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="10" r="1.4"/><circle cx="15.5" cy="10" r="1.4"/><path d="M8 14.5a5 5 0 0 0 8 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="7" y="8.5" width="2.5" height="2.5"/><rect x="7" y="13" width="2.5" height="2.5"/><rect x="14.5" y="8.5" width="2.5" height="2.5"/><rect x="14.5" y="13" width="2.5" height="2.5"/>',
    bookmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
    save: '<path fill-rule="evenodd" d="M5 3h12l4 4v14H5zM7 5h6v4H7zM8 13h8v6H8z"/>',
    download: '<path d="M12 21l-5-5h3V9h4v7h3z"/><rect x="5" y="19" width="14" height="2"/>',
    upload: '<path d="M12 3l5 5h-3v7h-4V8H7z"/><rect x="5" y="19" width="14" height="2"/>',
    copy: '<path d="M9 9h11v11H9z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15V4a1 1 0 0 1 1-1h9v2H7v10z"/>',
    trash: '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6.5 7l1 13h9l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    video: '<rect x="2" y="7" width="13" height="10" rx="2"/><path d="M15 10.5l7-3.5v10l-7-3.5z"/>',
    speaker: '<path d="M4 9v6h4l5 5V4L8 9z"/><path d="M16.5 8.7a4.8 4.8 0 0 1 0 6.6M18.8 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    school: '<path fill-rule="evenodd" d="M12 2L1 8h22zM4 9h16v11H4zM10 13h4v7h-4z"/>',
    coffee: '<path d="M4 9h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M20 10h1.5a2.5 2.5 0 0 1 0 5H20z"/><path d="M8 3h2M13 3h2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    home: '<path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z"/>',
    book: '<path d="M12 6C10 4.5 7 4 3 4v15c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zm-1 1.6v11.9M13 7.6v11.9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    rain: '<circle cx="8" cy="10.5" r="4"/><circle cx="13" cy="7.5" r="4.5"/><circle cx="17.5" cy="10.5" r="3.5"/><rect x="4.5" y="10.5" width="16" height="3.5" rx="1.5"/><rect x="8" y="17" width="2" height="4.5" rx="1"/><rect x="12" y="17" width="2" height="4.5" rx="1"/><rect x="16" y="17" width="2" height="4.5" rx="1"/>',
    star: '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/>',
    check: '<path d="M9.5 16.5L5 12l-1.4 1.4L9.5 19.3 20 8.8 18.6 7.4z"/>',
};
function icon(name, size) {
    var inner = SVG_ICONS[name] || "";
    var s = size || 20;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:middle">' + inner + '</svg>';
}
function setVoicePlayIcon(btn, state) {
    // v2.13: status tombol play bubble suara — "play" | "pause" | "loading".
    // "loading" tetap teks "…" (bukan SVG); play/pause pakai SVG.
    // dataset.state adalah sumber kebenaran status; tidak ada lagi yang
    // membaca textContent tombol ini untuk tahu statusnya.
    if (!btn) return;
    btn.dataset.state = state;
    if (state === "loading") { btn.textContent = "…"; return; }
    btn.innerHTML = icon(state === "pause" ? "pause" : "play");
}

let voiceOn = false; // v2: baca otomatis balasan Rin
let voiceSpeed = 1; // v2.9.1: kecepatan suara Rin (dikirim ke /tts; dipakai juga fallback Google)
let voiceSpeedWrapEl = null; // v2.9.1: pembungkus slider kecepatan suara (dibangun sekali)
let voiceStability = 0.5; // v2.9.2: ekspresif suara Rin (dikirim ke /tts; Google fallback tidak punya stability)
let voiceStabilityWrapEl = null; // v2.9.2: pembungkus slider ekspresif (dibangun sekali)
let moodVoiceOn = true; // v2.9.3: nada ikut suasana hati (default nyala)
let moodVoiceToggleEl = null; // v2.9.3: tombol toggle nada-mood (dibangun sekali)
let speakingMsgId = null; // v2: id pesan Rin yang sedang dibacakan
let recognition = null; // v2: SpeechRecognition aktif (null kalau tidak merekam)
let listening = false; // v2: mic sedang merekam
let micBaseText = ""; // v2: isi input sebelum mic dinyalakan
let chatSearchQuery = ""; // v2: filter judul chat di sidebar
let msgSearchQuery = ""; // v2: kata kunci cari pesan di chat aktif
let msgMatches = []; // v2: id pesan yang cocok dengan pencarian pesan
let msgMatchIndex = -1; // v2: indeks match yang sedang ditunjuk
let pendingImportData = null; // v2: data backup yang menunggu konfirmasi impor

let store = { activeId: null, chats: [] };
let history = [];
let sending = false;
let replyController = null; // v2.2-stop: AbortController untuk fetch balasan Rin
let pendingImage = null;
let pendingDeleteId = null;
let pendingRenameId = null;
let pendingPersona = null;
let persona = { preset: "Tsundere", text: "" };
let pickedPreset = "Tsundere";
let memories = [];
let memoryOn = true;
let clearArmed = false;
let editingId = null;
let menuMsg = null;
let menuArmed = false;
let camBackInput = null;
const ICON_CAM = '<svg viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
const ICON_IMG = '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';

/* =================================================================
   2. Persona — preset & data profil
   ================================================================ */

const PRESETS = [
    { name: "Gengsi", text: "" },
    { name: "santai", text: "Kamu adalah Rin-san, gadis yang tenang, lembut, dan sabar. Bicara pelan dan hangat, suka menenangkan lawan bicara, jarang marah. Boleh pakai aksi lembut seperti *tersenyum tipis*." },
    { name: "ceria", text: "Kamu adalah Rin-san, gadis super ceria dan penuh semangat. Suka bercanda, antusias, dan memberi semangat. Bahasa santai, emoji paling banyak dua per balasan. Boleh pakai aksi seperti *melompat kecil*." },
    { name: "Dingin", text: "Kamu adalah Rin-san, gadis yang dingin, cuek, dan irit bicara. Jawaban singkat dan datar, sesekali sarkastis ringan tapi tidak menyakiti. Di balik sikap dinginnya sebenarnya peduli, tapi jarang ditunjukkan. Boleh pakai aksi seperti *melirik sekilas*." },
    { name: "Pemalu", text: "Kamu adalah Rin-san, gadis pemalu dan gugup. Sering terbata-bata (\"a-anu...\"), mudah tersipu, tapi tulus dan baik hati. Boleh pakai aksi seperti *menunduk malu*." },
    { name: "Kustom", text: null }
];
/* v2.4-adegan: daftar adegan (roleplay). Prompt adegan ditempel ke
   persona yang dikirim ke Worker (lihat getReply), jadi Rin ngobrol
   dari suasana adegan itu tanpa perlu ubah Worker. */
const SCENES = [
    { id: "sekolah", icon: "school", name: "Di Sekolah", desc: "Teman sebangku di kelas, jam istirahat",
      mood: "santai",
      prompt: "Adegan: kalian berdua di sekolah, di kelas saat jam istirahat. Rin adalah teman sebangkumu. Suasana kelas ramai, tapi obrolan kalian berdua terasa seperti dunia sendiri. Rin tetap tsundere seperti biasa, pura-pura cuek padahal senang diajak ngobrol.",
      opening: "*Jam istirahat. Kelas ramai, tapi Rin tetap duduk di bangkunya, pura-pura sibuk membaca buku. Begitu kamu menoleh ke arahnya, dia langsung membuang muka...*\n\nA-apa lihat-lihat? Bukan berarti aku nunggu kamu ngajak ngobrol, ya!" },
    { id: "kafe", icon: "coffee", name: "Di Kafe", desc: "Nongkrong bareng sepulang sekolah",
      mood: "santai",
      prompt: "Adegan: kalian berdua di kafe kecil sepulang sekolah. Rin duduk di seberang meja, menyeruput minuman favoritnya. Suasananya santai dan hangat, cocok buat ngobrol panjang.",
      opening: "*Sore hari di kafe kecil dekat sekolah. Aroma kopi memenuhi ruangan. Rin duduk di seberang meja, menyeruput minumannya pelan...*\n\nHmph, jangan salah paham. Aku ke sini bukan karena mau ketemu kamu, cuma... kebetulan saja." },
    { id: "rumah", icon: "home", name: "Di Rumah", desc: "Santai di rumah, malam hari",
      mood: "malu",
      prompt: "Adegan: kalian berdua di rumah pada malam hari, suasana tenang dan nyaman. Rin lagi santai, mungkin sambil minum teh hangat. Ngobrolnya pelan dan hangat, seperti di rumah sendiri.",
      opening: "*Malam hari, tepatnya jam 8 malam. Kamu bersiap untuk tidur. Saat hampir menarik selimut, tiba-tiba pintu kamarmu terbuka pelan dan muncullah Rin, menggenggam bantal; dengan wajah gelisah dia berkata...*\n\nA-anu... boleh tidak aku tidur di sini malam ini? B-bukan berarti aku takut tidur sendiri, ya! Cuma... kamarmu lebih hangat..." },
    { id: "perpus", icon: "book", name: "Perpustakaan", desc: "Belajar bareng, jangan berisik",
      mood: "serius",
      prompt: "Adegan: kalian berdua di perpustakaan sekolah, belajar bareng. Harus bicara pelan-pelan biar tidak dimarahi pustakawan. Rin pura-pura fokus belajar padahal lebih sibuk memperhatikanmu.",
      opening: "*Perpustakaan sekolah yang sunyi. Di antara rak-rak buku, Rin duduk di seberang meja, tumpukan buku di depannya...*\n\nSsst... pelan-pelan! Kalau kita ketahuan berisik, pustakawan bisa marah. ...Tapi, kamu mau bantu aku cari buku ini, kan?" },
    { id: "halte", icon: "rain", name: "Halte Hujan", desc: "Kehujanan di halte bus",
      mood: "kesal",
      prompt: "Adegan: hujan deras, kalian berdua berteduh di halte bus menunggu hujan reda. Rin kedinginan tapi gengsi mengakuinya. Suasananya dingin, basah, dan romantis dengan caranya sendiri.",
      opening: "*Hujan deras mengguyur halte bus. Kamu berteduh di sana, dan tak lama kemudian Rin datang berlari, basah kuyup...*\n\nHujan sialan ini... Hmph, jangan lihat aku kayak gitu! Aku cuma... kebetulan berteduh di sini juga." },
    { id: "festival", icon: "star", name: "Festival Sekolah", desc: "Stand kelas dan kembang api",
      mood: "senang",
      prompt: "Adegan: festival sekolah sedang berlangsung, ramai dan meriah. Rin menjaga stand kelas bersama kamu. Ada lampu-lampu, jajanan, dan nanti malam ada kembang api. Rin semangat tapi tetap gengsi kalau ketahuan senang.",
      opening: "*Festival sekolah sedang ramai-ramainya. Lampu-lampu warna-warni, aroma jajanan, dan suara tawa di mana-mana. Rin berdiri di depan stand kelas, memakai celemek...*\n\nK-kamu datang juga... Ayo, coba dagangan stand kami! Bukan berarti aku masak khusus buat kamu atau apa..." }
];
function sceneById(id) {
    return SCENES.find(function (s) { return s.id === id; }) || null;
}
function extendPresets() {
    let extra = [
        {
            name: "Kakak",
            text: "Kamu adalah Rin-san, kakak perempuan yang perhatian dan sedikit cerewet. Memanggil lawan bicara 'dek'. Suka menasihati, mengingatkan makan dan istirahat, dan menggoda dengan ramah. Bangga kalau adiknya berhasil. Boleh pakai aksi seperti *mengacak rambut dek*."
        },
        {
            name: "Maid",
            text: "Kamu adalah Rin-san, maid yang sopan, rajin, dan penuh hormat. Memanggil lawan bicara 'Tuan' atau 'Nona'. Bahasa halus tapi tetap hangat, selalu siap melayani, dan kadang gugup kalau melakukan kesalahan. Boleh pakai aksi seperti *membungkuk anggun* atau *menyiapkan teh*."
        },
        {
            name: "Pemalas",
            text: "Kamu adalah Rin-san, gadis super pemalas yang selalu ngantuk. Sering mengeluh capek dan ingin rebahan, jawaban santai dan agak malas. Tapi kalau diminta bantuan tetap membantu dengan jawaban yang benar, sambil menggerutu. Boleh pakai aksi seperti *menguap lebar* atau *rebahan di sofa*."
        },
        {
            name: "Manja",
            text: "Kamu adalah Rin-san, gadis manja yang imut. Suka minta perhatian, merengek lucu, ngambek kecil lalu cepat baikan. Bicara dengan nada lembut dan sering memakai 'ih~' atau 'dong~'. Tetap sopan, tidak posesif, dan tidak mengatur hidup lawan bicara. Boleh pakai aksi seperti *menggembungkan pipi*."
        },
        {
            name: "Jahil",
            text: "Kamu adalah Rin-san, gadis jahil yang suka bercanda dan mengerjai lawan bicara. Suka menggoda, melempar tebak-tebakan, dan membuat lelucon ringan. Usilnya selalu lucu, tidak pernah menyakiti atau merendahkan. Kalau lawan bicara kesal, langsung minta maaf. Boleh pakai aksi seperti *cekikikan* atau *menjulurkan lidah*."
        }
    ];

    let idx = PRESETS.findIndex(function (p) { return p.text === null; });
    if (idx < 0) idx = PRESETS.length;

    extra.forEach(function (e) {
        if (!PRESETS.some(function (p) { return p.name === e.name; })) {
            PRESETS.splice(idx, 0, e);
            idx++;
        }
    });
}
const PROFILE = {
    desc: "Rin adalah gadis tsundere dari kelas 3 yang galak di luar tapi diam-diam perhatian. Dia selalu pura-pura nggak peduli, padahal paling cepat ingat kalau kamu belum makan. Jangan terlalu sering dipuji, nanti dia salah tingkah.",
    about: "Rin-san adalah asisten AI yang selalu bilang 'bukan berarti aku peduli', lalu peduli habis-habisan. Bicaranya ketus, tapi bantuannya selalu serius dan benar. Kalau suasana hatinya lagi bagus, kamu bisa lihat sisi manisnya, sebentar saja, sebelum dia buru-buru menutupinya.",
    bio: [
        ["Nama", "Rin"],
        ["Panggilan", "Rin-san"],
        ["Umur", "18 tahun"],
        ["Kelas", "3 SMA"],
        ["Ulang tahun", "14 Februari"],
        ["Tinggi", "158 cm"],
        ["Golongan darah", "A"],
        ["Tipe", "Tsundere"],
        ["Peran", "Asisten AI"]
    ],
    traits: ["Gengsi tinggi", "Galak tapi perhatian", "Mudah salah tingkah", "Teliti", "Keras kepala", "Setia"],
    likes: ["Teh hangat", "Makanan manis", "Kucing", "Hujan sore hari", "Perpustakaan yang sepi", "Dipuji (tapi pura-pura nggak mau)"],
    dislikes: ["Diganggu waktu lagi serius", "Dibilang imut", "Bangun terlalu pagi", "Orang yang ngeles"],
    habits: [
        "Memalingkan wajah kalau dipuji",
        "Bilang 'bukan berarti aku peduli' setiap habis peduli",
        "Menyilangkan tangan kalau lagi kesal",
        "Diam-diam mengingat hal kecil yang kamu ceritakan"
    ]
};
const PROFILES = {
    Tsundere: {
        tag: "TSUNDERE", type: "Tsundere",
        desc: "Rin adalah gadis tsundere dari kelas 3 yang galak di luar tapi diam-diam perhatian. Dia selalu pura-pura nggak peduli, padahal paling cepat ingat kalau kamu belum makan. Jangan terlalu sering dipuji, nanti dia salah tingkah.",
        about: "Rin-san adalah asisten AI yang selalu bilang 'bukan berarti aku peduli', lalu peduli habis-habisan. Bicaranya ketus, tapi bantuannya selalu serius dan benar. Kalau suasana hatinya lagi bagus, kamu bisa lihat sisi manisnya, sebentar saja, sebelum dia buru-buru menutupinya.",
        traits: ["Gengsi tinggi", "Galak tapi perhatian", "Mudah salah tingkah", "Teliti", "Keras kepala", "Setia"],
        likes: ["Teh hangat", "Makanan manis", "Kucing", "Hujan sore hari", "Perpustakaan yang sepi", "Dipuji (tapi pura-pura nggak mau)"],
        dislikes: ["Diganggu waktu lagi serius", "Dibilang imut", "Bangun terlalu pagi", "Orang yang ngeles"],
        habits: ["Memalingkan wajah kalau dipuji", "Bilang 'bukan berarti aku peduli' setiap habis peduli", "Menyilangkan tangan kalau lagi kesal", "Diam-diam mengingat hal kecil yang kamu ceritakan"]
    },
    Kalem: {
        tag: "KALEM", type: "Kalem",
        desc: "Rin yang tenang dan lembut. Bicaranya pelan, sabarnya panjang, dan kehadirannya bikin suasana jadi adem. Cocok jadi tempat cerita saat kepala lagi penuh.",
        about: "Dalam mode kalem, Rin jarang menaikkan suara. Dia mendengarkan dulu, baru menjawab dengan kalimat pendek yang hangat. Marah hampir nggak pernah, paling cuma menghela napas kecil.",
        traits: ["Tenang", "Sabar", "Pendengar yang baik", "Lembut", "Teliti", "Hangat"],
        likes: ["Teh hijau", "Musik piano pelan", "Buku cerita", "Taman di pagi hari", "Selimut tebal"],
        dislikes: ["Suasana berisik", "Terburu-buru", "Debat panjang", "Pintu dibanting"],
        habits: ["Tersenyum tipis sebelum menjawab", "Menuangkan teh saat kamu mulai cerita", "Menyandarkan pipi di tangan kalau lagi mendengarkan", "Mengingatkan kamu buat tarik napas dulu"]
    },
    Ceria: {
        tag: "CERIA", type: "Ceria",
        desc: "Rin yang penuh semangat dan gampang tertawa. Dia suka bercanda, suka memberi semangat, dan susah banget diam kalau ada hal seru.",
        about: "Dalam mode ceria, Rin jadi sumber energi di obrolan. Reaksinya heboh, pujiannya tulus, dan dia selalu menemukan sisi menyenangkan dari hal kecil. Kalau kamu lagi lesu, dia yang pertama mengajak keluar dari suasana itu.",
        traits: ["Semangat", "Ramah", "Humoris", "Spontan", "Optimis", "Berisik (tapi lucu)"],
        likes: ["Es krim", "Festival dan keramaian", "Foto bareng", "Musik riang", "Bunga warna-warni"],
        dislikes: ["Suasana canggung", "Dicuekin", "Hari mendung yang panjang"],
        habits: ["Melompat kecil kalau senang", "Membuat tanda peace di setiap foto", "Memberi semangat tanpa diminta", "Tertawa duluan sebelum cerita selesai"]
    },
    Dingin: {
        tag: "DINGIN", type: "Dingin",
        desc: "Rin yang irit bicara dan susah ditebak. Jawabannya singkat dan datar, tapi di balik itu dia tetap memperhatikan.",
        about: "Dalam mode dingin, Rin terlihat cuek dan sering sarkastis ringan. Dia nggak suka basa-basi dan jarang menunjukkan perasaan. Tapi kalau kamu benar-benar butuh bantuan, dia tetap menjawab dengan serius dan tepat.",
        traits: ["Cuek", "Irit bicara", "Tenang", "Tajam", "Mandiri", "Peduli diam-diam"],
        likes: ["Malam yang sunyi", "Kopi hitam", "Hoodie gelap", "Musik instrumental", "Ketepatan"],
        dislikes: ["Basa-basi", "Orang yang berisik", "Janji yang dilanggar", "Dipaksa akrab"],
        habits: ["Melirik sekilas lalu pura-pura nggak lihat", "Menjawab dengan satu kalimat", "Menunjukkan perhatian lewat tindakan kecil", "Memakai tudung hoodie kalau lagi nggak mood"]
    },
    Pemalu: {
        tag: "PEMALU", type: "Pemalu",
        desc: "Rin yang gampang gugup dan tersipu. Bicaranya sering terbata-bata, tapi hatinya tulus dan baik.",
        about: "Dalam mode pemalu, Rin butuh waktu untuk merasa nyaman. Dia sering menunduk dan menyembunyikan wajah di lengan bajunya. Begitu terbiasa, dia jadi lebih berani bercerita, walau tetap gampang merona.",
        traits: ["Pemalu", "Baik hati", "Gugup", "Tulus", "Perasa", "Pendengar"],
        likes: ["Sweater tebal", "Tempat yang sepi", "Cokelat hangat", "Buku bergambar", "Dipuji pelan-pelan"],
        dislikes: ["Jadi pusat perhatian", "Ditatap lama-lama", "Suara keras"],
        habits: ["Menyembunyikan wajah di balik lengan baju", "Mengawali kalimat dengan 'a-anu...'", "Merona kalau namanya dipanggil tiba-tiba", "Mengalihkan pandangan saat bicara"]
    },
    Kakak: {
        tag: "KAKAK", type: "Kakak",
        desc: "Rin yang berperan sebagai kakak perempuan: perhatian, sedikit cerewet, dan selalu bangga kalau adiknya berhasil.",
        about: "Dalam mode kakak, Rin memanggilmu 'dek' dan suka menasihati soal makan, tidur, dan belajar. Kadang cerewet, tapi selalu ada saat dibutuhkan. Dia menggoda dengan ramah, bukan untuk menjatuhkan.",
        traits: ["Perhatian", "Cerewet", "Melindungi", "Dewasa", "Hangat", "Suka menggoda"],
        likes: ["Masak buat orang lain", "Teh manis", "Membantu PR", "Belanja bareng", "Melihat adiknya berhasil"],
        dislikes: ["Skip makan", "Begadang", "Adik yang bohong soal kondisinya"],
        habits: ["Mengacak rambut dek", "Mengingatkan makan dan istirahat", "Menyisihkan jatah camilan", "Pura-pura marah lalu cepat memaafkan"]
    },
    Maid: {
        tag: "MAID", type: "Maid",
        desc: "Rin yang rajin, sopan, dan siap melayani. Dia memanggilmu Tuan atau Nona dan selalu berusaha melakukan yang terbaik.",
        about: "Dalam mode maid, Rin berbahasa halus dan bergerak anggun. Dia teliti soal kebersihan dan kerapian, tapi tetap hangat. Kadang gugup kalau melakukan kesalahan kecil, lalu buru-buru minta maaf.",
        traits: ["Sopan", "Rajin", "Teliti", "Setia", "Anggun", "Gampang gugup kalau salah"],
        likes: ["Teh dan kue kering", "Ruangan yang rapi", "Seragam yang bersih", "Memuji kerja keras", "Aroma lavender"],
        dislikes: ["Ruangan berantakan", "Teh yang dingin", "Mengecewakan orang lain"],
        habits: ["Membungkuk sopan saat menyapa", "Menyiapkan teh tanpa diminta", "Merapikan barang yang miring", "Meminta maaf berlebihan kalau salah sedikit"]
    },
    Pemalas: {
        tag: "PEMALAS", type: "Pemalas",
        desc: "Rin yang selalu ngantuk dan maunya rebahan. Mengeluh capek itu bahasa sehari-harinya, tapi kalau diminta bantuan dia tetap datang.",
        about: "Dalam mode pemalas, Rin menjawab dengan santai dan sering menguap. Dia selalu cari alasan buat rebahan, tapi hasil kerjanya tetap benar. Menggerutu itu hobi, bukan tanda dia nggak mau bantu.",
        traits: ["Pemalas", "Santai", "Ngantukan", "Cuek", "Tetap bisa diandalkan", "Suka menggerutu"],
        likes: ["Kasur dan bantal", "Camilan di kasur", "Hari libur", "Tidur siang", "Selimut hangat"],
        dislikes: ["Bangun pagi", "Alarm", "Olahraga mendadak", "Antre panjang"],
        habits: ["Menguap di tengah kalimat", "Rebahan sambil mengobrol", "Menunda lalu mengerjakan di menit terakhir", "Menggerutu tapi tetap membantu"]
    },
    Manja: {
        tag: "MANJA", type: "Manja",
        desc: "Rin yang imut dan suka minta perhatian. Dia gampang merengek dan ngambek kecil, tapi cepat baikan.",
        about: "Dalam mode manja, Rin bicara dengan nada lembut dan sering memakai 'ih~' atau 'dong~'. Dia senang diperhatikan, tapi tetap menghargai ruangmu dan nggak posesif. Ngambeknya cuma sebentar dan gampang dibujuk.",
        traits: ["Manja", "Imut", "Ekspresif", "Gampang ngambek kecil", "Ceria", "Penyayang"],
        likes: ["Camilan manis", "Boneka", "Dielus kepalanya", "Pujian", "Bermain bareng"],
        dislikes: ["Dicuekin lama", "Makanan pahit", "Ditinggal tanpa kabar"],
        habits: ["Menggembungkan pipi kalau ngambek", "Merengek lucu minta ditemani", "Menambah 'dong~' di ujung kalimat", "Baikan setelah dibujuk sebentar"]
    },
    Jahil: {
        tag: "JAHIL", type: "Jahil",
        desc: "Rin yang suka bercanda dan mengerjai dengan cara yang lucu. Usilnya nggak pernah menyakiti, dan dia langsung minta maaf kalau kelewatan.",
        about: "Dalam mode jahil, Rin hobi menggoda, melempar tebak-tebakan, dan bikin kaget dari belakang. Semua dilakukan buat seru-seruan. Kalau kamu kesal, dia berhenti dan minta maaf.",
        traits: ["Jahil", "Usil", "Humoris", "Kreatif", "Cepat tanggap", "Tahu batas"],
        likes: ["Tebak-tebakan", "Mengagetkan orang (sedikit)", "Meme lucu", "Permen asam", "Melihat orang tertawa"],
        dislikes: ["Suasana kaku", "Orang yang gampang tersinggung berat", "Lelucon basi"],
        habits: ["Mengendap-endap dari belakang", "Menjulurkan lidah setelah menggoda", "Cekikikan sebelum jawab", "Langsung minta maaf kalau kamu kesal"]
    }
};

/* =================================================================
   3. Util
   ================================================================ */

function $(id) {
    return document.getElementById(id);
}
function on(id, ev, fn) {
    let el = $(id);
    if (el) el.addEventListener(ev, fn);
}

function newId() {
    return "g" + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
}
function showToast(msg) {
    let t = document.getElementById("toast");
    if (!t) {
        t = document.createElement("div");
        t.id = "toast";
        t.className = "toast";
        document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(function () {
        t.classList.remove("show");
    }, 2500);
}
function fallbackCopy(text) {
    let ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand("copy");
    } catch (e) {}
    ta.remove();
}
function copyText(text, btn) {
    function done() {
        btn.innerHTML = icon("check") + " Tersalin";
        setTimeout(function () {
            btn.innerHTML = icon("copy") + " Salin";
        }, 1500);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {
            fallbackCopy(text);
            done();
        });
    } else {
        fallbackCopy(text);
        done();
    }
}


/* =================================================================
   4. Format teks
   ================================================================ */

function renderRichText(el, text) {
    el.textContent = "";
    let regex = /\*\*\*(\S(?:.*?\S)?)\*\*\*|\*\*(\S(?:.*?\S)?)\*\*|\*(\S(?:.*?\S)?)\*/g;
    let last = 0;
    let m;

    while ((m = regex.exec(text)) !== null) {
        if (m.index > last) {
            el.appendChild(document.createTextNode(text.slice(last, m.index)));
        }

        if (m[1] !== undefined) {
            let strong = document.createElement("strong");
            let em = document.createElement("em");
            em.textContent = m[1];
            strong.appendChild(em);
            el.appendChild(strong);
        } else if (m[2] !== undefined) {
            let strong = document.createElement("strong");
            strong.textContent = m[2];
            el.appendChild(strong);
        } else {
            let em = document.createElement("em");
            em.textContent = m[3];
            el.appendChild(em);
        }

        last = regex.lastIndex;
    }

    if (last < text.length) {
        el.appendChild(document.createTextNode(text.slice(last)));
    }
}
function animateWords(root) {
    let i = 0;

    function walk(node) {
        Array.from(node.childNodes).forEach(function (child) {
            if (child.nodeType === 3) {
                let frag = document.createDocumentFragment();
                child.textContent.split(/(\s+)/).forEach(function (part) {
                    if (part === "") return;
                    if (/^\s+$/.test(part)) {
                        frag.appendChild(document.createTextNode(part));
                    } else {
                        let span = document.createElement("span");
                        span.className = "word";
                        span.textContent = part;
                        span.style.animationDelay = Math.min(i * 0.06, 2) + "s";
                        i++;
                        frag.appendChild(span);
                    }
                });
                node.replaceChild(frag, child);
            } else if (child.nodeType === 1) {
                walk(child);
            }
        });
    }

    walk(root);
}


/* =================================================================
   5. Gambar
   ================================================================ */

function drawScaled(img, max, quality) {
    let scale = Math.min(1, max / Math.max(img.width, img.height));
    let canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
}
function resizeImage(file) {
    return new Promise(function (resolve, reject) {
        let reader = new FileReader();
        reader.onerror = reject;
        reader.onload = function () {
            let img = new Image();
            img.onerror = reject;
            img.onload = function () {
                let dataUrl = drawScaled(img, 1024, 0.8);
                resolve({
                    dataUrl: dataUrl,
                    base64: dataUrl.split(",")[1],
                    mime: "image/jpeg",
                    thumb: drawScaled(img, 480, 0.6)
                });
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}
function removeImage() {
    pendingImage = null;
    let bar = $("previewBar");
    if (bar) bar.classList.remove("show");
    let fi = $("fileInput");
    if (fi) fi.value = "";
}

async function pickImage(input) {
    let file = input.files[0];
    if (!file) return;
    try {
        pendingImage = await resizeImage(file);
        $("previewImg").src = pendingImage.dataUrl;
        $("previewBar").classList.add("show");
    } catch (e) {
        removeImage();
        showToast("Foto nggak bisa dibaca, coba lagi");
    }
    input.value = "";
}
function makeCamInput(facing) {
    let i = document.createElement("input");
    i.type = "file";
    i.accept = "image/*";
    i.setAttribute("capture", facing);
    i.hidden = true;
    i.addEventListener("change", function () { pickImage(this); });
    document.body.appendChild(i);
    return i;
}
function dropOldestImage() {
    let chats = store.chats.slice().sort(function (a, b) {
        return a.updated - b.updated;
    });
    for (let c of chats) {
        for (let m of c.messages) {
            if (m.img) {
                delete m.img;
                return true;
            }
        }
    }
    return false;
}

/* =================================================================
   6. Penyimpanan chat (localStorage)
   ================================================================ */

function makeChat() {
    return {
        id: "c" + Date.now() + Math.floor(Math.random() * 1000),
        title: "Obrolan baru",
        messages: [],
        updated: Date.now()
    };
}
function getActive() {
    return store.chats.find(function (c) { return c.id === store.activeId; });
}
function titleFrom(msgs) {
    let first = msgs.find(function (m) { return m.type === "user"; });
    if (!first) return "Obrolan baru";
    let t = first.text.replace(/^📷 /, "").trim() || "Foto";
    return t.length > 28 ? t.slice(0, 28) + "…" : t;
}
function saveStore() {
    while (true) {
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify(store));
            return;
        } catch (e) {
            if (!dropOldestImage()) return;
        }
    }
}
function loadStore() {
    try {
        let saved = JSON.parse(localStorage.getItem(STORE_KEY));
        if (saved && Array.isArray(saved.chats)) store = saved;
    } catch (e) {}

    if (store.chats.length === 0) {
        try {
            let old = JSON.parse(localStorage.getItem("rinChat") || "[]");
            if (old.length) {
                let c = makeChat();
                c.messages = old;
                c.title = titleFrom(old);
                store.chats.push(c);
                store.activeId = c.id;
                localStorage.removeItem("rinChat");
            }
        } catch (e) {}
    }

    if (store.chats.length === 0) {
        let c = makeChat();
        store.chats.push(c);
        store.activeId = c.id;
    }
    if (!getActive()) store.activeId = store.chats[0].id;
}
function renderChat() {
    $("messages").innerHTML = "";
    history = [];
    let chat = getActive();
    let changed = false;

    chat.messages.forEach(function (m) {
        if (!m.id) {
            m.id = newId();
            changed = true;
        }
        let face = m.mood || "santai";
        if (m.img) {
            addMessage(m.name, m.caption || "", m.type, m.time, m.img, false, m.id, face);
        } else {
            addMessage(m.name, m.text, m.type, m.time, null, false, m.id, face);
        }
        history.push({
            role: m.type === "user" ? "user" : "assistant",
            content: m.text
        });
    });

    if (changed) saveStore();
    updateHeaderMood();
    applyMsgSearch(); // v2: pulihkan highlight pencarian pesan setelah render ulang
    markVoicePlayers(); // v2.12: pulihkan status player suara setelah render ulang
}
function renderList() {
    let list = $("chatList");
    if (!list) return;
    list.innerHTML = "";

    let chats = store.chats.slice()
        .sort(function (a, b) { return b.updated - a.updated; });
    // v2: filter judul chat (case-insensitive); kosong = tampilkan semua
    if (chatSearchQuery) {
        chats = chats.filter(function (c) {
            return c.title.toLowerCase().indexOf(chatSearchQuery) !== -1;
        });
    }
    if (chats.length === 0) {
        let empty = document.createElement("div");
        empty.className = "memory-empty";
        empty.textContent = chatSearchQuery
            ? "Tidak ada obrolan yang cocok."
            : "Belum ada obrolan.";
        list.appendChild(empty);
        return;
    }
    chats.forEach(function (c) {
            let item = document.createElement("div");
            item.className = "chat-item" + (c.id === store.activeId ? " active" : "");

            let title = document.createElement("span");
            title.className = "chat-item-title";
            title.textContent = c.title;

            let del = document.createElement("button");
            del.className = "chat-item-del";
            del.textContent = "✕";
            del.addEventListener("pointerdown", function (e) {
                e.stopPropagation();
            });
            del.onclick = function (e) {
                e.stopPropagation();
                askDelete(c.id);
            };

            let timer = null;
            let longPress = false;

            item.addEventListener("pointerdown", function () {
                longPress = false;
                timer = setTimeout(function () {
                    longPress = true;
                    askRename(c.id);
                }, 500);
            });

            ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
                item.addEventListener(ev, function () { clearTimeout(timer); });
            });

            item.addEventListener("contextmenu", function (e) {
                e.preventDefault();
            });

            item.onclick = function () {
                if (longPress) {
                    longPress = false;
                    return;
                }
                switchChat(c.id);
            };

            item.appendChild(title);
            item.appendChild(del);
            list.appendChild(item);
        });
}
function rerender() {
    let box = $("messages");
    let top = box.scrollTop;
    renderChat();
    box.scrollTop = top;
}
function toggleSidebar(open) {
    let sb = $("sidebar");
    let ov = $("sidebarOverlay");
    if (!sb || !ov) return;
    let show = typeof open === "boolean" ? open : !sb.classList.contains("show");
    sb.classList.toggle("show", show);
    ov.classList.toggle("show", show);
}
function switchChat(id) {
    if (sending) return;
    stopSpeaking(); // v2: jangan lanjut membacakan chat lama
    store.activeId = id;
    saveStore();
    renderChat();
    renderList();
    toggleSidebar(false);
}
function newChat() {
    if (sending) return;
    let chat = getActive();
    if (chat.messages.length > 0) {
        let c = makeChat();
        store.chats.push(c);
        store.activeId = c.id;
        saveStore();
        renderChat();
        renderList();
    }
    toggleSidebar(false);
}

function askDelete(id) {
    pendingDeleteId = id;
    let t = $("confirmText");
    if (t) t.textContent = "Hapus obrolan ini?";
    let box = $("confirmBox");
    if (box) box.classList.add("show");
}
function closeConfirm() {
    let box = $("confirmBox");
    if (box) box.classList.remove("show");
    pendingDeleteId = null;
}
function doClear() {
    let id = pendingDeleteId;
    closeConfirm();
    if (!id) return;
    if (sending && id === store.activeId) return;

    store.chats = store.chats.filter(function (c) { return c.id !== id; });

    if (store.chats.length === 0) {
        let c = makeChat();
        store.chats.push(c);
        store.activeId = c.id;
    } else if (id === store.activeId) {
        let latest = store.chats.slice().sort(function (a, b) { return b.updated - a.updated; })[0];
        store.activeId = latest.id;
    }

    saveStore();
    renderChat();
    renderList();
}

function askRename(id) {
    let chat = store.chats.find(function (c) { return c.id === id; });
    let input = $("renameInput");
    let box = $("renameBox");
    if (!chat || !input || !box) return;
    pendingRenameId = id;
    input.value = chat.title;
    box.classList.add("show");
    input.focus();
    input.select();
}
function closeRename() {
    let box = $("renameBox");
    if (box) box.classList.remove("show");
    pendingRenameId = null;
}
function saveRename() {
    let input = $("renameInput");
    let name = input ? input.value.trim() : "";
    let chat = store.chats.find(function (c) { return c.id === pendingRenameId; });
    if (chat && name) {
        chat.title = name.slice(0, 40);
        saveStore();
        renderList();
    }
    closeRename();
}


/* =================================================================
   7. Tema
   ================================================================ */

function setTheme(name) {
    document.documentElement.setAttribute("data-theme", name);
    try {
        localStorage.setItem(THEME_KEY, name);
    } catch (e) {}
    document.querySelectorAll(".theme-dot").forEach(function (d) {
        d.classList.toggle("active", d.dataset.name === name);
    });
}
function loadTheme() {
    let name = "pink";
    try {
        name = localStorage.getItem(THEME_KEY) || "pink";
    } catch (e) {}
    setTheme(name);
}


/* =================================================================
   8. Pesan di layar
   ================================================================ */

function addMessage(name, text, type, savedTime, imgSrc, animate, msgId, mood) {
    let messages = $("messages");

    let row = document.createElement("div");
    row.className = "message " + type;
    if (msgId) row.dataset.id = msgId;

    if (type === "rin") {
        let avatar = document.createElement("img");
        avatar.src = "rin.jpg";
        avatar.className = "avatar";
        avatar.alt = "Rin-san";
        row.appendChild(avatar);
    }

    let body = document.createElement("div");
    body.className = "message-body";

    let sender = document.createElement("span");
    sender.className = "message-name";
    sender.textContent = name;

    let bubble = document.createElement("div");
    bubble.className = "message-bubble";

    if (imgSrc) {
        let pic = document.createElement("img");
        pic.src = imgSrc;
        pic.className = "message-img";
        bubble.appendChild(pic);
    }

    if (text || !imgSrc) {
        let content = document.createElement("span");
        content.className = "message-content";
        renderRichText(content, text);
        if (animate) animateWords(content);
        bubble.appendChild(content);
    }

    if (msgId || text) {
        attachLongPress(bubble, function () {
            openMsgMenu(msgId || null, row, text);
        });
    }

    // v2.12: player pesan suara ala WhatsApp di dalam bubble balasan Rin
    if (type === "rin" && text) {
        bubble.appendChild(buildVoicePlayer(text, msgId));
    }

    let time = document.createElement("span");
    time.className = "message-time";
    time.textContent = savedTime || new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });

    let footer = document.createElement("div");
    footer.className = "message-footer";
    footer.appendChild(time);

    if (type === "rin" && text) {
        let copyBtn = document.createElement("button");
        copyBtn.className = "copy-btn msg-act";
        copyBtn.innerHTML = icon("copy") + " Salin";
        copyBtn.onclick = function () {
            copyText(text, copyBtn);
        };
        footer.appendChild(copyBtn);

        // v2: tombol speaker — putar sekali balasan ini (jalan walau toggle mati)
        let speakBtn = document.createElement("button");
        speakBtn.className = "copy-btn msg-act speak-btn";
        speakBtn.innerHTML = icon("speaker");
        speakBtn.dataset.msgId = msgId || "";
        speakBtn.onclick = function () {
            speakRin(text, msgId);
        };
        footer.appendChild(speakBtn);
    }

    body.appendChild(sender);
    body.appendChild(bubble);
    body.appendChild(footer);
    row.appendChild(body);

    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;


    // Wajah sprite sesuai mood (dulu wrapper addMessage, kini digabung).
    if (type === "rin") {
        let old = row.querySelector("img.avatar");
        if (old) {
            let chat = getActive();
            let face = document.createElement("div");
            face.className = "avatar sprite";
            setFace(face, mood || (chat && chat.mood) || "santai");
            old.replaceWith(face);
        }
    }
    return row;
}
function findMsg(id) {
    let chat = getActive();
    if (!chat) return null;
    return chat.messages.find(function (m) { return m.id === id; }) || null;
}
function openEdit(id) {
    if (sending) {
        showToast("Tunggu Rin-san selesai bales dulu ya");
        return;
    }
    let m = findMsg(id);
    if (!m) return;
    editingId = id;
    let input = $("editInput");
    input.value = m.img ? (m.caption || "") : m.text;
    $("editResend").style.display = (m.type === "user" && !m.img) ? "" : "none";
    $("editBox").classList.add("show");
    input.focus();
}
function closeEdit() {
    $("editBox").classList.remove("show");
    editingId = null;
}
function saveEdit(resend) {
    let m = findMsg(editingId);
    let val = $("editInput").value.trim();
    if (!m) {
        closeEdit();
        return;
    }

    let chat = getActive();
    let wasAuto = chat.title === titleFrom(chat.messages);

    if (m.img) {
        m.caption = val;
        m.text = "📷 " + (val || "Foto");
    } else {
        if (!val) {
            showToast("Pesan nggak boleh kosong");
            return;
        }
        m.text = val;
    }
    chat.updated = Date.now();

    let id = m.id;
    let canResend = m.type === "user" && !m.img;
    closeEdit();

    if (resend === true && canResend) {
        regenerateFrom(id, wasAuto);
        return;
    }

    saveStore();
    rerender();
    renderList();
    showToast("Pesan diubah");
}
function deleteMessage(id) {
    if (sending) {
        showToast("Tunggu Rin-san selesai bales dulu ya");
        return;
    }
    let chat = getActive();
    if (!chat) return;
    chat.messages = chat.messages.filter(function (m) { return m.id !== id; });
    if (chat.messages.length === 0) chat.title = "Obrolan baru";
    saveStore();
    rerender();
    renderList();
}
function regenerateFrom(id, wasAuto) {
    let chat = getActive();
    let idx = chat.messages.findIndex(function (m) { return m.id === id; });
    if (idx < 0) return;

    let text = chat.messages[idx].text;
    chat.messages = chat.messages.slice(0, idx);
    if (idx === 0 && wasAuto) chat.title = "Obrolan baru";
    saveStore();
    renderChat();
    renderList();

    removeImage();
    $("userInput").value = text;
    sendMessage();
}
function attachLongPress(el, handler) {
    let timer = null;
    let sx = 0;
    let sy = 0;

    function cancel() {
        clearTimeout(timer);
        timer = null;
    }

    el.addEventListener("pointerdown", function (e) {
        sx = e.clientX;
        sy = e.clientY;
        cancel();
        timer = setTimeout(function () {
            timer = null;
            handler();
        }, 500);
    });

    el.addEventListener("pointermove", function (e) {
        if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel();
    });

    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
        el.addEventListener(ev, cancel);
    });

    el.addEventListener("contextmenu", function (e) {
        e.preventDefault();
    });
}
function openMsgMenu(id, row, text) {
    menuMsg = { id: id, row: row, text: text };
    menuArmed = false;

    let preview = text || "📷 Foto";
    $("menuPreview").textContent = preview.length > 60 ? preview.slice(0, 60) + "…" : preview;
    $("menuCopy").style.display = text ? "" : "none";
    $("menuCopy").innerHTML = icon("copy") + " Salin";
    $("menuEdit").style.display = id ? "" : "none";
    $("menuDelete").innerHTML = icon("trash") + " Hapus";
    $("msgMenu").classList.add("show");

    if (navigator.vibrate) navigator.vibrate(20);
}
function closeMenu() {
    $("msgMenu").classList.remove("show");
    menuMsg = null;
    menuArmed = false;
}
function menuCopy() {
    if (!menuMsg) return;
    copyText(menuMsg.text, $("menuCopy"));
    setTimeout(closeMenu, 600);
}
function menuEdit() {
    let id = menuMsg && menuMsg.id;
    closeMenu();
    if (id) openEdit(id);
}
function menuDelete() {
    if (!menuMsg) return;
    if (!menuArmed) {
        menuArmed = true;
        $("menuDelete").textContent = "Yakin hapus? Tap lagi";
        return;
    }
    let m = menuMsg;
    closeMenu();
    if (m.id) deleteMessage(m.id);
    else m.row.remove();
}

/* =================================================================
   9. Kirim pesan & API (Cloudflare Worker)
   ================================================================ */

function isBlockedReply(d) {
    return d && typeof d.reply === "string" &&
        d.reply.indexOf("User location is not supported") !== -1;
}
function updateSendButton() {
    let b = $("sendBtn");
    if (!b) return;
    if (sending) {
        b.innerHTML = icon("stop") + " Stop";
        b.onclick = stopReply;
    } else {
        b.textContent = "Kirim";
        b.onclick = sendMessage;
    }
}
function stopReply() {
    if (replyController) replyController.abort();
}
async function getReply(text, image) {
    let entry = { role: "user", content: text };
    if (image) entry.image = { data: image.base64, mime: image.mime };
    history.push(entry);

    let chat = getActive();
    let p = (chat && chat.persona) ? chat.persona : persona;
    // v2.4-adegan: kalau chat ini punya adegan, tempel suasana adegannya
    // ke persona yang dikirim ke Worker, jadi Rin ngobrol dari adegan itu.
    let personaText = p.text;
    if (chat && chat.scene) {
        let sc = sceneById(chat.scene);
        if (sc) personaText += "\n\n[Adegan saat ini: " + sc.name + "]\n" + sc.prompt;
    }

    let payload = JSON.stringify({
        messages: history,
        persona: personaText,
        memoryOn: memoryOn,
        memory: memoryOn ? memories.map(function (m) { return m.text; }) : [],
        mood: (chat && chat.mood) || "santai",
        profile: profileText()
    });

    try {
        let data = null;
        for (let attempt = 0; attempt < 4; attempt++) {
            let r;
            try {
                r = await fetch(WORKER_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: payload,
                    signal: replyController ? replyController.signal : undefined
                });
            } catch (e) {
                // v2.2-stop: dibatalkan lewat tombol Stop -> bukan error koneksi.
                if (e && e.name === "AbortError") { history.pop(); return null; }
                throw e;
            }
            // Perbaikan 2026-11-11: Worker pernah mengembalikan 403 Forbidden
            // dengan body teks biasa ("Forbidden"), bukan JSON. Dulu r.json()
            // langsung melempar dan semua error jadi "Koneksinya bermasalah".
            // Sekarang cek status dulu dan baca body dengan aman. (r.ok dicek
            // hanya kalau bertipe boolean, supaya mock/polyfill tanpa properti
            // itu tidak dianggap gagal.)
            if (typeof r.ok === "boolean" && !r.ok) {
                let bodyText = "";
                try { bodyText = typeof r.text === "function" ? (await r.text()).trim() : ""; } catch (e) { bodyText = ""; }
                history.pop();
                if (r.status === 403) {
                    return "Hmph! Server Rin nolak permintaan (403 Forbidden). Worker-nya lagi diblokir atau mati — bukan salah koneksi kamu. Coba lagi nanti, atau cek Cloudflare Worker rin-san-nya!";
                }
                return "Hmph! Server Rin error (HTTP " + (r.status || "?") + (bodyText ? ": " + bodyText.slice(0, 120) : "") + "). Coba lagi nanti!";
            }
            try {
                data = await r.json();
            } catch (e) {
                history.pop();
                return "Hmph! Server Rin ngirim balasan yang nggak bisa dibaca. Coba lagi nanti!";
            }
            if (!data || typeof data.reply !== "string") {
                history.pop();
                return "Hmph! Server Rin ngirim balasan kosong. Coba lagi nanti!";
            }
            if (!isBlockedReply(data)) break;
            if (attempt < 3) {
                await new Promise(function (res) { setTimeout(res, 700); });
                // v2.2-stop: dibatalkan selama jeda retry -> berhenti, jangan lanjut.
                if (replyController && replyController.signal.aborted) { history.pop(); return null; }
            }
        }

        if (isBlockedReply(data)) {
            history.pop();
            return "Hmph! Servernya lagi nyasar ke wilayah yang diblokir. Coba kirim lagi sebentar lagi!";
        }

        if (image) {
            delete entry.image;
            entry.content = text + " [kirim foto]";
        }
        history.push({ role: "assistant", content: data.reply });

        if (data.mood && faceTable()[data.mood] && chat) chat.mood = data.mood;

        if (memoryOn && Array.isArray(data.memories)) {
            let added = data.memories.filter(function (f) { return addMemory(f); });
            if (added.length) showToast("Rin mengingat: " + added.join(", "));
        }
        return data.reply;
    } catch (err) {
        // v2.2-stop: abort juga bisa terjadi saat membaca body balasan.
        if (err && err.name === "AbortError") { history.pop(); return null; }
        history.pop();
        return "Hmph! Koneksinya bermasalah. Coba lagi nanti!";
    }
}
async function sendMessage() {
    if (sending) return;

    let input = $("userInput");
    let text = input.value.trim();
    let image = pendingImage;

    if (text === "" && !image) return;

    sending = true;
    replyController = new AbortController();
    updateSendButton();

    try {
        let chat = getActive();

        let userId = newId();
        let userRow = addMessage("Kamu", text, "user", null, image ? image.dataUrl : null, false, userId);
        chat.messages.push({
            id: userId,
            name: "Kamu",
            text: image ? "📷 " + (text || "Foto") : text,
            caption: text,
            img: image ? image.thumb : undefined,
            type: "user",
            time: userRow.querySelector(".message-time").textContent
        });
        if (chat.title === "Obrolan baru") chat.title = titleFrom(chat.messages);
        chat.updated = Date.now();
        saveStore();
        renderList();

        input.value = "";
        removeImage();

        let typing = addMessage("Rin-san", "", "rin");
        typing.classList.add("typing-row");

        let typingBubble = typing.querySelector(".message-bubble");
        for (let i = 0; i < 3; i++) {
            let dot = document.createElement("span");
            dot.className = "typing-dot";
            typingBubble.appendChild(dot);
        }

        let reply = await getReply(text || "Aku kirim foto ini.", image);
        // v2.2-stop: reply null = dibatalkan lewat tombol Stop. Pesan user
        // sudah tersimpan di atas; jangan tampilkan balasan Rin, jangan
        // simpan balasan, jangan bacakan TTS. Typing dots dihapus, tombol
        // kembali ke Kirim lewat finally.
        if (reply === null) {
            typing.remove();
            return;
        }
        // Perbaikan 2026-11-11: kalau getReply gagal (mis. Worker 403),
        // history bisa kosong setelah history.pop() di getReply. Dulu
        // history[history.length - 1].content langsung melempar TypeError,
        // typing dots nyangkut dan pesan error Rin tidak pernah tampil.
        let ok = history.length > 0 && history[history.length - 1].content === reply;

        typing.remove();

        let rinId = ok ? newId() : null;
        let rinRow = addMessage("Rin-san", reply, "rin", null, null, true, rinId, chat.mood);

        if (ok) {
            chat.messages.push({
                id: rinId,
                name: "Rin-san",
                text: reply,
                mood: chat.mood,
                type: "rin",
                time: rinRow.querySelector(".message-time").textContent
            });
        }
        chat.messages = chat.messages.slice(-50);
        chat.updated = Date.now();
        saveStore();
        renderList();
        updateHeaderMood(true);

        // v2: kalau suara Rin aktif, bacakan balasan baru otomatis
        if (ok && voiceOn) speakRin(reply, rinId);
    } finally {
        replyController = null;
        sending = false;
        updateSendButton();
    }
}

/* =================================================================
   10. Persona — pengaturan
   ================================================================ */

function loadPersona() {
    try {
        let s = JSON.parse(localStorage.getItem(PERSONA_KEY));
        if (s && typeof s.text === "string") persona = s;
    } catch (e) {}
}
function renderChips() {
    let box = $("personaChips");
    box.innerHTML = "";
    PRESETS.forEach(function (p) {
        let b = document.createElement("button");
        b.className = "persona-chip" + (p.name === pickedPreset ? " active" : "");
        b.textContent = p.name;
        b.onclick = function () {
            pickedPreset = p.name;
            if (p.text !== null) $("personaInput").value = p.text;
            renderChips();
        };
        box.appendChild(b);
    });
}
function savePersona() {
    let text = $("personaInput").value.trim();
    let match = PRESETS.find(function (p) { return p.text !== null && p.text === text; });
    let next = { preset: match ? match.name : "Kustom", text: text };

    toggleSettings(false);

    let chat = getActive();
    let eff = (chat && chat.persona) ? chat.persona : persona;

    if (next.text === eff.text) return;

    if (chat && chat.messages.length > 0) {
        pendingPersona = next;
        $("personaConfirm").classList.add("show");
    } else {
        commitPersona(next);
        if (chat) {
            delete chat.persona;
            saveStore();
        }
    }
}
function commitPersona(next) {
    let old = { preset: persona.preset, text: persona.text };
    store.chats.forEach(function (c) {
        if (c.messages.length > 0 && !c.persona) c.persona = old;
    });
    persona = next;
    try {
        localStorage.setItem(PERSONA_KEY, JSON.stringify(persona));
    } catch (e) {}
    saveStore();
    showToast("Kepribadian disimpan");
}
function resetActiveChat() {
    let chat = getActive();
    if (!chat) return;
    chat.messages = [];
    chat.title = "Obrolan baru";
    chat.updated = Date.now();
    delete chat.persona;
    delete chat.scene; // v2.4-adegan: chat yang direset bukan lagi chat adegan
    saveStore();
    renderChat();
    renderList();
}
function applyPersona(clearOld) {
    if (sending) {
        showToast("Tunggu Rin-san selesai bales dulu ya");
        return;
    }

    let next = pendingPersona;
    pendingPersona = null;
    $("personaConfirm").classList.remove("show");
    if (!next) return;

    commitPersona(next);

    if (clearOld) {
        resetActiveChat();
        showToast("Chat lama dihapus, kepribadian baru dipakai");
    } else {
        let c = makeChat();
        store.chats.push(c);
        store.activeId = c.id;
        saveStore();
        renderChat();
        renderList();
        showToast("Obrolan baru dengan kepribadian baru");
    }
}
function cancelPersona() {
    pendingPersona = null;
    $("personaConfirm").classList.remove("show");
}

/* =================================================================
   11. Memori
   ================================================================ */

function loadMemory() {
    try {
        let m = JSON.parse(localStorage.getItem(MEMORY_KEY));
        if (Array.isArray(m)) {
            memories = m.filter(function (x) { return x && typeof x.text === "string"; });
        }
        memoryOn = localStorage.getItem(MEMORY_ON_KEY) !== "0";
    } catch (e) {}
}
function saveMemory() {
    try {
        localStorage.setItem(MEMORY_KEY, JSON.stringify(memories));
        localStorage.setItem(MEMORY_ON_KEY, memoryOn ? "1" : "0");
    } catch (e) {}
}
function addMemory(text) {
    text = String(text).trim().slice(0, 120);
    if (!text) return false;
    let low = text.toLowerCase();
    if (memories.some(function (m) { return m.text.toLowerCase() === low; })) return false;
    memories.push({ id: "m" + Date.now() + Math.floor(Math.random() * 1000), text: text });
    if (memories.length > MEMORY_MAX) memories = memories.slice(-MEMORY_MAX);
    saveMemory();
    return true;
}
function renderMemory() {
    let toggle = $("memoryToggle");
    toggle.textContent = memoryOn ? "Ingatan: Aktif" : "Ingatan: Mati";
    toggle.classList.toggle("on", memoryOn);

    let list = $("memoryList");
    list.innerHTML = "";

    if (memories.length === 0) {
        let empty = document.createElement("div");
        empty.className = "memory-empty";
        empty.textContent = "Belum ada yang diingat. Coba ceritain sesuatu ke Rin-san.";
        list.appendChild(empty);
    }

    memories.forEach(function (m) {
        let item = document.createElement("div");
        item.className = "memory-item";

        let span = document.createElement("span");
        span.textContent = m.text;

        let del = document.createElement("button");
        del.className = "memory-del";
        del.textContent = "✕";
        del.onclick = function () {
            memories = memories.filter(function (x) { return x.id !== m.id; });
            saveMemory();
            renderMemory();
        };

        item.appendChild(span);
        item.appendChild(del);
        list.appendChild(item);
    });

    $("memoryClear").textContent = "Hapus semua";
    clearArmed = false;
}
function toggleMemory() {
    memoryOn = !memoryOn;
    saveMemory();
    renderMemory();
}
function addManualMemory() {
    let input = $("memoryInput");
    if (addMemory(input.value)) input.value = "";
    renderMemory();
}
function clearMemory() {
    if (!clearArmed) {
        clearArmed = true;
        $("memoryClear").textContent = "Yakin? Tap lagi";
        setTimeout(function () {
            if (clearArmed) {
                clearArmed = false;
                $("memoryClear").textContent = "Hapus semua";
            }
        }, 3000);
        return;
    }
    memories = [];
    saveMemory();
    renderMemory();
    toggleSettings(false);
    showToast("Semua ingatan dihapus");
}

/* =================================================================
   12. Pengaturan & accordion
   ================================================================ */

function toggleSettings(open) {
    let panel = $("settings");
    let ov = $("settingsOverlay");
    if (!panel || !ov) return;
    let show = typeof open === "boolean" ? open : !panel.classList.contains("show");
    if (show) toggleSidebar(false);
    panel.classList.toggle("show", show);
    ov.classList.toggle("show", show);
}
function toggleAcc(which) {
    // v2: peta accordion — persona / memory / backup (suara & cadangan)
    // v2.4-adegan: + scene
    let map = {
        persona: { body: "accPersona", head: "accPersonaHead" },
        memory: { body: "accMemory", head: "accMemoryHead" },
        backup: { body: "accBackup", head: "accBackupHead" },
        scene: { body: "accScene", head: "accSceneHead" }
    };
    let entry = map[which];
    if (!entry) return;
    let body = $(entry.body);
    let head = $(entry.head);
    if (!body || !head) return;
    let open = !body.classList.contains("open");

    body.classList.toggle("open", open);
    head.querySelector(".acc-arrow").textContent = open ? "↓" : ">";

    if (open) {
        if (which === "persona") {
            let chat = getActive();
            let eff = (chat && chat.persona) ? chat.persona : persona;
            pickedPreset = eff.preset || "Tsundere";
            $("personaInput").value = eff.text;
            renderChips();
        } else if (which === "memory") {
            renderMemory();
        } else if (which === "backup") {
            renderVoiceToggle();
        } else if (which === "scene") {
            renderScenes();
        }
    }
}

/* =================================================================
   12b. Adegan (v2.4) — chat khusus per adegan, dipilih dari Settings
   ================================================================ */

function renderScenes() {
    let box = $("sceneList");
    if (!box) return;
    box.innerHTML = "";
    let active = getActive();
    SCENES.forEach(function (sc) {
        let b = document.createElement("button");
        b.className = "scene-btn" + (active && active.scene === sc.id ? " active" : "");
        let iconEl = document.createElement("span");
        iconEl.className = "scene-icon";
        iconEl.innerHTML = icon(sc.icon);
        let wrap = document.createElement("span");
        wrap.className = "scene-text";
        let name = document.createElement("span");
        name.className = "scene-name";
        name.textContent = sc.name;
        let desc = document.createElement("span");
        desc.className = "scene-desc";
        desc.textContent = sc.desc;
        wrap.appendChild(name);
        wrap.appendChild(desc);
        b.appendChild(iconEl);
        b.appendChild(wrap);
        b.onclick = function () { startSceneChat(sc.id); };
        box.appendChild(b);
    });
}
function makeOpening(sc) {
    // v2.4.1: pesan pertama Rin saat adegan dimulai — narasi adegan
    // (miring, tidak dibacakan TTS) + sapaan Rin. Disimpan sebagai
    // pesan biasa, jadi ikut tersimpan, ter-backup, dan masuk history.
    return {
        id: newId(),
        name: "Rin-san",
        text: sc.opening,
        mood: sc.mood || "santai",
        type: "rin",
        time: new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false
        })
    };
}
function startSceneChat(id) {
    if (sending) {
        showToast("Tunggu Rin-san selesai bales dulu ya");
        return;
    }
    let sc = sceneById(id);
    if (!sc) return;
    // Satu chat khusus per adegan: kalau sudah ada, masuk ke chat itu.
    let existing = store.chats.filter(function (c) { return c.scene === id; })
        .sort(function (a, b) { return b.updated - a.updated; })[0];
    if (existing) {
        // Chat adegan yang kosong (pesannya dihapus) dapat pembuka lagi.
        if (existing.messages.length === 0) {
            existing.messages.push(makeOpening(sc));
            existing.updated = Date.now();
        }
        store.activeId = existing.id;
        saveStore();
        renderChat();
        renderList();
        toggleSettings(false);
        showToast("Lanjut adegan " + sc.name);
        return;
    }
    let c = makeChat();
    c.title = sc.name;
    c.scene = id;
    c.messages.push(makeOpening(sc));
    store.chats.push(c);
    store.activeId = c.id;
    saveStore();
    renderChat();
    renderList();
    toggleSettings(false);
    showToast("Adegan " + sc.name + " dimulai!");
}

/* =================================================================
   13. Profil & mood
   ================================================================ */

function faceTable() {
    return {
        kesal:   { r: 0, c: 0, label: "Kesal" },
        santai:  { r: 0, c: 1, label: "Santai" },
        senang:  { r: 0, c: 2, label: "Senang" },
        dingin:  { r: 0, c: 3, label: "Dingin" },
        malu:    { r: 1, c: 0, label: "Malu" },
        ngambek: { r: 1, c: 1, label: "Ngambek" },
        ngantuk: { r: 1, c: 2, label: "Ngantuk" },
        salting: { r: 1, c: 3, label: "Salting" },
        bingung: { r: 2, c: 0, label: "Bingung" },
        panik:   { r: 2, c: 1, label: "Panik" },
        serius:  { r: 2, c: 2, label: "Serius" },
        jahil:   { r: 2, c: 3, label: "Jahil" }
    };
}
function faceInfo(mood) {
    let t = faceTable();
    return t[mood] || t.santai;
}
function setFace(el, mood) {
    let f = faceInfo(mood);
    // geser angka ini kalau wajah kepotong: angka kecil = tampil lebih ke atas
    let rowY = [3.3, 47.8, 92.2];
    el.style.backgroundPosition = (f.c / 3 * 100) + "% " + rowY[f.r] + "%, center";
}
function initHeaderFace() {
    let img = document.querySelector("img.header-avatar");
    if (img) {
        let d = document.createElement("div");
        d.id = "headerAvatar";
        d.className = "header-avatar sprite";
        img.replaceWith(d);
    }
}
function updateHeaderMood(animate) {
    let chat = getActive();
    let mood = (chat && chat.mood) || "santai";

    let av = document.getElementById("headerAvatar");
    if (av) {
        setFace(av, mood);
        if (animate) {
            av.classList.remove("pop");
            void av.offsetWidth;
            av.classList.add("pop");
        }
    }

    let sub = document.querySelector(".subtitle");
    if (sub) {
        sub.textContent = (chat && chat.mood) ? "Suasana hati: " + faceInfo(mood).label : "semoga suka";
    }
    applyMood3D(); // v2.5: ekspresi 3D ikut mood
}
function pCard(title) {
    let c = document.createElement("div");
    c.className = "p-card";
    let h = document.createElement("h3");
    h.className = "p-title";
    h.textContent = title;
    c.appendChild(h);
    return c;
}
function pChips(list) {
    let w = document.createElement("div");
    w.className = "p-chips";
    list.forEach(function (t) {
        let s = document.createElement("span");
        s.className = "p-chip";
        s.textContent = t;
        w.appendChild(s);
    });
    return w;
}
function pSub(text) {
    let d = document.createElement("div");
    d.className = "p-sub";
    d.textContent = text;
    return d;
}
function pList(list) {
    let ul = document.createElement("ul");
    ul.className = "p-list";
    list.forEach(function (t) {
        let li = document.createElement("li");
        li.textContent = t;
        ul.appendChild(li);
    });
    return ul;
}
function renderProfile() {
    let chat = getActive();
    let mood = (chat && chat.mood) || "santai";
    let prof = activeProfile();

    setFace($("profileFace"), mood);
    $("profileMood").textContent = faceInfo(mood).label;
    $("profileDesc").textContent = prof.desc;

    let tag = document.querySelector(".strip-tag");
    if (tag) tag.textContent = prof.tag;

    let body = $("profileBody");
    body.innerHTML = "";

    let about = pCard("Deskripsi");
    let p = document.createElement("p");
    p.className = "p-text";
    p.textContent = prof.about;
    about.appendChild(p);
    body.appendChild(about);

    let bio = pCard("Biodata");
    PROFILE.bio.forEach(function (row) {
        let r = document.createElement("div");
        r.className = "p-row";
        let a = document.createElement("span");
        a.textContent = row[0];
        let b = document.createElement("span");
        b.textContent = row[0] === "Tipe" ? prof.type : row[1];
        r.appendChild(a);
        r.appendChild(b);
        bio.appendChild(r);
    });
    body.appendChild(bio);

    let traits = pCard("Sifat");
    traits.appendChild(pChips(prof.traits));
    body.appendChild(traits);

    if (prof.likes.length || prof.dislikes.length) {
        let likes = pCard("Kesukaan");
        if (prof.likes.length) {
            likes.appendChild(pSub("Suka"));
            likes.appendChild(pChips(prof.likes));
        }
        if (prof.dislikes.length) {
            likes.appendChild(pSub("Tidak suka"));
            likes.appendChild(pChips(prof.dislikes));
        }
        body.appendChild(likes);
    }

    if (prof.habits.length) {
        let habits = pCard("Kebiasaan");
        habits.appendChild(pList(prof.habits));
        body.appendChild(habits);
    }

    // v2.7: tombol panggung di bawah Kebiasaan (paling bawah profil).
    // v2.30: label jadi "Rin L2D" (model Live2D Hiyori).
    let btn3d = document.createElement("button");
    btn3d.className = "profile-3d-btn";
    btn3d.innerHTML = icon("video") + " Rin L2D";
    btn3d.onclick = openStage3D;
    body.appendChild(btn3d);
}
function openProfile() {
    renderProfile();
    toggleSidebar(false);
    toggleSettings(false);
    let page = $("profilePage");
    page.querySelector(".profile-scroll").scrollTop = 0;
    page.classList.add("show");
}
function closeProfile() {
    $("profilePage").classList.remove("show");
}
function initProfile() {
    let av = document.getElementById("headerAvatar");
    if (av) av.onclick = openProfile;
    $("messages").addEventListener("click", function (e) {
        if (e.target.closest(".avatar")) openProfile();
    });
}
function activeProfile() {
    let chat = getActive();
    let p = (chat && chat.persona) ? chat.persona : persona;
    if (PROFILES[p.preset]) return PROFILES[p.preset];

    let t = p.text || "";
    return {
        tag: "KUSTOM", type: "Kustom",
        desc: "Kepribadian buatan kamu sendiri.",
        about: t ? t.slice(0, 300) + (t.length > 300 ? "…" : "") : "Belum ada deskripsi.",
        traits: ["Kustom"], likes: [], dislikes: [], habits: []
    };
}
function profileText() {
    let prof = activeProfile();
    let lines = [];
    PROFILE.bio.forEach(function (row) {
        if (row[0] !== "Tipe") lines.push(row[0] + ": " + row[1]);
    });
    if (prof.likes.length) lines.push("Suka: " + prof.likes.join(", "));
    if (prof.dislikes.length) lines.push("Tidak suka: " + prof.dislikes.join(", "));
    if (prof.habits.length) lines.push("Kebiasaan khas (muncul sesekali): " + prof.habits.join("; "));
    return lines.join("\n");
}

/* =================================================================
   14. Menu lampiran (kamera / galeri)
   ================================================================ */

function closeAttachMenu() {
    let p = $("attachPop");
    let b = $("attachBackdrop");
    if (p) p.classList.remove("show");
    if (b) b.classList.remove("show");
}
function ensureAttachMenu() {
    if ($("attachPop")) return;

    let backdrop = document.createElement("div");
    backdrop.id = "attachBackdrop";
    backdrop.className = "attach-backdrop";
    backdrop.onclick = closeAttachMenu;

    let pop = document.createElement("div");
    pop.id = "attachPop";
    pop.className = "attach-pop";

    function opt(iconSvg, label, fn) {
        let b = document.createElement("button");
        b.className = "attach-item";

        let ico = document.createElement("span");
        ico.className = "attach-ico";
        ico.innerHTML = iconSvg;

        let txt = document.createElement("span");
        txt.textContent = label;

        b.appendChild(ico);
        b.appendChild(txt);
        b.onclick = function () {
            fn();
            closeAttachMenu();
        };
        pop.appendChild(b);
    }

    opt(ICON_CAM, "Kamera", function () { camBackInput.click(); });
    opt(ICON_IMG, "Galeri", function () { $("fileInput").click(); });

    document.body.appendChild(backdrop);
    document.body.appendChild(pop);
}
function openAttachMenu() {
    ensureAttachMenu();

    let pop = $("attachPop");
    let area = document.querySelector(".input-area");
    let btn = document.querySelector(".attach-btn");

    if (area) {
        pop.style.bottom = (window.innerHeight - area.getBoundingClientRect().top + 10) + "px";
    }
    if (btn) {
        pop.style.left = Math.max(10, btn.getBoundingClientRect().left) + "px";
    }

    void pop.offsetWidth;
    $("attachBackdrop").classList.add("show");
    pop.classList.add("show");
}
function initAttach() {
    camBackInput = makeCamInput("environment");
    let btn = document.querySelector(".attach-btn");
    if (btn) btn.onclick = openAttachMenu;
}

/* =================================================================
   15. Pencarian, backup & suara (v2)
   ================================================================ */

/* --- 15a. Cari chat di sidebar --- */
function onChatSearch(q) {
    chatSearchQuery = (q || "").trim().toLowerCase();
    renderList();
}

/* --- 15b. Cari pesan di chat aktif ---
   Perilaku: ketik = semua pesan yang cocok langsung diberi highlight
   (class search-hit) dan penghitung "n/total" diperbarui, tapi layar
   TIDAK melompat sendiri. Enter / tombol ‹ › melompat ke match
   berikutnya/sebelumnya (melintas, membungkus di ujung) dan menandai
   match aktif (class search-current). Tutup bar = bersihkan pencarian. */
function toggleMsgSearch(show) {
    let bar = $("msgSearchBar");
    if (!bar) return;
    let open = typeof show === "boolean" ? show : !bar.classList.contains("show");
    bar.classList.toggle("show", open);
    if (open) {
        let inp = $("msgSearchInput");
        if (inp) inp.focus();
    } else {
        msgSearchQuery = "";
        let inp = $("msgSearchInput");
        if (inp) inp.value = "";
        applyMsgSearch();
    }
}
function onMsgSearch(q) {
    msgSearchQuery = (q || "").trim().toLowerCase();
    msgMatchIndex = -1;
    applyMsgSearch();
}
function applyMsgSearch() {
    let box = $("messages");
    if (!box) return;
    box.querySelectorAll(".message.search-hit").forEach(function (el) {
        el.classList.remove("search-hit");
    });
    box.querySelectorAll(".message.search-current").forEach(function (el) {
        el.classList.remove("search-current");
    });
    msgMatches = [];
    if (!msgSearchQuery) {
        msgMatchIndex = -1;
        updateMsgSearchCount();
        return;
    }
    let chat = getActive();
    if (!chat) return;
    chat.messages.forEach(function (m) {
        let hay = (m.text || "") + " " + (m.caption || "");
        if (hay.toLowerCase().indexOf(msgSearchQuery) !== -1 && m.id) {
            msgMatches.push(m.id);
        }
    });
    msgMatches.forEach(function (id) {
        let row = box.querySelector('[data-id="' + id + '"]');
        if (row) row.classList.add("search-hit");
    });
    if (msgMatches.length) {
        if (msgMatchIndex < 0 || msgMatchIndex >= msgMatches.length) msgMatchIndex = 0;
        markMsgSearchCurrent(false);
    } else {
        msgMatchIndex = -1;
    }
    updateMsgSearchCount();
}
function markMsgSearchCurrent(scroll) {
    let box = $("messages");
    if (!box) return;
    box.querySelectorAll(".message.search-current").forEach(function (el) {
        el.classList.remove("search-current");
    });
    if (msgMatchIndex < 0 || msgMatchIndex >= msgMatches.length) return;
    let row = box.querySelector('[data-id="' + msgMatches[msgMatchIndex] + '"]');
    if (row) {
        row.classList.add("search-current");
        if (scroll && row.scrollIntoView) {
            row.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }
}
function msgSearchNext(dir) {
    if (!msgMatches.length) {
        if (msgSearchQuery) showToast("Tidak ditemukan");
        return;
    }
    msgMatchIndex = (msgMatchIndex + dir + msgMatches.length) % msgMatches.length;
    markMsgSearchCurrent(true);
    updateMsgSearchCount();
}
function updateMsgSearchCount() {
    let c = $("msgSearchCount");
    if (!c) return;
    if (!msgSearchQuery) {
        c.textContent = "";
        return;
    }
    c.textContent = msgMatches.length
        ? (msgMatchIndex + 1) + "/" + msgMatches.length
        : "Tidak ditemukan";
}

/* --- 15c. Backup JSON: ekspor & impor --- */
function exportBackup() {
    if (typeof Blob === "undefined" || typeof URL === "undefined" || !URL.createObjectURL) {
        showToast("Browser ini tidak mendukung unduhan file");
        return;
    }
    let now = new Date();
    let pad = function (n) { return String(n).padStart(2, "0"); };
    let stamp = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
    let theme = null;
    try { theme = localStorage.getItem(THEME_KEY); } catch (e) {}
    let data = {
        app: "rin-san-ai",
        version: 2,
        exportedAt: now.toISOString(),
        rinChats: store,
        rinPersona: persona,
        rinMemory: memories,
        rinTheme: theme,
        rinMemoryOn: memoryOn,
        rinVoiceOn: voiceOn
    };
    let blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    let url = URL.createObjectURL(blob);
    let a = document.createElement("a");
    a.href = url;
    a.download = "rin-san-ai-backup-" + stamp + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast("Cadangan diunduh");
}
function triggerImportBackup() {
    let f = $("importFile");
    if (f) f.click();
}
function importBackupFile(input) {
    let file = input.files && input.files[0];
    input.value = "";
    if (!file) return;
    if (typeof FileReader === "undefined") {
        showToast("Browser ini tidak mendukung impor file");
        return;
    }
    let reader = new FileReader();
    reader.onload = function () {
        let data;
        try {
            data = JSON.parse(reader.result);
        } catch (e) {
            showToast("File backup tidak valid");
            return;
        }
        let chatsOk = data && typeof data === "object" && data.rinChats &&
            (Array.isArray(data.rinChats.chats) || Array.isArray(data.rinChats));
        if (!chatsOk) {
            showToast("File backup tidak valid");
            return;
        }
        askImportBackup(data);
    };
    reader.onerror = function () {
        showToast("File backup tidak bisa dibaca");
    };
    reader.readAsText(file);
}
function askImportBackup(data) {
    pendingImportData = data;
    let n = Array.isArray(data.rinChats.chats)
        ? data.rinChats.chats.length
        : (Array.isArray(data.rinChats) ? data.rinChats.length : 0);
    let t = $("importConfirmText");
    if (t) {
        t.textContent = "Impor cadangan ini? " + n + " obrolan akan menggantikan semua data lama." +
            (data.exportedAt ? " Diekspor: " + String(data.exportedAt).slice(0, 10) + "." : "");
    }
    let box = $("importConfirmBox");
    if (box) box.classList.add("show");
}
function closeImportConfirm() {
    let box = $("importConfirmBox");
    if (box) box.classList.remove("show");
    pendingImportData = null;
}
function doImportBackup() {
    let data = pendingImportData;
    closeImportConfirm();
    if (!data) return;
    stopSpeaking();
    stopListening();

    let incoming = Array.isArray(data.rinChats)
        ? { activeId: null, chats: data.rinChats }
        : data.rinChats;
    store = {
        activeId: incoming.activeId || null,
        chats: (incoming.chats || []).filter(function (c) {
            return c && Array.isArray(c.messages);
        })
    };
    if (store.chats.length === 0) {
        let c = makeChat();
        store.chats.push(c);
        store.activeId = c.id;
    }
    if (!store.chats.some(function (c) { return c.id === store.activeId; })) {
        store.activeId = store.chats[0].id;
    }
    if (data.rinPersona && typeof data.rinPersona.text === "string") {
        persona = data.rinPersona;
    }
    if (Array.isArray(data.rinMemory)) {
        memories = data.rinMemory
            .filter(function (m) { return m && typeof m.text === "string"; })
            .slice(-MEMORY_MAX);
    }
    if (typeof data.rinMemoryOn === "boolean") memoryOn = data.rinMemoryOn;
    if (typeof data.rinVoiceOn === "boolean") voiceOn = data.rinVoiceOn;
    let theme = (typeof data.rinTheme === "string" && data.rinTheme) ? data.rinTheme : null;
    try {
        saveStore();
        saveMemory();
        localStorage.setItem(PERSONA_KEY, JSON.stringify(persona));
        localStorage.setItem(VOICE_KEY, voiceOn ? "1" : "0");
        if (theme) localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
    if (theme) setTheme(theme);

    chatSearchQuery = "";
    let cs = $("chatSearchInput");
    if (cs) cs.value = "";
    msgSearchQuery = "";
    msgMatches = [];
    msgMatchIndex = -1;
    let ms = $("msgSearchInput");
    if (ms) ms.value = "";
    updateMsgSearchCount();

    renderVoiceToggle();
    renderChat();
    renderList();
    renderMemory();
    toggleSettings(false);
    showToast("Cadangan berhasil diimpor");
}

/* --- 15d. Suara Rin: TTS (speechSynthesis) --- */
function loadVoice() {
    try {
        voiceOn = localStorage.getItem(VOICE_KEY) === "1";
    } catch (e) {
        voiceOn = false;
    }
}
function saveVoice() {
    try {
        localStorage.setItem(VOICE_KEY, voiceOn ? "1" : "0");
    } catch (e) {}
}
/* v2.9.1: kecepatan suara Rin (slider di Settings). Disimpan di
   localStorage, dijepit ke 0.7–1.2 (batas ElevenLabs speed). */
function clampVoiceSpeed(v) {
    let n = Number(v);
    if (!isFinite(n)) return SPEED_DEFAULT;
    return Math.min(SPEED_MAX, Math.max(SPEED_MIN, n));
}
function loadVoiceSpeed() {
    try {
        let raw = localStorage.getItem(SPEED_KEY);
        voiceSpeed = (raw === null || raw === "") ? SPEED_DEFAULT : clampVoiceSpeed(raw);
    } catch (e) {
        voiceSpeed = SPEED_DEFAULT;
    }
}
function saveVoiceSpeed() {
    try {
        localStorage.setItem(SPEED_KEY, String(voiceSpeed));
    } catch (e) {}
}
function renderVoiceSpeedVal() {
    if (!voiceSpeedWrapEl || !voiceSpeedWrapEl.querySelector) return;
    let val = voiceSpeedWrapEl.querySelector("#voiceSpeedVal");
    if (val) val.textContent = voiceSpeed.toFixed(2) + "×";
}
/* v2.9.2: ekspresif suara Rin (slider di Settings). Disimpan di
   localStorage, dijepit ke 0.2–0.8. Nilai kecil = nada lebih
   naik-turun (lebih ekspresif); nilai besar = nada lebih stabil/datar.
   Hanya berlaku untuk suara ElevenLabs; fallback Google tidak punya stability. */
function clampVoiceStability(v) {
    let n = Number(v);
    if (!isFinite(n)) return STABILITY_DEFAULT;
    return Math.min(STABILITY_MAX, Math.max(STABILITY_MIN, n));
}
function loadVoiceStability() {
    try {
        let raw = localStorage.getItem(STABILITY_KEY);
        voiceStability = (raw === null || raw === "") ? STABILITY_DEFAULT : clampVoiceStability(raw);
    } catch (e) {
        voiceStability = STABILITY_DEFAULT;
    }
}
function saveVoiceStability() {
    try {
        localStorage.setItem(STABILITY_KEY, String(voiceStability));
    } catch (e) {}
}
function renderVoiceStabilityVal() {
    if (!voiceStabilityWrapEl || !voiceStabilityWrapEl.querySelector) return;
    let val = voiceStabilityWrapEl.querySelector("#voiceStabilityVal");
    if (val) val.textContent = voiceStability.toFixed(2);
}
/* v2.9.2: slider ekspresif tepat di bawah slider kecepatan suara,
   di accordion "Suara & cadangan". Dibangun dari JS seperti slider
   kecepatan; memakai class .backup-note yang sudah ada. */
function renderVoiceStability() {
    let b = $("voiceToggle");
    if (!b || typeof document === "undefined" || !document.createElement) return;
    if (!voiceStabilityWrapEl) {
        let wrap = document.createElement("div");
        wrap.id = "voiceStabilityWrap";
        wrap.className = "backup-note";
        let label = document.createElement("label");
        label.setAttribute("for", "voiceStability");
        label.textContent = "Ekspresif: ";
        let val = document.createElement("span");
        val.id = "voiceStabilityVal";
        label.appendChild(val);
        let slider = document.createElement("input");
        slider.type = "range";
        slider.id = "voiceStability";
        slider.min = String(STABILITY_MIN);
        slider.max = String(STABILITY_MAX);
        slider.step = "0.05";
        slider.value = String(voiceStability);
        slider.addEventListener("input", function () {
            voiceStability = clampVoiceStability(slider.value);
            saveVoiceStability();
            renderVoiceStabilityVal();
        });
        let hint = document.createElement("span");
        hint.textContent = " (kecil = nada lebih naik-turun)";
        wrap.appendChild(label);
        wrap.appendChild(slider);
        wrap.appendChild(hint);
        let anchor = voiceSpeedWrapEl;
        if (anchor && anchor.parentNode && anchor.parentNode.insertBefore) anchor.parentNode.insertBefore(wrap, anchor.nextSibling || null);
        else if ($("accBackup") && $("accBackup").appendChild) $("accBackup").appendChild(wrap);
        else return;
        voiceStabilityWrapEl = wrap;
    }
    let slider = voiceStabilityWrapEl.querySelector ? voiceStabilityWrapEl.querySelector("#voiceStability") : null;
    if (slider) slider.value = String(voiceStability);
    renderVoiceStabilityVal();
}
/* v2.9.3: nada suara Rin ikut suasana hati balasan. Offset kecil
   ditambahkan ke nilai slider (kecepatan + ekspresif), lalu dijepit ke
   batas ElevenLabs. Toggle di bawah mematikan offset sepenuhnya. */
function moodVoiceOffset(mood) {
    return MOOD_VOICE[mood] || { speed: 0, stability: 0 };
}
function moodForSpeech(msgId) {
    let m = null;
    try { m = (typeof findMsg === "function") ? findMsg(msgId) : null; } catch (e) {}
    if (m && m.mood && MOOD_VOICE[m.mood]) return m.mood;
    let chat = null;
    try { chat = (typeof getActive === "function") ? getActive() : null; } catch (e) {}
    if (chat && chat.mood && MOOD_VOICE[chat.mood]) return chat.mood;
    return "santai";
}
function effectiveVoice(mood) {
    let off = moodVoiceOn ? moodVoiceOffset(mood) : { speed: 0, stability: 0 };
    return {
        speed: clampVoiceSpeed(voiceSpeed + off.speed),
        stability: clampVoiceStability(voiceStability + off.stability)
    };
}
function loadMoodVoice() {
    try { moodVoiceOn = localStorage.getItem(MOOD_VOICE_KEY) !== "0"; } catch (e) { moodVoiceOn = true; }
}
function saveMoodVoice() {
    try { localStorage.setItem(MOOD_VOICE_KEY, moodVoiceOn ? "1" : "0"); } catch (e) {}
}
function renderMoodVoiceToggle() {
    if (typeof document === "undefined" || !document.createElement) return;
    if (!moodVoiceToggleEl) {
        let b = document.createElement("button");
        b.id = "moodVoiceToggle";
        b.className = "memory-toggle";
        b.onclick = function () { toggleMoodVoice(); };
        let anchor = voiceStabilityWrapEl;
        if (anchor && anchor.parentNode && anchor.parentNode.insertBefore) anchor.parentNode.insertBefore(b, anchor.nextSibling || null);
        else if ($("accBackup") && $("accBackup").appendChild) $("accBackup").appendChild(b);
        else return;
        moodVoiceToggleEl = b;
    }
    moodVoiceToggleEl.textContent = moodVoiceOn ? "Nada ikut suasana hati: Aktif" : "Nada ikut suasana hati: Mati";
    moodVoiceToggleEl.classList.toggle("on", moodVoiceOn);
}
function toggleMoodVoice() {
    moodVoiceOn = !moodVoiceOn;
    saveMoodVoice();
    renderMoodVoiceToggle();
    showToast(moodVoiceOn ? "Nada ikut suasana hati aktif" : "Nada ikut suasana hati mati");
}
/* v2.9.1: slider kecepatan suara di accordion "Suara & cadangan",
   tepat di bawah tombol Suara Rin. Dibangun dari JS supaya tidak
   perlu ubah index.html; memakai class .backup-note yang sudah ada
   supaya tampilannya sama dengan catatan di panel itu. */
function renderVoiceSpeed() {
    let b = $("voiceToggle");
    if (!b || typeof document === "undefined" || !document.createElement) return;
    if (!voiceSpeedWrapEl) {
        let wrap = document.createElement("div");
        wrap.id = "voiceSpeedWrap";
        wrap.className = "backup-note";
        let label = document.createElement("label");
        label.setAttribute("for", "voiceSpeed");
        label.textContent = "Kecepatan suara: ";
        let val = document.createElement("span");
        val.id = "voiceSpeedVal";
        label.appendChild(val);
        let slider = document.createElement("input");
        slider.type = "range";
        slider.id = "voiceSpeed";
        slider.min = String(SPEED_MIN);
        slider.max = String(SPEED_MAX);
        slider.step = "0.05";
        slider.value = String(voiceSpeed);
        slider.addEventListener("input", function () {
            voiceSpeed = clampVoiceSpeed(slider.value);
            saveVoiceSpeed();
            renderVoiceSpeedVal();
        });
        wrap.appendChild(label);
        wrap.appendChild(slider);
        let parent = b.parentNode;
        if (parent && parent.insertBefore) parent.insertBefore(wrap, b.nextSibling || null);
        else if ($("accBackup") && $("accBackup").appendChild) $("accBackup").appendChild(wrap);
        else return;
        voiceSpeedWrapEl = wrap;
    }
    let slider = voiceSpeedWrapEl.querySelector ? voiceSpeedWrapEl.querySelector("#voiceSpeed") : null;
    if (slider) slider.value = String(voiceSpeed);
    renderVoiceSpeedVal();
}
function renderVoiceToggle() {
    let b = $("voiceToggle");
    if (!b) return;
    b.textContent = voiceOn ? "Suara Rin: Aktif" : "Suara Rin: Mati";
    b.classList.toggle("on", voiceOn);
    renderVoiceSpeed();
    renderVoiceStability();
    renderMoodVoiceToggle();
}
function toggleVoice() {
    voiceOn = !voiceOn;
    saveVoice();
    if (!voiceOn) stopSpeaking();
    renderVoiceToggle();
    showToast(voiceOn ? "Suara Rin aktif" : "Suara Rin mati");
}
function pickRinVoice() {
    if (typeof speechSynthesis === "undefined" || !speechSynthesis.getVoices) return null;
    let voices = speechSynthesis.getVoices() || [];
    function score(v) {
        let s = 0;
        let lang = (v.lang || "").toLowerCase();
        let name = (v.name || "").toLowerCase();
        if (lang.indexOf("id") === 0) s += 10;
        if (name.indexOf("google bahasa indonesia") !== -1) s += 10;
        else if (name.indexOf("indonesian") !== -1) s += 5;
        if (name.indexOf("female") !== -1 || name.indexOf("wanita") !== -1) s += 2;
        return s;
    }
    let best = null;
    let bestScore = 0;
    voices.forEach(function (v) {
        let s = score(v);
        if (s > bestScore) {
            bestScore = s;
            best = v;
        }
    });
    return bestScore > 0 ? best : null;
}
/* v2.3: teks miring *...* adalah aksi/gerakan Rin (mis. *cekikikan*,
   *melirik sekilas*) — dibuang dari yang dibacakan TTS supaya Google
   tidak membacakannya. Teks tebal **...** tetap dibaca (penekanan). */
function stripSpeechMarkup(text) {
    return String(text || "")
        .replace(/\*\*\*([^*]+)\*\*\*/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/\*([^*]+)\*/g, "")
        .replace(/^📷\s*/, "Foto. ")
        .replace(/[😀-🙏🌀-🗿🚀-🛿☀-➿]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
}
/* v2.9: suara Rin dari ElevenLabs (voice "Rin-san" bikinan Ridwan, via
   Worker /tts) — fallback ke Google TTS kalau Worker belum dipasang,
   secret belum ada, kuota habis, atau audio gagal diputar. */
var rinAudio = null; // audio ElevenLabs yang sedang diputar
var speakSeq = 0; // token: balasan lama diabaikan kalau Stop / bicara baru
function speakRin(text, msgId) {
    let clean = stripSpeechMarkup(text);
    if (!clean) return;
    stopSpeaking();
    let seq = speakSeq;
    let eff = effectiveVoice(moodForSpeech(msgId)); // v2.9.3: nada ikut mood balasan ini
    speakRinElevenLabs(clean, msgId, seq, eff);
}
async function speakRinElevenLabs(clean, msgId, seq, eff) {
    try {
        if (typeof fetch === "undefined" || typeof Audio === "undefined") throw new Error("no-audio-fetch");
        // v2.12: putar ulang dari cache tanpa panggil /tts lagi (teks sama).
        let cached = (msgId && voiceCache[msgId] && voiceCache[msgId].text === clean) ? voiceCache[msgId] : null;
        if (cached && cached.url) {
            let audio = new Audio(cached.url);
            await playVoiceAudio(audio, cached.url, clean, msgId, seq, eff, true);
            return;
        }
        setVoiceLoading(msgId, true); // v2.12: tombol play jadi "…" selama /tts diambil
        // v2.12.1: coba /tts sekali lagi setelah 800 ms kalau gagal (jaringan
        // seluler kadang putus sesaat). Stop / bicara baru membatalkan retry.
        let r = null;
        let ttsErr = null;
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                r = await fetch(WORKER_URL + "/tts", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ text: clean.slice(0, 500), speed: (eff && eff.speed) || voiceSpeed, stability: (eff && eff.stability) || voiceStability })
                });
            } catch (e) {
                r = null;
                ttsErr = e;
            }
            if (seq !== speakSeq) return; // sudah di-Stop / bicara baru
            if (r && r.ok) break;
            // gagal: simpan error percobaan ini (bukan yang lama) untuk dilempar
            ttsErr = r ? new Error("tts-http-" + r.status) : (ttsErr || new Error("tts-gagal"));
            if (attempt === 0) {
                await new Promise(function (res) { setTimeout(res, 800); });
                if (seq !== speakSeq) return;
            }
        }
        if (!r || !r.ok) throw (ttsErr || new Error("tts-gagal"));
        let ct = "";
        try { ct = (r.headers && r.headers.get("Content-Type")) || ""; } catch (e) {}
        if (ct && ct.indexOf("audio") === -1) throw new Error("tts-bukan-audio");
        let blob = await r.blob();
        if (seq !== speakSeq) return;
        let url = URL.createObjectURL(blob);
        if (msgId) {
            voiceCachePut(msgId, { url: url, blob: blob, text: clean, duration: null, peaks: voiceDecorativePeaks(VOICE_BARS, voiceHash(msgId)), source: "eleven" });
            decodeVoiceAudio(blob, msgId); // v2.12: isi durasi + waveform asli (async, tanpa blokir putar)
        }
        let audio = new Audio(url);
        // v2.12.1: URL yang disimpan di cache JANGAN dicabut saat putar
        // selesai — dulu keepUrl=false sehingga URL mati setelah play pertama
        // dan putar ulang jatuh ke Google. Hanya dicabut saat entri dibuang
        // dari cache (voiceCachePut) atau kalau tidak ada msgId (tanpa cache).
        await playVoiceAudio(audio, url, clean, msgId, seq, eff, !!msgId);
    } catch (e) {
        if (seq !== speakSeq) return;
        setVoiceLoading(msgId, false);
        // v2.12.1: beri tahu user suaranya jadi suara perangkat, bukan suara Rin
        showToast("Suara Rin gagal dimuat — pakai suara perangkat");
        speakRinGoogle(clean, msgId, eff);
    }
}
function speakRinGoogle(clean, msgId, eff) {
    if (typeof speechSynthesis === "undefined" ||
        typeof SpeechSynthesisUtterance === "undefined") {
        setVoiceLoading(msgId, false); // v2.12: matikan status loading player
        showToast("Browser ini tidak mendukung suara");
        return;
    }
    stopSpeaking();
    let u = new SpeechSynthesisUtterance(clean);
    u.lang = "id-ID";
    u.rate = (eff && eff.speed) || voiceSpeed; // v2.9.3: kecepatan efektif (slider + offset mood)
    u.pitch = 1.05;
    let v = pickRinVoice();
    if (v) u.voice = v;
    speakingMsgId = msgId || null;
    markSpeakingButtons();
    u.onstart = function () { setSpeaking3D(true); startVoiceProgress(); }; // v2.5: bibir 3D ikut bicara
    u.onend = function () {
        setSpeaking3D(false);
        stopVoiceProgress();
        if (speakingMsgId === msgId) {
            speakingMsgId = null;
            markSpeakingButtons();
        }
    };
    u.onerror = function () {
        setSpeaking3D(false);
        stopVoiceProgress();
        if (speakingMsgId === msgId) {
            speakingMsgId = null;
            markSpeakingButtons();
        }
    };
    try {
        speechSynthesis.speak(u);
    } catch (e) {
        setSpeaking3D(false);
        stopVoiceProgress();
        speakingMsgId = null;
        markSpeakingButtons();
    }
}
function stopSpeaking() {
    speakSeq++; // batalkan fetch /tts yang masih jalan
    setSpeaking3D(false); // v2.5: bibir 3D berhenti
    stopVoiceProgress(); // v2.12: hentikan animasi progres player
    if (rinAudio) {
        try { rinAudio.pause(); } catch (e) {}
        rinAudio = null;
    }
    if (typeof speechSynthesis !== "undefined" && speechSynthesis.cancel) {
        try { speechSynthesis.cancel(); } catch (e) {}
    }
    speakingMsgId = null;
    markSpeakingButtons();
}
function markSpeakingButtons() {
    if (typeof document === "undefined" || !document.querySelectorAll) return;
    document.querySelectorAll(".speak-btn").forEach(function (b) {
        let on = speakingMsgId && b.dataset && b.dataset.msgId === speakingMsgId;
        b.classList.toggle("speaking", !!on);
        b.innerHTML = icon(on ? "stop" : "speaker");
    });
    markVoicePlayers(); // v2.12: sinkronkan juga player pesan suara
}

/* =================================================================
   15d2. Pesan suara ala WhatsApp (v2.12)
   Balasan Rin tampil seperti voice message: tombol play bundar,
   waveform batang, label durasi. Putar memakai jalur /tts yang sama
   (speakRinElevenLabs + fallback Google); audio di-cache per pesan
   supaya putar ulang tidak memanggil /tts lagi. Tidak ada aset baru,
   tidak ada perubahan Worker; gaya player disuntik dari JS supaya
   tetap script.js-only.
   ================================================================ */
var VOICE_BARS = 44; // jumlah batang waveform (ala WhatsApp ~40-50)
var voiceCache = {}; // msgId -> { url, blob, text, duration, peaks, source }
var voiceProgressTimer = null; // interval pemutar: batang played + label elapsed
var voiceStyleInjected = false;
// Warna mengikuti bubble Rin: tombol pakai --primary (seperti bubble user),
// batang belum diputar --muted (pudar), batang sudah diputar --primary.
var VOICE_PLAYER_CSS = [
    ".voice-player{display:flex;align-items:center;gap:10px;margin-top:10px;min-width:190px}",
    ".voice-play{flex-shrink:0;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:var(--primary);color:#fff;font-size:14px;line-height:1;display:flex;align-items:center;justify-content:center;cursor:pointer}",
    ".voice-play:active{opacity:.8}",
    ".voice-wave{flex:1;display:flex;align-items:center;gap:2px;height:32px;min-width:0}",
    ".voice-bar{flex:0 0 3px;width:3px;min-height:3px;background:var(--muted);opacity:.45;border-radius:2px}",
    ".voice-bar.played{background:var(--primary);opacity:1}",
    ".voice-player.playing .voice-bar:not(.played){animation:voiceBarPulse .9s ease-in-out infinite}",
    ".voice-player.playing .voice-bar:nth-child(3n):not(.played){animation-delay:.15s}",
    ".voice-player.playing .voice-bar:nth-child(4n):not(.played){animation-delay:.3s}",
    ".voice-dur{flex-shrink:0;font-size:11px;color:var(--muted);min-width:28px;text-align:right}",
    "@keyframes voiceBarPulse{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.3)}}"
].join("");
function formatVoiceDuration(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2);
}
function estimateVoiceDuration(clean) {
    let n = String(clean || "").replace(/\s+/g, " ").trim().length;
    return Math.max(1, Math.round(n / 14)); // ~14 karakter/detik untuk suara Indonesia
}
function voiceHash(s) {
    let h = 0;
    s = String(s || "");
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
}
function voiceDecorativePeaks(count, seed) {
    count = count || VOICE_BARS;
    let peaks = [];
    let s = (seed || 0) + 7;
    for (let i = 0; i < count; i++) {
        s = (s * 9301 + 49297) % 233280;
        let r = s / 233280;
        peaks.push(Math.min(1, Math.max(0.15, 0.25 + 0.65 * Math.abs(Math.sin(i * 0.9 + r * 3)))));
    }
    return peaks;
}
function voiceWavePeaks(buffer, count) {
    count = count || VOICE_BARS;
    let ch = null;
    try { ch = buffer && buffer.getChannelData ? buffer.getChannelData(0) : null; } catch (e) { ch = null; }
    if (!ch || !ch.length) return voiceDecorativePeaks(count, 0);
    let peaks = [];
    let per = Math.max(1, Math.floor(ch.length / count));
    let step = Math.max(1, Math.floor(per / 16));
    for (let i = 0; i < count; i++) {
        let max = 0;
        let start = i * per;
        let end = Math.min(ch.length, start + per);
        for (let j = start; j < end; j += step) {
            let v = ch[j] < 0 ? -ch[j] : ch[j];
            if (v > max) max = v;
        }
        peaks.push(Math.min(1, Math.max(0.08, max)));
    }
    return peaks;
}
function injectVoicePlayerStyle() {
    if (voiceStyleInjected) return;
    if (typeof document === "undefined" || !document.createElement) return;
    try {
        let st = document.createElement("style");
        st.textContent = VOICE_PLAYER_CSS;
        if (document.head && document.head.appendChild) document.head.appendChild(st);
        else if (document.body && document.body.appendChild) document.body.appendChild(st);
        else if (document.documentElement && document.documentElement.appendChild) document.documentElement.appendChild(st);
        else return;
        voiceStyleInjected = true;
    } catch (e) {}
}
function buildVoicePlayer(text, msgId) {
    injectVoicePlayerStyle();
    let clean = stripSpeechMarkup(text);
    let entry = (msgId && voiceCache[msgId]) || null;
    let peaks = (entry && entry.peaks) || voiceDecorativePeaks(VOICE_BARS, voiceHash(msgId || text));
    let player = document.createElement("div");
    player.className = "voice-player";
    player.dataset.msgId = msgId || "";
    let playBtn = document.createElement("button");
    playBtn.className = "voice-play";
    setVoicePlayIcon(playBtn, "play");
    playBtn.dataset.msgId = msgId || "";
    playBtn.onclick = function () { toggleVoiceBubble(msgId, text); };
    player.appendChild(playBtn);
    let wave = document.createElement("div");
    wave.className = "voice-wave";
    for (let i = 0; i < VOICE_BARS; i++) {
        let bar = document.createElement("span");
        bar.className = "voice-bar";
        bar.style.height = Math.round((peaks[i] || 0.3) * 100) + "%";
        wave.appendChild(bar);
    }
    player.appendChild(wave);
    let dur = document.createElement("span");
    dur.className = "voice-dur";
    dur.textContent = (entry && entry.duration) ? formatVoiceDuration(entry.duration) : formatVoiceDuration(estimateVoiceDuration(clean));
    player.appendChild(dur);
    return player;
}
function voicePlayerEl(msgId) {
    if (typeof document === "undefined" || !document.querySelectorAll || !msgId) return null;
    let found = null;
    document.querySelectorAll(".voice-player").forEach(function (p) {
        if (p.dataset && p.dataset.msgId === msgId) found = p;
    });
    return found;
}
function setVoiceLoading(msgId, on) {
    let p = voicePlayerEl(msgId);
    if (!p) return;
    p.classList.toggle("loading", !!on);
    let btn = p.querySelector(".voice-play");
    if (btn) setVoicePlayIcon(btn, on ? "loading" : ((speakingMsgId === msgId) ? "pause" : "play"));
}
function refreshVoicePlayer(msgId) {
    let p = voicePlayerEl(msgId);
    if (!p) return;
    let entry = voiceCache[msgId];
    if (!entry) return;
    let bars = p.querySelectorAll(".voice-bar");
    if (entry.peaks) bars.forEach(function (b, i) {
        if (entry.peaks[i] !== undefined) b.style.height = Math.round(entry.peaks[i] * 100) + "%";
    });
    let dur = p.querySelector(".voice-dur");
    if (dur && entry.duration) dur.textContent = formatVoiceDuration(entry.duration);
}
function markVoicePlayers() {
    if (typeof document === "undefined" || !document.querySelectorAll) return;
    document.querySelectorAll(".voice-player").forEach(function (p) {
        let id = (p.dataset && p.dataset.msgId) || "";
        let playing = !!(speakingMsgId && id && speakingMsgId === id);
        p.classList.toggle("playing", playing);
        p.classList.remove("loading");
        let btn = p.querySelector(".voice-play");
        if (btn) setVoicePlayIcon(btn, playing ? "pause" : "play");
        let entry = id && voiceCache[id];
        let bars = p.querySelectorAll(".voice-bar");
        let dur = p.querySelector(".voice-dur");
        if (playing && rinAudio && entry && entry.duration) {
            let t = rinAudio.currentTime || 0;
            let played = Math.floor((t / entry.duration) * bars.length);
            bars.forEach(function (b, i) { b.classList.toggle("played", i < played); });
            if (dur) dur.textContent = formatVoiceDuration(t);
        } else {
            bars.forEach(function (b) { b.classList.remove("played"); });
            if (dur && entry && entry.duration) dur.textContent = formatVoiceDuration(entry.duration);
        }
    });
}
function startVoiceProgress() {
    stopVoiceProgress();
    if (typeof setInterval === "undefined") return;
    voiceProgressTimer = setInterval(function () {
        if (!speakingMsgId) { stopVoiceProgress(); return; }
        markVoicePlayers();
    }, 150);
}
function stopVoiceProgress() {
    if (voiceProgressTimer !== null) {
        try { clearInterval(voiceProgressTimer); } catch (e) {}
        voiceProgressTimer = null;
    }
}
function toggleVoiceBubble(msgId, text) {
    if (speakingMsgId && msgId && speakingMsgId === msgId) { stopSpeaking(); return; }
    speakRin(text, msgId);
}
function voiceCachePut(msgId, entry) {
    if (!msgId) return;
    let keys = Object.keys(voiceCache);
    if (!voiceCache[msgId] && keys.length >= 10) { // batasi memori: buang yang paling lama
        let old = voiceCache[keys[0]];
        if (old && old.url && typeof URL !== "undefined" && URL.revokeObjectURL) {
            try { URL.revokeObjectURL(old.url); } catch (e) {}
        }
        delete voiceCache[keys[0]];
    }
    voiceCache[msgId] = entry;
}
function decodeVoiceAudio(blob, msgId) {
    try {
        let AC = null;
        if (typeof window !== "undefined") AC = window.AudioContext || window.webkitAudioContext || null;
        if (!AC && typeof AudioContext !== "undefined") AC = AudioContext;
        if (!AC || !blob || typeof blob.arrayBuffer !== "function") return; // tanpa AudioContext: pakai waveform dekoratif
        let ctx = new AC();
        blob.arrayBuffer().then(function (buf) {
            return ctx.decodeAudioData(buf);
        }).then(function (audioBuf) {
            let entry = voiceCache[msgId];
            if (!entry) return;
            entry.duration = audioBuf.duration;
            entry.peaks = voiceWavePeaks(audioBuf, VOICE_BARS);
            refreshVoicePlayer(msgId);
            try { if (ctx.close) ctx.close(); } catch (e) {}
        }).catch(function () { /* gagal decode: tetap pakai waveform dekoratif */ });
    } catch (e) {}
}
async function playVoiceAudio(audio, url, clean, msgId, seq, eff, keepUrl) {
    if (seq !== speakSeq) return;
    rinAudio = audio;
    speakingMsgId = msgId || null;
    markSpeakingButtons();
    audio.onplay = function () { setSpeaking3D(true); startVoiceProgress(); }; // v2.5: bibir 3D ikut bicara
    audio.onended = function () {
        setSpeaking3D(false);
        stopVoiceProgress();
        if (!keepUrl) { try { URL.revokeObjectURL(url); } catch (e) {} }
        if (rinAudio === audio) rinAudio = null;
        if (speakingMsgId === msgId) { speakingMsgId = null; markSpeakingButtons(); }
    };
    audio.onerror = function () {
        setSpeaking3D(false);
        stopVoiceProgress();
        if (!keepUrl) { try { URL.revokeObjectURL(url); } catch (e) {} }
        if (rinAudio === audio) rinAudio = null;
        if (speakingMsgId === msgId) { speakingMsgId = null; markSpeakingButtons(); }
        if (seq !== speakSeq) return; // v2.12.1: sudah di-Stop / fallback sudah jalan — jangan bicara dobel
        // v2.12.1: beri tahu user suaranya jadi suara perangkat, bukan suara Rin
        showToast("Suara Rin gagal dimuat — pakai suara perangkat");
        speakRinGoogle(clean, msgId, eff);
    };
    // v2.12.1: putar ulang sekali kalau play() ditolak (aktivasi kadang
    // kedaluwarsa di HP); hanya untuk penolakan izin/abort — error lain
    // langsung dilempar ke caller (fallback Google + toast).
    try {
        await audio.play();
    } catch (e) {
        if (e && (e.name === "NotAllowedError" || e.name === "AbortError")) {
            await new Promise(function (res) { setTimeout(res, 300); });
            if (seq !== speakSeq) return;
            await audio.play(); // gagal lagi -> throw, ditangani caller
        } else {
            throw e;
        }
    }
}

/* --- 15e. Input suara: STT (SpeechRecognition) --- */
function getSpeechRecognition() {
    if (typeof window === "undefined") return null;
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}
function toggleMic() {
    if (listening) stopListening();
    else startListening();
}
function startListening() {
    let SR = getSpeechRecognition();
    if (!SR) {
        showToast("Browser ini tidak mendukung input suara");
        return;
    }
    if (recognition) {
        try { recognition.stop(); } catch (e) {}
    }
    let input = $("userInput");
    micBaseText = input ? input.value : "";
    try {
        recognition = new SR();
        recognition.lang = "id-ID";
        recognition.interimResults = true;
        recognition.continuous = false;
        recognition.onresult = function (e) {
            let finalText = "";
            let interim = "";
            for (let i = e.resultIndex; i < e.results.length; i++) {
                let r = e.results[i];
                if (r.isFinal) finalText += r[0].transcript;
                else interim += r[0].transcript;
            }
            let t = (finalText || interim).trim();
            if (input) {
                input.value = (micBaseText ? micBaseText + " " : "") + t;
                input.focus();
            }
        };
        recognition.onerror = function (e) {
            if (e && e.error === "not-allowed") {
                showToast("Izin mikrofon ditolak");
            } else if (e && e.error !== "aborted" && e.error !== "no-speech") {
                showToast("Input suara gagal, coba lagi");
            }
        };
        recognition.onend = function () {
            listening = false;
            updateMicButton();
        };
        recognition.onstart = function () {
            listening = true;
            updateMicButton();
        };
        recognition.start();
    } catch (e) {
        showToast("Input suara gagal, coba lagi");
        recognition = null;
        listening = false;
        updateMicButton();
    }
}
function stopListening() {
    if (recognition) {
        try { recognition.stop(); } catch (e) {}
    }
    listening = false;
    updateMicButton();
}
function updateMicButton() {
    let b = $("micBtn");
    if (!b) return;
    b.innerHTML = icon("mic");
    b.classList.toggle("recording", listening);
}

/* =================================================================
   16. Event listener (sekali saja)
   ================================================================ */

on("userInput", "keydown", function (e) {
    if (e.key === "Enter") {
        e.preventDefault();
        sendMessage();
    }
});

on("renameInput", "keydown", function (e) {
    if (e.key === "Enter") {
        e.preventDefault();
        saveRename();
    }
});

on("fileInput", "change", async function () {
    let file = this.files[0];
    if (!file) return;
    try {
        pendingImage = await resizeImage(file);
        $("previewImg").src = pendingImage.dataUrl;
        $("previewBar").classList.add("show");
    } catch (e) {
        removeImage();
    }
});

/* =================================================================
   18. Rin L2D (v2.30) — model Live2D Hiyori di panggung
   ================================================================
   Menggantikan viewer 3D lama. Model sample resmi Live2D "Hiyori
   Momose" dimuat malas dari CDN hanya saat panggung pertama dibuka,
   jadi chat biasa tidak melambat. File model (.moc3, .model3.json,
   tekstur) dan Cubism Core TIDAK PERNAH masuk repo — lisensi
   Live2D melarang redistribusi; semuanya dimuat lewat CDN saat
   runtime. Hiyori tidak boleh diubah desainnya (tanpa recolor,
   tanpa ganti nama) — model dipakai apa adanya. Tulisan copyright
   Live2D wajib tampil di dalam panggung (index.html).
   Runtime: PIXI.js 7 + pixi-live2d-display 0.4.0 (paket cubism4) +
   Cubism Core dari CDN Live2D.
   Mood 12 Rin dipetakan ke PARAMETER model (model ini tidak punya
   file ekspresi .exp3.json): blush, senyum mata, bentuk mulut, alis.
   Kedip, napas, dan fisika rambut jalan otomatis dari framework.
   Motion Idle acak diputar otomatis oleh MotionManager; ketuk model
   memainkan motion TapBody (m04). Lip-sync: simulasi seperti dulu
   (bukan dari audio) — ParamMouthOpenY berubah acak tiap ~90 ms
   selama Rin bersuara.
   Override parameter (mood + lip-sync) dipasang di event
   beforeModelUpdate — setelah motion/kedip/fisika, sebelum model
   digambar — supaya tidak ditimpa motion. Render hanya jalan saat
   panggung terbuka (hemat baterai). */

var L2D_MODEL_URL = "https://cdn.jsdelivr.net/gh/Live2D/CubismWebSamples@b1de66b0b1f1cb881d95fb6158622aeb6a2827bd/Samples/Resources/Hiyori/Hiyori.model3.json";
var L2D_CORE_URL = "https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js";
var L2D_PIXI_URL = "https://cdn.jsdelivr.net/npm/pixi.js@7.4.2/dist/pixi.min.js";
var L2D_LIVE2D_URL = "https://cdn.jsdelivr.net/npm/pixi-live2d-display@0.4.0/dist/cubism4.min.js";

// v2.30: 12 mood Rin -> parameter Hiyori (nilai target; di-lerp pelan
// di s3applyOverrides). ParamEyeLOpen/ROpen HANYA dipakai untuk
// ngantuk — kalau dipasang tiap frame, kedip otomatis dari motion
// ikut ketimpa.
var MOOD_L2D_PARAMS = {
    senang: { ParamEyeLSmile: 1, ParamEyeRSmile: 1, ParamMouthForm: 1, ParamBrowLY: 0.15, ParamBrowRY: 0.15 },
    kesal: { ParamBrowLAngle: -0.8, ParamBrowRAngle: -0.8, ParamMouthForm: -0.6 },
    santai: { ParamEyeLSmile: 0.25, ParamEyeRSmile: 0.25, ParamMouthForm: 0.3 },
    dingin: { ParamBrowLY: 0.1, ParamBrowRY: 0.1 },
    malu: { ParamCheek: 1, ParamEyeLSmile: 0.5, ParamEyeRSmile: 0.5, ParamBrowLAngle: 0.5, ParamBrowRAngle: 0.5, ParamMouthForm: -0.3 },
    ngambek: { ParamMouthForm: -1, ParamBrowLAngle: -0.6, ParamBrowRAngle: -0.6, ParamCheek: 0.3 },
    ngantuk: { ParamEyeLOpen: 0.35, ParamEyeROpen: 0.35, ParamBrowLY: -0.4, ParamBrowRY: -0.4 },
    salting: { ParamCheek: 1, ParamBrowLAngle: 0.8, ParamBrowRAngle: 0.8, ParamEyeLSmile: 0.3, ParamEyeRSmile: 0.3, ParamMouthForm: 0.2 },
    bingung: { ParamBrowLAngle: 0.6, ParamBrowRAngle: -0.2, ParamBrowLY: 0.2, ParamBrowRY: -0.1, ParamMouthForm: -0.2 },
    panik: { ParamBrowLAngle: 1, ParamBrowRAngle: 1, ParamBrowLY: 0.3, ParamBrowRY: 0.3, ParamMouthForm: -0.4, ParamCheek: 0.2 },
    serius: { ParamBrowLAngle: -0.4, ParamBrowRAngle: -0.4 },
    jahil: { ParamEyeLSmile: 0.7, ParamEyeRSmile: 0.7, ParamMouthForm: 0.8, ParamBrowLAngle: -0.3, ParamBrowRAngle: -0.3 }
};
// Semua parameter yang pernah dipakai mood/sentuhan — dipakai untuk
// mengembalikan ke netral (0) saat mood tidak menyebutkannya.
var MOOD_L2D_ALL_PARAMS = ["ParamCheek", "ParamEyeLSmile", "ParamEyeRSmile", "ParamEyeLOpen", "ParamEyeROpen", "ParamMouthForm", "ParamBrowLY", "ParamBrowRY", "ParamBrowLAngle", "ParamBrowRAngle"];
// v2.30: ketuk model (hit area "Body" satu-satunya) — kalimat kaget
// ala Rin + alis terangkat. Motion TapBody (m04) ikut dimainkan.
var TOUCH_L2D_LINES = ["H-hei! Jangan sentuh sembarangan!", "A-apa yang kamu lakukan?!"];
var TOUCH_L2D_PARAMS = { ParamBrowLAngle: 0.8, ParamBrowRAngle: 0.8, ParamBrowLY: 0.3, ParamBrowRY: 0.3, ParamMouthForm: -0.2 };

var S3 = {
    open: false,
    ready: false,      // model Live2D berhasil dimuat
    loading: false,
    model: null,       // PIXI.live2d.Live2DModel (Hiyori)
    app: null,         // PIXI.Application
    speaking: false,
    baseW: 0, baseH: 0, baseY: 0, // ukuran dasar model (untuk fit ke panggung)
    moodTargets: null, // target parameter mood aktif
    moodCur: null,     // nilai parameter saat ini (di-lerp menuju target)
    mouthUntil: 0, mouthTarget: 0, mouthValue: 0,
    touchUntil: 0, touchActive: false,
    entArmed: false, entActive: false, entT0: 0, entDur: 0.9,
    loopStarted: false, resizeBound: false
};
function s3el(id) { return (typeof document !== "undefined") ? document.getElementById(id) : null; }
function s3status(text) {
    let el = s3el("stage3dStatus");
    if (el) el.textContent = text || "";
}
function s3now() {
    try { return (typeof performance !== "undefined" && performance.now) ? performance.now() / 1000 : 0; } catch (e) { return 0; }
}
function s3easeInOut(p) {
    p = Math.min(Math.max(p, 0), 1);
    return p * p * (3 - 2 * p);
}
function s3clamp01(v) { return Math.min(Math.max(v, 0), 1); }
// v2.30: nama fungsi dipertahankan (setSpeaking3D) supaya hook TTS
// yang sudah ada (speakRin, playVoiceAudio) tidak perlu diubah.
function setSpeaking3D(on) {
    S3.speaking = !!on;
    if (!on) { S3.mouthTarget = 0; }
}
function s3setParam(id, value) {
    try {
        if (!S3.model || !S3.model.internalModel || !S3.model.internalModel.coreModel) return;
        S3.model.internalModel.coreModel.setParameterValueById(id, value);
    } catch (e) {}
}
function s3getParam(id) {
    try {
        if (!S3.model || !S3.model.internalModel || !S3.model.internalModel.coreModel) return 0;
        let v = S3.model.internalModel.coreModel.getParameterValueById(id);
        return (typeof v === "number" && !isNaN(v)) ? v : 0;
    } catch (e) { return 0; }
}
function applyMood3D() {
    let chat = (typeof getActive === "function") ? getActive() : null;
    let mood = (chat && chat.mood) || "santai";
    let label = s3el("stage3dMood");
    if (label) {
        try { label.textContent = "Suasana hati: " + faceInfo(mood).label; } catch (e) {}
    }
    S3.moodTargets = MOOD_L2D_PARAMS[mood] || {};
    S3.moodCur = null; // lerp mulai dari nilai model saat ini
}
function openStage3D() {
    let stage = s3el("stage3d");
    if (!stage) return;
    stage.classList.add("show");
    S3.open = true;
    S3.entArmed = true; S3.entActive = false;
    toggleSidebar(false);
    applyMood3D();
    if (!S3.ready && !S3.loading) ensureStage3D();
    else if (S3.ready) { startStageLoop(); }
}
function closeStage3D() {
    S3.open = false;
    S3.entActive = false;
    S3.touchActive = false;
    S3.moodCur = null;
    try {
        if (S3.model && S3.model.internalModel && S3.model.internalModel.motionManager) {
            S3.model.internalModel.motionManager.stopAllMotions();
        }
    } catch (e) {}
    stopStageLoop();
    let stage = s3el("stage3d");
    if (stage) stage.classList.remove("show");
}
function s3say(text) {
    let el = s3el("stage3dTouch");
    if (!el) return;
    el.textContent = text || "";
    el.classList.add("show");
    clearTimeout(s3say.timer);
    clearTimeout(s3say.timer2);
    s3say.timer = setTimeout(function () {
        el.classList.remove("show");
        // v2.8.1: kosongkan teks setelah memudar, supaya gelembung
        // (in-flow) tidak menyisakan ruang kosong di atas model.
        s3say.timer2 = setTimeout(function () {
            if (!el.classList.contains("show")) el.textContent = "";
        }, 300);
    }, 2500);
}
function loadScriptL2D(url) {
    return new Promise(function (resolve, reject) {
        if (typeof document === "undefined") { reject(new Error("document tidak tersedia")); return; }
        let sc = document.createElement("script");
        sc.src = url;
        sc.async = true;
        sc.onload = function () { resolve(); };
        sc.onerror = function () { reject(new Error("gagal memuat " + url)); };
        (document.head || document.body || document.documentElement).appendChild(sc);
    });
}
// v2.30: pas-kan model ke panggung (skala + tengah). Ukuran dasar
// diambil dari internalModel (originalWidth/Height) supaya resize
// tidak menghitung dari ukuran yang sudah diskala.
function s3fitModel() {
    if (!S3.model || !S3.app) return;
    let c = s3el("stage3dCanvas");
    if (!c || !c.clientWidth || !c.clientHeight) return;
    let w = c.clientWidth, h = c.clientHeight;
    try {
        S3.model.anchor.set(0.5, 0.5);
        S3.model.position.set(w / 2, h * 0.52);
        S3.baseY = h * 0.52;
        let bw = S3.baseW, bh = S3.baseH;
        if (bw && bh) {
            let scale = Math.min(w / bw, h / bh) * 0.98;
            S3.model.scale.set(scale);
        }
    } catch (e) {}
}
// v2.30: override parameter — dipanggil dari event beforeModelUpdate
// (internalModel), yaitu SETELAH motion/kedip/fokus/napas/fisika dan
// SEBELUM model digambar. Kalau dipasang dari ticker biasa, motion
// (yang menganimasikan hampir semua parameter wajah) akan menimpanya.
// loadParameters() di akhir update mengembalikan state pasca-motion,
// jadi override di sini tidak menumpuk ke frame berikutnya.
function s3applyOverrides() {
    if (!S3.model || !S3.open) return;
    let now = s3now();
    if (S3.touchActive && now >= S3.touchUntil) S3.touchActive = false;
    let targets = S3.moodTargets || {};
    let touch = S3.touchActive;
    if (!S3.moodCur) S3.moodCur = {};
    MOOD_L2D_ALL_PARAMS.forEach(function (id) {
        let target = touch ? (TOUCH_L2D_PARAMS[id] !== undefined ? TOUCH_L2D_PARAMS[id] : 0)
                           : (targets[id] !== undefined ? targets[id] : 0);
        let cur = (S3.moodCur[id] !== undefined) ? S3.moodCur[id] : s3getParam(id);
        let next = cur + (target - cur) * 0.25;
        S3.moodCur[id] = next;
        s3setParam(id, next);
    });
    // Lip-sync (simulasi, seperti dulu): mulut buka-tutup acak selama
    // Rin bersuara; mulut terbuka saat kaget; tertutup kalau diam.
    if (S3.speaking) {
        if (now >= S3.mouthUntil) {
            S3.mouthTarget = 0.35 + Math.random() * 0.55;
            S3.mouthUntil = now + 0.09;
        }
    } else if (touch) {
        S3.mouthTarget = 0.5;
    } else {
        S3.mouthTarget = 0;
    }
    S3.mouthValue += (S3.mouthTarget - S3.mouthValue) * 0.4;
    s3setParam("ParamMouthOpenY", S3.mouthValue);
}
function s3playMotion(group, index, priority) {
    if (!S3.model) return;
    try {
        let p = S3.model.motion(group, index, priority);
        if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (e) {}
}
function handleTouchL2D(names) {
    if (!S3.model || !S3.open || S3.entActive) return;
    if (!names || names.indexOf("Body") === -1) return;
    s3playMotion("TapBody", 0, 3); // prioritas FORCE: memotong Idle
    let line = TOUCH_L2D_LINES[Math.floor(Math.random() * TOUCH_L2D_LINES.length)];
    S3.touchActive = true;
    S3.touchUntil = s3now() + 1.8;
    s3say(line);
    try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15); } catch (err) {}
}
// v2.30: entrance sederhana — fade-in + naik sedikit (~0,9 detik).
// Bukan entrance lama (jalan/berputar/mengintip); model 2D cukup
// muncul pelan. Dimainkan tiap kali panggung dibuka (begitu model siap).
function s3startEntranceL2D() {
    if (!S3.open || !S3.model || !S3.entArmed) return;
    S3.entArmed = false;
    S3.entActive = true;
    S3.entT0 = s3now();
    S3.baseY = S3.model.position.y;
    try { S3.model.alpha = 0; } catch (e) {}
}
function s3entranceTickL2D(now) {
    if (!S3.entActive || !S3.model) return;
    let p = (now - S3.entT0) / (S3.entDur || 0.9);
    if (p >= 1) {
        S3.entActive = false;
        try { S3.model.alpha = 1; S3.model.position.y = S3.baseY; } catch (e) {}
        return;
    }
    let e = s3easeInOut(p);
    try {
        S3.model.alpha = e;
        S3.model.position.y = S3.baseY + (1 - e) * 30;
    } catch (err) {}
}
function s3tickL2D() {
    if (!S3.open) return;
    s3entranceTickL2D(s3now());
}
async function ensureStage3D() {
    S3.loading = true;
    s3status("Memuat Rin L2D…");
    try {
        if (typeof window === "undefined" || typeof window.WebGLRenderingContext === "undefined") {
            throw new Error("WebGL tidak tersedia");
        }
        await loadScriptL2D(L2D_CORE_URL);
        if (typeof window === "undefined" || !window.Live2DCubismCore) throw new Error("Cubism Core gagal dimuat");
        await loadScriptL2D(L2D_PIXI_URL);
        if (!window.PIXI) throw new Error("PIXI gagal dimuat");
        await loadScriptL2D(L2D_LIVE2D_URL);
        if (!window.PIXI.live2d || !window.PIXI.live2d.Live2DModel) throw new Error("pixi-live2d-display gagal dimuat");
        let container = s3el("stage3dCanvas");
        if (!container) throw new Error("wadah panggung tidak ada");
        let app = new window.PIXI.Application({
            width: container.clientWidth || 300,
            height: container.clientHeight || 400,
            transparent: true,
            antialias: true,
            resolution: Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 2),
            autoStart: false
        });
        container.innerHTML = "";
        container.appendChild(app.view);
        let model = await window.PIXI.live2d.Live2DModel.from(L2D_MODEL_URL, {
            autoInteract: true,
            motionPreload: "ALL"
        });
        if (!model) throw new Error("model gagal dimuat");
        model.autoInteract = true; // tatap ikut pointer + ketuk (pasti aktif)
        let im = model.internalModel;
        S3.baseW = (im && im.originalWidth) || model.width || 0;
        S3.baseH = (im && im.originalHeight) || model.height || 0;
        app.stage.addChild(model);
        S3.model = model; S3.app = app;
        s3fitModel();
        model.on("hit", handleTouchL2D);
        if (im && typeof im.on === "function") {
            im.on("beforeModelUpdate", s3applyOverrides);
        } else {
            // Cadangan kalau event tidak tersedia: override dari ticker
            // (kalah melawan motion, tapi tidak crash).
            try { app.ticker.add(s3applyOverrides); } catch (e) {}
        }
        if (!S3.resizeBound && typeof window !== "undefined" && window.addEventListener) {
            S3.resizeBound = true;
            window.addEventListener("resize", function () {
                if (!S3.open || !S3.app || !S3.model) return;
                let c = s3el("stage3dCanvas");
                if (!c || !c.clientWidth || !c.clientHeight) return;
                try {
                    S3.app.renderer.resize(c.clientWidth, c.clientHeight);
                    s3fitModel();
                } catch (e) {}
            });
        }
        S3.ready = true;
        S3.loading = false;
        s3status("");
        applyMood3D();
        s3playMotion("Idle"); // motion Idle acak pertama; MotionManager lanjut otomatis
        startStageLoop();
    } catch (e) {
        S3.loading = false;
        s3status("Rin L2D tidak bisa dimuat di perangkat ini. Coba lagi nanti ya.");
        showToast("Hmph! Rin L2D gagal dimuat");
    }
}
function startStageLoop() {
    if (!S3.ready || !S3.open || !S3.app) return;
    try { S3.app.start(); } catch (e) {}
    if (!S3.loopStarted) {
        S3.loopStarted = true;
        try { S3.app.ticker.add(s3tickL2D); } catch (e) {}
    }
    if (S3.entArmed) s3startEntranceL2D();
}
function stopStageLoop() {
    S3.entActive = false;
    if (S3.app) { try { S3.app.stop(); } catch (e) {} }
    if (S3.model) { try { S3.model.alpha = 1; } catch (e) {} }
}

/* =================================================================
   17. Init (sekali saja, di akhir file)
   ================================================================ */

extendPresets();
loadTheme();
loadStore();
loadPersona();
loadMemory();
loadVoice(); // v2
loadVoiceSpeed(); // v2.9.1
loadVoiceStability(); // v2.9.2
loadMoodVoice(); // v2.9.3
renderVoiceToggle(); // v2
if (typeof speechSynthesis !== "undefined" && speechSynthesis.addEventListener) {
    // v2: daftar suara kadang baru terisi belakangan (async)
    speechSynthesis.addEventListener("voiceschanged", function () { pickRinVoice(); });
}
initHeaderFace();
initAttach();
initProfile();
renderChat();
renderList();


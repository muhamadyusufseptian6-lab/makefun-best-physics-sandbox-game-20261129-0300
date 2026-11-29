[![make.fun competition](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![make.fun rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/muhamadyusufseptian6-lab/makefun-best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![make.fun reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/muhamadyusufseptian6-lab/makefun-best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

# MENARA GOYANG! — Sandbox Fisika Warung Pinggir Jurang

Susun menara setinggi langit dari papan kayu dan balok besi di samping Warung
Pak Slamet — lalu luncurkan kendaraan buatanmu melewati jurang 5 meter. Kalau
menara ambruk, itu bukan salahmu. Itu gravitasi. (Dan mungkin gempa.)

Fisika Verlet asli: papan bisa patah kalau ketarik terlalu keras, tali cuma
bisa menarik, pegas mantul, roda bisa dikendarai, dan tanah ikut bergeser
saat gempa. Tidak ada library, tidak ada internet — cuma file statis.

## Main

Buka `game/index.html` di desktop Chrome — tanpa server, tanpa internet,
tanpa instalasi apa pun. Atau jalankan `node serve.ts` lalu buka
http://localhost:8080.

| Kontrol | Fungsi |
|---|---|
| Mouse (tarik) | Pasang papan / balok / pegas / tali |
| Mouse (klik) | Pasang roda (dekat ujung papan = langsung dapat as) |
| 1–5 | Pilih part: Papan, Besi, Roda, Pegas, Tali |
| E | Mode hapus (klik part untuk membongkar) |
| ← / → atau A / D | Jalankan roda kendaraan |
| Q / Spasi | GEMPA! |
| W | Angin mati → kanan → kiri |
| R | Bongkar semua (menara demo dibangun lagi) |
| P | Jeda |
| M | Suara hidup / mati |

## Tujuan

- **Menara:** bangun setinggi mungkin di tanah kiri. Penggaris meter di kiri
  layar mengukur tinggimu — rekor tersimpan selama sesi.
- **Jurang:** rakit kendaraan dan luncurkan melewati jurang 5 meter di kanan.
  Lompatan terjauhmu tercatat.
- **Bertahan:** angin bisa menggoyang menara, gempa bisa merobohkannya.
  Papan kayu ringan tapi gampang patah; balok besi kuat tapi berat; tali
  tambang menahan menara dari samping.

## Screenshots

`1-menara.jpg` — menara 9,2 m berdiri di samping warung, mobil parkir,
toolbar lengkap. `2-ambruk.jpg` — menara 10 tingkat oleng di tengah gempa
(GEMPA!! + AMBRUK!), mobilnya ikut nyemplung ke jurang. `3-lompat.jpg` —
mobil melayang di atas jurang, lompatan 6,8 m. `4-bangun.jpg` — menara
setengah jadi + garis hantu papan yang sedang ditarik.

## Cara kerja (untuk yang penasaran)

- `game/src/physics.js` — inti Verlet: partikel + batang / pegas / tali,
  tabrakan tanah, dinding, air, antar-partikel, dan kapsul batang (papan jadi
  permukaan padat). Fixed-step 1/60, 30 iterasi constraint, batas kecepatan
  anti-ledakan.
- `game/src/world.js` — bangun / hapus part, skor (tinggi + lompatan),
  gempa, angin, serpihan, dan teks melayang.
- `game/src/render.js` — latar pre-render (langit, warung, jurang, penggaris)
  + gambar part, roda, pegas, tali, dan debu.
- `game/src/shots.js` — scene deterministik: demo awal + 4 scene screenshot
  (`?shot=menara|ambruk|lompat|bangun&seed=7`).
- `game/src/input.js`, `game/src/audio.js`, `game/src/rng.js`,
  `game/src/config.js` — input, suara sintesis Web Audio, RNG ber-seed,
  semua konstanta tuning.
- `main.ts` — menyalin `game/` + `screenshots/` ke `/output` dan menulis
  `dossier.json` dengan `buildDossier` (Node 22, stdlib only).

Semua keacakan lewat RNG ber-seed; seed + langkah yang sama = permainan
yang sama.

---

Dibangun untuk kompetisi make.fun "Make the best physics sandbox game". Kode referral: `515temp1`

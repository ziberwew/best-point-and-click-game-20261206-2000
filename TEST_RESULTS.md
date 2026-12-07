# TEST_RESULTS — TIDEBOUND (best-point-and-click-game-20261206-2000)

## 1. Headless logic sim (Node, `sim-test.mjs`, exit 0)

Full playthrough through the real `world.js`/`dialogue.js`/`inventory.js` code paths —
**34 passed, 0 failed**:

- Boot on the shore, 6 hotspots, objective "Talk to Old Bram".
- Bram dialogue opens at `start`, topic `why` recorded in his memory, echo log grows,
  conversation closes cleanly.
- Tide pool gives rusty key + three shells, then the Echo Conch.
- Boat gives flint & steel; hut door unlocks with the key (key consumed) and enters the hut.
- Hut: oil taken, wick taken, tide chart read (crescent · three · middle).
- Lantern room: dial blocked while dark; flint rejected before oil (wrong-order guard);
  oil → wick → flint in order lights the lantern.
- Dial: wrong moon does not solve; crescent + 3 shells + middle solves → tide returns,
  tide level reaches 3, final score 1025 rank S in the sim run.
- Hint budget: 3 uses, 4th refused. Bram's greeting after finding the key mentions the hut
  (NPC memory verified).

## 2. Screenshots (Playwright + sandboxed Chromium, 1280×720 JPEG q82)

| File | Bytes | Pixels | Verified visually |
|---|---|---|---|
| `screenshots/1-play.jpg` (cover) | 80,604 | 1280×720 | Shore mid-game: Mara + Bram, 6 labelled glowing hotspots, Bram's dialogue line in the toast, inventory strip with Rusty Key + Echo Conch |
| `screenshots/2-dialogue.jpg` | 66,168 | 1280×720 | Bram's dialogue panel, 3 options, no overlap after layout fix |
| `screenshots/3-puzzle.jpg` | 54,023 | 1280×720 | Tide Dial: CRESCENT / 2 / MIDDLE, one turn from solved |
| `screenshots/4-end.jpg` | 53,888 | 1280×720 | End screen: FINAL SCORE 1041, RANK S, TIME 7.0 min, STEPS 9/9 |

All ≤256 KiB, long side 1280 ≤ 1280, short side 720 ≥ 480. No console errors on any shot.

## 3. Fixes found by visual verification

- Dialogue option rows overlapped the hint line → options moved to y542, height 24, gap 28.
- Dial value "CRESCENT" overflowed its box at 24px → boxes widened to 160px, font 20px.
- Hotspot name labels were low-contrast → replaced by dark pills drawn while glowing/hovered.
- Inventory blurb collided with "Steps N/9" → blurb truncated to 34 chars.
- Character name labels moved above heads so the toast line never covers them.

## 4. Kit check + main.ts + sandbox sim

- `main.ts` run 2× lokal: dossier.json 411.734 byte (v1), deterministik (diff kosong).
- Sandbox-sim persis grader (copy read-only `chmod a-w`, user `nobody`, `node main.ts`):
  exit 0, dossier sha256 identik di run lokal vs sandbox
  (`0f2d9302…c68` v1; `10c9a4fe…b30df` v2).
- Kit check resmi (`node cli/makefun.mjs check --kit … --repo entry --worktree`):
  competition_open PASS, snapshot PASS (54 file, 1.871.260 byte), license_osi PASS (MIT SPDX),
  entrypoint PASS (main.ts node22). Satu-satunya FAIL: transcripts_present — bundle transkrip
  dibuat parent saat submit, bukan cacat entry. Sisanya skip / checked-at-submission
  (repo_public, repo_owner, repo_created_after_open, commit_in_repo — tugas parent via browser).

## 5. Ronde perbaikan v2 (setelah judge internal R1: 86/100)

Perubahan (lihat `judge-r1.md` untuk kritik lengkap):
- Tide Dial menjadi puzzle inferensi: 3 clue tersebar (langit senja → bulan, kolam → kerang,
  ucapan Bram → pasang); peta hanya menjelaskan hubungan, tidak mencetak jawaban.
  Modul baru `game/src/tide-puzzle.js` (makeClues, recordTideClue, trySetTideDial, dialClueLines).
- Memori Bram berkonsekuensi: node `sees_key` (mengenali kunci) + sumpah Mara (`promise_dawn` /
  `promise_best`) yang dijawab Bram dan layar akhir.
- Scoring dipindah ke `game/src/scoring.js` (calculateFinalScore + breakdown di layar akhir).
- Cover dibangun ulang sebagai aksi (Mara di pintu gubuk yang baru terbuka, Tide Sense 2 left);
  dialog menampilkan `sees_key`; puzzle menampilkan 3 clue sebagai kutipan.
- Sim-test naik ke **42 assert, 0 failed** (exit 0), termasuk: 7 hotspot, 3 clue dari 3 sumber,
  promise tersimpan, sees_key, chart tidak memberi jawaban, score terms 4 item.
- Playwright browser test (sandboxed Chromium, `interact-test`): klik tide pool jauh → Mara
  berjalan 620→185 → kunci+kerang masuk inventory (satu klik = jalan+pakai, tanpa klik kedua);
  klik Bram → dialog `sees_key` terbuka; keyboard `1` memilih opsi & menutup dialog. Tanpa page error.
- Screenshots v2 (semua 1280×720, ≤256 KiB): 1-play 80.875 B · 2-dialogue 60.443 B ·
  3-puzzle 59.587 B · 4-end 58.254 B.
## 6. Ronde perbaikan v3 (setelah judge internal R2: 92/100)

- Tide-mark post: clue pasang kini inferensi (Bram: "the mark where the gulls rest" → bulu
  putih di takik MIDDLE); dialog Bram tidak lagi memberi nilai langsung.
- Objective menyatakan masalah cerita; langkah eksplisit hanya via Tide Sense (hintGuidance).
- Jam skor adil (scoreTime berhenti saat dialog/panel terbuka); Three Shells bisa dipakai di
  tiang & dial; label "YOUR CURRENT SETTING" di panel dial; hotspot target berpendar samar.
- Sim-test 48 assert, 0 failed. Screenshots v3: 1-play 82.540 B · 2-dialogue 60.230 B ·
  3-puzzle 63.758 B · 4-end 58.442 B. Judge internal R3: 94/100 (lihat `judge-r3.md`).
- Commit lokal: `453bd0b` "[Freya] TIDEBOUND v3 — tide-mark inference, story objectives, fair score clock".

## 7. Ronde perbaikan v4 (setelah judge internal R3: 94/100)

- Glow target objective DIHAPUS — tidak ada sorotan yang membocorkan urutan tindakan.
  Semua hotspot selalu ber-outline putus-putus samar (alpha 0.22); glow terang + label pil
  hanya saat hover / Tide Sense aktif.
- Respons shells menjadi observasi murni ("Someone cared about that number.") — tidak ada
  lagi pengumuman nilai dial.
- Payoff janji dalam permainan: setelah pasang kembali, Bram membuka node 'done' yang
  menjawab sumpah Mara secara spesifik (dawn/best).
- Cover v4: Mara mengucapkan baris dialognya sendiri
  ("The lock finally gives. The sea is still waiting.") — semua unsur kriteria 1 dalam satu
  frame, tanpa label pil.
- Sim-test **51 assert, 0 failed** (exit 0), termasuk node 'done' + shells observasional.
- Playwright browser test v3 (build v4, sandboxed Chromium): retarget saat berjalan
  (tidepool TIDAK terpicu setelah diganti ke perahu; hanya flint di inventory) + jam skor
  berhenti di dialog (time 7.3→9.3, scoreTime tetap 5.77). Tanpa page error.
- Screenshots v4 (semua 1280×720, ≤256 KiB): 1-play 71.453 B · 2-dialogue 60.888 B ·
  3-puzzle 64.659 B · 4-end 58.585 B.
- Sandbox-sim v4: exit 0, dossier sha256 identik (57bcacaa…166b).
- Judge internal R4 (SolAPI gpt-6.1-sol): **97/100** — satu poin di bawah gate >97
  (lihat `judge-r4.md`).
- Commit lokal: `21ca56c` "[Freya] TIDEBOUND v4 — markers separated from hints, promise payoff, clean cover".

## 8. Ronde perbaikan v5 (setelah judge internal R4: 97/100)

- Kemenangan sebagai adegan: dim akhir 0.82→0.45, kartu hasil 700×520→500×430; Mara di
  kiri kartu (x=320) dan Bram di kanan (x=960 saat tideReturned) terlihat utuh di pantai
  dengan laut kembali; baris penutup "The sea came home, Bram." di bawah kartu; breakdown
  skor dipersingkat agar muat di dalam kartu.
- Panel dial lebih ringan: lebar 600→520, veil 0.6→0.45; kutipan clue di-wrap ke lebar panel
  (tidak ada lagi baris yang meluber).
- Kursor berkata apa yang menjawab (terbukti di browser): hover "Look Old Rowboat", label
  aksi tertunda "→ Look Old Rowboat" di atas Mara saat berjalan, pending 'boat' terverifikasi.
- Bram menanggapi kegagalan dial: flags.dialWrongTurns, node 'dial_failed' setelah ≥3 putaran
  salah + lentera menyala — mengarahkan kembali ke tiga suara tanpa menyebut setting benar.
- Audit jam skor: berhenti saat dialog DAN panel dial; arsip clue dibaca di dalam panel dial.
- Sim-test **54 assert, 0 failed** (exit 0), termasuk dialWrongTurns + node 'dial_failed'.
- Playwright browser test v5 (build v5): hover verb, pending saat berjalan, retarget, jam skor
  berhenti di dialog. Tanpa page error.
- Screenshots v5 (semua 1280×720, ≤256 KiB): 1-play 71.462 B · 2-dialogue 60.865 B ·
  3-puzzle 68.827 B · 4-end 78.474 B.
- Sandbox-sim v5: exit 0, dossier sha256 identik (fd466298…88e29).
- Judge internal R5 (SolAPI gpt-6.1-sol): lihat `judge-r5.md`.
- Commit lokal: `f1f432a` "[Freya] TIDEBOUND v5 — victory as a scene, wrapped dial clues, Bram answers failed dials, verb cursor".

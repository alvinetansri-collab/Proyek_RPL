# Arsitektur Code Folder (`architecture_code_folder.md`)

Dokumen ini menjelaskan **jenis arsitektur struktur folder** yang digunakan pada proyek **Sistem Monitoring Dokumen dan Status Kepemilikan Tanah**, pemetaan fungsi setiap direktori, serta **alasan teknis pemilihan arsitektur tersebut**.

---

## 1. Jenis Arsitektur yang Digunakan

Proyek ini menggunakan kombinasi arsitektur:
1. **TypeScript Monorepo Architecture (NPM Workspaces)** pada level proyek utama (`apps/` + `packages/`).
2. **Layered / Separation of Concerns Architecture** untuk memisahkan antarmuka pengguna (`apps/web`), layanan REST API & penyimpanan (`apps/api`), logika domain bersama (`packages/shared`), dan pengujian otomatis (`tests/`).
3. **Feature-Driven Domain Organization** di dalam `packages/shared/src/features/` dan `tests/` agar setiap fitur/User Story mudah dilacak.

---

## 2. Peta Struktur Folder Proyek

```text
proyek-rpl/
├── apps/                        # Aplikasi yang dijalankan oleh pengguna / server
│   ├── web/                     # Presentation Layer (Frontend React 18 + Vite + Tailwind CSS)
│   │   ├── src/
│   │   │   ├── App.tsx          # Antarmuka terintegrasi (Fullstack & Mode Standalone)
│   │   │   ├── main.tsx         # Entry point aplikasi React
│   │   │   ├── index.css        # Konfigurasi gaya Tailwind CSS
│   │   │   └── vite-env.d.ts    # Deklarasi tipe environment VITE_API_URL
│   │   ├── vercel.json          # Aturan rewrite SPA untuk deployment Vercel
│   │   └── package.json
│   └── api/                     # Service & Persistence Layer (Backend Node.js + Express)
│       ├── src/
│       │   ├── index.ts         # Server Express, CORS whitelist, routing REST API, error handler
│       │   ├── logic.ts         # Aturan bisnis & validasi sisi server
│       │   └── security.ts      # PII masking, sanitasi log (CWE-117/209), & atomic file write
│       ├── data/
│       │   └── lands.json       # Penyimpanan data persisten JSON
│       ├── prisma/
│       │   ├── schema.prisma    # Skema database relasional
│       │   └── seed.ts          # Data awal (seed)
│       └── package.json
│
├── packages/                    # Pustaka / modul internal bersama
│   └── shared/                  # Single Source of Truth (Tipe Data, Domain Logic, & Keamanan)
│       └── src/
│           ├── enums/
│           │   └── DocumentStatus.ts
│           ├── models/          # Entitas data: LandPlot, Owner, Document, OwnershipHistory
│           ├── features/        # Pengelompokan logika berdasarkan fitur utama
│           │   ├── feature-1-search-registration/
│           │   ├── feature-2-completeness-timeline/
│           │   └── feature-3-document-management/
│           ├── security/
│           │   └── masking.ts   # Fungsi masking NIK/telepon & sanitasi path/CRLF
│           ├── utils/           # Utilitas pendukung bersama
│           └── index.ts         # Barrel export seluruh modul shared
│
├── tests/                       # Pengujian otomatis terisolasi (Total: 200 Unit Tests)
│   ├── feature-1-search-registration/
│   ├── feature-2-completeness-timeline/
│   ├── security-audit/          # Uji masking PII, safeLog, dan atomicWriteFileSync
│   ├── us1-land-registration/   # Pengujian berbasis User Story (US-1 s/d US-5)
│   ├── us2-land-search-filter/
│   ├── us3-document-completeness/
│   ├── us4-ownership-timeline/
│   ├── us5-document-management-metrics/
│   └── p11-regression/          # 126 Regression Tests + hasil-dibuat-gagal.md
│
├── package.json                 # Root NPM Workspaces & skrip build/test terpusat
└── README.md, SECURITY.md, laporan_pengujian.md, perbaikan_issue.md
```

---

## 3. Alasan Memilih Arsitektur Folder Seperti Ini

### A. Mengapa Menggunakan **Monorepo (`apps/` + `packages/`)**?
1. **Single Source of Truth (Satu Sumber Kebenaran):** Frontend (`apps/web`) dan Backend (`apps/api`) mengelola entitas pertanahan yang sama (`LandPlot`, `Document`, `OwnershipHistory`). Dengan Monorepo, definisi tipe data dan aturan validasi cukup ditulis sekali di `packages/shared` lalu dipakai bersama.
2. **Mencegah Duplikasi Kode (*DRY — Don't Repeat Yourself*):** Aturan bisnis seperti evaluasi kelengkapan dokumen (`COMPLETE`, `NEEDS_REVIEW`, `INCOMPLETE`) dan deteksi duplikasi nomor sertifikat tidak perlu ditulis ulang di dua repositori berbeda.
3. **Orkestrasi Build & Test Terpusat:** Cukup satu perintah dari root (`npm test` untuk 200 unit test atau `npm run build` untuk seluruh workspace) untuk memverifikasi kesehatan frontend, backend, dan shared library sekaligus.

### B. Mengapa Memisahkan **`apps/web`** dan **`apps/api`**?
1. **Separation of Concerns (Pemisahan Tanggung Jawab):**
   * `apps/web` hanya fokus pada antarmuka pengguna, tampilan responsif, dan pengalaman interaksi.
   * `apps/api` hanya fokus pada REST API, keamanan request/logging, serta persistensi data.
2. **Fleksibilitas Deployment:** `apps/web` dapat langsung di-deploy secara mandiri ke platform cloud statis/edge seperti **Vercel** (`Root Directory: apps/web`) tanpa ikut membawa kode server Express atau database lokal.
3. **Ketahanan Operasional (*Resilience*):** Pemisahan ini memungkinkan `apps/web` memiliki mekanisme fallback otomatis ke **Mode Standalone (`localStorage`)** apabila server backend `apps/api` sedang tidak aktif.

### C. Mengapa Menggunakan **Feature-Driven (`features/`)** di Dalam `packages/shared`?
1. **Mudah Dibaca & Dipelihara (*Maintainability*):** Kode logika bisnis dipecah berdasarkan domain fungsionalnya (`feature-1-search-registration`, `feature-2-completeness-timeline`, `feature-3-document-management`), bukan ditumpuk dalam satu file utilitas besar.
2. **Mengurangi Risiko Regresi:** Saat ada perbaikan bug pada satu fitur (misalnya validasi duplikasi sertifikat di `landSearch.ts`), perubahan terlokalisasi pada folder fitur terkait tanpa mengganggu fitur lainnya.

### D. Mengapa Folder **`tests/`** Dikelompokkan per User Story & Kebutuhan Audit?
1. **Keterlacakan Kebutuhan (*Requirements Traceability*):** Setiap User Story (US-1 s/d US-5), fitur inti, audit keamanan (`security-audit/`), dan regresi (`p11-regression/`) memiliki folder pengujian masing-masing, sehingga reviewer atau dosen dapat langsung melihat bukti bahwa setiap kebutuhan sistem sudah diuji.
2. **Terpisah dari Kode Produksi:** Menyimpan seluruh test di folder `tests/` di root menjaga folder `apps/web/dist` dan `apps/api/dist` tetap bersih dari file pengujian saat di-build ke produksi.

---

## 4. Ringkasan Singkat (Untuk Penjelasan Lisan / Presentasi)

> *"Proyek ini menggunakan arsitektur **TypeScript Monorepo (NPM Workspaces)** dengan pemisahan lapisan **apps** (`web` dan `api`), **packages/shared** berpola **Feature-Driven**, dan **tests** berbasis User Story. Arsitektur ini dipilih untuk mencegah duplikasi kode antara frontend dan backend, menjaga konsistensi tipe data, mempermudah deployment mandiri ke Vercel, serta memastikan setiap fitur dan perbaikan bug mudah dilacak dan diuji secara otomatis."*

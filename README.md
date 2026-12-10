# UndanganKu (Modular JavaScript Backend & Frontend — Siap Firebase)

Aplikasi manajemen daftar tamu acara dengan arsitektur terpisah antara **Backend (Node.js / Express + Firebase Functions)** dan **Frontend (Modular HTML + Alpine.js + Tailwind CSS)**, dilengkapi autentikasi **Login User (`ADMIN` & `PANITIA`)**, manajemen akun user, deteksi anti-duplikat real-time, perpindahan sesi 1-klik, akordion grup & sub-bagian eksklusif, ekspor Excel `.xlsx`, cetak, serta backup/restore JSON.

## Struktur Proyek

```text
undanganku/
├── backend/
│   ├── package.json
│   ├── server.js                  # Entrypoint server lokal (port 8090)
│   ├── index.js                   # Entrypoint Firebase Cloud Functions (`exports.api`)
│   ├── data/                      # Penyimpanan JSON lokal otomatis (saat dev lokal)
│   └── src/
│       ├── app.js                 # Konfigurasi Express, CORS, static frontend & routes
│       ├── config/env.js          # Port, JWT secret, DATA_DIR, USE_FIRESTORE
│       ├── middleware/auth.js     # Verifikasi JWT Bearer & hak akses ADMIN
│       ├── routes/auth.routes.js  # Login, /me, dan CRUD /users
│       ├── routes/guest.routes.js # Board, grup, tamu, move 1-klik, status, backup/restore
│       ├── storage/db.js          # Abstraksi koleksi (JSON lokal / Cloud Firestore)
│       ├── storage/seed-data.js   # Seed awal users & 252 data tamu PDF asli
│       └── utils/crypto.js        # Hashing scryptSync + JWT HS256 (Node built-in crypto)
├── frontend/
│   ├── index.html                 # Shell UI: Layar Login, Sidebar, Board, Modals, Cetak
│   └── js/
│       ├── config.js              # API base URL & label sesi/status
│       ├── api-client.js          # Fetch client dengan JWT Bearer
│       ├── export-service.js      # Export Excel (.xlsx) & Backup JSON
│       └── board-app.js           # Logika state UI Alpine.js
└── firebase.json                  # Konfigurasi Firebase Hosting + Rewrite `/api/**`
```

## Menjalankan Secara Lokal

```bash
cd backend
npm install
npm start
```

Lalu buka **http://localhost:8090** di browser.

### Akun Login Default (Seed Awal)

- **Admin (bisa Kelola User):** username `admin`, password `admin123`
- **Panitia:** username `panitia`, password `panitia123`

## Deployment ke Firebase

1. Pasang dependensi Firebase di `backend/` bila ingin memakai Cloud Functions + Firestore:
   ```bash
   cd backend
   npm install firebase-admin firebase-functions
   ```
2. Aktifkan mode Firestore dengan mengatur `JWT_SECRET` (lihat contoh di `backend/.env.example`); saat berjalan di Firebase Cloud Functions (`FUNCTION_TARGET` / `K_SERVICE`), `USE_FIRESTORE` otomatis aktif kecuali diset `USE_FIRESTORE=false`.
3. Deploy dari root `undanganku/`:
   ```bash
   firebase deploy
   ```

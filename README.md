# Nocturne Batavia — Auto OTA Server

Repo ini mengatur update OTA (hot-patch kode/aset) dan Event Terbatas untuk **!Nocturne Batavia!** secara otomatis lewat GitHub Actions.

## Struktur Folder
- `patches/` — Taruh file update game di sini sesuai path di dalam `assets/` APK:
  - `patches/modules/...` (contoh: `patches/modules/engine/loop.js`)
  - `patches/models/...` (contoh: `patches/models/boss-baru.glb`)
  - `patches/audio/...` (aset suara tambahan)
  - File root seperti `patches/lan-coop.js` atau `patches/index.html` juga bisa ditaruh langsung di `patches/`.
- `events/` — Taruh 1 file `.json` untuk tiap Event Terbatas (contoh: `02-malam-tahun-baru.json`). File yang diawali `_` (seperti `_template-event.json`) otomatis diabaikan.
- `manifest.json` & `events.json` — **Jangan diedit manual**. Kedua file ini otomatis di-generate (lengkap dengan SHA-256 & kenaikan versi otomatis) setiap kali kamu push ke folder `patches/` atau `events/`.

## Cara Update Cepat (Tanpa Rebuild APK)
1. **Tambah/Edit Event**: Buat file `.json` baru di folder `events/` (bisa copy dari `_template-event.json`), lalu commit & push (bisa langsung dari web GitHub di HP!).
2. **Hot-Patch Bug / Tambah Model 3D**: Upload file baru ke folder `patches/...`, lalu commit & push.
3. Tunggu ~15 detik sampai GitHub Actions selesai otomatis menaikkan versi di `manifest.json` / `events.json`.
4. Pemain tinggal buka game (atau klik **Cek Update** di Pengaturan) — update langsung masuk!

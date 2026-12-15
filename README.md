# Nocturne Batavia — OTA Server (Beta vs Original)

Repo ini memisahkan **Draft/Beta** dan **Original (Live ke Semua Pemain)** agar update tidak pernah langsung tersebar sebelum kamu konfirmasi lewat `mvupdate`.

## Pembagian Channel
- **APK di GitHub Releases (`Nocturne-Batavia`) = BETA**: khusus untuk tes di HP kamu sendiri. Push ke repo private tidak akan menyebar ke pemain lain.
- **Folder `beta/` (`beta/patches/`, `beta/events/`) = DRAFT BETA**: aman untuk menyimpan/menguji file tanpa mengubah `manifest.json` atau `events.json`.
- **Folder `patches/` & `events/` + `manifest.json` & `events.json` = ORIGINAL (LIVE)**: hanya berubah dan terkirim ke semua pemain saat kamu jalankan menu **Publish ke ORIGINAL** di `mvupdate` (dengan konfirmasi ketik `RILIS`).

GitHub Actions di repo ini diset **manual-only** (`workflow_dispatch`), jadi tidak ada auto-publish saat push biasa.

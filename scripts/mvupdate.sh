#!/usr/bin/env bash
# mvupdate — Menu Release BETA (APK) & ORIGINAL (Live OTA) untuk !Nocturne Batavia! (Termux)

MAIN_REPO="$HOME/nocturne"
OTA_REPO="$HOME/nocturne-ota"
DL_DIR="$HOME/storage/downloads"
WORK_TMP="${TMPDIR:-$HOME/.tmp}"

C_RST='\033[0m'
C_GOLD='\033[1;33m'
C_CYAN='\033[1;36m'
C_GRN='\033[1;32m'
C_RED='\033[1;31m'
C_DIM='\033[2m'

pause_enter() {
  echo ""
  printf "${C_DIM}Tekan Enter untuk kembali ke menu...${C_RST}"
  read -r _
}

confirm_original_release() {
  local label="$1"
  echo ""
  printf "${C_RED}PERHATIAN: Ini akan publish '%s' ke channel ORIGINAL (SEMUA PEMAIN)!${C_RST}\n" "$label"
  printf "Ketik ${C_GOLD}RILIS${C_RST} (huruf besar) untuk lanjut, atau Enter untuk batal: "
  read -r conf
  if [ "$conf" != "RILIS" ]; then
    printf "${C_GOLD}Dibatalkan. Tidak ada perubahan yang dikirim ke pemain.${C_RST}\n"
    return 1
  fi
  return 0
}

json_get_field() {
  local file="$1" key="$2"
  if [ ! -f "$file" ]; then echo "-"; return; fi
  if command -v python3 >/dev/null 2>&1; then
    python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(d.get(sys.argv[2], '-'))" "$file" "$key" 2>/dev/null || echo "-"
  else
    grep -m1 "\"$key\"" "$file" | sed -E 's/.*"'"$key"'"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/' || echo "-"
  fi
}

sync_ota_pull() {
  if [ -d "$OTA_REPO/.git" ]; then
    git -C "$OTA_REPO" pull --ff-only origin main >/dev/null 2>&1 || true
  fi
}

show_header() {
  clear 2>/dev/null || true
  local ota_ver ev_ver patch_cnt ev_cnt beta_cnt
  ota_ver="$(json_get_field "$OTA_REPO/manifest.json" "version")"
  ev_ver="$(json_get_field "$OTA_REPO/events.json" "version")"
  patch_cnt=0
  beta_cnt=0
  ev_cnt=0
  if [ -d "$OTA_REPO/patches" ]; then
    patch_cnt="$(find "$OTA_REPO/patches" -type f ! -name '.*' ! -name 'README.md' 2>/dev/null | wc -l | tr -d ' ')"
  fi
  if [ -d "$OTA_REPO/beta" ]; then
    beta_cnt="$(find "$OTA_REPO/beta" -type f ! -name '.*' ! -name 'README.md' 2>/dev/null | wc -l | tr -d ' ')"
  fi
  if [ -d "$OTA_REPO/events" ]; then
    ev_cnt="$(find "$OTA_REPO/events" -maxdepth 1 -type f -name '*.json' ! -name '_*' 2>/dev/null | wc -l | tr -d ' ')"
  fi

  printf "${C_GOLD}==========================================${C_RST}\n"
  printf "${C_GOLD}  NOCTURNE BATAVIA — MVUPDATE (CONTROL)${C_RST}\n"
  printf "${C_GOLD}==========================================${C_RST}\n"
  printf " ORIGINAL Live : ${C_GRN}v%s${C_RST} (%s patch, %s event v%s)\n" "$ota_ver" "$patch_cnt" "$ev_cnt" "$ev_ver"
  printf " Draft BETA    : ${C_CYAN}%s file${C_RST} (belum rilis ke pemain)\n" "$beta_cnt"
  printf "${C_DIM}------------------------------------------${C_RST}\n"
  printf "${C_CYAN} [BETA — Tes Sendiri, Tidak Sebar ke Pemain]${C_RST}\n"
  echo " 1) Install APK Beta ke HP (nbupdate)"
  echo " 2) Pasang ZIP Patch & Build APK Beta (GitHub Private)"
  echo " 3) Simpan File ke Draft beta/ (Belum Live)"
  printf "${C_DIM}------------------------------------------${C_RST}\n"
  printf "${C_GRN} [ORIGINAL — Rilis Resmi ke Semua Pemain]${C_RST}\n"
  echo " 4) Publish Patch ke ORIGINAL (Wajib ketik RILIS)"
  echo " 5) Buat & Publish Event Terbatas ke ORIGINAL"
  echo " 6) Set Versi ORIGINAL Manual (misal 2.0.0)"
  printf "${C_DIM}------------------------------------------${C_RST}\n"
  echo " 7) Sync & Cek Status Beta vs Original"
  echo " 0) Keluar"
  printf "${C_DIM}------------------------------------------${C_RST}\n"
}

opt_install_apk() {
  echo ""
  printf "${C_CYAN}==> [BETA] Install APK terbaru ke HP...${C_RST}\n"
  if command -v nbupdate >/dev/null 2>&1; then
    nbupdate
  else
    printf "${C_RED}Perintah 'nbupdate' belum ditemukan di PATH.${C_RST}\n"
    ls -lt "$DL_DIR"/*.apk 2>/dev/null | head -n 5 || echo "Tidak ada file .apk di Download."
  fi
  pause_enter
}

opt_build_apk_beta() {
  echo ""
  if [ ! -d "$MAIN_REPO/.git" ]; then
    printf "${C_RED}Folder $MAIN_REPO belum ada!${C_RST}\n"
    pause_enter
    return
  fi
  printf "${C_CYAN}==> [BETA] Build APK di GitHub Private (Tidak Auto-Update Pemain)${C_RST}\n"
  local latest_zip
  latest_zip="$(ls -t "$DL_DIR"/nocturne-batavia-*.zip 2>/dev/null | head -n 1)"
  if [ -n "$latest_zip" ]; then
    printf "Ditemukan ZIP terbaru: ${C_GOLD}%s${C_RST}\n" "$(basename "$latest_zip")"
    printf "Ekstrak & pasang ZIP ini ke ~/nocturne? (y/n): "
    read -r yn
    if [ "$yn" = "y" ] || [ "$yn" = "Y" ]; then
      rm -rf "$WORK_TMP/nb-patch" && mkdir -p "$WORK_TMP/nb-patch"
      unzip -oq "$latest_zip" -d "$WORK_TMP/nb-patch"
      cp -rf "$WORK_TMP/nb-patch"/. "$MAIN_REPO/"
      cd "$MAIN_REPO" && bash install-lan.sh
    fi
  else
    echo "Tidak ada nocturne-batavia-*.zip di Download — langsung cek perubahan di ~/nocturne."
  fi

  printf "Pesan commit APK Beta (Enter = default): "
  read -r msg
  [ -z "$msg" ] && msg="beta: update APK build"

  cd "$MAIN_REPO" || return
  git add -A
  if git diff --cached --quiet; then
    printf "${C_GOLD}Tidak ada perubahan untuk di-push di ~/nocturne.${C_RST}\n"
  else
    git commit -m "$msg"
    git push origin main || {
      git pull --no-rebase -X ours --no-edit origin main && git push origin main
    }
    printf "${C_GRN}Push Beta APK sukses! Download dari GitHub Releases lalu tes pakai opsi 1.${C_RST}\n"
  fi
  pause_enter
}

opt_stage_beta() {
  echo ""
  if [ ! -d "$OTA_REPO" ]; then
    printf "${C_RED}Folder $OTA_REPO belum ada!${C_RST}\n"
    pause_enter
    return
  fi
  printf "${C_CYAN}==> [BETA] Simpan File ke Draft beta/patches/ (Aman, Tidak Live)${C_RST}\n"
  echo "Contoh path di assets/: modules/engine/loop.js atau lan-coop.js"
  printf "Path file: "
  read -r relpath
  relpath="${relpath#/}"
  local src="$MAIN_REPO/app/src/main/assets/$relpath"
  local dst="$OTA_REPO/beta/patches/$relpath"
  if [ ! -f "$src" ]; then
    printf "${C_RED}File tidak ditemukan: %s${C_RST}\n" "$src"
    pause_enter
    return
  fi
  mkdir -p "$(dirname "$dst")"
  cp -f "$src" "$dst"
  printf "${C_GRN}Tersimpan di beta/patches/%s (belum live ke pemain).${C_RST}\n" "$relpath"
  echo "Jika sudah siap dirilis ke semua pemain, gunakan opsi 4 (Publish ke ORIGINAL)."
  pause_enter
}

opt_publish_original() {
  echo ""
  if [ ! -d "$OTA_REPO/.git" ]; then
    printf "${C_RED}Folder $OTA_REPO belum ada!${C_RST}\n"
    pause_enter
    return
  fi
  sync_ota_pull

  printf "${C_GRN}==> [ORIGINAL] Publish Patch ke Semua Pemain${C_RST}\n"
  echo " a) Promosikan semua file dari beta/patches/ ke patches/ (Original)"
  echo " b) Ambil 1 file langsung dari ~/nocturne/app/src/main/assets/"
  echo " c) Publish isi folder patches/ yang sudah ada saat ini"
  printf "Pilih (a/b/c): "
  read -r sub

  if [ "$sub" = "a" ] || [ "$sub" = "A" ]; then
    local bcnt
    bcnt="$(find "$OTA_REPO/beta/patches" -type f ! -name '.*' ! -name 'README.md' 2>/dev/null | wc -l | tr -d ' ')"
    if [ "$bcnt" -eq 0 ]; then
      printf "${C_GOLD}Folder beta/patches/ masih kosong.${C_RST}\n"
      pause_enter
      return
    fi
    echo "File Beta yang akan dipromosikan ke ORIGINAL:"
    find "$OTA_REPO/beta/patches" -type f ! -name '.*' ! -name 'README.md' | sed "s|$OTA_REPO/beta/patches/|  - |"
    confirm_original_release "Promosi $bcnt file Beta -> ORIGINAL" || { pause_enter; return; }
    mkdir -p "$OTA_REPO/patches"
    cp -rf "$OTA_REPO/beta/patches"/. "$OTA_REPO/patches/"
  elif [ "$sub" = "b" ] || [ "$sub" = "B" ]; then
    echo "Contoh path: modules/engine/loop.js atau lan-coop.js"
    printf "Path file di assets/: "
    read -r relpath
    relpath="${relpath#/}"
    local src="$MAIN_REPO/app/src/main/assets/$relpath"
    if [ ! -f "$src" ]; then
      printf "${C_RED}File tidak ditemukan: %s${C_RST}\n" "$src"
      pause_enter
      return
    fi
    confirm_original_release "Patch $relpath -> ORIGINAL" || { pause_enter; return; }
    local dst="$OTA_REPO/patches/$relpath"
    mkdir -p "$(dirname "$dst")"
    cp -f "$src" "$dst"
  elif [ "$sub" = "c" ] || [ "$sub" = "C" ]; then
    confirm_original_release "Isi folder patches/ -> ORIGINAL" || { pause_enter; return; }
  else
    printf "${C_GOLD}Dibatalkan.${C_RST}\n"
    pause_enter
    return
  fi

  if [ ! -f "$OTA_REPO/scripts/build-ota.py" ] || ! command -v python3 >/dev/null 2>&1; then
    printf "${C_RED}python3 atau scripts/build-ota.py tidak ditemukan! Install dengan: pkg install python${C_RST}\n"
    pause_enter
    return
  fi

  python3 "$OTA_REPO/scripts/build-ota.py" || { pause_enter; return; }

  printf "Catatan rilis Original (Enter = default): "
  read -r msg
  [ -z "$msg" ] && msg="original: publish OTA patch"

  cd "$OTA_REPO" || return
  git add patches/ manifest.json events.json
  if git diff --cached --quiet; then
    printf "${C_GOLD}Tidak ada perubahan baru pada file ORIGINAL.${C_RST}\n"
  else
    git commit -m "$msg" && git push origin main
    printf "${C_GRN}RILIS ORIGINAL BERHASIL! Semua pemain akan menerima update saat membuka game.${C_RST}\n"
  fi
  pause_enter
}

opt_new_event() {
  echo ""
  if [ ! -d "$OTA_REPO/.git" ]; then
    printf "${C_RED}Folder $OTA_REPO belum ada!${C_RST}\n"
    pause_enter
    return
  fi
  sync_ota_pull
  mkdir -p "$OTA_REPO/events"

  printf "${C_GRN}==> [ORIGINAL] Buat Event Terbatas Baru${C_RST}\n"
  printf "ID unik (huruf kecil & strip, misal ramadan-2027): "
  read -r ev_id
  if [ -z "$ev_id" ]; then
    printf "${C_RED}ID tidak boleh kosong.${C_RST}\n"
    pause_enter
    return
  fi
  ev_id="$(echo "$ev_id" | tr '[:upper:] ' '[:lower:]-' | tr -cd 'a-z0-9-_')"

  printf "Judul Event (misal Malam Bulan Merah): "
  read -r ev_title
  [ -z "$ev_title" ] && ev_title="Event Terbatas Batavia"

  printf "Ikon Emoji (Enter = ✨): "
  read -r ev_icon
  [ -z "$ev_icon" ] && ev_icon="✨"

  printf "Deskripsi singkat: "
  read -r ev_desc
  [ -z "$ev_desc" ] && ev_desc="Event terbatas spesial! Nikmati bonus EXP & hadiah klaim 1x."

  printf "Durasi aktif berapa hari? (Enter = 14): "
  read -r ev_days
  [[ "$ev_days" =~ ^[0-9]+$ ]] || ev_days=14

  printf "Multiplier EXP (Enter = 2): "
  read -r xp_mult
  [[ "$xp_mult" =~ ^[0-9]+$ ]] || xp_mult=2

  printf "Multiplier Embun/Mat (Enter = 2): "
  read -r mat_mult
  [[ "$mat_mult" =~ ^[0-9]+$ ]] || mat_mult=2

  printf "Hadiah klaim EXP (Enter = 200): "
  read -r rw_xp
  [[ "$rw_xp" =~ ^[0-9]+$ ]] || rw_xp=200

  printf "Hadiah klaim Embun (Enter = 5): "
  read -r rw_mat
  [[ "$rw_mat" =~ ^[0-9]+$ ]] || rw_mat=5

  printf "Hadiah klaim Esensi (Enter = 2): "
  read -r rw_es
  [[ "$rw_es" =~ ^[0-9]+$ ]] || rw_es=2

  confirm_original_release "Event '$ev_title' ($ev_id)" || { pause_enter; return; }

  local start_at end_at
  start_at="$(date +%Y-%m-%dT00:00:00+07:00)"
  if date -d "+${ev_days} days" +%Y-%m-%d >/dev/null 2>&1; then
    end_at="$(date -d "+${ev_days} days" +%Y-%m-%dT23:59:59+07:00)"
  else
    end_at="2027-12-31T23:59:59+07:00"
  fi

  local out_file="$OTA_REPO/events/${ev_id}.json"
  if command -v python3 >/dev/null 2>&1; then
    python3 - "$out_file" "$ev_id" "$ev_icon" "$ev_title" "$ev_desc" "$start_at" "$end_at" "$xp_mult" "$mat_mult" "$rw_xp" "$rw_mat" "$rw_es" << 'PYEOF'
import json, sys
out_file, ev_id, ev_icon, ev_title, ev_desc, start_at, end_at, xp_m, mat_m, r_xp, r_mat, r_es = sys.argv[1:]
doc = {
    "id": ev_id,
    "enabled": True,
    "icon": ev_icon,
    "title": ev_title,
    "description": ev_desc,
    "startAt": start_at,
    "endAt": end_at,
    "xpMult": int(xp_m),
    "matMult": int(mat_m),
    "esMult": 1,
    "tarotDropMult": int(xp_m),
    "reward": {
        "xp": int(r_xp),
        "mat": int(r_mat),
        "es": int(r_es),
    },
}
with open(out_file, "w", encoding="utf-8") as f:
    json.dump(doc, f, indent=2, ensure_ascii=False)
    f.write("\n")
PYEOF
    [ -f "$OTA_REPO/scripts/build-ota.py" ] && python3 "$OTA_REPO/scripts/build-ota.py"
  else
    printf "${C_RED}python3 dibutuhkan untuk menggabungkan events.json. Install dengan: pkg install python${C_RST}\n"
    pause_enter
    return
  fi

  cd "$OTA_REPO" || return
  git add events/ events.json
  git commit -m "original: publish event $ev_id" && git push origin main
  printf "${C_GRN}Event '%s' sudah LIVE di ORIGINAL!${C_RST}\n" "$ev_title"
  pause_enter
}

opt_set_version() {
  echo ""
  if [ ! -f "$OTA_REPO/manifest.json" ]; then
    printf "${C_RED}manifest.json tidak ditemukan di $OTA_REPO${C_RST}\n"
    pause_enter
    return
  fi
  sync_ota_pull
  local cur_ver
  cur_ver="$(json_get_field "$OTA_REPO/manifest.json" "version")"
  printf "Versi ORIGINAL sekarang: ${C_GRN}v%s${C_RST}\n" "$cur_ver"
  printf "Masukkan versi baru (format X.Y.Z, misal 2.0.0): "
  read -r new_ver
  if ! [[ "$new_ver" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    printf "${C_RED}Format versi harus X.Y.Z (contoh: 1.2.0 atau 2.0.0).${C_RST}\n"
    pause_enter
    return
  fi

  confirm_original_release "Ubah versi ORIGINAL ke v$new_ver" || { pause_enter; return; }

  if command -v python3 >/dev/null 2>&1; then
    python3 - "$OTA_REPO/manifest.json" "$new_ver" << 'PYEOF'
import json, sys
p, v = sys.argv[1], sys.argv[2]
d = json.load(open(p, "r", encoding="utf-8"))
d["version"] = v
with open(p, "w", encoding="utf-8") as f:
    json.dump(d, f, indent=2, ensure_ascii=False)
    f.write("\n")
PYEOF
  else
    sed -i -E 's/"version"[[:space:]]*:[[:space:]]*"[^"]+"/"version": "'"$new_ver"'"/' "$OTA_REPO/manifest.json"
  fi

  cd "$OTA_REPO" || return
  git add manifest.json
  git commit -m "original: set OTA version v$new_ver" && git push origin main
  printf "${C_GRN}Versi ORIGINAL diubah ke v%s dan sudah LIVE!${C_RST}\n" "$new_ver"
  pause_enter
}

opt_status() {
  echo ""
  printf "${C_CYAN}==> Status BETA vs ORIGINAL${C_RST}\n"
  if [ -d "$OTA_REPO/.git" ]; then
    sync_ota_pull
    echo "--- ORIGINAL (Live ke Semua Pemain) ---"
    echo "Manifest : v$(json_get_field "$OTA_REPO/manifest.json" "version")"
    echo "Events   : v$(json_get_field "$OTA_REPO/events.json" "version")"
    echo "Patch aktif (patches/):"
    find "$OTA_REPO/patches" -type f ! -name '.*' ! -name 'README.md' 2>/dev/null | sed "s|$OTA_REPO/||" | sed 's/^/  - /'
    echo "Event aktif (events/):"
    find "$OTA_REPO/events" -maxdepth 1 -type f -name '*.json' ! -name '_*' 2>/dev/null | sed "s|$OTA_REPO/||" | sed 's/^/  - /'
    echo ""
    echo "--- DRAFT BETA (Belum Live) ---"
    find "$OTA_REPO/beta" -type f ! -name '.*' ! -name 'README.md' 2>/dev/null | sed "s|$OTA_REPO/||" | sed 's/^/  - /'
  fi
  echo ""
  if [ -d "$MAIN_REPO/.git" ]; then
    echo "--- BETA APK Repo (~/nocturne) ---"
    git --no-pager -C "$MAIN_REPO" log -1 --oneline
  fi
  pause_enter
}

main() {
  while true; do
    show_header
    printf "Pilih menu [0-7]: "
    read -r choice
    case "$choice" in
      1) opt_install_apk ;;
      2) opt_build_apk_beta ;;
      3) opt_stage_beta ;;
      4) opt_publish_original ;;
      5) opt_new_event ;;
      6) opt_set_version ;;
      7) opt_status ;;
      0|q|Q) echo "Selesai."; exit 0 ;;
      *) printf "${C_RED}Pilihan tidak dikenal.${C_RST}\n"; sleep 1 ;;
    esac
  done
}

main "$@"

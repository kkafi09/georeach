set -eu
if grep -Enr '<(select|option)([[:space:]>]|$)|type="(date|datetime-local)"|\b(confirm|alert)\s*\(|(magma|vsi)\.esdm\.go\.id/(api|data)|VITE_[A-Z_]*(APP_ID|SECRET|TOKEN)' src .env.example; then exit 1; fi
for page in src/pages/*.tsx; do
  grep -q DataCard "$page" || { echo "DataCard tidak ditemukan di $page"; exit 1; }
done
echo 'Pemeriksaan UI dan atribusi lulus'

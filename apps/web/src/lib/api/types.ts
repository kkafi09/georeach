export type Point = [number, number]
export type Level = { level: number; status: string; jumlah: number; daftar_gunungapi: string[] }
export type Volcano = {
  ga_code: string
  ga_nama_gapi: string
  ga_prov_gapi: string
  ga_kab_gapi: string
  ga_lat_gapi: number
  ga_lon_gapi: number
  ga_elev_gapi: number
  ga_status: number
  since: { date: string }
}
export type Report = {
  gunung_api: { code: string; status: number }
  laporan_terakhir: {
    tanggal: string
    noticenumber: string
    rekomendasi: string
    visual: { deskripsi: string }
  }
}
export type Quake = {
  id: string
  lokasi: string
  kota_terdekat: string
  local_datetime: string
  latitude: number
  longitude: number
  magnitude: number
  kedalaman: number
  intensitas: string | null
  deskripsi: string
}
export type Slide = {
  id: string
  judul: string
  provinsi: string
  kabupaten_kota: string
  iso_datetime: string
  latitude: number
  longitude: number
  deskripsi: string
  kerentanan: string | null
}
export type Snapshot = {
  fetchedAt: string
  updatedAt: string
  source?: string
  freshness?: string
  active: Volcano[]
  activity: { latest: Level[] }
  reports: { data: Report[] }
  earthquakes: { data: Quake[] }
  movements: { data: Slide[] }
}

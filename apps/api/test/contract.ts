import { z } from 'zod'

// cermin dari apps/web/src/lib/api/types.ts
const volcano = z.object({
  ga_code: z.string(),
  ga_nama_gapi: z.string(),
  ga_prov_gapi: z.string(),
  ga_kab_gapi: z.string(),
  ga_lat_gapi: z.number(),
  ga_lon_gapi: z.number(),
  ga_elev_gapi: z.number(),
  ga_status: z.number().int().min(1).max(4),
  since: z.object({ date: z.string() }),
})
const level = z.object({ level: z.number(), status: z.string(), jumlah: z.number(), daftar_gunungapi: z.array(z.string()) })
const report = z.object({
  gunung_api: z.object({ code: z.string(), status: z.number() }),
  laporan_terakhir: z.object({
    tanggal: z.string(),
    noticenumber: z.string(),
    rekomendasi: z.string(),
    visual: z.object({ deskripsi: z.string() }),
  }),
})
export const snapshotSchema = z.object({
  fetchedAt: z.string(),
  updatedAt: z.string(),
  source: z.string().optional(),
  freshness: z.string().optional(),
  active: z.array(volcano).min(1),
  activity: z.object({ latest: z.array(level) }),
  reports: z.object({ data: z.array(report) }),
  earthquakes: z.object({ data: z.array(z.unknown()).length(0) }),
  movements: z.object({ data: z.array(z.unknown()).length(0) }),
})

import { Circle, Polygon, Polyline, Marker, Tooltip } from 'react-leaflet'
import L from 'leaflet'
import GeoMap from './GeoMap'
import { useData } from '@/lib/api/client'
import { volcanoPoint } from '@/lib/events'
import { sites, roads, center, radius } from '@/lib/api/mock/analysis'
import { num } from '@/lib/utils'
import { towers } from '@/lib/api/mock/towers'
export default function ZoneMap({ ids, playing = false }: { ids?: string[]; playing?: boolean }) {
  const p = volcanoPoint(useData().active.find((v) => v.ga_code === 'MER')!)
  return (
    <GeoMap points={[p]} focus={p} height="h-[365px]">
      <Circle
        center={center}
        radius={radius * 1000}
        {...{ color: '#ff753d', weight: 2, fillOpacity: 0.15, dashArray: '7 5' }}
      >
        <Tooltip>Skenario, bukan zona resmi</Tooltip>
      </Circle>
      {ids ? (
        towers.map((t) => {
          const on = ids.includes(t.id)
          return (
            <Circle
              key={t.id}
              center={t.pos}
              radius={t.radius * 1000}
              {...{
                color: on ? '#38e7dd' : '#9aa5b8',
                weight: on ? 2 : 1,
                fillOpacity: on ? 0.23 : 0.02,
              }}
            >
              <Marker
                position={t.pos}
                icon={L.divIcon({
                  className: 'tower ' + (on ? 'on ' : '') + (on && playing ? 'playing' : ''),
                  html: '<b>' + t.id + '</b>',
                  iconSize: [45, 24],
                })}
              >
                <Tooltip>
                  {t.id} · Perkiraan radius {num(t.radius)} km
                </Tooltip>
              </Marker>
            </Circle>
          )
        })
      ) : (
        <>
          {sites.map((s) => (
            <Polygon
              key={s.name}
              positions={s.area}
              {...{ color: '#5eead4', weight: 1, fillOpacity: s.residents / 6200 }}
            >
              <Tooltip>
                Desa {s.village} · Estimasi {num(s.residents)} jiwa
              </Tooltip>
            </Polygon>
          ))}
          {roads.map((r, i) => (
            <Polyline key={i} positions={r.path} {...{ color: '#ffcc72', weight: 3 }} />
          ))}
          {sites.map((s) => (
            <Marker
              key={s.name}
              position={s.pos}
              icon={L.divIcon({
                className: 'cluster-wrap',
                html: '<span class="cluster">' + (s.kind === 'Sekolah' ? 'S' : '+') + '</span>',
                iconSize: [25, 25],
              })}
            >
              <Tooltip>{s.name}</Tooltip>
            </Marker>
          ))}
        </>
      )}
    </GeoMap>
  )
}

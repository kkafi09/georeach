import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import { useEffect, useState, type ReactNode } from 'react'
import { Map as MapContainer, TileLayer, useLeaflet, Popup, WMSTileLayer } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet.markercluster'
import { useReducedMotion } from 'motion/react'
import type { EventPoint } from '@/lib/events'
import { wms, sourceName, useOrigin } from '@/lib/api/client'
import { DataCard, Level, Go, colors, OfficialDisclaimer } from './Data'
import { wib } from '@/lib/utils'
function Markers({ points, pick }: { points: EventPoint[]; pick: (p: EventPoint) => void }) {
  const map = useLeaflet().map!
  useEffect(() => {
    const clusters = new Map<string, L.MarkerClusterGroup>()
    for (const p of points) {
      if (!clusters.has(p.kind))
        clusters.set(
          p.kind,
          L.markerClusterGroup({
            animate: false,
            maxClusterRadius: 34,
            showCoverageOnHover: false,
            iconCreateFunction: (c) =>
              L.divIcon({
                className: 'cluster-wrap',
                html: '<span class="cluster">' + c.getChildCount() + '</span>',
                iconSize: [34, 34],
              }),
          }),
        )
      const color = p.level ? colors[p.level] : '#008e89'
      const icon = L.divIcon({
        className: 'pin',
        html:
          '<span style="background:' +
          color +
          '">' +
          (p.level ? '▲' : '◆') +
          '</span>',
        iconSize: [24, 24],
      })
      clusters
        .get(p.kind)!
        .addLayer(L.marker(p.pos, { icon, title: p.name, alt: p.name }).on('click', () => pick(p)))
    }
    clusters.forEach((c) => map.addLayer(c))
    return () => {
      clusters.forEach((c) => map.removeLayer(c))
    }
  }, [map, points, pick])
  return null
}
function View({
  focus,
  national,
  zoom,
}: {
  focus?: EventPoint
  national: boolean
  zoom?: number
}) {
  const map = useLeaflet().map!,
    reduce = useReducedMotion()
  useEffect(() => {
    function fit() {
      map.invalidateSize()
      if (!focus && national)
        map.fitBounds(
          [
            [-11.5, 94.5],
            [6.5, 141.5],
          ],
          { animate: false, padding: [8, 8] },
        )
    }
    const observer = new ResizeObserver(fit)
    observer.observe(map.getContainer())
    fit()
    return () => observer.disconnect()
  }, [map, national, focus])
  useEffect(() => {
    if (focus) map.setView(focus.pos, zoom ?? (national ? 9 : 11), { animate: !reduce })
  }, [focus, map, reduce, national, zoom])
  return null
}
export default function GeoMap({
  points,
  focus,
  national = false,
  children,
  height = 'h-80',
  layers = [],
  publicView = false,
  zoom,
  credit,
}: {
  points: EventPoint[]
  focus?: EventPoint
  national?: boolean
  children?: ReactNode
  height?: string
  layers?: string[]
  publicView?: boolean
  zoom?: number
  credit?: string
}) {
  const reduce = useReducedMotion(),
    kind = useOrigin()
  const [picked, pick] = useState<EventPoint>(),
    [failed, fail] = useState(false)
  const p = picked && points.find((e) => e.key === picked.key)
  return (
    <div className={'geo relative isolate overflow-hidden rounded-xl bg-slate-900 ' + height}>
      <MapContainer
        className="size-full"
        center={focus?.pos ?? [-2, 118]}
        zoom={focus ? 11 : 4}
        minZoom={2}
        maxZoom={18}
        scrollWheelZoom={false}
        zoomAnimation={!reduce}
        fadeAnimation={!reduce}
        attributionControl
      >
        <TileLayer
          className="osm"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution={'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · ' + (credit ?? sourceName[kind])}
          ontileerror={() => fail(true)}
        />
        {wms &&
          navigator.onLine &&
          layers.map((name) => (
            <WMSTileLayer
              key={name}
              url={wms}
              attribution="Zona: MAGMA Indonesia, PVMBG"
              {...{
                layers: 'pmbgi:' + name,
                version: '1.1.1',
                transparent: true,
                format: 'image/png',
                tiled: true,
              }}
            />
          ))}
        <View focus={focus} national={national} zoom={zoom} />
        <Markers points={points} pick={pick} />
        {children}
        {p && (
          <Popup key={p.key} position={p.pos} maxWidth={245} onClose={() => pick(undefined)}>
            <DataCard title={p.name} className="p-3! gap-2">
              <span>
                {p.kind} · {p.level ? 'Laporan terakhir ' + p.time.slice(0, 10) : wib(p.time)}
              </span>
              {p.level && <Level value={p.level} />}
              {p.info}
              {p.code && <Go to={'/gunung-api/' + p.code}>Buka laporan</Go>}
              {p.code === 'MER' && !publicView && (
                <Go to="/analisis/MER" primary>
                  Analisis keterpaparan
                </Go>
              )}
              <OfficialDisclaimer />
            </DataCard>
          </Popup>
        )}
      </MapContainer>
      {failed && (
        <div className="absolute top-2 right-2 z-1000 bg-slate-900 text-white text-xs p-2 rounded-lg">
          Sebagian tile tidak tersedia
        </div>
      )}
    </div>
  )
}

import 'maplibre-gl/dist/maplibre-gl.css'
import { Map as GL, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource, type LngLatBoundsLike } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { PencilLine, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { tidy, type Point } from '../data/rules.ts'
import type { Home } from '../data/types.ts'
import { short } from '../lib/format.ts'
import { calm } from '../lib/motion.ts'

setWorkerUrl(workerUrl)
const LISBON: LngLatBoundsLike = [[-9.225, 38.688], [-9.115, 38.728]]
const COLOURS: [string, string, string][] = [
  ['background', 'background-color', '#f4f5f1'], ['landuse_residential', 'fill-color', '#efefe9'], ['water', 'fill-color', '#b9d7f1'], ['waterway', 'line-color', '#b9d7f1'], ['park', 'fill-color', '#d6e9cf'], ['landcover_wood', 'fill-color', '#cfe4c8'],
  ['building', 'fill-color', '#e8e7e0'], ['highway_minor', 'line-color', '#ffffff'], ['highway_path', 'line-color', '#ffffff'], ['highway_major_casing', 'line-color', '#e6d9b4'], ['highway_major_inner', 'line-color', '#fff6da'], ['highway_motorway_inner', 'line-color', '#ffe9ad'], ['highway_motorway_casing', 'line-color', '#e6d9b4'],
]
const WORLD: Point[] = [[-30, 20], [12, 20], [12, 55], [-30, 55], [-30, 20]]
/** One pass of cutting corners, for the eye only. */
const round = (r: Point[]): Point[] => r.flatMap((a, i) => { const b = r[(i + 1) % r.length]!; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]] })
const shape = (line: Point[], ring = round(line)) => ({ type: 'FeatureCollection' as const, features: ring.length < 3 ? [] : [
  { type: 'Feature' as const, properties: { is: 'outside' }, geometry: { type: 'Polygon' as const, coordinates: [WORLD, [...ring, ring[0]!]] } },
  { type: 'Feature' as const, properties: { is: 'line' }, geometry: { type: 'LineString' as const, coordinates: [...ring, ring[0]!] } }] })

interface Props { homes: Home[]; shown: string[]; lit?: string | null; onLit?(id: string | null): void; onPick?(id: string): void; ring?: Point[]; onRing?(r: Point[]): void; view?: string; still?: boolean }
export function Map({ homes, shown, lit = null, onLit, onPick, ring = [], onRing, view = '', still }: Props) {
  const box = useRef<HTMLDivElement>(null), gl = useRef<GL | null>(null), pins = useRef<Record<string, HTMLButtonElement>>({})
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false)
  const [drawing, setDrawing] = useState(false), [line, setLine] = useState<[number, number][]>([])
  const calls = useRef({ onLit, onPick }); calls.current = { onLit, onPick }

  useEffect(() => {
    let m: GL
    try { m = new GL({ container: box.current!, bounds: still && homes[0] ? undefined : LISBON, ...(still && homes[0] ? { center: homes[0].at, zoom: 14.4 } : {}), attributionControl: { compact: false }, dragRotate: false, pitchWithRotate: false, minZoom: 10.5, maxZoom: 17.5, cooperativeGestures: !!still }) }
    catch { setFailed(true); return }
    gl.current = m
    m.touchZoomRotate.disableRotation()
    m.addControl(new NavigationControl({ showCompass: false }), 'bottom-right')
    let up = false
    m.setStyle('https://tiles.openfreemap.org/styles/positron', { diff: false, transformStyle: (_, next) => ({ ...next, layers: next.layers.filter((l) => !/shield|label_city/.test(l.id)).map((l) => { const c = COLOURS.find(([id]) => id === l.id); return c ? { ...l, paint: { ...l.paint, [c[1]]: c[2] } } as typeof l : l }) }) })
    m.on('style.load', () => {
      up = true
      m.addSource('ring', { type: 'geojson', data: shape([]) })
      m.addLayer({ id: 'ring-out', type: 'fill', source: 'ring', filter: ['==', ['get', 'is'], 'outside'], paint: { 'fill-color': '#e9edf3', 'fill-opacity': 0.72 } })
      m.addLayer({ id: 'ring-line', type: 'line', source: 'ring', filter: ['==', ['get', 'is'], 'line'], paint: { 'line-color': '#1c4e9c', 'line-width': 3 }, layout: { 'line-join': 'round' } })
      setReady(true)
    })
    m.on('error', () => { if (!up) setFailed(true) })
    for (const h of homes) {
      const el = document.createElement('div'), b = document.createElement('button')
      b.className = 'pin' + (still ? ' solo' : ''); b.textContent = short(h.price); b.type = 'button'
      b.setAttribute('aria-label', `${h.street}, ${short(h.price)}`)
      b.onmouseenter = () => calls.current.onLit?.(h.id); b.onmouseleave = () => calls.current.onLit?.(null)
      b.onclick = (e) => { e.stopPropagation(); calls.current.onPick?.(h.id) }
      el.className = 'pin-at'; el.append(b)
      pins.current[h.id] = b
      new Marker({ element: el, anchor: 'bottom' }).setLngLat(h.at).addTo(m)
    }
    return () => { m.remove(); gl.current = null; pins.current = {} }
  }, [])

  const key = shown.join()
  useEffect(() => {
    let n = 0
    for (const h of homes) { const b = pins.current[h.id]; if (!b) continue; const on = shown.includes(h.id); b.classList.toggle('out', !on); b.disabled = !on || !!still; b.classList.toggle('shut', h.status !== 'open'); b.style.setProperty('--late', on ? `${Math.min(n++, 14) * 28}ms` : '0ms') }
  }, [key, homes])
  useEffect(() => { for (const [id, b] of Object.entries(pins.current)) { b.classList.toggle('lit', id === lit); b.parentElement!.style.zIndex = id === lit ? '5' : '' } }, [lit, homes])
  const ringText = ring.join(';')
  useEffect(() => { if (ready) (gl.current?.getSource('ring') as GeoJSONSource | undefined)?.setData(shape(ring)) }, [ready, ringText])
  const first = useRef(true)
  const frame = (at: Point[], more = 0) => {
    const xs = at.map((p) => p[0]), ys = at.map((p) => p[1])
    gl.current?.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: { top: 90 - more, bottom: 50, left: 50, right: 50 }, maxZoom: 15.2, duration: first.current || calm() ? 0 : 900 })
    first.current = false
  }
  useEffect(() => {
    const m = gl.current, at = homes.filter((h) => shown.includes(h.id)).map((h) => h.at)
    if (!m || still) return
    if (ring.length) frame(ring, 10); else if (at.length) frame(at)
  }, [view, ringText])

  const spot = (e: React.PointerEvent): [number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const done = () => {
    const m = gl.current
    setDrawing(false); setLine([])
    if (!m || line.length < 8) return
    const r = tidy(line.map((p) => { const { lng, lat } = m.unproject(p); return [lng, lat] as Point }))
    if (r.length >= 3) onRing?.(r)
  }
  return (
    <div className="map">
      <div ref={box} className="gl" role="region" aria-label="Map of the homes" />
      {failed && <p className="no-map">The map didn’t load. Every home is in the list.</p>}
      {drawing && (
        <svg className="draws" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setLine([spot(e)]) }} onPointerMove={(e) => { if (line.length) { const p = spot(e); setLine((l) => [...l, p]) } }} onPointerUp={done} onPointerCancel={() => setLine([])}>
          {line.length > 1 && <path d={'M' + line.map((p) => p.join(' ')).join('L')} />}
          {line.length > 7 && <path className="close" d={`M${line.at(-1)!.join(' ')}L${line[0]!.join(' ')}`} />}
        </svg>
      )}
      {onRing && !failed && (
        <div className="draw-bar">
          {drawing ? <><p>Draw around the streets you like</p><button className="btn white small" onClick={() => { setDrawing(false); setLine([]) }}>Stop</button></>
            : ring.length ? <button className="btn white small" onClick={() => onRing([])}><Undo2 size={17} />Clear my area</button>
            : <button className="btn white small" disabled={!ready} onClick={() => setDrawing(true)}><PencilLine size={17} />Draw my area</button>}
        </div>
      )}
    </div>
  )
}

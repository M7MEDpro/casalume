import { lazy, Suspense, type ComponentProps } from 'react'

const load = () => import('./Map.tsx')
const Inner = lazy(() => load().then((m) => ({ default: m.Map })))
/** The map is most of the code, so the front page fetches it only once everything else has settled. */
export const warm = () => { const later = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 800)); later(() => void load().catch(() => {})) }
export const Map = (p: ComponentProps<typeof Inner>) => <Suspense fallback={<div className="map" />}><Inner {...p} /></Suspense>

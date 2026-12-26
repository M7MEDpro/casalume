/** One hand for the whole site: quick to start, slow to settle, nothing bounces. */
export const settle = { type: 'spring', stiffness: 380, damping: 38, mass: 0.9 } as const
export const quick = { duration: 0.2, ease: [0.2, 0, 0, 1] } as const
export const EASE = [0.22, 0.8, 0.24, 1] as const
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Where the pressed photo was, so the home's page can grow out of it. */
let from: { id: string; rect: DOMRect } | null = null
export const leaveFrom = (id: string, el: Element | null | undefined) => { from = el ? { id, rect: el.getBoundingClientRect() } : null }
export const cameFrom = (id: string) => { const f = from?.id === id ? from.rect : null; from = null; return f }
export function grow(el: HTMLElement, rect: DOMRect) {
  if (calm()) return
  const to = el.getBoundingClientRect()
  // The two frames have different shapes, so the photo is uncovered while it moves, never stretched.
  const s = Math.max(rect.width / to.width, rect.height / to.height), x = (to.width - rect.width / s) / 2, y = (to.height - rect.height / s) / 2
  el.animate([
    { transform: `translate(${rect.left - to.left - x * s}px,${rect.top - to.top - y * s}px) scale(${s})`, clipPath: `inset(${y}px ${x}px round ${14 / s}px)` },
    { transform: 'none', clipPath: 'inset(0px 0px round 18px)' },
  ].map((k) => ({ ...k, transformOrigin: '0 0' })), { duration: 520, easing: 'cubic-bezier(.3,0,.1,1)' })
}

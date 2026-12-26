import { Bath, BedDouble, Building2, ChevronDown, Expand, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { createPortal } from 'react-dom'
import { useEffect, useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import type { Home } from '../data/types.ts'
import { bedsOf, floorOf, things } from '../lib/format.ts'
import { quick, settle } from '../lib/motion.ts'

export const Facts = ({ h, full }: { h: Home; full?: boolean }) => (
  <ul className="facts">
    <li><BedDouble aria-hidden />{bedsOf(h)}</li><li><Expand aria-hidden />{h.m2} m²</li>
    {full && <li><Bath aria-hidden />{things(h.baths, 'bathroom')}</li>}
    <li><Building2 aria-hidden />{floorOf(h)}</li>
  </ul>
)

/** A number or a word that turns over when it changes, so the eye catches which one moved. */
export const Roll = ({ value }: { value: string }) => (
  <span className="roll"><AnimatePresence mode="popLayout" initial={false}><motion.span key={value} initial={{ y: '65%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-65%', opacity: 0 }} transition={quick}>{value}</motion.span></AnimatePresence></span>
)

/** Two or three choices with one mark that slides between them. */
export function Switch<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: [T, string][]; onChange(v: T): void }) {
  const id = useId()
  return (
    <div className="switch" role="group" aria-label={name}>
      {options.map(([v, label]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{v === value && <motion.i layoutId={id} transition={settle} />}<span>{label}</span></button>)}
    </div>
  )
}
export const Pick = ({ label, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) => (
  <label className="pick"><span>{label}</span><select {...rest}>{children}</select><ChevronDown size={18} aria-hidden /></label>
)

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }
export function Field({ label, error, ...rest }: FieldProps) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label><input id={id} aria-invalid={!!error} aria-describedby={error ? id + 'd' : undefined} {...rest} />{error && <p id={id + 'd'} className="error">{error}</p>}</div>
}

/** A box that follows the height of what is in it, instead of jumping to it. */
export function Fit({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null), [h, setH] = useState<number | 'auto'>('auto')
  useLayoutEffect(() => { const o = new ResizeObserver(() => inner.current && setH(inner.current.offsetHeight)); o.observe(inner.current!); return () => o.disconnect() }, [])
  return <motion.div initial={false} animate={{ height: h }} transition={settle}><div ref={inner} className="fit">{children}</div></motion.div>
}

/** A window over the page. Escape closes it, focus stays in it, and goes back where it came from. */
export function Dialog({ open, title, onClose, children, className = '' }: { open: boolean; title: string; onClose(): void; children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const back = document.activeElement as HTMLElement | null
    if (!box.current?.contains(back)) box.current?.focus()
    document.documentElement.style.overflow = 'hidden'
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab' || !box.current) return
      const all = [...box.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,select')], first = all[0], last = all[all.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last?.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
    }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); document.documentElement.style.overflow = ''; back?.focus({ preventScroll: true }) }
  }, [open])
  // Outside the page, so nothing on it can sit in front.
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={'over ' + className}>
          <motion.div className="shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={quick} onClick={onClose} />
          <motion.div ref={box} className="dialog" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} initial={{ opacity: 0, y: 34 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20, transition: { duration: 0.16 } }} transition={settle}>
            <button className="icon shut" aria-label="Close" onClick={onClose}><X size={22} /></button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>, document.body)
}

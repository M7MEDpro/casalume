import { CalendarPlus, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { AGENTS, areaName } from '../data/homes.ts'
import type { Home, Viewing } from '../data/types.ts'
import { longDay } from '../lib/format.ts'
import { Tiles } from './Tiles.tsx'

/** A file any calendar opens. The hour is Lisbon’s, wherever the phone is. */
function calendar(v: Viewing, h: Home) {
  const at = (n: number) => `${v.day.replaceAll('-', '')}T${String(Number(v.at.slice(0, 2)) + n).padStart(2, '0')}${n ? '0000' : v.at.slice(3) + '00'}`
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Casalume//Viewing//EN', 'BEGIN:VEVENT', `UID:${v.id}@casalume.example`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=Europe/Lisbon:${at(0)}`, `DTEND;TZID=Europe/Lisbon:${at(1)}`, `SUMMARY:Viewing: ${h.street}`, `LOCATION:${h.street}\\, ${areaName(h.area)}\\, Lisbon`, `DESCRIPTION:${AGENTS[v.agent].name} meets you at the door.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = 'viewing.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export function Ticket({ v, h, children }: { v: Viewing; h: Home; children?: ReactNode }) {
  const off = v.status === 'cancelled'
  return (
    <article className={'ticket' + (off ? ' off' : '')}>
      <Tiles across={2} down={18} />
      <div>
        <p className="when"><b>{v.at}</b>{longDay(v.day)}</p>
        <h2><a href={'#/home/' + h.id}>{h.street}</a></h2>
        <p className="soft where"><MapPin size={16} aria-hidden />{areaName(h.area)}</p>
        {off ? <p className="error">{v.because === 'taken' ? `This home has been ${h.deal === 'rent' ? 'let' : 'sold'}, so the viewing is off.` : 'You cancelled this one.'}</p>
          : <p className="who"><i aria-hidden>{AGENTS[v.agent].name.split(' ').map((x) => x[0])}</i><span><b>{AGENTS[v.agent].name}</b> meets you at the door.<br />Speaks {AGENTS[v.agent].speaks}.</span></p>}
        {!off && <div className="row"><button className="btn plain small" onClick={() => calendar(v, h)}><CalendarPlus size={17} />Add to calendar</button>{children}</div>}
      </div>
    </article>
  )
}

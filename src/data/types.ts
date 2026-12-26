export type Deal = 'rent' | 'sale'
export type Status = 'open' | 'reserved' | 'taken'
export type AreaId = 'alfama' | 'graca' | 'chiado' | 'principe-real' | 'campo-de-ourique' | 'estrela' | 'belem' | 'restelo'
export type Energy = 'A+' | 'A' | 'B' | 'B-' | 'C' | 'D' | 'E' | 'F'
export type AgentId = 'ines' | 'tomas' | 'marta'

/** Money is in whole euros. Rent is by the month. */
export interface Home {
  id: string
  street: string
  area: AreaId
  deal: Deal
  kind: 'Apartment' | 'Studio' | 'House'
  price: number
  /** What the building asks for each month: stairs, lift, cleaning. */
  charges: number
  beds: number
  baths: number
  m2: number
  floor: number | null
  year: number
  energy: Energy
  features: string[]
  photos: string[]
  about: string
  at: [lng: number, lat: number]
  agent: AgentId
  status: Status
  listed: string
}

/** `id` is made on the page. Pressing the button twice is still one viewing, and nobody can guess it. */
export interface Request { id: string; homeId: string; day: string; at: string; name: string; email: string; phone: string }
export interface Viewing extends Request { agent: AgentId; status: 'booked' | 'cancelled'; because: 'you' | 'taken' | null }

export type Refusal = { why: 'slot' } | { why: 'closed'; status: Status } | { why: 'already'; day: string; at: string } | { why: 'clash' } | { why: 'details' }
export class Refused extends Error {
  constructor(readonly refusal: Refusal) { super(refusal.why) }
}

/** Everything the pages ask for. The demo and Supabase both answer it. */
export interface Agency {
  readonly demo: boolean
  homes(): Promise<Home[]>
  /** Hours that are gone, as "ines 2027-01-04 10:00". Nothing about who took them. */
  busy(): Promise<string[]>
  book(request: Request): Promise<Viewing>
  mine(ids: string[]): Promise<Viewing[]>
  cancel(id: string): Promise<Viewing>
  diary(from: string, to: string): Promise<Viewing[]>
  setStatus(homeId: string, status: Status): Promise<{ cancelled: number }>
  signedIn(): Promise<boolean>
  signIn(email: string, password: string): Promise<boolean>
}

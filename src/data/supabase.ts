import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { Refused, type Agency, type Home, type Refusal, type Request, type Status, type Viewing } from './types.ts'

export class SupabaseAgency implements Agency {
  readonly demo = false
  private readonly db: SupabaseClient
  constructor(url: string, key: string) { this.db = createClient(url, key) }

  private async call<T>(fn: string, args?: object): Promise<T> {
    const { data, error } = await this.db.rpc(fn, args)
    if (!error) return data as T
    // The database says why in the hint, as the same shape the page already understands.
    if (error.code === 'P0001' && error.hint) throw new Refused(JSON.parse(error.hint) as Refusal)
    throw new Error(error.message)
  }
  homes() { return this.call<Home[]>('all_homes') }
  busy() { return this.call<string[]>('busy_hours') }
  book(request: Request) { return this.call<Viewing>('book_viewing', { p: request }) }
  mine(ids: string[]) { return this.call<Viewing[]>('my_viewings', { p_ids: ids }) }
  cancel(id: string) { return this.call<Viewing>('cancel_viewing', { p_id: id }) }
  diary(from: string, to: string) { return this.call<Viewing[]>('diary', { p_from: from, p_to: to }) }
  async setStatus(homeId: string, status: Status) { return { cancelled: await this.call<number>('set_status', { p_home: homeId, p_status: status }) } }
  async signedIn() { return !!(await this.db.auth.getSession()).data.session }
  async signIn(email: string, password: string) { return !(await this.db.auth.signInWithPassword({ email, password })).error }
}

import { DemoAgency } from './demo.ts'
import type { Agency } from './types.ts'

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env
export const agency: Agency = url && key ? new (await import('./supabase.ts')).SupabaseAgency(url, key) : new DemoAgency()

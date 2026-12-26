// Writes supabase/seed.sql from the same list the demo uses. node scripts/seed.mjs
import { writeFileSync } from 'node:fs'
import { AGENTS, HOMES } from '../src/data/homes.ts'
const q = (v) => (v === null ? 'null' : typeof v === 'number' ? String(v) : Array.isArray(v) ? `array[${v.map(q).join(', ')}]` : `'${v.replaceAll("'", "''")}'`)
const rows = HOMES.map((h) => `  (${[h.id, h.street, h.area, h.deal, h.kind, h.price, h.charges, h.beds, h.baths, h.m2, h.floor, h.year, h.energy, h.features, h.photos, h.about, h.at[0], h.at[1], h.agent, h.status, h.listed].map(q).join(', ')})`)
writeFileSync('supabase/seed.sql', `-- Made by scripts/seed.mjs. Change the homes and run it again.
insert into agents (id, name) values ${Object.entries(AGENTS).map(([id, a]) => `(${q(id)}, ${q(a.name)})`).join(', ')};
insert into homes (id, street, area, deal, kind, price, charges, beds, baths, m2, floor, year, energy, features, photos, about, lng, lat, agent, status, listed) values
${rows.join(',\n')};
`)

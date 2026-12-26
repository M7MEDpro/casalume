import type { AgentId, AreaId, Energy, Home } from './types.ts'

export const AREAS: { id: AreaId; name: string; line: string; photo: string }[] = [
  { id: 'alfama', name: 'Alfama', line: 'Steps, tiles and the river at the bottom.', photo: 'out-blue' },
  { id: 'graca', name: 'Graça', line: 'The highest hill, and the longest view.', photo: 'view-roofs' },
  { id: 'chiado', name: 'Chiado', line: 'Bookshops, theatres and coffee downstairs.', photo: 'out-arch' },
  { id: 'principe-real', name: 'Príncipe Real', line: 'Gardens and tall old rooms.', photo: 'out-tiles' },
  { id: 'campo-de-ourique', name: 'Campo de Ourique', line: 'Flat streets and a proper market.', photo: 'out-grid' },
  { id: 'estrela', name: 'Estrela', line: 'Quiet, green, and close to everything.', photo: 'out-shutters' },
  { id: 'belem', name: 'Belém', line: 'Room to walk beside the water.', photo: 'out-yellow' },
  { id: 'restelo', name: 'Restelo', line: 'Houses with gardens above the river.', photo: 'out-pool' },
]
export const areaName = (id: AreaId) => AREAS.find((a) => a.id === id)!.name

export const AGENTS: Record<AgentId, { name: string; speaks: string }> = {
  ines: { name: 'Inês Duarte', speaks: 'Portuguese, English and French' },
  tomas: { name: 'Tomás Rocha', speaks: 'Portuguese and English' },
  marta: { name: 'Marta Vale', speaks: 'Portuguese, English and Spanish' },
}
export const FEATURES = ['Lift', 'Balcony', 'River view', 'Furnished', 'Pets welcome', 'Parking', 'Garden', 'Air conditioning', 'Pool', 'Storage']

type Bits = Pick<Home, 'street' | 'area' | 'deal' | 'price' | 'charges' | 'beds' | 'baths' | 'm2' | 'floor' | 'year' | 'about' | 'at' | 'agent' | 'listed' | 'features' | 'photos'> & { kind?: Home['kind']; status?: Home['status'] }
const home = (id: string, energy: Energy, b: Bits): Home => ({ kind: 'Apartment', status: 'open', id, energy, ...b })

export const HOMES: Home[] = [
  home('salvador', 'D', { street: 'Rua do Salvador', area: 'alfama', deal: 'rent', price: 1450, charges: 25, beds: 1, baths: 1, m2: 58, floor: 3, year: 1890, at: [-9.1293, 38.7121], agent: 'ines', listed: '2026-12-22',
    features: ['Furnished', 'Balcony', 'Pets welcome'], photos: ['live-shelves', 'bed-sun', 'cook-grey', 'bath-tile', 'out-blue'],
    about: 'Three flights up and worth every one. Morning sun in the living room, evening sun in the bedroom, and walls thick enough to forget the street.' }),
  home('graca', 'C', { street: 'Rua da Graça', area: 'graca', deal: 'rent', price: 1700, charges: 30, beds: 2, baths: 1, m2: 78, floor: 4, year: 1932, at: [-9.1312, 38.7186], agent: 'tomas', listed: '2026-12-20',
    features: ['River view', 'Balcony', 'Air conditioning'], photos: ['live-white', 'view-roofs', 'cook-white', 'bed-basket', 'out-tiles'],
    about: 'The whole city from the kitchen table. The tram stops at the corner, and the last hill is the one you live on.' }),
  home('dom-pedro', 'B', { street: 'Rua Dom Pedro V', area: 'principe-real', deal: 'rent', price: 2950, charges: 85, beds: 3, baths: 2, m2: 128, floor: 2, year: 1908, at: [-9.1467, 38.7158], agent: 'marta', listed: '2026-12-18',
    features: ['Lift', 'Balcony', 'Air conditioning', 'Storage'], photos: ['live-green', 'live-open', 'cook-stools', 'bath-stone', 'out-tiles'],
    about: 'Rebuilt inside, untouched outside. One long room from the street to the garden side, with the bedrooms kept to the quiet end.' }),
  home('ferreira', 'B-', { street: 'Rua Ferreira Borges', area: 'campo-de-ourique', deal: 'rent', price: 1850, charges: 45, beds: 2, baths: 2, m2: 92, floor: 5, year: 1968, at: [-9.1648, 38.7176], agent: 'tomas', listed: '2026-12-23',
    features: ['Lift', 'Pets welcome', 'Storage'], photos: ['live-round', 'bed-gallery', 'cook-long', 'bath-tub', 'out-grid'],
    about: 'Two minutes from the market, on one of the few flat streets in Lisbon. The lift takes a pram and a week of shopping.' }),
  home('janelas', 'C', { street: 'Rua das Janelas Verdes', area: 'estrela', deal: 'rent', price: 1280, charges: 20, beds: 0, baths: 1, m2: 41, floor: 6, year: 1954, kind: 'Studio', at: [-9.1601, 38.7051], agent: 'ines', listed: '2026-12-24',
    features: ['Balcony', 'Lift', 'Furnished'], photos: ['view-table', 'bed-loft', 'bath-tile', 'out-shutters'],
    about: 'One room and a terrace that is nearly as big. Room for a table, two chairs and most of the sky.' }),
  home('flores', 'C', { street: 'Rua das Flores', area: 'chiado', deal: 'rent', price: 2200, charges: 40, beds: 2, baths: 1, m2: 84, floor: 1, year: 1875, at: [-9.1436, 38.7089], agent: 'marta', listed: '2026-12-12',
    features: ['Furnished', 'Air conditioning'], photos: ['bed-basket', 'live-shelves', 'cook-white', 'bath-tub', 'out-arch'], status: 'reserved',
    about: 'Tall windows over a street that runs straight down to the river. Everything you need is downstairs, including the noise, so the bedrooms face the yard.' }),
  home('alto', 'A', { street: 'Rua Duarte Pacheco Pereira', area: 'restelo', deal: 'rent', price: 7800, charges: 0, beds: 4, baths: 4, m2: 340, floor: null, year: 2019, kind: 'House', at: [-9.2164, 38.7062], agent: 'marta', listed: '2026-12-15',
    features: ['Pool', 'Garden', 'Parking', 'Air conditioning', 'Pets welcome'], photos: ['out-pool', 'cook-long', 'live-white', 'bed-gallery', 'bath-stone'],
    about: 'A family house around a pool, with the kitchen open to the garden all summer. The school run is a walk.' }),
  home('cruzes', 'E', { street: 'Rua das Cruzes da Sé', area: 'alfama', deal: 'rent', price: 1190, charges: 15, beds: 1, baths: 1, m2: 44, floor: 1, year: 1860, at: [-9.1322, 38.7094], agent: 'ines', listed: '2026-12-09',
    features: ['Furnished'], photos: ['bed-loft', 'cook-grey', 'bath-tile', 'out-shutters'],
    about: 'Behind the cathedral, one floor up. Small, warm in winter and cool in August.' }),
  home('garrett', 'B', { street: 'Rua Garrett', area: 'chiado', deal: 'sale', price: 895000, charges: 120, beds: 2, baths: 2, m2: 104, floor: 4, year: 1902, at: [-9.1409, 38.7107], agent: 'marta', listed: '2026-12-21',
    features: ['Lift', 'Air conditioning', 'Storage'], photos: ['cook-stools', 'live-open', 'bed-gallery', 'bath-stone', 'out-arch'],
    about: 'A marble kitchen on the busiest street in the city, four floors above it. Double glazing went in last year.' }),
  home('restelo', 'A+', { street: 'Avenida das Descobertas', area: 'restelo', deal: 'sale', price: 2450000, charges: 0, beds: 5, baths: 5, m2: 412, floor: null, year: 2023, kind: 'House', at: [-9.2121, 38.7033], agent: 'marta', listed: '2026-12-10',
    features: ['Garden', 'Parking', 'Air conditioning', 'River view', 'Storage'], photos: ['out-villa', 'live-round', 'cook-white', 'bed-basket', 'bath-tub'],
    about: 'Two floors of glass that face the garden and turn their back to the road. Solar panels cover most of the year.' }),
  home('belem', 'C', { street: 'Rua de Belém', area: 'belem', deal: 'sale', price: 465000, charges: 35, beds: 2, baths: 1, m2: 81, floor: 2, year: 1926, at: [-9.2028, 38.6975], agent: 'tomas', listed: '2026-12-19',
    features: ['Balcony', 'River view'], photos: ['cook-grey', 'live-shelves', 'bed-sun', 'bath-tile', 'out-yellow'],
    about: 'A corner flat with windows on two sides, five minutes from the water. The kitchen is new, the floors are not.' }),
  home('senhora', 'D', { street: 'Rua da Senhora do Monte', area: 'graca', deal: 'sale', price: 389000, charges: 20, beds: 1, baths: 1, m2: 54, floor: 3, year: 1910, at: [-9.1325, 38.7199], agent: 'tomas', listed: '2026-12-17',
    features: ['River view', 'Storage'], photos: ['bed-sun', 'view-roofs', 'cook-grey', 'bath-tub', 'out-tiles'],
    about: 'Next to the viewpoint everyone climbs to. You get the same view from bed.' }),
  home('lapa', 'B-', { street: 'Rua da Lapa', area: 'estrela', deal: 'sale', price: 720000, charges: 70, beds: 3, baths: 2, m2: 118, floor: 1, year: 1940, at: [-9.1609, 38.7102], agent: 'ines', listed: '2026-12-16',
    features: ['Garden', 'Storage', 'Pets welcome'], photos: ['bed-gallery', 'live-white', 'cook-long', 'bath-stone', 'out-shutters'],
    about: 'The first floor and the garden behind it, on a street of embassies. There is a lemon tree, and it comes with the flat.' }),
  home('saraiva', 'B', { street: 'Rua Saraiva de Carvalho', area: 'campo-de-ourique', deal: 'sale', price: 545000, charges: 55, beds: 2, baths: 1, m2: 88, floor: 3, year: 1972, at: [-9.1662, 38.7146], agent: 'tomas', listed: '2026-12-11',
    features: ['Lift', 'Balcony', 'Parking'], photos: ['cook-long', 'live-round', 'bed-basket', 'bath-tub', 'out-grid'],
    about: 'A long kitchen with a door to the yard at the end of it. Comes with a parking space, which here is worth a paragraph of its own.' }),
  home('seculo', 'B-', { street: 'Rua do Século', area: 'principe-real', deal: 'sale', price: 1180000, charges: 110, beds: 3, baths: 3, m2: 156, floor: 3, year: 1888, at: [-9.1488, 38.7136], agent: 'marta', listed: '2026-12-08',
    features: ['Lift', 'Balcony', 'Air conditioning'], photos: ['cook-white', 'live-green', 'bed-gallery', 'bath-stone', 'out-tiles'], status: 'taken',
    about: 'Ceilings of three and a half metres, and a kitchen built for the whole family to stand in.' }),
]

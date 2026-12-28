import { expect, it } from 'vitest';
import { searchPlaces } from '../place-search';

const places = [
  { id: '1', name: 'Steamer Lane', detail: 'Santa Cruz' },
  { id: '2', name: 'Santa Cruz', detail: 'Riviera Nayarit Area' },
  { id: '3', name: "Maverick's", detail: 'Pacifica-San Mateo County' },
];
const ids = (query: string) => searchPlaces(places, query).map((p) => p.id);

it('matches the region, after places with that name', () => expect(ids('santa cruz')).toEqual(['2', '1']));
it('ignores apostrophes and punctuation', () => expect(ids('mavericks pacifica san')).toEqual(['3']));

import { describe, expect, it } from 'vitest';
import { searchPlaces } from '../place-search';

const places = [
  { id: '1', name: 'Steamer Lane', detail: 'Santa Cruz' },
  { id: '2', name: 'Santa Cruz', detail: 'Riviera Nayarit Area' },
  { id: '3', name: "Maverick's", detail: 'Pacifica-San Mateo County' },
  { id: '4', name: 'Cowells', detail: 'Santa Cruz' },
  { id: '5', name: 'Monterey, CA', detail: 'Buoy 46042' },
  { id: '6', name: 'Playa Colorada', detail: 'Peñíscola' },
];
const ids = (query: string) => searchPlaces(places, query).map((p) => p.id);

describe('searchPlaces', () => {
  it('matches the region, after places with that name', () => expect(ids('santa cruz')).toEqual(['2', '4', '1']));
  it('matches words split across name and region, in any order', () => expect(ids('cruz steamer')).toEqual(['1']));
  it('ignores apostrophes, accents and punctuation', () => {
    expect(ids('mavericks')).toEqual(['3']);
    expect(ids('peniscola')).toEqual(['6']);
    expect(ids('san mateo')).toEqual(['3']);
  });
  it('matches a station number', () => expect(ids('46042')).toEqual(['5']));
  it('returns nothing when a word has no match', () => expect(ids('santa zzz')).toEqual([]));
});

import { describe, it, expect } from 'vitest';
import { groupPicks } from '../picks';

const lane = { spotId: 40 };
const cowells = { spotId: 41 };

describe('groupPicks', () => {
  it('gives a spot that wins several categories one card naming them all', () => {
    expect(groupPicks([
      { title: 'Best right now', spot: lane },
      { title: 'Closest to you', spot: cowells },
      { title: 'Cleanest', spot: lane },
      { title: 'Most powerful', spot: lane },
    ])).toEqual([
      { spot: lane, title: 'Best right now, cleanest and most powerful' },
      { spot: cowells, title: 'Closest to you' },
    ]);
  });

  it('leaves out categories without a winner', () => {
    expect(groupPicks([{ title: 'Best right now', spot: null }, { title: 'Closest to you', spot: cowells }])).toHaveLength(1);
  });
});

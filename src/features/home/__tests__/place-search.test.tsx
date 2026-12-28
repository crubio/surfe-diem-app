import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PlaceSearch } from '../place-search';

const lane = { id: '40', name: 'Steamer Lane', detail: 'Santa Cruz' };
const setup = (props = {}) => {
  const onSelect = vi.fn();
  const onRetry = vi.fn();
  render(
    <MemoryRouter>
      <PlaceSearch
        label="Surf spots" placeholder="Spot or region" noun="spots" onSelect={onSelect} onRetry={onRetry}
        options={[lane, ...Array.from({ length: 60 }, (_, i) => ({ id: `b${i}`, name: `Beach ${i}`, detail: 'Oregon' }))]}
        browse={{ to: '/spots', label: 'Browse all spots by region' }}
        {...props}
      />
    </MemoryRouter>
  );
  return { onSelect, onRetry };
};
const type = (value: string) => {
  const input = screen.getByRole('combobox', { name: 'Surf spots' });
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value } });
  return input;
};

describe('PlaceSearch', () => {
  it('opens the best match on Enter and clears the field', () => {
    const { onSelect } = setup();
    const input = type('santa cruz');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('40');
    expect((input as HTMLInputElement).value).toBe('');
  });
  it('caps long result lists and says so', () => {
    setup();
    type('beach');
    expect(screen.getAllByRole('option')).toHaveLength(50);
    expect(screen.getByText(/First 50 of 60 matches/)).toBeTruthy();
  });
  it('offers nearby places before anything is typed', () => {
    setup({ nearby: [lane] });
    fireEvent.mouseDown(screen.getByRole('combobox'));
    fireEvent.click(screen.getByRole('combobox'));
    expect(screen.getByText('Near you')).toBeTruthy();
    expect(screen.getAllByRole('option')).toHaveLength(1);
  });
  it('says when nothing matches', () => {
    setup();
    type('zzz');
    expect(screen.getByText(/No spots match “zzz”/)).toBeTruthy();
  });
  it('offers a retry when the list fails to load', () => {
    const { onRetry } = setup({ hasFailed: true, options: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });
});

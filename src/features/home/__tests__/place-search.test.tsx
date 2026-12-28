import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PlaceSearch } from '../place-search';

const setup = (hasFailed = false) => {
  const props = { onSelect: vi.fn(), onRetry: vi.fn() };
  render(
    <MemoryRouter>
      <PlaceSearch
        label="Surf spots" placeholder="" noun="spots" browse={{ to: '/spots', label: 'Browse' }}
        options={[{ id: '40', name: 'Steamer Lane', detail: 'Santa Cruz' }]} hasFailed={hasFailed} {...props}
      />
    </MemoryRouter>
  );
  return props;
};

it('opens the best match on Enter', () => {
  const { onSelect } = setup();
  const input = screen.getByRole('combobox', { name: 'Surf spots' });
  fireEvent.change(input, { target: { value: 'santa cruz' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledWith('40');
});

it('offers a retry when the list fails to load', () => {
  const { onRetry } = setup(true);
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalled();
});

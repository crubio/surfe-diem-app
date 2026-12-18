import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AskAnswer, AskAnswerProps } from '../ask-answer';
import { AskInput } from '../ask-input';
import { Markdown } from '../markdown';
import { EMPTY_SOURCES } from '../types';

const base: AskAnswerProps = {
  phase: 'done',
  steps: ['Finding the spot', 'Checking tides'],
  answer: '**Fair:** 3-4 ft',
  sources: EMPTY_SOURCES,
  error: null,
};
const renderAnswer = (props: Partial<AskAnswerProps> = {}) =>
  render(
    <MemoryRouter>
      <AskAnswer {...base} {...props} />
    </MemoryRouter>,
  );

describe('Markdown', () => {
  it('renders bold, lists and safe links, and drops unsafe ones', () => {
    const { container } = render(
      <MemoryRouter>
        <Markdown text={'Hi **there**\n\n- one\n- two\n\n1. a\n2. b\n\n[ext](https://x.com) [bad](javascript:alert(1)) [in](/spots)'} />
      </MemoryRouter>,
    );
    expect(container.querySelector('strong')?.textContent).toBe('there');
    expect(container.querySelectorAll('ul li')).toHaveLength(2);
    expect(container.querySelectorAll('ol li')).toHaveLength(2);
    const ext = screen.getByText('ext');
    expect(ext).toHaveAttribute('target', '_blank');
    expect(ext).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('in')).toHaveAttribute('href', '/spots');
    expect(screen.queryByRole('link', { name: 'bad' })).toBeNull();
    expect(container.innerHTML).not.toContain('javascript:');
  });
});

describe('AskAnswer', () => {
  it('renders done with chips, footer and copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderAnswer({
      sources: {
        spots: [{ id: 5, slug: 'lane', name: 'Steamer Lane' }, { id: 6, slug: null, name: 'Noslug' }],
        buoys: [{ station_id: '46269', name: 'Monterey' }],
        cams: [{ slug: 'c', name: 'Lane', url: 'https://cam.example/x', spot_slug: 'lane' }],
      },
    });
    expect(screen.getByRole('link', { name: /Steamer Lane/ })).toHaveAttribute('href', '/spot/lane');
    expect(screen.getByRole('link', { name: /Noslug/ })).toHaveAttribute('href', '/spot/6');
    expect(screen.getByRole('link', { name: /Monterey/ })).toHaveAttribute('href', '/location/46269');
    const cam = screen.getByRole('link', { name: /Lane cam/ });
    expect(cam).toHaveAttribute('href', 'https://cam.example/x');
    expect(cam).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText(/Questions aren't stored/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Copy/ }));
    expect(writeText).toHaveBeenCalledWith('Fair: 3-4 ft');
    await waitFor(() => expect(screen.getByRole('button', { name: /Copied/ })).toBeInTheDocument());
  });

  it('shows retry on network error', () => {
    const onRetry = vi.fn();
    renderAnswer({ phase: 'error', error: { kind: 'network' }, onRetry });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('AskInput', () => {
  const setup = (props = {}) => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const onStop = vi.fn();
    render(<AskInput value="hello" onChange={onChange} onSubmit={onSubmit} onStop={onStop} {...props} />);
    return { onChange, onSubmit, onStop };
  };

  it('submits on Enter and on the Ask button', () => {
    const { onSubmit } = setup();
    fireEvent.submit(screen.getByRole('search'));
    expect(onSubmit).toHaveBeenCalledWith('hello');
  });

  it('turns into Stop while busy', () => {
    const { onStop, onSubmit } = setup({ busy: true });
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalled();
    fireEvent.submit(screen.getByRole('search'));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

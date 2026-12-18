import React, { useEffect, useRef, useState } from 'react';
import { Box, Collapse } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import HeroSection from 'components/common/hero';
import { AskInput } from './ask-input';
import { AskAnswer } from './ask-answer';
import { useAsk } from './use-ask';
import { useAskStatus } from './use-ask-status';
import { useAskRequestStore } from './ask-store';
import { trackAskAnswered, trackAskError, trackAskExampleClicked, trackAskSourceClicked, trackAskSubmitted } from './ask-analytics';

export const ASK_PLACEHOLDER = "How's Steamer Lane this evening?";
export const ASK_EXAMPLES = [
  'Best spot near me right now?',
  'Low tide at Capitola tomorrow?',
  'Is the swell building this weekend?',
];

/** A header-search question older than this (ms) is dropped instead of asked. */
const REQUEST_MAX_AGE_MS = 5000;

/** Phone touch targets are 44px; from sm up the compact sizes keep the hero short. */
const touchTarget = { xs: 44, sm: 0 } as const;

const linkSx = {
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: touchTarget,
  color: '#6aebf5',
  fontWeight: 600,
  fontSize: '0.9375rem',
  textDecoration: 'none',
  '&:hover': { textDecoration: 'underline' },
  '&:focus-visible': { outline: '2px solid #6aebf5', outlineOffset: 2 },
} as const;

const chipSx = {
  minHeight: touchTarget,
  px: 1.5,
  py: 1.1,
  borderRadius: 999,
  border: '1px solid rgba(255,255,255,0.3)',
  bgcolor: 'rgba(255,255,255,0.1)',
  color: 'white',
  fontSize: '0.875rem',
  fontFamily: 'inherit',
  cursor: 'pointer',
  '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' },
  '&:focus-visible': { outline: '2px solid #6aebf5', outlineOffset: 2 },
} as const;

/** Home hero: question box, chips and answer panel when Ask is on; the plain hero at the same height when off. */
export const AskHero: React.FC<{ image: string }> = ({ image }) => {
  const navigate = useNavigate();
  const { enabled, recheck } = useAskStatus();
  const ask = useAsk();
  const [value, setValue] = useState('');
  // True from the first question until "New question" / close; keeps the panel open through errors.
  const [open, setOpen] = useState(false);
  const request = useAskRequestStore((s) => s.request);
  const clearRequest = useAskRequestStore((s) => s.clear);
  const lastRequestId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Hero frame height (px) captured when a question is sent; the hero holds it while the answer is in flight.
  const frameRef = useRef<HTMLDivElement>(null);
  const [hold, setHold] = useState<number | null>(null);

  const send = (q: string) => {
    // Empty questions never set the hold.
    if (!q.trim()) return;
    if (frameRef.current) setHold(frameRef.current.getBoundingClientRect().height);
    setValue(q);
    setOpen(true);
    trackAskSubmitted(q.trim().length);
    void ask.ask(q);
  };

  // Set when a button that unmounts on send (chip, Retry, Ask again) fired; focus then moves to Stop or the input.
  const refocus = useRef(false);

  const pickExample = (q: string) => {
    refocus.current = true;
    const index = ASK_EXAMPLES.indexOf(q);
    if (index >= 0) trackAskExampleClicked(index);
    send(q);
  };

  useEffect(() => {
    if (!request || request.id === lastRequestId.current) return;
    // A request that waited too long (for example the hero was not mounted) is dropped, not asked late.
    if (Date.now() - request.at > REQUEST_MAX_AGE_MS) {
      clearRequest();
      return;
    }
    if (!enabled) return;
    lastRequestId.current = request.id;
    clearRequest();
    send(request.question);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, enabled]);

  // A 503 means Ask was switched off mid-visit: re-check the status.
  const offline = ask.error?.kind === 'offline';
  useEffect(() => {
    if (offline) recheck();
  }, [offline, recheck]);

  // Outcomes only; the question text is never sent.
  const { phase, error, toolsUsed, truncated } = ask;
  useEffect(() => {
    if (phase === 'done') trackAskAnswered(toolsUsed.length, truncated);
    else if (phase === 'error' && error) trackAskError(error.kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Escape stops a question that is still being answered, wherever focus is.
  const busy = phase === 'thinking' || phase === 'streaming';
  useEffect(() => {
    if (!busy || !refocus.current) return;
    refocus.current = false;
    const stopButton = document.querySelector<HTMLElement>('button[data-ask-anchor]');
    (stopButton ?? inputRef.current)?.focus({ preventScroll: true });
  }, [busy]);
  const stop = ask.stop;
  useEffect(() => {
    if (!busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stop();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, stop]);

  // The hold only applies while working; releasing it lets the panel expand to the answer in one transition.
  // phase 'idle' covers the render between sending and the request going busy.
  const holdHeight = (busy || phase === 'idle') && hold !== null ? hold : undefined;

  const close = () => {
    ask.reset();
    setValue('');
    setHold(null);
    setOpen(false);
    inputRef.current?.focus();
  };

  // Plain hero only while the panel is closed: an open answer or offline message is never swapped away.
  if (!enabled && !open) {
    return <HeroSection image={image} compact />;
  }

  return (
    <HeroSection image={image} compact holdHeight={holdHeight} frameRef={frameRef}>
      {/* The h1 collapses out of sight but stays in the accessibility tree, so the page keeps its heading. */}
      <Collapse in={!open} timeout={collapseTimeout(open)} sx={{ ...collapseSx, '&.MuiCollapse-hidden': { visibility: 'visible' } }}>
        <Box component="h1" sx={headingSx}>
          What's the surf like <Box component="span" sx={{ fontStyle: 'italic', color: '#6aebf5' }}>now?</Box>
        </Box>
      </Collapse>
      <Collapse in={!open} timeout={collapseTimeout(open)} sx={collapseSx}>
        <Box component="p" sx={{ m: 0, mt: 2.5, fontSize: '1.0625rem', lineHeight: 1.5, color: 'rgba(255,255,255,0.8)', maxWidth: 600 }}>
          Ask about any spot, swell, tide or wind. Answers come from live buoy readings, NWS forecasts and NOAA tide stations.
        </Box>
      </Collapse>

      <Box sx={{ mt: open ? 0 : 2.5, transition: 'margin-top 300ms cubic-bezier(0.4, 0, 0.2, 1)', '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }}>
        <AskInput
          value={value}
          onChange={setValue}
          onSubmit={send}
          onStop={ask.stop}
          busy={busy}
          tone="dark"
          placeholder={ASK_PLACEHOLDER}
          inputRef={inputRef}
        />
      </Box>

      <Collapse in={!open} timeout={collapseTimeout(open)} sx={collapseSx}>
        <Box sx={{ mt: 2.5, display: 'flex', flexWrap: 'wrap', gap: 1.25, alignItems: 'center' }}>
          <Box component="span" sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'rgba(255,255,255,0.7)' }}>Try:</Box>
          {ASK_EXAMPLES.map((q) => (
            <Box key={q} component="button" type="button" onClick={() => pickExample(q)} sx={chipSx}>{q}</Box>
          ))}
        </Box>
        <Box sx={{ mt: 2.5, display: 'flex', gap: 3, flexWrap: 'wrap' }}>
          <Box component="a" href="/spots" onClick={(e: React.MouseEvent) => { e.preventDefault(); navigate('/spots'); }} sx={linkSx}>Browse surf spots</Box>
          <Box component="a" href="/map" onClick={(e: React.MouseEvent) => { e.preventDefault(); navigate('/map'); }} sx={linkSx}>Explore the map</Box>
        </Box>
      </Collapse>

      <Collapse in={open} unmountOnExit timeout={{ enter: 0, exit: 300 }} sx={holdHeight ? fillSx : collapseSx}>
        <Box sx={{ mt: 2, ...(holdHeight && { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }) }}>
          <AskAnswer
            phase={ask.phase}
            steps={ask.steps}
            answer={ask.answer}
            sources={ask.sources}
            truncated={ask.truncated}
            error={ask.error}
            tone="dark"
            examples={ASK_EXAMPLES}
            onPickExample={pickExample}
            onSourceClick={trackAskSourceClicked}
            onRetry={() => {
              refocus.current = true;
              if (ask.question) send(ask.question);
              else close();
            }}
            footer={
              // Not rendered while working; it is revealed by the panel's single expansion.
              !busy && phase !== 'idle' && (
                <Box sx={{ mt: 2, display: 'flex' }}>
                  <Box component="button" type="button" onClick={close} sx={{ ...chipSx, fontWeight: 600, minHeight: 44 }}>
                    New question
                  </Box>
                </Box>
              )
            }
          />
        </Box>
      </Collapse>
    </HeroSection>
  );
};

/** Opening the panel is one instant step (the hero must not animate while working); closing it animates. */
const collapseTimeout = (open: boolean) => (open ? 0 : 300);

/** Collapse animates height; reduced-motion users get an instant switch. */
const collapseSx = { '@media (prefers-reduced-motion: reduce)': { transition: 'none !important' } } as const;

/** While the hero holds its height, the answer collapse and its wrappers stretch so the panel fills the space left. */
const fillSx = {
  ...collapseSx,
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  '& .MuiCollapse-wrapper, & .MuiCollapse-wrapperInner': { flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 },
} as const;

const headingSx = {
  m: 0,
  fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
  fontWeight: 700,
  fontSize: { xs: '40px', md: '56px' },
  lineHeight: 0.98,
  letterSpacing: '-0.035em',
  color: 'white',
} as const;

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, ButtonBase } from '@mui/material';
import { keyframes } from '@mui/system';
import { goToBuoyPage, goToSpotPage } from 'utils/routing';
import { isSafeUrl, Markdown, toPlainText } from './markdown';
import { AskTone, toneColors } from './tone';
import type { AskSourceKind } from './ask-analytics';
import { AskError, AskPhase, AskSources } from './types';

const spin = keyframes`from{transform:rotate(0deg)}to{transform:rotate(360deg)}`;
const reduceMotion = '@media (prefers-reduced-motion: reduce)';

// px
const SKELETON_LINE = 14;
const SKELETON_GAP = 10;
const SKELETON_WIDTHS = ['96%', '88%', '92%', '64%', '94%', '82%', '90%', '48%'];
const shimmer = keyframes`from{opacity:1}to{opacity:0.55}`;

const EXPAND_MS = 200;

export interface AskAnswerProps {
  phase: AskPhase;
  steps: string[];
  answer: string;
  sources: AskSources;
  truncated?: boolean;
  error: AskError | null;
  tone?: AskTone;
  examples?: string[];
  onPickExample?: (question: string) => void;
  onRetry?: () => void;
  onSourceClick?: (kind: AskSourceKind) => void;
  /** Rendered inside the expanding box but outside the live region. */
  footer?: React.ReactNode;
}

/** Text for screen readers only; still focusable with tabIndex -1. */
const srOnly = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  outline: 'none',
} as const;

const Check: React.FC<{ color: string; size?: number }> = ({ color, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const Spinner: React.FC<{ color: string }> = ({ color }) => (
  <Box
    component="svg"
    width={18}
    height={18}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2.4"
    strokeLinecap="round"
    aria-hidden="true"
    sx={{ animation: `${spin} 0.9s linear infinite`, [reduceMotion]: { animation: 'none' } }}
  >
    <path d="M12 3a9 9 0 1 0 9 9" />
  </Box>
);

/** Seconds left until a retry is allowed, ticking once a second. */
const useCountdown = (seconds: number | undefined): number => {
  const [left, setLeft] = useState(seconds ?? 0);
  useEffect(() => {
    setLeft(seconds ?? 0);
    if (!seconds) return;
    const id = setInterval(
      () =>
        setLeft((s) => {
          if (s <= 1) clearInterval(id);
          return Math.max(0, s - 1);
        }),
      1000,
    );
    return () => clearInterval(id);
  }, [seconds]);
  return left;
};

/** Placeholder lines for the answer; as many as fit the space the panel gives them. */
const SkeletonLines: React.FC<{ color: string }> = ({ color }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(3);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const fit = () => setCount(Math.max(2, Math.floor((el.clientHeight + SKELETON_GAP) / (SKELETON_LINE + SKELETON_GAP))));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    // The lines are absolutely positioned inside, so they never add to the height the panel asks for.
    <Box ref={ref} aria-hidden="true" sx={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: `${SKELETON_GAP}px` }}>
        {Array.from({ length: count }, (_, i) => (
          <Box
            key={i}
            sx={{
              flex: 'none',
              height: SKELETON_LINE,
              width: SKELETON_WIDTHS[i % SKELETON_WIDTHS.length],
              borderRadius: '7px',
              bgcolor: color,
              animation: `${shimmer} 1.2s ease-in-out ${(i % 4) * 0.15}s infinite alternate`,
              [reduceMotion]: { animation: 'none' },
            }}
          />
        ))}
      </Box>
    </Box>
  );
};

/** Answer panel: one working status line (thinking and streaming), the finished answer with source chips, or an error state. */
export const AskAnswer: React.FC<AskAnswerProps> = ({
  phase,
  steps,
  answer,
  sources,
  truncated = false,
  error,
  tone = 'light',
  examples = [],
  onPickExample,
  onRetry,
  onSourceClick,
  footer,
}) => {
  const c = toneColors(tone);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>();
  // The heading of a finished answer or error; focus moves here so keyboard and screen-reader users land on it.
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (phase !== 'done' && phase !== 'error') return;
    // Only take focus when it is still on the Ask input or button (or nowhere); never pull it from elsewhere.
    const active = document.activeElement;
    const free = !active || active === document.body || !!active.closest?.('[data-ask-anchor]');
    if (free) headingRef.current?.focus({ preventScroll: true });
  }, [phase]);
  useEffect(() => () => clearTimeout(copiedTimer.current), []);
  const countdown = useCountdown(error?.kind === 'rate_limited' ? error.retryAfter : undefined);

  const pill = {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: 44,
    px: 2.25,
    borderRadius: 999,
    fontWeight: 600,
    fontSize: '0.9375rem',
    textDecoration: 'none',
    bgcolor: c.btnBg,
    color: c.btnFg,
    '&.Mui-focusVisible, &:focus-visible': { outline: `2px solid ${c.accent}`, outlineOffset: 2 },
  } as const;

  const chip = {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: { xs: 44, sm: 36 },
    px: 1.75,
    borderRadius: 999,
    bgcolor: c.chipBg,
    color: c.accent,
    fontSize: '0.875rem',
    fontWeight: 600,
    textDecoration: 'none',
    '&:focus-visible': { outline: `2px solid ${c.accent}`, outlineOffset: 2 },
  } as const;

  // Cam URLs come from the server; only http(s) may become an href.
  const cams = sources.cams.filter((cam) => /^https?:\/\//i.test(cam.url) && isSafeUrl(cam.url));
  const sourceCount = sources.spots.length + sources.buoys.length + cams.length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toPlainText(answer));
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (insecure context or denied): leave the button as is.
    }
  };

  const renderBody = () => {
    if (phase === 'thinking' || phase === 'streaming') {
      // One status line, replaced in place; streamed text is held back until the answer is final.
      const label = phase === 'streaming' ? 'Writing the answer…' : steps.length > 0 ? steps[steps.length - 1] : 'Thinking…';
      return (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, fontSize: '0.9375rem', fontWeight: 600, minWidth: 0 }}>
            <Spinner color={c.accent} />
            <Box component="span" data-testid="ask-status" sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {label}
            </Box>
            {steps.length > 0 && (
              <Box component="span" sx={{ flex: 'none', fontWeight: 400, color: c.muted, whiteSpace: 'nowrap' }}>
                · {steps.length} checked
              </Box>
            )}
          </Box>
          <SkeletonLines color={c.rule} />
        </>
      );
    }

    if (phase === 'done') {
      return (
        <>
          <Box component="h2" ref={headingRef} tabIndex={-1} sx={srOnly}>
            Answer
          </Box>
          {steps.length > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: '0.8125rem', color: c.muted }}>
              <Check color={c.accent} size={16} />
              Checked {steps.length} {steps.length === 1 ? 'source' : 'sources'}
            </Box>
          )}
          <Box sx={{ fontSize: '1.0625rem', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <Markdown text={answer} />
          </Box>
          {truncated && (
            <Box sx={{ fontSize: '0.8125rem', color: c.muted }}>
              This answer was cut short. Ask again for the full picture.
            </Box>
          )}
          {sourceCount > 0 && (
            <Box component="ul" aria-label="Sources" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {sources.spots.map((s) => (
                <li key={`spot-${s.id}`}>
                  <Box component={RouterLink} to={goToSpotPage(s.id, s.slug ?? undefined)} onClick={() => onSourceClick?.('spot')} sx={chip}>
                    {s.name} spot page
                  </Box>
                </li>
              ))}
              {sources.buoys.map((b) => (
                <li key={`buoy-${b.station_id}`}>
                  <Box component={RouterLink} to={goToBuoyPage(b.station_id)} onClick={() => onSourceClick?.('buoy')} sx={chip}>
                    {b.name ?? `Buoy ${b.station_id}`}
                  </Box>
                </li>
              ))}
              {cams.map((cam) => (
                <li key={`cam-${cam.slug}`}>
                  <Box component="a" href={cam.url} target="_blank" rel="noopener noreferrer" onClick={() => onSourceClick?.('cam')} sx={chip}>
                    {cam.name} cam
                  </Box>
                </li>
              ))}
            </Box>
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', pt: 1.75, borderTop: `1px solid ${c.rule}` }}>
            <ButtonBase
              onClick={copy}
              sx={{
                height: 44,
                px: 1.75,
                gap: 0.75,
                borderRadius: 999,
                border: `1px solid ${c.rule}`,
                color: c.fg,
                fontSize: '0.875rem',
                fontWeight: 600,
                '&.Mui-focusVisible': { outline: `2px solid ${c.accent}`, outlineOffset: 2 },
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <rect x="9" y="9" width="11" height="11" rx="2" />
                <path d="M5 15V5a1 1 0 0 1 1-1h10" />
              </svg>
              {copied ? 'Copied' : 'Copy'}
            </ButtonBase>
            <Box component="span" sx={{ flex: 1, minWidth: 200, fontSize: '0.75rem', color: c.muted }}>
              Live data from NDBC, NWS and NOAA. Questions aren't stored.
            </Box>
          </Box>
        </>
      );
    }

    if (phase === 'stopped') {
      return (
        <>
          {answer.trim() !== '' && (
            <Box sx={{ fontSize: '1.0625rem', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              <Markdown text={answer} />
            </Box>
          )}
          <Box sx={{ fontSize: '0.8125rem', color: c.muted }}>
            {answer.trim() !== '' ? 'Stopped. This is a partial answer.' : 'Stopped before an answer came back.'}
          </Box>
        </>
      );
    }

    if (phase === 'error' && error) {
      const title = (t: string) => (
        <Box component="h2" ref={headingRef} tabIndex={-1} sx={{ m: 0, fontSize: '1.0625rem', fontWeight: 700, outline: 'none' }}>
          {t}
        </Box>
      );
      const body = (children: React.ReactNode) => (
        <Box component="p" sx={{ m: 0, fontSize: '0.9375rem', lineHeight: 1.5, color: c.muted }}>
          {children}
        </Box>
      );
      const spotsLink = (
        <Box component={RouterLink} to="/spots" sx={pill}>
          Search spots instead
        </Box>
      );

      if (error.kind === 'rate_limited') {
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            {title('Too many questions right now')}
            {body(
              countdown > 0 ? (
                <>
                  You can ask again in <strong style={{ color: c.fg }}>{countdown} s</strong>. Meanwhile, the spot pages have the same live data.
                </>
              ) : (
                <>You can ask again now.</>
              ),
            )}
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              {countdown > 0 ? (
                <ButtonBase
                  disabled
                  sx={{ ...pill, bgcolor: 'transparent', color: c.muted, border: `1px solid ${c.rule}`, '&.Mui-disabled': { opacity: 1 } }}
                >
                  {`Ask again in ${countdown} s`}
                </ButtonBase>
              ) : (
                <ButtonBase onClick={onRetry} sx={pill}>
                  Ask again
                </ButtonBase>
              )}
              {spotsLink}
            </Box>
          </Box>
        );
      }
      if (error.kind === 'offline') {
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            {title('Ask is offline right now')}
            {body('The spot pages have the same live data.')}
            <Box sx={{ display: 'flex' }}>{spotsLink}</Box>
          </Box>
        );
      }
      if (error.kind === 'rephrase') {
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            {title("Couldn't answer that one")}
            {body('Try rephrasing it, or ask about a specific spot or buoy.')}
            {examples.length > 0 && (
              <Box component="ul" aria-label="Example questions" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {examples.map((q) => (
                  <li key={q}>
                    <ButtonBase onClick={() => onPickExample?.(q)} sx={{ ...chip, textAlign: 'left' }}>
                      {q}
                    </ButtonBase>
                  </li>
                ))}
              </Box>
            )}
          </Box>
        );
      }
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {title(error.kind === 'busy' ? 'Ask is busy right now' : "Couldn't reach Ask")}
          {body(error.kind === 'busy' ? 'Ask is handling a lot of questions. Try again in a moment.' : 'Check your connection and try again.')}
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            {onRetry && (
              <ButtonBase onClick={onRetry} sx={pill}>
                Retry
              </ButtonBase>
            )}
            {spotsLink}
          </Box>
        </Box>
      );
    }
    return null;
  };

  const active = phase === 'thinking' || phase === 'streaming';

  // Single expansion: when the answer lands, the box holding the panel and footer animates from its working height
  // to its content height.
  const expandRef = useRef<HTMLDivElement>(null);
  const workingHeight = useRef(0);
  const wasActive = useRef(false);
  // While working, tracks the box's current height (px, unrounded); it fills the space the hero holds, which changes on resize.
  useLayoutEffect(() => {
    const el = expandRef.current;
    if (!active || !el) return;
    workingHeight.current = el.getBoundingClientRect().height;
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      workingHeight.current = el.getBoundingClientRect().height;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [active]);
  useLayoutEffect(() => {
    const el = expandRef.current;
    const expand = wasActive.current && !active && phase !== 'idle';
    wasActive.current = active;
    if (!expand || !el || !workingHeight.current) return;
    if (window.matchMedia?.(reduceMotion.replace('@media ', ''))?.matches) return;
    // Natural height of the final content (panel and footer): measured with the height released, then restored.
    el.style.height = 'auto';
    const target = el.getBoundingClientRect().height;
    el.style.height = '';
    if (!target || target === workingHeight.current) return;
    el.style.overflow = 'hidden';
    el.style.height = `${workingHeight.current}px`;
    void el.offsetHeight;
    el.style.transition = `height ${EXPAND_MS}ms ease-out`;
    el.style.height = `${target}px`;
    const clear = () => {
      el.style.transition = '';
      el.style.height = '';
      el.style.overflow = '';
    };
    const id = setTimeout(clear, EXPAND_MS + 50);
    return () => {
      clearTimeout(id);
      clear();
    };
  }, [active, phase]);

  // While working, the box, live region and panel are flex columns that fill the held space; afterwards they are
  // plain blocks, so an explicit height on the box clips the content from the bottom as it expands.
  const fill = active ? ({ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } as const) : {};
  return (
    <Box ref={expandRef} data-testid="ask-expand" sx={fill}>
      {/* The live region stays mounted at idle; aria-busy holds announcements until the answer or error is final. */}
      <Box aria-live="polite" aria-busy={active} sx={fill}>
        {phase !== 'idle' && (
          <Box
                        sx={{
              boxSizing: 'border-box',
              ...(active && { flex: 1, minHeight: 0, overflow: 'hidden' }),
              bgcolor: c.bg,
              color: c.fg,
              border: `1px solid ${c.rule}`,
              borderRadius: '16px',
              px: { xs: 2.5, sm: 3.5 },
              py: 3,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              backdropFilter: 'blur(14px)',
            }}
          >
            {renderBody()}
          </Box>
        )}
      </Box>
      {footer}
    </Box>
  );
};

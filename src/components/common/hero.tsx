import { Box, Button, Typography } from "@mui/material";
import { ReactNode, Ref } from "react";
import { useNavigate } from "react-router-dom";
import { useColorMode } from "../../providers/theme-provider";

interface HeroCta {
  label: string;
  href: string;
  variant?: 'contained' | 'outlined';
}

interface HeroSectionProps {
  image: string;
  heading?: ReactNode;
  body?: string;
  ctas?: HeroCta[];
  /** Home-page frame: shorter, content centred in a wide column. Other pages keep the original 640px left-aligned layout. */
  compact?: boolean;
  /** With `compact`, replaces the heading, body and buttons inside the same frame. */
  children?: ReactNode;
  /** With `compact`, holds the frame at exactly this height (px) instead of its usual minimum, and stretches the content to fill it. */
  holdHeight?: number;
  /** Receives the compact frame, so a host can read its rendered height. */
  frameRef?: Ref<HTMLDivElement>;
}

const ACCENT = (
  <Box component="span" sx={{ fontStyle: 'italic', color: '#6aebf5' }}>
    {' '}forecasts
  </Box>
);

/** Same words as the static H1 that prerender writes for the home page */
const DEFAULT_HEADING = (
  <>
    Free surf reports{' '} <br />&amp;
    {ACCENT}
  </>
);

const COMPACT_HEADING = (
  <>
    Free surf reports &amp;
    {ACCENT}
  </>
);

const DEFAULT_CTAS: HeroCta[] = [
  { label: 'Surf spots', href: '/spots', variant: 'contained' },
  { label: 'Explore', href: '/map', variant: 'outlined' },
];

/** Minimum height (px) of the compact hero; fits the Ask-on idle content (two chip rows) plus padding. */
export const HERO_COMPACT_MIN_HEIGHT = 440;
/** Width (px) of the compact content column; fits the three example chips on one row. */
export const HERO_COMPACT_COLUMN = 880;

const ctaButtons = (ctas: HeroCta[], navigate: (to: string) => void) => (
  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
    {ctas.map((cta) => (
      <Button
        key={cta.href}
        variant={cta.variant ?? 'contained'}
        onClick={() => navigate(cta.href)}
        sx={cta.variant === 'outlined' ? {
          borderRadius: '999px',
          px: 3,
          py: 1.25,
          borderColor: 'rgba(255,255,255,0.4)',
          color: 'white',
          fontWeight: 700,
          fontSize: '1rem',
          backdropFilter: 'blur(10px)',
          backgroundColor: 'rgba(255,255,255,0.08)',
          '&:hover': {
            borderColor: 'rgba(255,255,255,0.7)',
            backgroundColor: 'rgba(255,255,255,0.14)',
          },
        } : {
          borderRadius: '999px',
          px: 3,
          py: 1.25,
          backgroundColor: 'white',
          color: '#006978',
          fontWeight: 700,
          fontSize: '1rem',
          '&:hover': { backgroundColor: 'rgba(255,255,255,0.9)' },
        }}
      >
        {cta.label}
      </Button>
    ))}
  </Box>
);

const HeroSection = ({ image, heading, body = 'Real-time conditions and current forecasts.', ctas = DEFAULT_CTAS, compact = false, children, holdHeight, frameRef }: HeroSectionProps) => {
  const navigate = useNavigate();
  const { mode } = useColorMode();

  const overlay = mode === 'dark'
    ? 'linear-gradient(110deg, rgba(6,22,29,0.95) 0%, rgba(6,22,29,0.6) 55%, rgba(6,22,29,0.75) 100%)'
    : 'linear-gradient(110deg, rgba(6,22,29,0.92) 0%, rgba(6,22,29,0.55) 55%, rgba(6,22,29,0.7) 100%)';

  const background = {
    position: 'relative',
    backgroundImage: `${overlay}, url(${image})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center 50%',
    backgroundRepeat: 'no-repeat',
  } as const;

  const h1 = (fontSx: object, content: ReactNode) => (
    <Typography
      component="h1"
      sx={{
        fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
        fontWeight: 700,
        letterSpacing: '-0.035em',
        color: 'white',
        ...fontSx,
      }}
    >
      {content}
    </Typography>
  );

  if (compact) {
    return (
      <Box
        ref={frameRef}
        data-testid="hero-frame"
        sx={{
          ...background,
          minHeight: `${holdHeight ?? HERO_COMPACT_MIN_HEIGHT}px`,
          // No transition while entering the hold; it animates only when the hold is released.
          transition: holdHeight ? 'none' : 'min-height 200ms ease-out',
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: holdHeight ? 'stretch' : 'center',
          justifyContent: 'center',
          px: { xs: '20px', md: '32px' },
          py: { xs: '36px', sm: '32px' },
        }}
      >
        <Box sx={{ width: '100%', maxWidth: `${HERO_COMPACT_COLUMN}px`, display: 'flex', flexDirection: 'column' }}>
          {children ?? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              {h1({ fontSize: { xs: '40px', md: '56px' }, lineHeight: 0.98 }, heading ?? COMPACT_HEADING)}
              <Typography sx={{ fontSize: '1.0625rem', color: 'rgba(255,255,255,0.8)', lineHeight: 1.5, maxWidth: '600px' }}>
                {body}
              </Typography>
              {ctaButtons(ctas, navigate)}
            </Box>
          )}
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ ...background, height: '640px' }}>
      {/* Content grid: left text column + empty right column */}
      <Box
        sx={{
          height: '100%',
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 420px' },
          gap: '60px',
          px: { xs: '32px', md: '72px' },
          py: '64px',
          alignItems: 'center',
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {h1({ fontSize: { xs: '48px', md: '72px', lg: '84px' }, lineHeight: 0.94 }, heading ?? DEFAULT_HEADING)}
          <Typography sx={{ fontSize: '1rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.5, maxWidth: '480px' }}>
            {body}
          </Typography>
          {ctaButtons(ctas, navigate)}
        </Box>
        <Box />
      </Box>
    </Box>
  );
};

export default HeroSection;

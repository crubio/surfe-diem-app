export type AskTone = 'dark' | 'light';

/** Fixed per-tone colors (the hero is always dark, dialogs follow the page), matching the design mock. */
export const toneColors = (tone: AskTone) =>
  tone === 'dark'
    ? {
        bg: 'rgba(6,22,29,0.78)',
        fg: '#ffffff',
        muted: 'rgba(255,255,255,0.75)',
        rule: 'rgba(255,255,255,0.16)',
        accent: '#6aebf5',
        chipBg: 'rgba(106,235,245,0.14)',
        btnBg: '#ffffff',
        btnFg: '#006978',
        fieldBg: 'rgba(255,255,255,0.1)',
        danger: '#ff9e9e',
      }
    : {
        bg: '#ffffff',
        fg: '#082834',
        muted: '#4a6470',
        rule: 'rgba(0,90,110,0.14)',
        accent: '#006978',
        chipBg: '#dff0f6',
        btnBg: '#006978',
        btnFg: '#ffffff',
        fieldBg: '#ffffff',
        danger: '#b3261e',
      };

/** Solid field so contrast doesn't depend on the hero image; all pairs meet WCAG AA. Same in both tones. */
export const FIELD = {
  bg: '#ffffff',
  text: '#082834',
  placeholder: '#4a6470',
  danger: '#b3261e',
  btnBg: '#006978',
  btnFg: '#ffffff',
  btnOffBg: '#d3e6ec',
  btnOffFg: '#3f5a66',
  ring: '#006978',
} as const;

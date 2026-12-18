import React from 'react';
import { Box, ButtonBase, InputBase } from '@mui/material';
import { ASK_MAX_LENGTH } from './types';
import { AskTone, FIELD, toneColors } from './tone';

export interface AskInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Called with the trimmed question on Enter or when Ask is pressed. */
  onSubmit: (question: string) => void;
  onStop: () => void;
  busy?: boolean;
  tone?: AskTone;
  placeholder?: string;
  autoFocus?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
}

/** Counter appears once the question is within this many characters of the limit. */
const COUNTER_THRESHOLD = 50;

export const AskInput: React.FC<AskInputProps> = ({
  value,
  onChange,
  onSubmit,
  onStop,
  busy = false,
  tone = 'light',
  placeholder = 'Ask about a spot, e.g. How is Steamer Lane today?',
  autoFocus,
  inputRef,
}) => {
  const c = toneColors(tone);
  const remaining = ASK_MAX_LENGTH - value.length;
  const canAsk = value.trim().length > 0;

  const submit = () => {
    if (busy) return;
    if (canAsk) onSubmit(value.trim());
  };

  return (
    <Box
      component="form"
      role="search"
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        submit();
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        pl: 2.5,
        pr: 0.75,
        minHeight: 56,
        borderRadius: 999,
        border: `1px solid ${c.rule}`,
        bgcolor: FIELD.bg,
        color: FIELD.text,
        // The field is white in both tones, so the ring is the accent on the hero and teal on a white dialog.
        '&:focus-within': { outline: `2px solid ${tone === 'dark' ? c.accent : FIELD.ring}`, outlineOffset: 2 },
      }}
    >
      <InputBase
        fullWidth
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, ASK_MAX_LENGTH))}
        placeholder={placeholder}
        inputRef={inputRef}
        inputProps={{ 'aria-label': 'Ask a surf question', 'data-ask-anchor': true, maxLength: ASK_MAX_LENGTH, enterKeyHint: 'send' }}
        sx={{
          color: FIELD.text,
          fontSize: '1rem',
          minWidth: 0,
          '& input': { textOverflow: 'ellipsis' },
          '& input::placeholder': { color: FIELD.placeholder, opacity: 1, textOverflow: 'ellipsis' },
        }}
      />
      {remaining <= COUNTER_THRESHOLD && (
        <Box
          component="span"
          aria-live="polite"
          sx={{ fontSize: '0.75rem', color: remaining <= 0 ? FIELD.danger : FIELD.placeholder, whiteSpace: 'nowrap' }}
        >
          {remaining} left
        </Box>
      )}
      <ButtonBase
        data-ask-anchor
        type={busy ? 'button' : 'submit'}
        onClick={busy ? onStop : undefined}
        disabled={!busy && !canAsk}
        sx={{
          height: 44,
          px: 2.5,
          borderRadius: 999,
          fontWeight: 600,
          fontSize: '0.9375rem',
          minWidth: 64,
          bgcolor: FIELD.btnBg,
          color: FIELD.btnFg,
          // Disabled keeps full opacity: a pale-teal fill with muted text stays readable.
          '&.Mui-disabled': { bgcolor: FIELD.btnOffBg, color: FIELD.btnOffFg },
          '&.Mui-focusVisible': { outline: `2px solid ${FIELD.ring}`, outlineOffset: 2 },
        }}
      >
        {busy ? 'Stop' : 'Ask'}
      </ButtonBase>
    </Box>
  );
};

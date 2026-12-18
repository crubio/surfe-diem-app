import { trackInteraction } from 'utils/analytics';
import { AskErrorKind } from './types';

const VARIATION = 'ask';

/** Coarse size of a question; the question text itself is never recorded. */
export type LengthBucket = 'short' | 'medium' | 'long';
export const lengthBucket = (length: number): LengthBucket => (length <= 30 ? 'short' : length <= 100 ? 'medium' : 'long');

/** Takes the length only, so the question text cannot leak into the payload. */
export const trackAskSubmitted = (questionLength: number) =>
  trackInteraction(VARIATION, 'ask_submitted', { length_bucket: lengthBucket(questionLength) });

export const trackAskAnswered = (toolCount: number, truncated: boolean) =>
  trackInteraction(VARIATION, 'ask_answered', { tool_count: toolCount, truncated });

export const trackAskError = (kind: AskErrorKind) => trackInteraction(VARIATION, 'ask_error', { kind });

export type AskSourceKind = 'spot' | 'buoy' | 'cam';
export const trackAskSourceClicked = (kind: AskSourceKind) => trackInteraction(VARIATION, 'ask_source_clicked', { kind });

export const trackAskExampleClicked = (index: number) => trackInteraction(VARIATION, 'ask_example_clicked', { index });

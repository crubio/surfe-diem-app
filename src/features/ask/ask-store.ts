import { create } from 'zustand';

interface AskRequestStore {
  /** A question submitted from outside the hero (header search); id makes repeats distinct, `at` (ms) lets a late reader drop it. */
  request: { id: number; question: string; at: number } | null;
  submit: (question: string) => void;
  clear: () => void;
}

/** Last id handed out; module-level so ids keep rising after clear(). */
let lastId = 0;

/** Hands a question from the header search to the home hero box. */
export const useAskRequestStore = create<AskRequestStore>((set) => ({
  request: null,
  submit: (question) => set({ request: { id: ++lastId, question, at: Date.now() } }),
  clear: () => set({ request: null }),
}));

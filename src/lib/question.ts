import { useState, useEffect } from 'react';
import type { ReadingFocus } from '../engine/interpretation';
import type { TarotSpreadId } from '../engine/tarot-spreads';
export type Handoff = {
  question: string;
  focus: ReadingFocus;
  spread: TarotSpreadId;
  method?: 'tarot' | 'meihua';
};
let pending: { path: string; value: Handoff } | undefined;
export function deliver(path: string, value: Handoff) {
  pending = { path: '#/' + path, value };
  window.location.hash = pending.path;
}
export function clearUnmatchedHandoff() {
  if (pending?.path !== window.location.hash) pending = undefined;
}
export function useQuestion(path: string) {
  const [incoming] = useState(() =>
    pending?.path === '#/' + path && pending.path === window.location.hash ? pending.value : undefined,
  );
  useEffect(() => {
    if (incoming && pending?.value === incoming) pending = undefined;
  }, [incoming]);
  return incoming;
}

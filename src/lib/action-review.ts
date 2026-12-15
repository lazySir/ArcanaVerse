import { readingKeyFor, type ActionData } from './month-review';

export type ActionItem = {
  kind: 'decision' | 'day';
  date: string;
  title: string;
  detail: string;
  done: boolean;
  href: string;
};

/** Calendar dates are already local YYYY-MM-DD strings. Never convert them to device-local instants. */
export function buildActionReview(data: ActionData, today: string, query = '') {
  const groups: Record<'due' | 'upcoming' | 'undated', ActionItem[]> = { due: [], upcoming: [], undated: [] };
  const term = query.trim().toLowerCase();
  function add(item: ActionItem) {
    if (term && ![item.date, item.title, item.detail].some((value) => value.toLowerCase().includes(term)))
      return;
    groups[!item.date ? 'undated' : item.date <= today ? 'due' : 'upcoming'].push(item);
  }
  for (const note of data.decisions) {
    if (note.status === 'reviewed') continue;
    add({
      kind: 'decision',
      date: note.reviewDate,
      title: note.title,
      detail: note.nextAction,
      done: false,
      href: `#/decisions?note=${encodeURIComponent(note.id)}&review=1`,
    });
  }
  const responses = new Map(data.feedback.map((item) => [item.target, item]));
  for (const day of data.days) {
    if (!day.action.trim() || day.reflection.trim()) continue;
    const saved = responses.get(`day:${day.date}`);
    const response = saved && saved.readingKey === readingKeyFor(day) ? saved : undefined;
    if (response?.followUp.trim()) continue;
    add({
      kind: 'day',
      date: day.date,
      title: day.action,
      detail: '',
      done: response?.actionDone ?? false,
      href: `#/today?date=${day.date}&review=1`,
    });
  }
  for (const items of [groups.due, groups.upcoming]) items.sort((a, b) => a.date.localeCompare(b.date));
  return groups;
}

import type { SavedRecord } from './storage';
import { toolDefinitions } from '../data/tools';

export type RecordFilters = {
  query?: string;
  tool?: string;
  fromDate?: string;
  toDate?: string;
  order?: 'newest' | 'oldest';
};

const toolTitles = new Map<string, string>(toolDefinitions.map((tool) => [tool.id, tool.title]));
const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function recordQuestion(record: SavedRecord): string {
  const data = record.data;
  if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.hasOwn(data, 'question')) return '';
  return 'question' in data && typeof data.question === 'string' ? data.question.trim() : '';
}

/** Searches user-facing record fields; saved interpretations and source texts are deliberately excluded. */
export function filterRecords(records: readonly SavedRecord[], filters: RecordFilters = {}): SavedRecord[] {
  const terms = (filters.query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const direction = filters.order === 'oldest' ? 1 : -1;
  return records
    .filter((record) => {
      if (filters.tool && filters.tool !== 'all' && record.tool !== filters.tool) return false;
      if (filters.fromDate || filters.toDate) {
        const date = dateFormat.format(new Date(record.createdAt));
        if (filters.fromDate && date < filters.fromDate) return false;
        if (filters.toDate && date > filters.toDate) return false;
      }
      const searchable = [
        record.title,
        toolTitles.get(record.tool) || '',
        record.tool,
        recordQuestion(record),
      ]
        .join(' ')
        .toLowerCase();
      return terms.every((term) => searchable.includes(term));
    })
    .sort((a, b) => direction * (Date.parse(a.createdAt) - Date.parse(b.createdAt)));
}

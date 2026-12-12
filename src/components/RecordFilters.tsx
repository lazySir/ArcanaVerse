import { useId } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { toolDefinitions } from '../data/tools';
import { filterRecords } from '../lib/record-search';
import type { RecordFilters as RecordFilterValues } from '../lib/record-search';
import type { SavedRecord } from '../lib/storage';
import './records.css';

export default function RecordFilters({
  records,
  filters,
  onChange,
}: {
  records: SavedRecord[];
  filters: RecordFilterValues;
  onChange: (filters: RecordFilterValues) => void;
}) {
  const id = useId();
  const toolIds = [...new Set(records.map((record) => record.tool))];
  if (filters.tool && filters.tool !== 'all' && !toolIds.includes(filters.tool)) {
    toolIds.push(filters.tool);
  }
  const tools = toolIds.map((toolId) => ({
    id: toolId,
    title: toolDefinitions.find((tool) => tool.id === toolId)?.title || toolId,
    empty: !records.some((record) => record.tool === toolId),
  }));
  const count = filterRecords(records, filters).length;
  const reversedDates = Boolean(filters.fromDate && filters.toDate && filters.fromDate > filters.toDate);
  const update = (patch: Partial<RecordFilterValues>) => onChange({ ...filters, ...patch });

  return (
    <section className="record-filters" aria-label="筛选探索记录">
      <div className="record-filter-heading">
        <h2>找回一次探索</h2>
        <button
          type="button"
          className="text-link"
          onClick={() => onChange({ query: '', tool: 'all', fromDate: '', toDate: '', order: 'newest' })}
        >
          <RotateCcw size={14} aria-hidden="true" /> 清除记录筛选
        </button>
      </div>
      <div className="record-filter-grid">
        <label className="record-filter-search">
          <span>搜索探索记录</span>
          <div>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              name="record-search"
              value={filters.query || ''}
              onChange={(event) => update({ query: event.target.value })}
              placeholder="标题、工具名称或当时的问题"
              autoComplete="off"
              maxLength={200}
            />
          </div>
        </label>
        <label className="record-filter-tool">
          <span>记录工具</span>
          <select value={filters.tool || 'all'} onChange={(event) => update({ tool: event.target.value })}>
            <option value="all">全部工具</option>
            {tools.map((tool) => (
              <option key={tool.id} value={tool.id}>
                {tool.title}
                {tool.empty ? '（当前无记录）' : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>保存日期从</span>
          <input
            type="date"
            name="record-from-date"
            value={filters.fromDate || ''}
            onChange={(event) => update({ fromDate: event.target.value })}
            aria-describedby={id + '-date-help'}
            aria-invalid={reversedDates || undefined}
          />
        </label>
        <label>
          <span>保存日期至</span>
          <input
            type="date"
            name="record-to-date"
            value={filters.toDate || ''}
            onChange={(event) => update({ toDate: event.target.value })}
            aria-describedby={id + '-date-help'}
            aria-invalid={reversedDates || undefined}
          />
        </label>
        <label className="record-filter-order">
          <span>记录排序</span>
          <select
            value={filters.order || 'newest'}
            onChange={(event) => update({ order: event.target.value as 'newest' | 'oldest' })}
          >
            <option value="newest">最近保存的在前</option>
            <option value="oldest">最早保存的在前</option>
          </select>
        </label>
      </div>
      {reversedDates && (
        <p className="record-filter-error" role="alert">
          开始日期晚于结束日期，请调整日期范围。
        </p>
      )}
      <div className="record-filter-summary">
        <p role="status" aria-live="polite" aria-atomic="true">
          找到 <strong>{count}</strong> 条 / 共 {records.length} 条探索记录
        </p>
        <p id={id + '-date-help'}>日期按东八区计算，包含起止当天。</p>
      </div>
    </section>
  );
}

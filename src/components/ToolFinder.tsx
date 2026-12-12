import { useEffect, useId, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Search, X } from 'lucide-react';
import {
  filterTools,
  modeLabels,
  parseToolFilters,
  purposeOptions,
  serializeToolFilters,
  toolGuidance,
} from '../data/tool-guidance';
import { Symbol } from './Symbol';
import './tool-guide.css';

export default function ToolFinder({ compact = false }: { compact?: boolean }) {
  const [filters, setFilters] = useState(() => parseToolFilters(window.location.hash.split('?')[1] ?? ''));
  const { purpose, withoutBirthData, query } = filters;
  const searchId = useId();
  useEffect(() => {
    if (compact) return;
    const sync = () => {
      if (window.location.hash.split('?')[0] === '#/workshop')
        setFilters(parseToolFilters(window.location.hash.split('?')[1] ?? ''));
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [compact]);
  useEffect(() => {
    if (compact) return;
    const params = serializeToolFilters(filters);
    const target = '#/workshop' + (params ? '?' + params : '');
    if (window.location.hash !== target) window.history.replaceState(null, '', target);
  }, [compact, filters]);
  if (compact)
    return (
      <section className="finder-start" aria-labelledby={searchId + '-heading'}>
        <div className="section-heading">
          <div>
            <span className="eyebrow">START WITH YOUR PURPOSE</span>
            <h2 id={searchId + '-heading'}>你想先做什么？</h2>
          </div>
          <a href="#/workshop" className="text-link small">
            比较全部工具 <ArrowUpRight aria-hidden="true" size={14} />
          </a>
        </div>
        <div className="finder-purpose-grid">
          {purposeOptions.slice(0, 3).map((item) => (
            <a href={'#/workshop?purpose=' + item.id} className="finder-purpose" key={item.id}>
              <span className="finder-purpose-icon">
                <Symbol name={item.icon} />
              </span>
              <span>
                <strong>{item.label}</strong>
                <small>{item.description}</small>
              </span>
              <ArrowRight aria-hidden="true" size={17} />
            </a>
          ))}
        </div>
      </section>
    );
  const tools = filterTools({ purpose, withoutBirthData, query });
  const reset = () => {
    setFilters({ purpose: 'all', withoutBirthData: false, query: '' });
  };
  return (
    <div className="tool-finder-page page-in">
      <div className="page-heading">
        <div>
          <span className="eyebrow">FIND A TOOL THAT FITS</span>
          <h1>先选目的，再选工具</h1>
          <p>看看需要哪些资料、会得到什么，再决定从哪里开始。筛选只按工具功能匹配。</p>
        </div>
      </div>
      <section className="finder-controls" aria-label="选择工具的条件">
        <fieldset className="finder-purpose-field">
          <legend>这次想做什么</legend>
          <div className="finder-filters">
            <button
              type="button"
              aria-pressed={purpose === 'all'}
              onClick={() => setFilters({ ...filters, purpose: 'all' })}
            >
              全部目的
            </button>
            {purposeOptions.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={purpose === item.id}
                onClick={() => setFilters({ ...filters, purpose: item.id })}
              >
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="finder-control-row">
          <label className="finder-birth-filter">
            <input
              type="checkbox"
              checked={withoutBirthData}
              name="without-birth-data"
              onChange={(event) => setFilters({ ...filters, withoutBirthData: event.target.checked })}
            />
            只看不需要出生资料的工具
          </label>
          <div className="finder-search">
            <label className="finder-search-label" htmlFor={searchId}>
              搜索工具或结果
            </label>
            <div>
              <Search size={17} aria-hidden="true" />
              <input
                id={searchId}
                type="search"
                name="tool-search"
                autoComplete="off"
                maxLength={200}
                value={query}
                onChange={(event) => setFilters({ ...filters, query: event.target.value })}
                placeholder="例如：节气、三牌、相位"
              />
              {query && (
                <button
                  type="button"
                  aria-label="清空工具搜索"
                  onClick={() => setFilters({ ...filters, query: '' })}
                >
                  <X aria-hidden="true" size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
      <div className="finder-result-meta">
        <p role="status">
          符合条件的工具 <strong>{tools.length}</strong> 个
        </p>
        {(purpose !== 'all' || withoutBirthData || query) && (
          <button type="button" className="text-link small" onClick={reset}>
            重置筛选
          </button>
        )}
      </div>
      {tools.length ? (
        <div className="finder-results">
          {tools.map((tool) => {
            const guide = toolGuidance[tool.id];
            return (
              <article className="finder-tool-card" key={tool.id}>
                <div className="finder-card-title">
                  <Symbol name={tool.symbol} />
                  <h2>
                    <a href={'#/workshop/' + tool.id}>{tool.title}</a>
                  </h2>
                  <span className={'tool-mode mode-' + guide.mode}>{modeLabels[guide.mode]}</span>
                </div>
                <dl>
                  <div>
                    <dt>需要准备</dt>
                    <dd>{guide.inputs}</dd>
                  </div>
                  <div>
                    <dt>可以得到</dt>
                    <dd>{guide.outcome}</dd>
                  </div>
                </dl>
                <div className="finder-card-actions">
                  <a className="button secondary compact" href={'#/workshop/' + tool.id}>
                    打开工具 <ArrowRight aria-hidden="true" size={14} />
                  </a>
                  <a className="text-link small" href={'#/library/' + tool.entry}>
                    <BookOpen aria-hidden="true" size={14} />
                    阅读依据
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <Search aria-hidden="true" />
          <h2>当前条件下没有匹配的工具</h2>
          <p>可以缩短关键词、换一个目的，或清除条件查看全部工具。</p>
          <button type="button" className="button secondary" onClick={reset}>
            重置筛选
          </button>
        </div>
      )}
      <div className="finder-decision-link">
        <div>
          <h2>已经有一个现实选择要做？</h2>
          <p>写下事实、备选方案和下一步行动，之后回来复盘。</p>
        </div>
        <a href="#/decisions" className="button secondary">
          打开决策手记 <ArrowRight aria-hidden="true" size={15} />
        </a>
      </div>
    </div>
  );
}

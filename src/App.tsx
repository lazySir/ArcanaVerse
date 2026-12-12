import { Suspense, lazy, useEffect, useState, useRef, Component } from 'react';
import type { ReactNode, FormEvent, ErrorInfo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronRight,
  Compass,
  Download,
  ExternalLink,
  Flower2,
  Globe2,
  History,
  Layers3,
  Library,
  Menu,
  NotebookPen,
  Search,
  Settings2,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { knowledgeEntries, sources } from './data/knowledge';
import type { KnowledgeEntry } from './data/knowledge';
import { toolDefinitions } from './data/tools';
import type { ToolDefinition } from './data/tools';
import { Astrolabe, Symbol } from './components/Symbol';
import { SnapshotView } from './components/SnapshotView';
import ToolFinder from './components/ToolFinder';
import { ToolGuide } from './components/ToolGuide';
import RecordImport from './components/RecordImport';
import RecordFilters from './components/RecordFilters';
import './components/today.css';
import './components/records.css';
import { filterRecords, recordQuestion } from './lib/record-search';
import type { RecordFilters as RecordFilterValues } from './lib/record-search';
import {
  BOOKMARK_KEY,
  STORAGE_KEY,
  createRecord,
  downloadJson,
  readBookmarks,
  readRecords,
  writeRecords,
} from './lib/storage';
import type { RecordsReadResult, SavedRecord } from './lib/storage';
const ChineseTools = lazy(() => import('./components/ChineseTools'));
const DivinationTools = lazy(() => import('./components/DivinationTools'));
const WesternTools = lazy(() => import('./components/WesternTools'));
const TimeTools = lazy(() => import('./components/TimeTools'));
const QimenTools = lazy(() => import('./components/QimenTools'));
const FoundationsTools = lazy(() => import('./components/FoundationsTools'));
const DecisionNotebook = lazy(() => import('./components/DecisionNotebook'));
const TodayPage = lazy(() => import('./components/TodayPage'));
const ResultReading = lazy(() => import('./components/ResultReading'));

type Page = 'today' | 'explore' | 'workshop' | 'decisions' | 'library' | 'records' | 'sources';
const navItems = [
  { id: 'today', label: '今日解读', sub: 'Today', icon: Sun },
  { id: 'explore', label: '探索万象', sub: 'Explore', icon: Compass },
  { id: 'workshop', label: '工具工坊', sub: 'Workspace', icon: Layers3 },
  { id: 'decisions', label: '决策手记', sub: 'Decisions', icon: NotebookPen },
  { id: 'library', label: '知识典藏', sub: 'Library', icon: BookOpen },
  { id: 'records', label: '我的记录', sub: 'My collection', icon: Bookmark },
  { id: 'sources', label: '规则与来源', sub: 'Method & sources', icon: ShieldCheck },
] as const;
const categoryNames = {
  all: '全部体系',
  chinese: '东方命理',
  western: '西方探索',
  foundations: '哲学与历法',
};
const kindNames = {
  classical: '经典原文',
  institution: '机构资料',
  technical: '算法文档',
  museum: '馆藏与研究',
};
function currentRoute() {
  const [path, query] = window.location.hash.replace(/^#\/?/, '').split('?');
  const parts = (path || 'explore').split('/');
  const params = new URLSearchParams(query);
  return {
    page: parts[0] as Page,
    id: parts[1] || '',
    query: params.get('q') || '',
    tool: params.get('tool') || '',
    record: params.get('record') || '',
  };
}
function go(path: string) {
  window.location.hash = `/${path}`;
}
function shortDate(value: string) {
  return new Date(value).toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

class ToolBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ArcanaVerse tool failed', error, info.componentStack);
  }
  render() {
    return this.state.error ? (
      <div className="empty-state">
        <Flower2 />
        <h2>这个工具暂时未能载入</h2>
        <p>请重新打开此工具。你的已保存记录仍在本机。</p>
        <button className="button primary" onClick={() => window.location.reload()}>
          重新载入
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 760px)').matches);
  const sidebarRef = useRef<HTMLElement>(null);
  const [recordStore, setRecordStore] = useState(readRecords);
  const records = recordStore.status === 'ok' ? recordStore.records : [];
  const [bookmarks, setBookmarks] = useState(readBookmarks);
  const [toast, setToast] = useState('');
  const [globalQuery, setGlobalQuery] = useState('');
  const [latestSaved, setLatestSaved] = useState<SavedRecord | null>(null);
  useEffect(() => {
    const change = () => {
      setRoute(currentRoute());
      setMenu(false);
      setLatestSaved(null);
      window.scrollTo({ top: 0, behavior: 'instant' });
      requestAnimationFrame(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)');
    const change = () => {
      setMobile(media.matches);
      if (!media.matches) setMenu(false);
    };
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const close = () => setMenu(false);
    window.addEventListener('arcanaverse:request-navigation-confirm', close);
    return () => window.removeEventListener('arcanaverse:request-navigation-confirm', close);
  }, []);
  useEffect(() => {
    if (!menu || !mobile) return;
    const drawer = sidebarRef.current;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const focusable = () =>
      Array.from(drawer?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') || []).filter(
        (element) => element.getClientRects().length > 0,
      );
    document.body.style.overflow = 'hidden';
    focusable()[0]?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenu(false);
      } else if (event.key === 'Tab') {
        const elements = focusable();
        const first = elements[0],
          last = elements.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', keyboard);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', keyboard);
      previous?.focus({ preventScroll: true });
    };
  }, [menu, mobile]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const tool = toolDefinitions.find((t) => t.id === route.id);
    document.title = `${route.page === 'workshop' && tool ? tool.title : navItems.find((n) => n.id === route.page)?.label || '探索万象'} · ArcanaVerse`;
  }, [route]);
  useEffect(() => {
    const storage = () => {
      setRecordStore(readRecords());
      setBookmarks(readBookmarks());
    };
    window.addEventListener('storage', storage);
    return () => window.removeEventListener('storage', storage);
  }, []);
  const save = (title: string, data: unknown) => {
    const exportResult = () => {
      try {
        downloadJson('ArcanaVerse-result.json', { title, data });
        return true;
      } catch {
        return false;
      }
    };
    const local = readRecords();
    if (local.status !== 'ok') {
      setRecordStore(local);
      const exported = exportResult();
      setToast(
        exported
          ? '探索记录无法读取，已暂停写入；当前测算已导出。请到「我的记录」另行备份原始数据。'
          : '探索记录无法读取，写入已暂停；当前测算也无法导出，请稍后重试并保存原始数据。',
      );
      return false;
    }
    try {
      const record = createRecord(title, route.id || 'bazi', data);
      const next = [record, ...local.records.filter((item) => item.id !== record.id)].slice(0, 200);
      writeRecords(next);
      setRecordStore({ status: 'ok', records: next, raw: JSON.stringify(next) });
      setLatestSaved(record);
      setToast('已保存到「我的记录」，仅留在此浏览器。');
      return true;
    } catch {
      setRecordStore(readRecords());
      const exported = exportResult();
      setToast(
        exported
          ? '保存未成功：浏览器存储可能已满或被禁用。当前测算已导出。'
          : '保存与导出均未成功：请检查浏览器下载和存储权限后重试。',
      );
      return false;
    }
  };
  const toggleBookmark = (id: string) => {
    const next = bookmarks.includes(id) ? bookmarks.filter((x) => x !== id) : [...bookmarks, id];
    try {
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      setBookmarks(next);
      setToast(next.includes(id) ? '已收藏这篇知识。' : '已取消收藏。');
    } catch {
      setToast('当前浏览器无法保存收藏。');
    }
  };
  const removeRecord = (id: string) => {
    const local = readRecords();
    if (local.status !== 'ok') {
      setRecordStore(local);
      setToast('删除已停止：现有记录无法完整读取。请先检查并备份原始数据。');
      return;
    }
    try {
      const next = local.records.filter((r) => r.id !== id);
      writeRecords(next);
      setRecordStore({ status: 'ok', records: next, raw: JSON.stringify(next) });
      setToast('这条记录已从本机删除。');
    } catch {
      setRecordStore(readRecords());
      setToast('删除失败，请检查浏览器存储权限。');
    }
  };
  const search = (e: FormEvent) => {
    e.preventDefault();
    go(`library?q=${encodeURIComponent(globalQuery.trim())}`);
    setGlobalQuery('');
  };
  const activePage = navItems.some((n) => n.id === route.page) ? route.page : 'explore';
  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        跳至主要内容
      </a>
      {menu && (
        <button
          className="sidebar-scrim"
          aria-label="关闭导航遮罩"
          tabIndex={-1}
          onClick={() => setMenu(false)}
        />
      )}
      <aside
        id="navigation-drawer"
        ref={sidebarRef}
        className={`sidebar ${menu ? 'is-open' : ''}`}
        inert={mobile && !menu}
        aria-hidden={mobile && !menu ? true : undefined}
        role={mobile && menu ? 'dialog' : undefined}
        aria-modal={mobile && menu ? true : undefined}
        aria-label="网站导航"
      >
        <button className="icon-button drawer-close" aria-label="关闭导航" onClick={() => setMenu(false)}>
          <X size={20} aria-hidden="true" />
        </button>
        <a href="#/explore" className="brand">
          <span className="brand-mark">
            <Flower2 size={28} strokeWidth={1} />
          </span>
          <span>
            Arcana<span className="brand-light">Verse</span>
            <small>万 象 之 间</small>
          </span>
        </a>
        <div className="nav-label">YOUR EXPLORATION</div>
        <nav aria-label="主导航">
          {navItems.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#/${id}`}
              className={`nav-item ${activePage === id ? 'active' : ''}`}
              aria-current={activePage === id ? 'page' : undefined}
            >
              <Icon size={19} strokeWidth={1.5} />
              <span>{label}</span>
              {id === 'records' && records.length > 0 ? (
                <span className="nav-count">{records.length}</span>
              ) : id === 'explore' ? (
                <span className="active-dot" />
              ) : null}
            </a>
          ))}
        </nav>
        <div className="sidebar-divider" />
        <div className="nav-label">QUICK ACCESS</div>
        <nav aria-label="快捷工具" className="quick-nav">
          {toolDefinitions.slice(0, 5).map((tool) => (
            <a key={tool.id} href={`#/workshop/${tool.id}`}>
              <span className={`tiny-dot dot-${tool.category}`} />
              {tool.title}
              <ChevronRight size={13} />
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-card">
            <ShieldCheck size={19} />
            <span>
              属于你的探索空间<small>无需登录 · 数据保存在本机</small>
            </span>
          </div>
          <a href="#/sources" className="sidebar-foot">
            <span>ARCANAVERSE</span>
            <span>
              v1.7 <ArrowUpRight size={11} />
            </span>
          </a>
        </div>
      </aside>
      <div className="app-body" inert={mobile && menu}>
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              aria-label="打开导航"
              aria-expanded={menu}
              aria-controls="navigation-drawer"
              onClick={() => setMenu(true)}
            >
              <Menu size={20} />
            </button>
            <span className="topbar-title">{navItems.find((n) => n.id === activePage)?.label}</span>
            <span className="breadcrumb-slash">/</span>
            <span className="topbar-sub">{navItems.find((n) => n.id === activePage)?.sub}</span>
          </div>
          <div className="topbar-actions">
            <form onSubmit={search} className="global-search">
              <Search size={15} />
              <input
                aria-label="搜索知识与体系"
                name="knowledge-search"
                autoComplete="off"
                placeholder="搜索知识、体系、关键词…"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
              />
              <span>↵</span>
            </form>
            <a href="#/sources" className="header-source" aria-label="查看规则与来源">
              <Globe2 size={18} />
            </a>
            <span className="avatar" title="本地探索者">
              观
            </span>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          {activePage === 'explore' ? (
            <Explore />
          ) : activePage === 'today' ? (
            <ToolBoundary>
              <Suspense
                fallback={
                  <p className="loading-state" role="status">
                    正在准备今日解读…
                  </p>
                }
              >
                <TodayPage />
              </Suspense>
            </ToolBoundary>
          ) : activePage === 'decisions' ? (
            <ToolBoundary>
              <Suspense
                fallback={
                  <p className="loading-state" role="status">
                    正在载入决策手记…
                  </p>
                }
              >
                <DecisionNotebook
                  key={`${route.tool}-${route.record}`}
                  toolId={route.tool}
                  recordId={route.record}
                  records={records}
                />
              </Suspense>
            </ToolBoundary>
          ) : activePage === 'library' ? (
            <KnowledgePage
              key={`${route.id}-${route.query}`}
              id={route.id}
              query={route.query}
              bookmarks={bookmarks}
              toggleBookmark={toggleBookmark}
            />
          ) : activePage === 'records' ? (
            <RecordsPage
              records={records}
              storageState={recordStore}
              retryStorage={() => setRecordStore(readRecords())}
              updateRecords={(next) =>
                setRecordStore({ status: 'ok', records: next, raw: JSON.stringify(next) })
              }
              bookmarks={bookmarks}
              remove={removeRecord}
              toggleBookmark={toggleBookmark}
            />
          ) : activePage === 'sources' ? (
            <SourcesPage />
          ) : (
            <Workshop key={route.id} id={route.id} onSave={save} savedRecord={latestSaved} />
          )}
        </main>
        <footer className="app-footer">
          <span>
            <Flower2 size={13} />
            传统有源，探索有界。
          </span>
          <a href="#/sources">
            知识依据与计算规则 <ArrowUpRight size={12} />
          </a>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="手机导航" inert={mobile && menu}>
        {navItems
          .filter((item) => ['today', 'workshop', 'decisions', 'library', 'records'].includes(item.id))
          .map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#/${id}`}
              className={activePage === id ? 'active' : ''}
              aria-current={activePage === id ? 'page' : undefined}
            >
              <Icon size={21} strokeWidth={1.5} />
              <span>{label}</span>
            </a>
          ))}
      </nav>
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button aria-label="关闭提示" onClick={() => setToast('')}>
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function Explore() {
  const [category, setCategory] = useState<keyof typeof categoryNames>('all');
  const [showAll, setShowAll] = useState(false);
  const filtered = toolDefinitions.filter((t) => category === 'all' || t.category === category);
  const visible = showAll ? filtered : filtered.slice(0, 6);
  const now = new Date();
  const date = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(now);
  const lunar = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
    timeZone: 'Asia/Shanghai',
    month: 'long',
    day: 'numeric',
  }).format(now);
  return (
    <div className="explore-page page-in">
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-eyebrow">
            <span /> AN ATLAS OF ANCIENT WISDOM
          </div>
          <h1>
            万象有序，
            <br />
            探索<span>有据。</span>
          </h1>
          <p>
            以古老智慧为起点，让每一次探索有迹可循。
            <br className="desktop-break" />
            在东方命理与西方象征之间，认识时间、自然与自己。
          </p>
          <div className="hero-actions">
            <a className="button primary" href="#/today">
              看看最近的运势 <ArrowRight size={17} />
            </a>
            <a className="text-link" href="#/decisions">
              整理一个现实决策 <ArrowUpRight size={15} />
            </a>
          </div>
          <div className="hero-trust">
            <span>
              <ShieldCheck size={13} /> 有据可循
            </span>
            <i />
            <span>
              <Settings2 size={13} /> 流派可选
            </span>
            <i />
            <span>
              <span className="tiny-dot" /> 本地计算
            </span>
          </div>
        </div>
        <div className="hero-art">
          <Astrolabe />
          <span className="orbit-label label-one">天 人 · 时 序</span>
          <span className="orbit-label label-two">知 其 所 以 然</span>
        </div>
      </section>
      <section className="home-today-entry" aria-label="每日使用入口">
        <div>
          <span className="eyebrow">YOUR DAY, IN PERSPECTIVE</span>
          <h2>最近宜什么、忌什么，给你说几句。</h2>
          <p>选一种测算方式，填入出生资料或当下的问题，再看看这次测算给你的今日判断与宜忌。</p>
        </div>
        <a className="button" href="#/today">
          打开今日解读 <Sun size={16} />
        </a>
      </section>
      <ToolFinder compact />
      <section className="explore-section" aria-labelledby="systems-heading">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FIND YOUR PATH</span>
            <h2 id="systems-heading">
              选择一个探索的入口<span> / </span>
            </h2>
          </div>
          <a href="#/library" className="text-link small">
            {knowledgeEntries.length} 个知识领域 <ArrowUpRight size={14} />
          </a>
        </div>
        <div className="filter-bar" aria-label="筛选体系">
          {Object.entries(categoryNames).map(([id, label]) => (
            <button
              key={id}
              className={category === id ? 'selected' : ''}
              onClick={() => {
                setCategory(id as typeof category);
                setShowAll(false);
              }}
              aria-pressed={category === id}
            >
              {id === 'all' && <Layers3 size={14} />} {label}
            </button>
          ))}
          <span className="filter-note">从一个问题，开始一场探索</span>
        </div>
        <div className="tool-grid">
          {visible.map((tool, i) => (
            <ToolCard key={tool.id} tool={tool} index={i} />
          ))}
        </div>
        {filtered.length > 6 && (
          <button className="show-more" onClick={() => setShowAll(!showAll)}>
            {showAll ? '收起更多工具' : `展开全部 ${filtered.length} 个探索工具`}
            <ChevronRight size={14} className={showAll ? 'rotate-up' : ''} />
          </button>
        )}
      </section>
      <div className="home-bottom">
        <section className="daily-card">
          <div className="daily-calendar">
            <span>{now.toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai', month: 'long' })}</span>
            <strong>
              {now
                .toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai', day: 'numeric' })
                .replace('日', '')}
            </strong>
          </div>
          <div>
            <span className="eyebrow">TODAY'S RHYTHM</span>
            <h3>今日时序</h3>
            <p>
              {date} · 农历{lunar}
            </p>
            <a className="text-link small" href="#/workshop/calendar">
              查看历法与节气 <ArrowRight size={13} />
            </a>
          </div>
          <span className="daily-watermark">时</span>
        </section>
        <section className="source-promise">
          <div className="promise-icon">
            <Library size={24} strokeWidth={1} />
          </div>
          <div>
            <span className="eyebrow">KNOW THE SOURCE</span>
            <h3>每一份知识，都有来处。</h3>
            <p>从经典原文到天文历法，保留依据，也保留不同观点。</p>
            <a href="#/sources" className="text-link small">
              阅读 {sources.length} 项核心来源 <ArrowUpRight size={13} />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

function ToolCard({ tool, index }: { tool: ToolDefinition; index: number }) {
  return (
    <a
      className={`tool-card card-${tool.category}`}
      href={`#/workshop/${tool.id}`}
      style={{ animationDelay: `${index * 35}ms` }}
    >
      <div className="tool-card-top">
        <Symbol name={tool.symbol} />
        <span className="card-arrow">
          <ArrowUpRight size={18} />
        </span>
      </div>
      <span className="tool-english">{tool.english}</span>
      <h3>{tool.title}</h3>
      <p>{tool.description}</p>
      <div className="tool-card-bottom">
        {tool.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
        <span className="live-dot" title="可交互工具" />
      </div>
    </a>
  );
}

function Workshop({
  id,
  onSave,
  savedRecord,
}: {
  id: string;
  onSave: (title: string, data: unknown) => boolean;
  savedRecord: SavedRecord | null;
}) {
  if (!id) return <ToolFinder />;
  const tool = toolDefinitions.find((t) => t.id === id);
  if (!tool)
    return (
      <div className="empty-state">
        <Compass />
        <h1>未找到这个工具</h1>
        <a href="#/explore" className="button primary">
          返回探索万象
        </a>
      </div>
    );
  const entry =
    knowledgeEntries.find((e) => e.id === tool.entry) || knowledgeEntries.find((e) => e.tool === tool.id);
  return (
    <div className="workshop-page page-in">
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR PERSONAL WORKSPACE</span>
          <h1>
            {tool.title}
            <span className="heading-en">{tool.english}</span>
          </h1>
          <p>{tool.description}</p>
        </div>
        {entry && (
          <a className="button secondary compact" href={`#/library/${entry.id}`}>
            <BookOpen size={15} />
            阅读核心依据
          </a>
        )}
      </div>
      <a className="text-link small workshop-back" href="#/workshop">
        ← 按目的重新选工具
      </a>
      <div className="workshop-switch">
        <label htmlFor="tool-select">切换工具</label>
        <select id="tool-select" value={tool.id} onChange={(e) => go(`workshop/${e.target.value}`)}>
          {Object.entries(categoryNames)
            .filter(([k]) => k !== 'all')
            .map(([category, label]) => (
              <optgroup key={category} label={label}>
                {toolDefinitions
                  .filter((t) => t.category === category)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
              </optgroup>
            ))}
        </select>
        <span>
          <span className="tiny-dot" /> 在你的设备上计算
        </span>
      </div>
      <ToolGuide toolId={tool.id} />
      <ToolBoundary key={tool.id}>
        <Suspense
          fallback={
            <div className="loading-state">
              <Flower2 className="loading-flower" />
              <p>正在载入{tool.title}…</p>
            </div>
          }
        >
          {tool.id === 'qimen' ? (
            <QimenTools onSave={onSave} />
          ) : tool.id === 'time' ? (
            <TimeTools tool={tool.id} onSave={onSave} />
          ) : tool.family === 'foundations' ? (
            <FoundationsTools tool={tool.id} onSave={onSave} />
          ) : tool.family === 'chinese' ? (
            <ChineseTools tool={tool.id} onSave={onSave} />
          ) : tool.family === 'divination' ? (
            <DivinationTools tool={tool.id} onSave={onSave} />
          ) : (
            <WesternTools tool={tool.id} onSave={onSave} />
          )}
        </Suspense>
      </ToolBoundary>
      {savedRecord?.tool === tool.id && (
        <section className="saved-next-step" aria-label="保存后的下一步">
          <div>
            <span className="eyebrow">FROM EXPLORATION TO ACTION</span>
            <h2>已保存这次探索，接下来想做什么？</h2>
            <p>可以回看依据，或把自己的想法写成方案与下一步行动。</p>
          </div>
          <a
            className="button primary"
            href={`#/decisions?tool=${tool.id}&record=${encodeURIComponent(savedRecord.id)}`}
          >
            用这条记录整理决策 <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a className="text-link" href="#/records">
            回看已保存记录
          </a>
        </section>
      )}
      <div className="workspace-foot">
        <ShieldCheck size={16} />
        <p>计算展示的是已声明规则下的结构。传统象征与文献记录，不等于经过科学验证的个人预测。</p>
        <a href="#/sources">
          规则说明
          <ArrowUpRight size={13} />
        </a>
      </div>
    </div>
  );
}

function KnowledgePage({
  id,
  query,
  bookmarks,
  toggleBookmark,
}: {
  id: string;
  query: string;
  bookmarks: string[];
  toggleBookmark: (id: string) => void;
}) {
  const [search, setSearch] = useState(query),
    [category, setCategory] = useState<keyof typeof categoryNames>('all');
  if (id) {
    const entry = knowledgeEntries.find((e) => e.id === id);
    return entry ? (
      <Article entry={entry} saved={bookmarks.includes(id)} toggle={() => toggleBookmark(id)} />
    ) : (
      <div className="empty-state">
        <h1>未找到这篇知识</h1>
        <a href="#/library">返回知识典藏</a>
      </div>
    );
  }
  const list = knowledgeEntries.filter(
    (e) =>
      (category === 'all' || e.category === category) &&
      `${e.title} ${e.english} ${e.summary} ${e.concepts.join(' ')} ${e.body.join(' ')}`
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  return (
    <div className="library-page page-in">
      <div className="page-heading">
        <div>
          <span className="eyebrow">THE KNOWLEDGE ATLAS</span>
          <h1>
            知识典藏<span className="heading-en">Library</span>
          </h1>
          <p>先知其源，再读其意。在 {knowledgeEntries.length} 个领域之间建立自己的知识地图。</p>
        </div>
        <span className="round-icon">
          <BookOpen size={29} strokeWidth={1} />
        </span>
      </div>
      <div className="library-toolbar">
        <div className="library-search">
          <Search size={18} />
          <input
            aria-label="检索知识库"
            placeholder="搜索名称、概念或关键词，例如：四化、黄经…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')} aria-label="清空搜索">
              <X size={16} />
            </button>
          )}
        </div>
        <span>{list.length} 篇知识</span>
      </div>
      <div className="filter-bar">
        {Object.entries(categoryNames).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setCategory(key as typeof category)}
            aria-pressed={category === key}
            className={category === key ? 'selected' : ''}
          >
            {label}
            <span className="filter-number">
              {key === 'all'
                ? knowledgeEntries.length
                : knowledgeEntries.filter((e) => e.category === key).length}
            </span>
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="knowledge-grid">
          {list.map((entry, i) => (
            <KnowledgeCard
              key={entry.id}
              entry={entry}
              index={i}
              saved={bookmarks.includes(entry.id)}
              toggle={() => toggleBookmark(entry.id)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search />
          <h2>暂未找到相关知识</h2>
          <p>可以尝试更短的关键词，或切换到全部体系。</p>
          <button
            className="button secondary"
            onClick={() => {
              setSearch('');
              setCategory('all');
            }}
          >
            重置筛选
          </button>
        </div>
      )}
    </div>
  );
}
function KnowledgeCard({
  entry,
  index,
  saved,
  toggle,
}: {
  entry: KnowledgeEntry;
  index: number;
  saved: boolean;
  toggle: () => void;
}) {
  return (
    <article className="knowledge-card">
      <div className="knowledge-card-top">
        <span className="entry-number">{String(index + 1).padStart(2, '0')}</span>
        <span className="category-label">{categoryNames[entry.category]}</span>
        <button
          className={`icon-button bookmark-button ${saved ? 'saved' : ''}`}
          aria-label={`${saved ? '取消收藏' : '收藏'}${entry.title}`}
          aria-pressed={saved}
          onClick={toggle}
        >
          <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <a href={`#/library/${entry.id}`} className="knowledge-card-link">
        <h3>
          {entry.title}
          <ArrowUpRight size={17} />
        </h3>
        <span className="knowledge-english">{entry.english}</span>
        <p>{entry.summary}</p>
        <div className="concept-tags">
          {entry.concepts.slice(0, 4).map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
      </a>
      <div className="knowledge-meta">
        <span>
          <BookOpen size={12} />
          {entry.sourceIds.length} 项依据
        </span>
        <span>{entry.status === 'calculator' ? '含交互工具' : '文献与概念'}</span>
      </div>
    </article>
  );
}
function Article({ entry, saved, toggle }: { entry: KnowledgeEntry; saved: boolean; toggle: () => void }) {
  const linked =
    toolDefinitions.find((t) => t.id === entry.tool) ||
    toolDefinitions.find((t) => t.entry === entry.id) ||
    (entry.category === 'foundations' || entry.id === 'zodiac'
      ? toolDefinitions.find((t) => t.id === 'foundations')
      : undefined);
  return (
    <article className="article-page page-in">
      <a className="text-link small back-link" href="#/library">
        ← 返回知识典藏
      </a>
      <div className="article-heading">
        <span className="eyebrow">{categoryNames[entry.category]} · KNOWLEDGE NOTES</span>
        <h1>{entry.title}</h1>
        <p className="article-english">{entry.english}</p>
        <p className="article-lede">{entry.summary}</p>
        <div className="article-actions">
          <button className={`button secondary compact ${saved ? 'is-saved' : ''}`} onClick={toggle}>
            <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
            {saved ? '已收藏' : '收藏知识'}
          </button>
          {linked && (
            <a className="button primary compact" href={`#/workshop/${linked.id}`}>
              打开{linked.title}工具
              <ArrowRight size={14} />
            </a>
          )}
        </div>
      </div>
      <div className="article-layout">
        <div className="article-main">
          <div className="article-concepts">
            {entry.concepts.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <h2>认识这个体系</h2>
          {entry.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {entry.caution && (
            <div className="article-note">
              <ShieldCheck size={19} />
              <p>{entry.caution}</p>
            </div>
          )}
          <h2>如何阅读这些依据</h2>
          <p>
            下列经典与机构资料说明概念的出处、历史背景或计算方法。文献对一种传统的记载，与该传统预测能力的实证，是两件需要分别核对的事。
          </p>
          <div className="article-sources">
            {entry.sourceIds.map((id) => {
              const s = sources.find((s) => s.id === id);
              return (
                s && (
                  <a key={id} href={s.url} target="_blank" rel="noreferrer" className="article-source">
                    <span className="source-type">{kindNames[s.kind]}</span>
                    <h3>
                      {s.title}
                      <ExternalLink size={14} />
                    </h3>
                    <p>{s.author}</p>
                    <small>{s.note}</small>
                  </a>
                )
              );
            })}
          </div>
        </div>
        <aside className="article-aside">
          <span className="eyebrow">A LITTLE FURTHER</span>
          <h3>继续阅读</h3>
          {knowledgeEntries
            .filter((e) => e.category === entry.category && e.id !== entry.id)
            .slice(0, 5)
            .map((e) => (
              <a key={e.id} href={`#/library/${e.id}`}>
                {e.title}
                <ArrowUpRight size={14} />
              </a>
            ))}
          <div className="aside-note">
            <Flower2 size={27} strokeWidth={1} />
            <p>
              留下疑问，
              <br />
              也是探索的一部分。
            </p>
          </div>
        </aside>
      </div>
    </article>
  );
}

function RecordsPage({
  records,
  storageState,
  retryStorage,
  updateRecords,
  bookmarks,
  remove,
  toggleBookmark,
}: {
  records: SavedRecord[];
  storageState: RecordsReadResult;
  retryStorage: () => void;
  updateRecords: (records: SavedRecord[]) => void;
  bookmarks: string[];
  remove: (id: string) => void;
  toggleBookmark: (id: string) => void;
}) {
  const [tab, setTab] = useState('records'),
    [expanded, setExpanded] = useState(''),
    [pending, setPending] = useState('');
  const [filters, setFilters] = useState<RecordFilterValues>({});
  const visibleRecords = filterRecords(records, filters);
  const savedEntries = knowledgeEntries.filter((e) => bookmarks.includes(e.id));
  return (
    <div className="records-page page-in">
      <div className="page-heading">
        <div>
          <span className="eyebrow">TRACES OF YOUR EXPLORATION</span>
          <h1>
            我的记录<span className="heading-en">Collection</span>
          </h1>
          <p>把一次探索留下来。记录与收藏仅保存在当前浏览器中。</p>
        </div>
        {records.length > 0 && (
          <button
            className="button secondary compact"
            onClick={() =>
              downloadJson(`ArcanaVerse-records-${new Date().toISOString().slice(0, 10)}.json`, {
                version: 1,
                exportedAt: new Date().toISOString(),
                records,
              })
            }
          >
            <Download size={15} />
            导出全部记录
          </button>
        )}
      </div>
      <div className="filter-bar">
        <button
          className={tab === 'records' ? 'selected' : ''}
          aria-pressed={tab === 'records'}
          onClick={() => setTab('records')}
        >
          <History size={15} />
          探索记录 <span className="filter-number">{records.length}</span>
        </button>
        <button
          className={tab === 'knowledge' ? 'selected' : ''}
          aria-pressed={tab === 'knowledge'}
          onClick={() => setTab('knowledge')}
        >
          <BookOpen size={15} />
          知识收藏 <span className="filter-number">{savedEntries.length}</span>
        </button>
      </div>
      {tab === 'records' && (
        <>
          {storageState.status !== 'ok' && (
            <section className="record-transfer" aria-label="探索记录读取异常">
              <h2>探索记录暂时无法读取</h2>
              <div className="record-transfer-error" role="alert">
                <p>
                  {storageState.status === 'invalid'
                    ? '现有记录无法完整读取，已暂停保存和删除，原始数据保持原样。请先导出本机原始数据留存，排查或修复后重新读取。'
                    : '浏览器暂时不允许读取记录，已暂停保存和删除。请检查存储权限后重新读取。'}
                </p>
              </div>
              <div className="record-import-actions">
                {storageState.status === 'invalid' && (
                  <button
                    className="button secondary compact"
                    onClick={() =>
                      downloadJson('ArcanaVerse-records-raw.json', {
                        key: STORAGE_KEY,
                        raw: storageState.raw,
                      })
                    }
                  >
                    <Download size={15} aria-hidden="true" />
                    导出本机原始数据
                  </button>
                )}
                <button className="button secondary compact" onClick={retryStorage}>
                  重新读取记录
                </button>
              </div>
            </section>
          )}
          <RecordImport onChange={updateRecords} showRawRecovery={storageState.status === 'ok'} />
          {records.length > 0 && <RecordFilters records={records} filters={filters} onChange={setFilters} />}
        </>
      )}
      {tab === 'knowledge' ? (
        savedEntries.length ? (
          <div className="knowledge-grid">
            {savedEntries.map((e, i) => (
              <KnowledgeCard key={e.id} entry={e} index={i} saved toggle={() => toggleBookmark(e.id)} />
            ))}
          </div>
        ) : (
          <EmptyCollection kind="knowledge" />
        )
      ) : storageState.status !== 'ok' ? null : visibleRecords.length ? (
        <div className="record-list">
          {visibleRecords.map((record) => {
            const tool = toolDefinitions.find((t) => t.id === record.tool);
            const question = recordQuestion(record);
            return (
              <article className="record-card" key={record.id}>
                <div className="record-head">
                  <div className="record-symbol">
                    <Symbol name={tool?.symbol || 'stars'} />
                  </div>
                  <div>
                    <span className="eyebrow">{tool?.title || '探索记录'}</span>
                    <h3>{record.title}</h3>
                    <p>{shortDate(record.createdAt)} · 东八区</p>
                  </div>
                  <div className="record-actions">
                    <button
                      className="icon-button"
                      aria-label={`导出${record.title}`}
                      onClick={() =>
                        downloadJson(`ArcanaVerse-${record.tool}-${record.id.slice(0, 8)}.json`, record)
                      }
                    >
                      <Download size={17} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={`删除${record.title}`}
                      onClick={() => setPending(record.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {question && (
                  <p className="record-question">
                    {question.length > 180 ? `${question.slice(0, 180)}…` : question}
                  </p>
                )}
                {pending === record.id && (
                  <div className="delete-confirm" role="alert">
                    <span>删除后可通过此前导出的备份恢复这条记录。</span>
                    <button
                      className="button danger compact"
                      onClick={() => {
                        remove(record.id);
                        setPending('');
                      }}
                    >
                      确认删除
                    </button>
                    <button className="button secondary compact" onClick={() => setPending('')}>
                      保留
                    </button>
                  </div>
                )}
                <div className="record-footer">
                  <button
                    className="text-link small"
                    aria-expanded={expanded === record.id}
                    aria-controls={`record-detail-${record.id}`}
                    onClick={() => setExpanded(expanded === record.id ? '' : record.id)}
                  >
                    {expanded === record.id ? '收起记录' : '查看完整记录'}
                    <ChevronRight size={13} />
                  </button>
                  <a
                    href={`#/decisions?tool=${encodeURIComponent(record.tool)}&record=${encodeURIComponent(record.id)}`}
                    className="text-link small"
                  >
                    整理决策 <NotebookPen size={14} aria-hidden="true" />
                  </a>
                  <a href={`#/workshop/${tool?.id || 'bazi'}`} className="text-link small">
                    再次探索 <ArrowUpRight size={13} />
                  </a>
                </div>
                {expanded === record.id && (
                  <div className="record-detail" id={`record-detail-${record.id}`}>
                    <p>以下为保存时的完整结果与规则快照，可导出 JSON 留存。</p>
                    {record.data && typeof record.data === 'object' && 'reading' in record.data ? (
                      <Suspense fallback={<p>正在读取保存的解读…</p>}>
                        <ResultReading
                          toolId={record.tool}
                          data={record.data}
                          savedReading={record.data.reading ?? null}
                        />
                      </Suspense>
                    ) : (
                      <p>这条旧记录未保存通俗解读；下方保留当时的原始结果。</p>
                    )}
                    <SnapshotView data={record.data} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : records.length ? (
        <div className="empty-state record-no-results">
          <h2>没有找到符合条件的记录</h2>
          <p>试试其他关键词、工具或日期范围，或清除条件查看全部探索记录。</p>
          <button className="button secondary" onClick={() => setFilters({})}>
            清除记录筛选
          </button>
        </div>
      ) : (
        <EmptyCollection kind="records" />
      )}
      <p className="storage-footnote">
        <ShieldCheck size={14} />
        本机最多保留 200 条探索记录，可通过 JSON 备份导入恢复；筛选不影响全部导出。重要记录请及时导出留存。
      </p>
    </div>
  );
}
function EmptyCollection({ kind }: { kind: string }) {
  return (
    <div className="empty-state">
      <span className="empty-orbit">
        <Bookmark size={32} strokeWidth={1} />
      </span>
      <h2>{kind === 'records' ? '每一次探索，都值得留存。' : '为你的知识地图，留下第一枚书签。'}</h2>
      <p>
        {kind === 'records'
          ? '完成计算后，点击「保存记录」即可在这里再次查看。'
          : '阅读知识条目时，点击收藏，即可在这里找到它。'}
      </p>
      <a className="button primary" href={kind === 'records' ? '#/workshop' : '#/library'}>
        {kind === 'records' ? '开始一次探索' : '前往知识典藏'}
        <ArrowRight size={16} />
      </a>
    </div>
  );
}

function SourcesPage() {
  const [kind, setKind] = useState('all');
  const filtered = sources.filter((s) => kind === 'all' || s.kind === kind);
  return (
    <div className="sources-page page-in">
      <div className="page-heading">
        <div>
          <span className="eyebrow">TRANSPARENT BY DESIGN</span>
          <h1>
            规则与来源<span className="heading-en">Our foundations</span>
          </h1>
          <p>让计算可以复核，让知识可以追溯，让不同观点有自己的位置。</p>
        </div>
        <ShieldCheck className="page-seal" size={40} strokeWidth={1} />
      </div>
      <div className="principle-grid">
        <div>
          <span>01 /</span>
          <h3>计算与解释分开</h3>
          <p>历法和天体坐标遵循明确公式；传统解释保留自身的文化与文献语境。</p>
        </div>
        <div>
          <span>02 /</span>
          <h3>规则明确，流派可选</h3>
          <p>换日、节令、安星与归数规则随结果记录。各工具直接说明自己的适用范围。</p>
        </div>
        <div>
          <span>03 /</span>
          <h3>个人资料留在本机</h3>
          <p>生辰、问题和记录在浏览器中处理。没有远端解读服务，也不上传表单内容。</p>
        </div>
      </div>
      <section className="engine-notes">
        <div>
          <span className="eyebrow">UNDER THE SURFACE</span>
          <h2>计算引擎与版本</h2>
        </div>
        <div className="engine-row">
          <span>历法与四柱</span>
          <a href="https://github.com/6tail/lunar-typescript" target="_blank" rel="noreferrer">
            lunar-typescript 1.8.7 <ExternalLink size={13} />
          </a>
          <small>年界、日界与起运折算由工具中的规则决定</small>
        </div>
        <div className="engine-row">
          <span>紫微安星</span>
          <a href="https://github.com/SylarLong/iztro" target="_blank" rel="noreferrer">
            iztro 2.6.5 <ExternalLink size={13} />
          </a>
          <small>传统安星；星曜并非同名天体的实际天空位置</small>
        </div>
        <div className="engine-row">
          <span>天体位置</span>
          <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noreferrer">
            Astronomy Engine 2.1.19 <ExternalLink size={13} />
          </a>
          <small>地心黄经；具体坐标、时区与精度在工具中说明</small>
        </div>
        <div className="engine-row">
          <span>卦象与象征工具</span>
          <span>ArcanaVerse 规则实现</span>
          <small>公式、参考文本、随机方法与适用范围均公开展示</small>
        </div>
      </section>
      <div className="section-heading source-list-heading">
        <div>
          <span className="eyebrow">READ THE ORIGINAL</span>
          <h2>核心文献与资料</h2>
        </div>
        <span className="muted">{sources.length} 项来源</span>
      </div>
      <div className="filter-bar">
        <button
          className={kind === 'all' ? 'selected' : ''}
          aria-pressed={kind === 'all'}
          onClick={() => setKind('all')}
        >
          全部来源
        </button>
        {Object.entries(kindNames).map(([id, label]) => (
          <button
            key={id}
            className={kind === id ? 'selected' : ''}
            aria-pressed={kind === id}
            onClick={() => setKind(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="sources-list">
        {filtered.map((source, i) => (
          <article className="source-list-item" key={source.id}>
            <span className="source-index">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <span className="source-type">{kindNames[source.kind]}</span>
              <h3>
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.title}
                  <ArrowUpRight size={15} />
                </a>
              </h3>
              <p className="source-author">{source.author}</p>
              <p>{source.note}</p>
            </div>
            <ExternalLink size={17} className="muted" />
          </article>
        ))}
      </div>
      <div className="notice source-note">
        经典文献证明一种理论曾被记录，不直接证明其预测有效性。馆藏目录仅支持书目信息；未经逐项校勘的专题不会被冒充为经过认证的完整算法。
        <br />
        <a href="./THIRD-PARTY-NOTICES.txt" target="_blank" rel="noreferrer">
          第三方软件与原典文本声明 ↗
        </a>
      </div>
    </div>
  );
}

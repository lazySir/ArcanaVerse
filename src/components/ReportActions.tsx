import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Info, Printer, ShieldCheck, Sparkles } from 'lucide-react';
import type { Reading } from '../engine/interpretation';
import './report-actions.css';

const TOOL_LABELS: Record<string, string> = {
  bazi: '八字阅读',
  ziwei: '紫微阅读',
  astrology: '星盘阅读',
  natal: '本命阅读',
  transit: '行运阅读',
  synastry: '比较阅读',
  composite: '合盘阅读',
  vedic: '恒星黄道阅读',
  iching: '易经阅读',
  liuyao: '六爻阅读',
  meihua: '梅花阅读',
  tarot: '塔罗阅读',
  numerology: '数字阅读',
  dice: '符号阅读',
  runes: '符文阅读',
  kabbalah: '生命之树阅读',
  crystals: '矿物阅读',
  calendar: '历法阅读',
  time: '时间阅读',
  qimen: '奇门阅读',
  fengshui: '方位阅读',
  foundations: '基础图谱阅读',
  'date-selection': '择日阅读',
  name: '姓名阅读',
};

const MAX_CARD_LINES = 4;
const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Share images are intentionally built from interpretation output, never raw input or SnapshotView data. */
export function redactPrivateDetails(value: string) {
  return value
    .replace(/\b\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}(?:日)?(?:[ T]\d{1,2}:\d{2})?\b/gu, '已省略的日期')
    .replace(/\b\d{1,2}:\d{2}\b/g, '已省略的时刻')
    .replace(/\d{4}年\d{1,2}月\d{1,2}日(?:[，, ]*\d{1,2}点\d{1,2}分?)?/gu, '已省略的日期')
    .replace(/出生(?:日期|时间|资料)?[：: ]*[^，。；;\n]{0,32}/gu, '出生资料已省略');
}

function safeLines(values: readonly string[], limit = MAX_CARD_LINES) {
  const result: string[] = [];
  for (const value of values) {
    const cleaned = redactPrivateDetails(text(value));
    if (cleaned && !result.includes(cleaned)) result.push(cleaned);
    if (result.length === limit) break;
  }
  return result;
}

export type ShareModel = {
  label: string;
  title: string;
  verdict: string;
  suitable: string[];
  avoid: string[];
  nextSteps: string[];
};

export function createShareModel(reading: Reading): ShareModel {
  const title = TOOL_LABELS[reading.toolId] || '本次解读';
  return {
    label: title,
    title: '给当下的一条阅读线索',
    verdict: redactPrivateDetails(text(reading.conclusion?.verdict)),
    suitable: safeLines(reading.conclusion?.suitable || []),
    avoid: safeLines(reading.conclusion?.avoid || []),
    nextSteps: safeLines(reading.nextSteps),
  };
}

function wrapText(ctx: CanvasRenderingContext2D, value: string, maxWidth: number, maxLines: number) {
  const chars = Array.from(value);
  const lines: string[] = [];
  let line = '';
  for (const char of chars) {
    const candidate = line + char;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = char;
      if (lines.length === maxLines) break;
    } else line = candidate;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && value.length > lines.join('').length) {
    const last = lines[maxLines - 1] || '';
    let trimmed = last;
    while (trimmed && ctx.measureText(trimmed + '…').width > maxWidth) trimmed = trimmed.slice(0, -1);
    lines[maxLines - 1] = trimmed + '…';
  }
  return lines;
}

function drawText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3,
) {
  const lines = wrapText(ctx, value, maxWidth, maxLines);
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight));
  return y + Math.max(lines.length, 1) * lineHeight;
}

function drawCard(canvas: HTMLCanvasElement, model: ShareModel) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  ctx.save();
  ctx.scale(1, 1);
  const gradient = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  gradient.addColorStop(0, '#243329');
  gradient.addColorStop(0.58, '#121d17');
  gradient.addColorStop(1, '#0d1110');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.strokeStyle = '#cfb57d55';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, CARD_WIDTH - 68, CARD_HEIGHT - 68);
  ctx.fillStyle = '#cfb57d';
  ctx.font = '500 25px "Microsoft YaHei", "PingFang SC", sans-serif';
  drawText(ctx, 'ARCANAVERSE  ·  万象之间', 78, 105, 920, 38, 1);
  ctx.fillStyle = '#9da69d';
  ctx.font = '400 22px "Microsoft YaHei", "PingFang SC", sans-serif';
  drawText(ctx, model.label, 78, 151, 920, 34, 1);
  ctx.fillStyle = '#e6d09e';
  ctx.font = '500 46px "Noto Serif SC", "Songti SC", serif';
  let y = drawText(ctx, model.title, 78, 246, 880, 66, 2) + 52;
  if (model.verdict) {
    ctx.fillStyle = '#e8e8dd';
    ctx.font = '500 33px "Noto Serif SC", "Songti SC", serif';
    y = drawText(ctx, model.verdict, 78, y, 880, 54, 4) + 40;
  } else {
    ctx.fillStyle = '#b8c6b3';
    ctx.font = '400 26px "Microsoft YaHei", "PingFang SC", sans-serif';
    y = drawText(ctx, model.nextSteps[0] || '先写下一步，再观察实际反馈。', 78, y, 880, 44, 3) + 36;
  }
  const drawList = (heading: string, values: string[], color: string) => {
    ctx.fillStyle = color;
    ctx.font = '500 24px "Microsoft YaHei", "PingFang SC", sans-serif';
    y = drawText(ctx, heading, 78, y, 880, 36, 1) + 9;
    ctx.fillStyle = '#d2d9cc';
    ctx.font = '400 24px "Microsoft YaHei", "PingFang SC", sans-serif';
    values.slice(0, 3).forEach((value) => {
      ctx.fillText('·', 82, y);
      y = drawText(ctx, value, 112, y, 830, 37, 2) + 7;
    });
    y += 20;
  };
  if (model.suitable.length) drawList('宜  ·  可以先做', model.suitable, '#a9c3aa');
  if (model.avoid.length) drawList('忌  ·  留意边界', model.avoid, '#d1aa8f');
  ctx.fillStyle = '#90aa94';
  ctx.font = '400 20px "Microsoft YaHei", "PingFang SC", sans-serif';
  drawText(ctx, '分享卡未包含问题、出生资料或原始盘面。', 78, 1242, 880, 32, 1);
  ctx.fillStyle = '#778477';
  ctx.font = '400 18px "Microsoft YaHei", "PingFang SC", sans-serif';
  drawText(ctx, '仅作自我观察提示 · 以真实处境和可靠信息为准', 78, 1280, 880, 28, 1);
  ctx.restore();
  // Keep the canvas's CSS footprint readable on mobile while retaining a crisp 1080×1350 download.
  canvas.style.aspectRatio = `${CARD_WIDTH}/${CARD_HEIGHT}`;
  canvas.style.width = '100%';
  canvas.style.height = 'auto';
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  );
}

function printSection(title: string, values: readonly string[]) {
  if (!values.length) return '';
  return `<section><h2>${escapeHtml(title)}</h2><ul>${values.map((value) => `<li>${escapeHtml(value)}</li>`).join('')}</ul></section>`;
}

export function printReadingHtml(reading: Reading, detailed: boolean) {
  const model = createShareModel(reading);
  const simple = [model.verdict || model.nextSteps[0] || '请从一个可验证的小行动开始。'];
  const details = detailed
    ? [
        `<p>${escapeHtml(reading.summary)}</p>`,
        printSection(
          '本次观察',
          reading.items.map((item) => `${item.title}：${item.explanation}`),
        ),
        printSection(
          '为什么这样读',
          reading.items.flatMap((item) => item.evidence),
        ),
        printSection('可以怎样用在当下', reading.nextSteps),
        `<p class="scope">${escapeHtml(reading.boundary)}</p>`,
        printSection(
          '解读依据',
          reading.sources.map((source) => `${source.title}：${source.scope}`),
        ),
        `<small>解读规则 ${escapeHtml(reading.version)}</small>`,
      ].join('')
    : [
        printSection('本次结论', simple),
        printSection('宜', model.suitable),
        printSection('忌', model.avoid),
        `<p class="privacy">默认打印仅包含这一次阅读的结论与宜忌，不包含问题、出生资料或原始盘面。</p>`,
      ].join('');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>ArcanaVerse · ${escapeHtml(model.label)}</title><style>body{margin:0;padding:34px;color:#1f2a23;font:16px/1.8 "Microsoft YaHei","PingFang SC",sans-serif}main{max-width:760px;margin:auto}header{border-bottom:2px solid #cfb57d;padding-bottom:20px}h1{font:500 28px/1.4 "Noto Serif SC","Songti SC",serif;margin:0 0 5px}h2{font-size:16px;color:#617b66;margin:24px 0 6px}ul{margin:0;padding-left:24px}.scope,.privacy,small{color:#617b66;font-size:13px}</style></head><body><main><header><h1>${escapeHtml(model.title)}</h1><div>${escapeHtml(model.label)} · ArcanaVerse</div></header>${details}</main></body></html>`;
}

export function ReportActions({ reading }: { reading: Reading }) {
  const [open, setOpen] = useState(false);
  const [detailed, setDetailed] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const redraw = useCallback(() => {
    if (canvas.current) drawCard(canvas.current, createShareModel(reading));
  }, [reading]);
  useEffect(() => {
    if (open) redraw();
  }, [open, redraw]);
  function print() {
    const win = frame.current?.contentWindow;
    if (!win) return;
    const doc = win.document;
    doc.open();
    doc.write(printReadingHtml(reading, detailed));
    doc.close();
    setDetailed(false);
    win.addEventListener('afterprint', () => doc.body.replaceChildren(), { once: true });
    win.print();
  }
  return (
    <section className="report-actions" role="group" aria-label="解读导出">
      <button
        type="button"
        className="report-actions-toggle"
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          setDetailed(false);
        }}
      >
        <Sparkles size={16} aria-hidden="true" />
        <span>预览分享卡与打印</span>
        <span aria-hidden="true" className="report-actions-chevron">
          {open ? '−' : '＋'}
        </span>
      </button>
      {open && (
        <div className="report-actions-panel">
          <div className="report-actions-copy">
            <div>
              <span className="eyebrow">PRIVATE BY DEFAULT</span>
              <h3>把这一次阅读带走</h3>
            </div>
            <p>
              <ShieldCheck size={15} aria-hidden="true" />{' '}
              分享卡默认只带结论、宜忌和下一步，不带问题、出生资料或原始盘面。
            </p>
          </div>
          <div className="report-actions-preview">
            <canvas ref={canvas} aria-label="本次阅读分享卡预览" />
          </div>
          <div className="report-actions-buttons">
            <button
              type="button"
              className="button primary"
              onClick={() => {
                const link = document.createElement('a');
                link.download = 'ArcanaVerse.png';
                link.href = canvas.current?.toDataURL('image/png') || '';
                link.click();
              }}
            >
              <Download size={16} aria-hidden="true" /> 下载 PNG
            </button>
            <label className="report-detail-toggle">
              <input
                type="checkbox"
                checked={detailed}
                onChange={(event) => setDetailed(event.target.checked)}
              />
              <span>打印时包含完整解读</span>
            </label>
            <button type="button" className="button secondary" onClick={print}>
              <Printer size={16} aria-hidden="true" /> 打印此阅读为 PDF
            </button>
          </div>
          <div className="report-actions-note" role="note">
            <Info size={15} aria-hidden="true" />
            <span>
              打印会打开系统打印对话框；选择“另存为
              PDF”即可保存。只有你勾选完整解读时，才会打印本次阅读的依据和范围。
            </span>
          </div>
          <iframe
            ref={frame}
            title="本次阅读打印"
            aria-hidden="true"
            tabIndex={-1}
            className="report-print-frame"
          />
        </div>
      )}
    </section>
  );
}

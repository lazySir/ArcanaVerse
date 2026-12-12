import { ArrowRight, BookOpen, ChevronRight } from 'lucide-react';
import { toolDefinitions } from '../data/tools';
import type { ToolId } from '../data/tools';
import { modeLabels, toolGuidance } from '../data/tool-guidance';
import './tool-guide.css';

export function ToolGuide({ toolId }: { toolId: ToolId }) {
  const guide = toolGuidance[toolId];
  const tool = toolDefinitions.find((item) => item.id === toolId)!;
  return (
    <section className="tool-reading-guide" aria-label={tool.title + '使用指引'}>
      <div className="tool-guide-summary">
        <span className={'tool-mode mode-' + guide.mode}>{modeLabels[guide.mode]}</span>
        <p>
          <strong>这份结果能展示什么</strong>
          {guide.outcome}
        </p>
      </div>
      {[
        'bazi',
        'ziwei',
        'astrology',
        'natal',
        'transit',
        'synastry',
        'composite',
        'vedic',
        'numerology',
        'fengshui',
        'name',
      ].includes(toolId) && (
        <p className="tool-guide-example">预填为演示资料，请先替换、核对，再生成结果。</p>
      )}
      <details className="tool-guide-details">
        <summary>
          输入、读图与使用边界 <ChevronRight size={15} aria-hidden="true" />
        </summary>
        <dl>
          <div>
            <dt>需要准备</dt>
            <dd>{guide.inputs}</dd>
          </div>
          <div>
            <dt>如何使用结果</dt>
            <dd>{guide.use}</dd>
          </div>
          <div>
            <dt>工具边界</dt>
            <dd>{guide.boundary}</dd>
          </div>
        </dl>
        <a className="text-link small" href={'#/library/' + tool.entry}>
          <BookOpen size={14} aria-hidden="true" />
          核对知识与算法依据
        </a>
        <div className="tool-guide-next">
          <p>要把探索用于现实选择？先写下事实与可行方案。</p>
          <a className="text-link small" href={'#/decisions?tool=' + toolId}>
            整理现实决策 <ArrowRight size={14} aria-hidden="true" />
          </a>
        </div>
      </details>
    </section>
  );
}

export default ToolGuide;

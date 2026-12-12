import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Download, Upload } from 'lucide-react';
import { parseRecordImport, planRecordImport } from '../lib/record-transfer';
import type { RecordImportPlan } from '../lib/record-transfer';
import { downloadJson, readRecords, STORAGE_KEY, writeRecords } from '../lib/storage';
import type { SavedRecord } from '../lib/storage';

type ImportPreview = {
  fileName: string;
  incoming: SavedRecord[];
  raw: string | null;
  plan: RecordImportPlan;
};

const savedDate = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'medium',
  timeStyle: 'short',
});

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function RecordImport({
  onChange,
  showRawRecovery = true,
}: {
  onChange: (records: SavedRecord[]) => void;
  showRawRecovery?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef(0);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [rawBackup, setRawBackup] = useState<string>();

  function readLocalRecords() {
    setRawBackup(undefined);
    const local = readRecords();
    if (local.status === 'unavailable')
      throw new Error('无法读取现有记录，请检查浏览器的存储权限后重试。导入尚未保存。');
    if (local.status === 'invalid') {
      setRawBackup(local.raw);
      throw new Error('现有记录无法完整读取，为保护原始数据，本次导入已停止。请先导出本机原始数据留存。');
    }
    return { raw: local.raw, records: local.records };
  }

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const request = ++requestRef.current;
    setLoading(true);
    setPreview(null);
    setError('');
    setStatus('');
    setRawBackup(undefined);
    try {
      if (file.size > 8_000_000) throw new Error('备份文件超过 8 MB，请选择较小的探索记录文件。');
      const text = await file.text();
      if (request !== requestRef.current) return;
      const incoming = parseRecordImport(text);
      const local = readLocalRecords();
      const plan = planRecordImport(local.records, incoming);
      setPreview({ fileName: file.name, incoming, raw: local.raw, plan });
    } catch (cause) {
      if (request === requestRef.current) setError(errorMessage(cause, '无法读取所选文件，请重新选择备份。'));
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }

  function confirmImport() {
    if (!preview || loading) return;
    setError('');
    setStatus('');
    let local: ReturnType<typeof readLocalRecords>;
    let plan: RecordImportPlan;
    try {
      local = readLocalRecords();
      plan = planRecordImport(local.records, preview.incoming);
    } catch (cause) {
      setError(errorMessage(cause, '无法核对现有记录，导入尚未保存。'));
      return;
    }
    if (local.raw !== preview.raw) {
      setPreview({ ...preview, raw: local.raw, plan });
      onChange(local.records);
      setStatus('本机记录刚刚发生变化，已更新导入预览。请核对后重新确认导入。');
      return;
    }
    if (plan.added === 0) {
      setPreview({ ...preview, plan });
      setStatus('没有需要新增的记录，本机记录已保留。');
      return;
    }
    try {
      writeRecords(plan.records);
    } catch {
      setError('导入未保存：浏览器存储可能已满或被禁用。现有记录与预览均已保留，可以稍后重试。');
      return;
    }
    onChange(plan.records);
    setPreview(null);
    setStatus(
      `已导入 ${plan.added} 条探索记录；跳过 ${plan.duplicates} 条重复记录，保留 ${plan.conflicts} 条本机冲突记录。`,
    );
  }

  function cancelImport() {
    requestRef.current++;
    setPreview(null);
    setLoading(false);
    setError('');
    setStatus('已取消导入，本机记录保持原样。');
    setRawBackup(undefined);
  }

  function exportRaw() {
    if (rawBackup === undefined) return;
    try {
      downloadJson('ArcanaVerse-records-raw.json', { key: STORAGE_KEY, raw: rawBackup });
    } catch {
      setError('无法导出本机原始数据，请检查浏览器下载权限后重试。原始数据仍保留在本机。');
    }
  }

  return (
    <section className="record-transfer" aria-label="探索记录备份恢复">
      <div className="record-transfer-intro">
        <div>
          <h2>让探索记录带得走</h2>
          <p>选择之前导出的 JSON 文件，先核对预览，再合并到此浏览器。保存时的结果、解读和规则一并保留。</p>
        </div>
        <button
          className="button secondary compact"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
        >
          <Upload size={15} aria-hidden="true" />
          {loading ? '正在读取备份…' : '导入探索记录'}
        </button>
        <input
          ref={inputRef}
          className="record-file-input"
          type="file"
          accept="application/json,.json"
          aria-label="选择探索记录备份"
          tabIndex={-1}
          disabled={loading}
          onChange={selectFile}
        />
      </div>
      <p className="record-transfer-scope">
        仅恢复探索记录，不含今日记录、决策手记和知识收藏。单个文件最多 8 MB，合并后最多 200
        条；重复记录跳过，冲突时保留本机版本。
      </p>
      {error && (
        <div className="record-transfer-error" role="alert">
          <p>{error}</p>
          {showRawRecovery && rawBackup !== undefined && (
            <button className="button secondary compact" onClick={exportRaw}>
              <Download size={15} aria-hidden="true" />
              导出本机原始数据
            </button>
          )}
        </div>
      )}
      {status && (
        <p className="record-transfer-status" role="status">
          {status}
        </p>
      )}
      {preview && (
        <section className="record-import-preview" aria-label="导入预览">
          <div className="record-import-heading">
            <h3>核对这次导入</h3>
            <p>{preview.fileName}</p>
          </div>
          <div className="record-import-stats">
            <div>
              <strong>新增 {preview.plan.added} 条</strong>
              <span>将加入本机</span>
            </div>
            <div>
              <strong>重复 {preview.plan.duplicates} 条</strong>
              <span>完整内容相同，跳过</span>
            </div>
            <div>
              <strong>冲突 {preview.plan.conflicts} 条</strong>
              <span>相同编号，保留本机内容</span>
            </div>
          </div>
          <p>
            确认后共有 {preview.plan.records.length} / 200 条探索记录。下方展示文件中的前 3
            条，日期按东八区显示。
          </p>
          <p>文件内部编号重复时保留第一条；与本机编号冲突时保留本机内容。不重新计算牌盘、解读或规则。</p>
          {preview.incoming.length > 0 ? (
            <ul className="record-import-list">
              {preview.incoming.slice(0, 3).map((record, index) => (
                <li key={`${record.id}-${index}`}>
                  <strong>{record.title}</strong>
                  <time dateTime={record.createdAt}>{savedDate.format(new Date(record.createdAt))}</time>
                </li>
              ))}
            </ul>
          ) : (
            <p>这个文件中没有探索记录。</p>
          )}
          {preview.plan.added === 0 && <p>没有需要新增的记录，可以取消本次导入。</p>}
          <div className="record-import-actions">
            <button
              className="button primary compact"
              onClick={confirmImport}
              disabled={loading || preview.plan.added === 0}
            >
              确认导入记录
            </button>
            <button className="button secondary compact" onClick={cancelImport}>
              取消导入
            </button>
          </div>
        </section>
      )}
    </section>
  );
}

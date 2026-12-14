import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Check,
  Download,
  FileKey2,
  LockKeyhole,
  ShieldCheck,
  Upload,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import { exportVault, inspectVault, readDamagedStore, previewVault, VAULT_FILE_LIMIT } from '../lib/vault';
import type { InventoryItem, VaultPreview } from '../lib/vault';
import { downloadJson } from '../lib/storage';
import './backup-vault.css';

const plural = (value: number) => value.toLocaleString('zh-CN');
const dateText = (value: string) => {
  try {
    return new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(value),
    );
  } catch {
    return '日期未知';
  }
};
const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : '操作未完成，请检查本机存储后重试。';

export default function BackupVault() {
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [exportPassword, setExportPassword] = useState('');
  const [importPassword, setImportPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState<VaultPreview | null>(null);
  const [busy, setBusy] = useState<'export' | 'import' | ''>('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const [inventory, setInventory] = useState(() => inspectVault());
  const [expanded, setExpanded] = useState(false);
  const items = inventory.status === 'ok' ? inventory.items : [];
  const broken = items.filter((item) => item.count === null);
  const blocked = inventory.status === 'unavailable' || broken.length > 0;
  const total = items.reduce((sum, item) => sum + (item.count ?? 0), 0);
  useEffect(() => {
    const refresh = () => setInventory(inspectVault());
    window.addEventListener('storage', refresh);
    window.addEventListener('arcanaverse:restored', refresh);
    return () => {
      request.current++;
      window.removeEventListener('storage', refresh);
      window.removeEventListener('arcanaverse:restored', refresh);
    };
  }, []);

  function recover(item: InventoryItem) {
    setStatus('');
    setError('');
    try {
      downloadJson(`ArcanaVerse-${item.label}-raw.json`, readDamagedStore(item.key));
      setStatus(`已开始下载「${item.label}」原文。文件未加密，请妥善保管。`);
    } catch (cause) {
      setInventory(inspectVault());
      setError(messageOf(cause));
    }
  }

  async function download() {
    setError('');
    setStatus('');
    if (exportPassword !== confirmation) {
      setError('两次输入的备份密码不一致。');
      return;
    }
    const current = ++request.current;
    setBusy('export');
    try {
      const text = await exportVault(exportPassword);
      if (current !== request.current) return;
      const link = document.createElement('a');
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }));
      link.href = url;
      link.download = `ArcanaVerse-本机备份-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportPassword('');
      setConfirmation('');
      setStatus('加密备份已生成并开始下载。请妥善保管文件和密码；忘记密码后无法找回内容。');
    } catch (cause) {
      setInventory(inspectVault());
      setError(messageOf(cause));
    } finally {
      setBusy('');
    }
  }

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const current = ++request.current;
    setBusy('import');
    setPreview(null);
    setFileName(file.name);
    setError('');
    setStatus('');
    try {
      if (file.size > VAULT_FILE_LIMIT) throw new Error('备份文件超过 24 MB 读取上限。');
      if (!importPassword.trim()) throw new Error('请先输入此备份使用的密码。');
      const text = await file.text();
      if (current !== request.current) return;
      const next = await previewVault(text, importPassword);
      if (current !== request.current) return;
      setPreview(next);
      setStatus('文件已通过完整性和本机数据检查；当前仍未写入任何内容。');
    } catch (cause) {
      if (current === request.current) setError(messageOf(cause));
    } finally {
      if (current === request.current) setBusy('');
    }
  }

  function restore() {
    if (!preview || busy) return;
    setError('');
    setStatus('');
    try {
      const result = preview;
      result.restore();
      setPreview(null);
      setImportPassword('');
      setFileName('');
      setStatus(
        result.added
          ? `已安全补入 ${plural(result.added)} 项；本机冲突 ${plural(result.conflicts)} 项均保留，重复内容 ${plural(result.duplicates)} 项已跳过。`
          : `本机内容已保留，未发现需要补入的项目；重复 ${plural(result.duplicates)} 项，冲突 ${plural(result.conflicts)} 项均以本机内容为准。`,
      );
    } catch (cause) {
      setPreview(null);
      setInventory(inspectVault());
      setError(messageOf(cause));
    }
  }

  function resetImport() {
    request.current++;
    setBusy('');
    setPreview(null);
    setImportPassword('');
    setFileName('');
    setError('');
    setStatus('已取消本次预览；本机数据未更改。');
  }

  const importTotals = preview
    ? preview.items.filter((item) => item.added || item.duplicates || item.conflicts)
    : [];
  return (
    <section className="backup-vault" aria-label="本机统一备份与恢复">
      <section className="backup-inventory" aria-label="本机数据清单">
        <div className="backup-inventory-head">
          <span className="backup-vault-mark">
            <LockKeyhole size={18} aria-hidden="true" />
          </span>
          <div>
            <h2>本机数据清单</h2>
            <p aria-live="polite">
              {blocked
                ? '部分数据无法读取'
                : total
                  ? `共 ${plural(total)} 项，可展开核对数量`
                  : '暂无可备份内容'}
              。只在本机处理。
            </p>
          </div>
          <div className="backup-inventory-actions">
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setInventory(inspectVault());
                setError('');
                setStatus('已重新检查本机数据。');
              }}
            >
              <RefreshCw size={14} aria-hidden="true" />
              重新检查
            </button>
            {inventory.status === 'ok' && (
              <button
                className="text-link"
                type="button"
                aria-expanded={expanded}
                aria-controls="vault-counts"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? '收起明细' : '查看明细'}
                <ChevronDown size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        {blocked && (
          <div className="backup-inventory-warning" role="alert">
            {inventory.status === 'unavailable' ? (
              <p>无法访问本机存储。请检查浏览器存储权限，再重新检查。</p>
            ) : (
              <>
                <p>
                  无法完整读取{broken.map((item) => `「${item.label}」`).join('、')}
                  。已暂停加密导出和合并，请先保留异常数据。
                </p>
                <p>以下原文文件未加密，可能含个人资料。请仅在可信设备上保存。</p>
                {broken.map((item) => (
                  <button type="button" className="text-link" key={item.key} onClick={() => recover(item)}>
                    <Download size={14} aria-hidden="true" />
                    导出{item.label}原文
                  </button>
                ))}
              </>
            )}
          </div>
        )}
        <ul id="vault-counts" hidden={!expanded || inventory.status !== 'ok'}>
          {items.map((item) => (
            <li key={item.label}>
              <span>{item.label}</span>
              <strong>{item.count === null ? '待检查' : plural(item.count)}</strong>
            </li>
          ))}
        </ul>
      </section>

      <div className="backup-vault-grid">
        <article className="backup-vault-card">
          <div className="backup-vault-card-title">
            <span className="backup-vault-icon">
              <Download size={17} />
            </span>
            <div>
              <h2>加密导出</h2>
              <p>将清单中的数据加密为一个文件。请在换设备或清理浏览器前下载。</p>
            </div>
          </div>
          <label className="backup-vault-label" htmlFor="vault-export-password">
            设置备份密码
          </label>
          <input
            id="vault-export-password"
            type="password"
            disabled={Boolean(busy)}
            autoComplete="new-password"
            maxLength={512}
            value={exportPassword}
            onChange={(event) => setExportPassword(event.target.value)}
            placeholder="至少 8 个字符"
            aria-describedby="vault-export-hint"
          />
          <label className="backup-vault-label" htmlFor="vault-export-confirm">
            再次输入密码
          </label>
          <input
            id="vault-export-confirm"
            type="password"
            disabled={Boolean(busy)}
            autoComplete="new-password"
            maxLength={512}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            placeholder="确认密码"
          />
          <p id="vault-export-hint" className="backup-vault-hint">
            密码区分大小写。请妥善保管；忘记后无法解密。建议至少 12 个字符。
          </p>
          <button
            className="button primary backup-vault-button"
            type="button"
            disabled={
              blocked || !total || Boolean(busy) || exportPassword.length === 0 || confirmation.length === 0
            }
            onClick={download}
          >
            <LockKeyhole size={15} />
            {busy === 'export' ? '正在加密…' : '生成并下载加密备份'}
          </button>
        </article>

        <article className="backup-vault-card">
          <div className="backup-vault-card-title">
            <span className="backup-vault-icon">
              <ShieldCheck size={17} />
            </span>
            <div>
              <h2>预览与恢复</h2>
              <p>先解密核对合并预览，确认后才会保存到本机。</p>
            </div>
          </div>
          <label className="backup-vault-label" htmlFor="vault-import-password">
            备份文件密码
          </label>
          <input
            id="vault-import-password"
            type="password"
            disabled={Boolean(busy)}
            autoComplete="current-password"
            maxLength={512}
            value={importPassword}
            onChange={(event) => {
              setImportPassword(event.target.value);
              setPreview(null);
              setError('');
              setStatus('');
            }}
            placeholder="输入创建此备份时使用的密码"
          />
          <input
            ref={input}
            className="backup-vault-file-input"
            type="file"
            tabIndex={-1}
            disabled={blocked || Boolean(busy)}
            accept=".json,application/json"
            onChange={selectFile}
            aria-label="选择 ArcanaVerse 加密备份文件"
          />
          <button
            className="button secondary backup-vault-button"
            type="button"
            disabled={blocked || Boolean(busy) || !importPassword.trim()}
            onClick={() => input.current?.click()}
          >
            <Upload size={15} />
            {busy === 'import' ? '正在检查并生成预览…' : '选择加密备份文件'}
          </button>
          <p className="backup-vault-hint">
            仅支持本页生成的加密文件，最大 24 MB。选取文件只会读取并预览，不会立即导入。
          </p>
          {preview && (
            <div className="backup-vault-preview" aria-label="备份恢复预览" aria-live="polite">
              <div className="backup-vault-preview-heading">
                <FileKey2 size={16} />
                <div>
                  <h3>检查通过，可供核对</h3>
                  <p>
                    {fileName} · 备份于 {dateText(preview.createdAt)}
                  </p>
                </div>
              </div>
              <div className="backup-vault-summary">
                <div>
                  <strong>{plural(preview.added)}</strong>
                  <span>可补入</span>
                </div>
                <div>
                  <strong>{plural(preview.conflicts)}</strong>
                  <span>本机冲突</span>
                </div>
                <div>
                  <strong>{plural(preview.duplicates)}</strong>
                  <span>完全重复</span>
                </div>
              </div>
              <p className="backup-vault-local-first">
                <ShieldCheck size={15} />
                仅补充本机缺少的条目。冲突时保留本机内容。同编号的探索记录内容不同时，备份里的对应反馈也会跳过。
              </p>
              {importTotals.length > 0 && (
                <ul className="backup-vault-counts">
                  {importTotals.map((item) => (
                    <li key={item.label}>
                      <span>{item.label}</span>
                      <span>
                        补入 {plural(item.added)} · 冲突 {plural(item.conflicts)} · 重复{' '}
                        {plural(item.duplicates)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="backup-vault-actions">
                <button
                  className="button primary"
                  type="button"
                  disabled={blocked || Boolean(busy)}
                  onClick={restore}
                >
                  <Check size={15} />
                  确认合并到本机
                </button>
                <button
                  className="button secondary"
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={resetImport}
                >
                  取消预览
                </button>
              </div>
            </div>
          )}
        </article>
      </div>
      {error && (
        <p className="backup-vault-message is-error" role="alert">
          {error}
        </p>
      )}
      {status && !error && (
        <p className="backup-vault-message is-status" role="status">
          <Check size={15} />
          {status}
        </p>
      )}
      <div className="backup-vault-footer">
        <LockKeyhole size={15} />
        <span>AES‑GCM 文件加密 · PBKDF2 密钥派生 · 完全离线处理</span>
      </div>
    </section>
  );
}

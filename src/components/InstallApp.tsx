import { useState, useSyncExternalStore } from 'react';
import { Check, Download } from 'lucide-react';
import { getOfflineState, installApp, subscribeOffline } from '../lib/offline';
import './install-app.css';

function OfflineIcon({ status }: { status: string }) {
  return status === 'ready' || status === 'waiting' ? (
    <Check size={18} aria-hidden="true" />
  ) : (
    <Download size={18} aria-hidden="true" />
  );
}

export function InstallApp() {
  const snapshot = useSyncExternalStore(subscribeOffline, getOfflineState, getOfflineState);
  const [message, setMessage] = useState('');
  const install = async () => {
    try {
      const outcome = await installApp();
      setMessage(
        outcome === 'accepted'
          ? '已发起安装，请在系统提示中确认。'
          : '安装提示已关闭。也可从浏览器菜单安装。',
      );
    } catch {
      setMessage('未能打开安装提示，请稍后重试或从浏览器菜单安装。');
    }
  };
  if (snapshot.status === 'development') return null;
  return (
    <section className="install-app" aria-label="安装 ArcanaVerse">
      <div className="install-app-icon">
        <OfflineIcon status={snapshot.status} />
      </div>
      <div className="install-app-body">
        <span className="eyebrow">USE IT OFFLINE</span>
        <h2>把万象之间留在本机</h2>
        <p>离线缓存只保存应用资源。待资源就绪后，可在此浏览器离线打开。</p>
        <div className="install-app-actions" aria-live="polite">
          {snapshot.canInstall && !snapshot.installed && (
            <button type="button" className="button primary" onClick={install}>
              <Download size={15} aria-hidden="true" /> 安装到本机
            </button>
          )}
          {snapshot.installed && (
            <span className="install-app-status">
              <Check size={14} aria-hidden="true" />{' '}
              {snapshot.status === 'ready' || snapshot.status === 'waiting' ? '已安装，可离线打开' : '已安装'}
            </span>
          )}
          {snapshot.status === 'waiting' && (
            <span className="install-app-status">
              新版已下载。保存当前内容后，关闭本站所有标签页和应用窗口，再次打开即可更新。
            </span>
          )}
          {snapshot.status === 'ready' && !snapshot.installed && (
            <span className="install-app-status">离线资源已就绪。可从浏览器菜单安装或添加到主屏幕。</span>
          )}
          {snapshot.status === 'preparing' && <span className="install-app-status">正在准备离线资源…</span>}
          {snapshot.status === 'unsupported' && (
            <span className="install-app-status">当前浏览器不支持安装；仍可手动添加书签。</span>
          )}
          {snapshot.status === 'failed' && (
            <span className="install-app-status">离线资源准备失败；请联网刷新后重试。</span>
          )}
        </div>
        {message && (
          <p className="install-app-message" role="status">
            {message}
          </p>
        )}
      </div>
    </section>
  );
}

type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

type OfflineState = {
  status: 'development' | 'unsupported' | 'preparing' | 'ready' | 'waiting' | 'failed';
  installed: boolean;
  canInstall: boolean;
};

let state: OfflineState = {
  status: import.meta.env.PROD ? 'preparing' : 'development',
  installed: false,
  canInstall: false,
};
let prompt: InstallPrompt | undefined;
const listeners = new Set<() => void>();
export function subscribeOffline(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function getOfflineState() {
  return state;
}
function change(update: Partial<OfflineState>) {
  state = { ...state, ...update };
  listeners.forEach((listener) => listener());
}

// Capture the one-shot prompt at startup, even if the settings page has not been opened yet.
export async function installApp() {
  const event = prompt;
  if (!event) return;
  prompt = undefined;
  change({ canInstall: false });
  await event.prompt();
  return (await event.userChoice).outcome;
}

export async function startOffline() {
  if (!import.meta.env.PROD) return;
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    change({ status: 'unsupported' });
    return;
  }
  change({
    installed:
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
  });
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    prompt = event as InstallPrompt;
    change({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    prompt = undefined;
    change({ installed: true, canInstall: false });
  });

  try {
    // The hash router always enters through the directory or its index.html.
    const registration = await navigator.serviceWorker.register('./sw.js', {
      scope: './',
      updateViaCache: 'none',
    });
    function refresh() {
      if (registration.waiting && registration.active) change({ status: 'waiting' });
      else if (registration.active?.state === 'activated') change({ status: 'ready' });
      else if (!registration.installing && !registration.waiting && !registration.active)
        change({ status: 'failed' });
    }
    function track() {
      registration.installing?.addEventListener('statechange', refresh);
      refresh();
    }
    registration.addEventListener('updatefound', track);
    registration.active?.addEventListener('statechange', refresh);
    registration.waiting?.addEventListener('statechange', refresh);
    track();
  } catch {
    change({ status: 'failed' });
  }
}

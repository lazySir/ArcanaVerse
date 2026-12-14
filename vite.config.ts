import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Include lazy chunks from the final bundle. Never scan a potentially shared output directory.
function offlineBundle(): Plugin {
  let publicDir: string;
  return {
    name: 'arcana-offline',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const files: Record<string, string> = {};
        const add = (name: string, bytes: Uint8Array | string) => {
          files[name] = 'sha256-' + createHash('sha256').update(bytes).digest('base64');
        };
        for (const name of Object.keys(bundle).sort()) {
          const output = bundle[name];
          if (output.type === 'chunk') add(name, output.code);
          else if (name === 'index.html' || /\.(css|woff2?|png|webp|svg|wasm)$/.test(name))
            add(name, output.source);
        }
        const assets = [
          'favicon.svg',
          'manifest.webmanifest',
          'arcana-192.png',
          'arcana-512.png',
          'arcana-maskable.png',
        ];
        const notices = 'THIRD-PARTY-NOTICES.txt';
        if (existsSync(join(publicDir, notices))) assets.push(notices);
        for (const name of assets) add(name, readFileSync(join(publicDir, name)));

        const worker = readFileSync(new URL('./scripts/offline-worker.mjs', import.meta.url), 'utf8');
        const manifest = JSON.stringify(files, null, 2);
        const revision = createHash('sha256').update(worker).update(manifest).digest('hex');
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `const revision = '${revision}';\nconst assets = ${manifest};\n${worker}`,
        });
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), offlineBundle()],
  base: './',
  server: {
    watch: { ignored: ['**/.local/**', '**/test-results/**', '**/playwright-report/**'] },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          calendar: ['lunar-typescript'],
          ziwei: ['iztro'],
          astronomy: ['astronomy-engine'],
        },
      },
    },
  },
});

import { copyFile } from 'node:fs/promises';

// Keep the distributed notice identical to the reviewed source document.
await copyFile(
  new URL('../docs/THIRD-PARTY-NOTICES.md', import.meta.url),
  new URL('../public/THIRD-PARTY-NOTICES.txt', import.meta.url),
);

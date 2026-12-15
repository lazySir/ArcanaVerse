/** Local change detection only. Keep the serialized content out of related stores. */
export function snapshotKey(snapshot: string): string {
  let left = 0x811c9dc5,
    right = 0x9e3779b9;
  for (let i = 0; i < snapshot.length; i++) {
    left = Math.imul(left ^ snapshot.charCodeAt(i), 0x01000193);
    right = Math.imul(right ^ snapshot.charCodeAt(i), 0x5bd1e995);
  }
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return hex(left) + hex(right);
}

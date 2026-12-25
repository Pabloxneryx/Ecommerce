/** Dimensions d'un JPEG lues dans son en-tête, ou null si ce n'en est pas un. */
export function jpegSize(b: Buffer): { width: number; height: number } | null {
  if (b.length < 4 || b.readUInt16BE(0) !== 0xffd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      const height = b.readUInt16BE(i + 5), width = b.readUInt16BE(i + 7);
      return width && height ? { width, height } : null;
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

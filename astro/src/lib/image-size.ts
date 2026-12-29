import fs from 'node:fs';

export interface ImageDimensions {
  width: number;
  height: number;
  type: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
}

const cache = new Map<string, ImageDimensions | null>();

function png(buf: Buffer): ImageDimensions | null {
  if (buf.length < 24) return null;
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), type: 'image/png' };
}

function gif(buf: Buffer): ImageDimensions | null {
  if (buf.length < 10) return null;
  if (buf.toString('ascii', 0, 3) !== 'GIF') return null;
  return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8), type: 'image/gif' };
}

function jpeg(buf: Buffer): ImageDimensions | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    // Standalone markers carry no length.
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (marker === 0x01 || marker === 0xff) {
      offset += 2;
      continue;
    }
    const length = buf.readUInt16BE(offset + 2);
    if (length < 2) return null;
    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15.
    const isSof =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;
    if (isSof) {
      if (offset + 9 > buf.length) return null;
      return {
        width: buf.readUInt16BE(offset + 7),
        height: buf.readUInt16BE(offset + 5),
        type: 'image/jpeg',
      };
    }
    offset += 2 + length;
  }
  return null;
}

function webp(buf: Buffer): ImageDimensions | null {
  if (buf.length < 30) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    return null;
  }
  const format = buf.toString('ascii', 12, 16);
  if (format === 'VP8 ' && buf.length >= 30) {
    return {
      width: buf.readUInt16LE(26) & 0x3fff,
      height: buf.readUInt16LE(28) & 0x3fff,
      type: 'image/webp',
    };
  }
  if (format === 'VP8L' && buf.length >= 25) {
    const bits = buf.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
      type: 'image/webp',
    };
  }
  if (format === 'VP8X' && buf.length >= 30) {
    return {
      width: 1 + buf.readUIntLE(24, 3),
      height: 1 + buf.readUIntLE(27, 3),
      type: 'image/webp',
    };
  }
  return null;
}

/** Reads intrinsic dimensions from a local image file (PNG, JPEG, WebP, GIF). */
export function readImageDimensions(file: string): ImageDimensions | null {
  if (cache.has(file)) return cache.get(file) ?? null;
  let result: ImageDimensions | null = null;
  try {
    const stat = fs.statSync(file);
    if (stat.isFile() && stat.size > 0) {
      // 64 KiB is enough for every supported header, including far-off JPEG SOF markers.
      const fd = fs.openSync(file, 'r');
      const buf = Buffer.alloc(Math.min(64 * 1024, stat.size));
      fs.readSync(fd, buf, 0, buf.length, 0);
      fs.closeSync(fd);
      result = png(buf) ?? jpeg(buf) ?? webp(buf) ?? gif(buf);
    }
  } catch {
    result = null;
  }
  cache.set(file, result);
  return result;
}

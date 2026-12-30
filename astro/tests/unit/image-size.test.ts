import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readImageDimensions } from '../../src/lib/image-size';

const file = (name: string) => path.join(process.cwd(), 'public', name);

describe('readImageDimensions', () => {
  it('reads PNG dimensions', () => {
    expect(readImageDimensions(file('images/wombat-og.png'))).toEqual({
      width: 1200,
      height: 630,
      type: 'image/png',
    });
  });

  it('reads JPEG dimensions', () => {
    expect(readImageDimensions(file('images/staff/artem.jpg'))).toEqual({
      width: 400,
      height: 400,
      type: 'image/jpeg',
    });
  });

  it('reads WebP dimensions', () => {
    expect(readImageDimensions(file('images/wombat-face-64.webp'))).toEqual({
      width: 64,
      height: 64,
      type: 'image/webp',
    });
  });

  it('returns null for a missing file', () => {
    expect(readImageDimensions(file('images/does-not-exist.png'))).toBeNull();
  });

  it('returns null for a non-image file', () => {
    expect(readImageDimensions(path.join(process.cwd(), 'package.json'))).toBeNull();
  });
});

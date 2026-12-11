import { describe, expect, it } from 'vitest';
import {
  DISPLAY_FONT_FAMILY,
  MONO_FONT_FAMILY,
  SANS_FONT_FAMILY,
  SERIF_FONT_FAMILY,
} from './fonts';

describe('theme fonts', () => {
  it('uses Newsreader as the display serif family', () => {
    expect(DISPLAY_FONT_FAMILY).toBe(SERIF_FONT_FAMILY);
    expect(DISPLAY_FONT_FAMILY.startsWith("'Newsreader'")).toBe(true);
    expect(DISPLAY_FONT_FAMILY).not.toContain('cursive');
  });

  it('uses Inter for sans and JetBrains Mono for monospace', () => {
    expect(SANS_FONT_FAMILY.startsWith("'Inter'")).toBe(true);
    expect(MONO_FONT_FAMILY.startsWith("'JetBrains Mono'")).toBe(true);
  });
});

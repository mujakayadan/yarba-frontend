import type { SectionEntry } from '../../types/portfolio';

export function bulletHint(value: string): string | undefined {
  const text = value.trim();
  if (!text) return undefined;
  if (text.includes('\n'))
    return 'Check line breaks. Split separate achievements and join wrapped lines.';
  if (text.length > 150 || /[.!?]\s+\p{Lu}.{10,}[.!?]\s+\p{Lu}/u.test(text)) {
    return 'This may wrap past two lines. Aim for one action and its result in about 150 characters. Keep important context and numbers.';
  }
  return undefined;
}

export function bulletLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^(?:[•▪*-]|\d+[.)])\s+/, '')
        .trim()
    )
    .filter(Boolean);
}

export function splitBullet(
  entry: SectionEntry,
  index: number,
  lines: string[]
): Partial<SectionEntry> {
  const bullets = [...entry.bullets];
  bullets.splice(index, 1, ...lines);
  const ids = entry.bullet_ids;
  if (!ids || index >= ids.length) return { bullets };
  // New fragments need their own IDs so later bullets keep their original evidence.
  const bullet_ids = [...ids];
  bullet_ids.splice(
    index + 1,
    0,
    ...lines.slice(1).map(() => crypto.randomUUID().replaceAll('-', ''))
  );
  return { bullets, bullet_ids };
}

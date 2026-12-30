import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { createEmptySection } from '../../types/portfolio';
import { bulletHint, bulletLines, splitBullet } from '../sections/bulletGuidance';
import { PortfolioDocumentTips } from './PortfolioDocumentTips';
import { PortfolioImportReview } from './PortfolioImportReview';

function Review() {
  const [sections, setSections] = useState(() => {
    const section = createEmptySection('Experience', 'timeline', 0);
    section.entries[0].bullets = ['Built tools. '.repeat(17)];
    return [section];
  });
  return <PortfolioImportReview sections={sections} onChange={setSections} />;
}

describe('portfolio guidance', () => {
  it('shows a concrete example and allows a paragraph to be edited before saving', () => {
    render(
      <>
        <PortfolioDocumentTips />
        <Review />
      </>
    );
    expect(screen.getByText(/How to break up a paragraph/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('One long');
    fireEvent.click(screen.getByRole('button', { name: 'Edit before saving' }));
    const bullet = screen.getByRole('textbox', { name: 'Bullet 1' });
    expect(bullet).toHaveValue('Built tools. '.repeat(17));
    fireEvent.change(bullet, { target: { value: 'Reduced latency by 5.2%.\nAdded checks.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Split into 2 rows' }));
    expect(screen.getByRole('textbox', { name: 'Bullet 2' })).toHaveValue('Added checks.');
    expect(screen.getByRole('status')).not.toHaveTextContent('long');
    fireEvent.click(screen.getByRole('button', { name: 'Preview sections' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit before saving' }));
    expect(screen.getByRole('textbox', { name: 'Bullet 1' })).toHaveValue(
      'Reduced latency by 5.2%.'
    );
  });
  it('offers explicit choices for pasted lists', () => {
    render(<Review />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit before saving' }));
    const input = screen.getByRole('textbox', { name: 'Add bullet or course' });
    fireEvent.change(input, { target: { value: '• Built APIs\n- Added tests' } });
    expect(screen.getByRole('button', { name: 'Add as one' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add 2 bullets' }));
    expect(screen.getByRole('textbox', { name: 'Bullet 3' })).toHaveValue('Added tests');
    expect(input).toHaveValue('');
  });
  it('keeps decimal values and existing IDs aligned across a split', () => {
    const entry = createEmptySection('Work', 'timeline', 0).entries[0];
    entry.bullets = ['a', 'b'];
    entry.bullet_ids = ['first', 'last'];
    const lines = bulletLines('1. Reduced latency 2.5%.\r\n\r\n- Built v1.2.');
    const patch = splitBullet(entry, 0, lines);
    expect(patch.bullets).toEqual(['Reduced latency 2.5%.', 'Built v1.2.', 'b']);
    expect(patch.bullet_ids).toEqual(['first', expect.stringMatching(/^[0-9a-f]{32}$/), 'last']);
    expect(entry.bullet_ids).toEqual(['first', 'last']);
    expect(bulletHint('Built v1.2. Reduced latency by 2.5%.')).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import {
  DOCUMENT_MAX_BYTES,
  IMAGE_MAX_BYTES,
  isDocumentFile,
  isImageFile,
  MAX_PORTFOLIO_UPLOAD_FILES,
  validateDocumentFile,
  validateDocumentFiles,
  validateImageFile,
} from './uploadFiles';

describe('uploadFiles', () => {
  it('accepts PDF and DOCX documents by mime or extension', () => {
    expect(isDocumentFile({ name: 'resume.pdf', type: 'application/pdf' })).toBe(true);
    expect(
      isDocumentFile({
        name: 'cv.docx',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
    ).toBe(true);
    expect(isDocumentFile({ name: 'notes.pdf', type: '' })).toBe(true);
    expect(isDocumentFile({ name: 'photo.png', type: 'image/png' })).toBe(false);
  });

  it('rejects empty, oversized, and unsupported documents', () => {
    expect(validateDocumentFile({ name: 'resume.pdf', type: 'application/pdf', size: 1200 })).toBe(
      null
    );
    expect(validateDocumentFile({ name: 'notes.txt', type: 'text/plain', size: 12 })).toBe(
      'Please choose a PDF or DOCX file.'
    );
    expect(validateDocumentFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 })).toBe(
      'That file is empty. Please choose another one.'
    );
    expect(
      validateDocumentFile({
        name: 'huge.pdf',
        type: 'application/pdf',
        size: DOCUMENT_MAX_BYTES + 1,
      })
    ).toBe('That file is larger than 10 MB. Please choose a smaller PDF or DOCX.');
  });

  it('accepts common image types and enforces the 5 MB cap', () => {
    expect(isImageFile({ name: 'avatar.jpg', type: 'image/jpeg' })).toBe(true);
    expect(isImageFile({ name: 'avatar.PNG', type: '' })).toBe(true);
    expect(validateImageFile({ name: 'avatar.jpg', type: 'image/jpeg', size: 2048 })).toBe(null);
    expect(validateImageFile({ name: 'resume.pdf', type: 'application/pdf', size: 2048 })).toBe(
      'Please choose a JPG, PNG, WEBP, or GIF image.'
    );
    expect(
      validateImageFile({
        name: 'huge.png',
        type: 'image/png',
        size: IMAGE_MAX_BYTES + 1,
      })
    ).toBe('That image is larger than 5 MB. Please choose a smaller photo.');
  });

  it('validates batches against file count, dedupes, and 25 MB total cap', () => {
    const fileA = new File(['abc'], 'resume.pdf', {
      type: 'application/pdf',
      lastModified: 100,
    });
    const fileB = new File(['def'], 'transcript.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      lastModified: 200,
    });
    const bad = new File(['txt'], 'notes.txt', { type: 'text/plain', lastModified: 300 });

    const first = validateDocumentFiles([fileA, fileA, fileB, bad]);
    expect(first.valid).toHaveLength(2);
    expect(first.errors).toEqual(['notes.txt: Please choose a PDF or DOCX file.']);

    const many = Array.from(
      { length: MAX_PORTFOLIO_UPLOAD_FILES + 2 },
      (_, idx) =>
        new File(['x'], `doc-${idx}.pdf`, {
          type: 'application/pdf',
          lastModified: idx + 1,
        })
    );
    const capped = validateDocumentFiles(many);
    expect(capped.valid).toHaveLength(MAX_PORTFOLIO_UPLOAD_FILES);
    expect(capped.errors[0]).toContain(`up to ${MAX_PORTFOLIO_UPLOAD_FILES} documents`);

    const largeA = {
      name: 'a.pdf',
      type: 'application/pdf',
      size: 9 * 1024 * 1024,
      lastModified: 1,
    } as File;
    const largeB = {
      name: 'b.pdf',
      type: 'application/pdf',
      size: 9 * 1024 * 1024,
      lastModified: 2,
    } as File;
    const largeC = {
      name: 'c.pdf',
      type: 'application/pdf',
      size: 9 * 1024 * 1024,
      lastModified: 3,
    } as File;
    const totalCheck = validateDocumentFiles([largeA, largeB, largeC]);
    expect(totalCheck.valid).toHaveLength(2);
    expect(totalCheck.errors).toEqual([
      'c.pdf: Adding this file would exceed the 25 MB total upload limit.',
    ]);
  });
});

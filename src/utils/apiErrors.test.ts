import { describe, expect, it } from 'vitest';
import {
  ApiRequestError,
  extractApiErrorMessage,
  extractBlobErrorMessage,
  isLikelyInternalError,
} from './apiErrors';

describe('apiErrors sanitization', () => {
  it('hides backend details on HTTP 5xx responses', () => {
    const err = {
      response: {
        status: 500,
        data: {
          detail: 'litellm.JSONSchemaValidationError: model=, returned an invalid response={',
        },
      },
      message: 'Request failed with status code 500',
    };

    expect(extractApiErrorMessage(err, 'Failed to create resume.')).toBe(
      'Failed to create resume.'
    );
  });

  it('hides technical exception strings even on 4xx responses', () => {
    const err = {
      response: {
        status: 400,
        data: { detail: 'Traceback (most recent call last): pymongo.errors.OperationFailure' },
      },
    };

    expect(extractApiErrorMessage(err, 'Invalid request.')).toBe('Invalid request.');
  });

  it('preserves clean user-facing 4xx messages and strips FastAPI loc prefixes', () => {
    expect(
      extractApiErrorMessage(
        {
          response: {
            status: 400,
            data: { detail: 'Please provide a job description.' },
          },
        },
        'Fallback'
      )
    ).toBe('Please provide a job description.');

    expect(
      extractApiErrorMessage(
        {
          response: {
            status: 422,
            data: { detail: [{ loc: ['body', 'file'], msg: 'Field required' }] },
          },
        },
        'Fallback'
      )
    ).toBe('file: Field required');
  });

  it('never leaks raw JSON objects or Axios status text', () => {
    expect(
      extractApiErrorMessage(
        {
          response: { status: 400, data: { detail: { raw: 'internal_object' } } },
          message: 'Request failed with status code 400',
        },
        'Could not process request.'
      )
    ).toBe('Could not process request.');
    expect(isLikelyInternalError('{"detail":"boom"}')).toBe(true);
    expect(isLikelyInternalError('<html><body>502 Bad Gateway</body></html>')).toBe(true);
  });

  it('sanitizes blob error responses for 5xx, HTML, and valid 4xx JSON', async () => {
    const serverBlob = new Blob([JSON.stringify({ detail: 'pdflatex failed at /tmp/x.tex' })]);
    expect(await extractBlobErrorMessage(serverBlob, 500, 'Failed to load PDF.')).toBe(
      'Failed to load PDF.'
    );

    const htmlBlob = new Blob(['<html><body>502 Bad Gateway</body></html>']);
    expect(await extractBlobErrorMessage(htmlBlob, 400, 'Failed to load PDF.')).toBe(
      'Failed to load PDF.'
    );

    const clientBlob = new Blob([JSON.stringify({ detail: 'Resume has no content yet.' })]);
    expect(await extractBlobErrorMessage(clientBlob, 400, 'Failed to load PDF.')).toBe(
      'Resume has no content yet.'
    );

    expect(
      extractApiErrorMessage(new ApiRequestError('Internal', { status: 503 }), 'Try again.')
    ).toBe('Try again.');
  });

  it('returns a friendly message on request timeout', () => {
    expect(
      extractApiErrorMessage(
        { code: 'ECONNABORTED', message: 'timeout of 30000ms exceeded' },
        'Failed to create resume.'
      )
    ).toBe('The request timed out. Please try again.');
  });
});

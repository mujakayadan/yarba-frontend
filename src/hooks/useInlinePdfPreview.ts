import { useCallback, useEffect, useState } from 'react';
import { extractApiErrorMessage } from '../utils/apiErrors';

const revokeIfBlobUrl = (url: string | null) => {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};

export const useInlinePdfPreview = () => {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      revokeIfBlobUrl(pdfUrl);
    };
  }, [pdfUrl]);

  const loadPdf = useCallback(async (fetchBlob: () => Promise<Blob>) => {
    setLoading(true);
    setError(null);
    try {
      const blob = await fetchBlob();
      const nextUrl = URL.createObjectURL(blob);
      setPdfUrl((prev) => {
        revokeIfBlobUrl(prev);
        return nextUrl;
      });
      setPageNumber(1);
      setNumPages(null);
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to load PDF preview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const onDocumentLoadSuccess = useCallback(({ numPages: total }: { numPages: number }) => {
    setNumPages(total);
    setPageNumber(1);
  }, []);

  const previousPage = useCallback(() => {
    setPageNumber((current) => Math.max(1, current - 1));
  }, []);

  const nextPage = useCallback(() => {
    setPageNumber((current) => (numPages ? Math.min(numPages, current + 1) : current + 1));
  }, [numPages]);

  return {
    pdfUrl,
    loading,
    error,
    pageNumber,
    numPages,
    loadPdf,
    onDocumentLoadSuccess,
    previousPage,
    nextPage,
  };
};

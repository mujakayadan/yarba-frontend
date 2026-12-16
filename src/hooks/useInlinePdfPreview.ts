import { useCallback, useEffect, useRef, useState } from 'react';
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
  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      revokeIfBlobUrl(pdfUrl);
    };
  }, [pdfUrl]);

  const resetPreview = useCallback(() => {
    requestIdRef.current += 1;
    setPdfUrl((prev) => {
      revokeIfBlobUrl(prev);
      return null;
    });
    setError(null);
    setLoading(false);
    setPageNumber(1);
    setNumPages(null);
  }, []);

  const loadPdf = useCallback(async (fetchBlob: () => Promise<Blob>) => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const blob = await fetchBlob();
      if (requestId !== requestIdRef.current) {
        return;
      }
      const nextUrl = URL.createObjectURL(blob);
      setPdfUrl((prev) => {
        revokeIfBlobUrl(prev);
        return nextUrl;
      });
      setPageNumber(1);
      setNumPages(null);
    } catch (err: unknown) {
      if (requestId === requestIdRef.current) {
        setError(extractApiErrorMessage(err, 'Failed to load PDF preview.'));
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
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
    resetPreview,
    onDocumentLoadSuccess,
    previousPage,
    nextPage,
  };
};

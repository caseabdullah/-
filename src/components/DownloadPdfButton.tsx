import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Download } from 'lucide-react';
import type {
  ConceptMapData,
  ExplanationData,
  PdfQuizResult,
} from '../types';
import { exportStudyPdf } from '../utils/exportPdf';

interface DownloadPdfButtonProps {
  explanation: ExplanationData;
  conceptMap?: ConceptMapData | null;
  quizResult?: PdfQuizResult | null;
  disabled?: boolean;
  fullWidthOnMobile?: boolean;
}

export function DownloadPdfButton({
  explanation,
  conceptMap,
  quizResult,
  disabled = false,
  fullWidthOnMobile = true,
}: DownloadPdfButtonProps) {
  const [exporting, setExporting] = useState(false);
  const [savedFile, setSavedFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleDownload = () => {
    if (exporting || disabled) return;
    setExporting(true);
    setError(null);
    setSavedFile(null);

    // Yield one frame so the button updates to "Creating PDF..." on mobile devices
    window.setTimeout(() => {
      try {
        const filename = exportStudyPdf({
          explanation,
          conceptMap,
          quizResult,
        });
        setSavedFile(filename);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setSavedFile(null), 4000);
      } catch (err) {
        console.error('[DownloadPdfButton] failed:', err);
        setError('Could not create the PDF on this device. Please try again.');
      } finally {
        setExporting(false);
      }
    }, 20);
  };

  return (
    <div className={fullWidthOnMobile ? 'w-full sm:w-auto' : 'w-auto'}>
      <button
        type="button"
        onClick={handleDownload}
        disabled={disabled || exporting}
        className={[
          'btn-chunky-secondary min-h-[54px] px-6 rounded-xl font-display text-[15px] sm:text-[16px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-65 disabled:cursor-wait cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0',
          fullWidthOnMobile ? 'w-full sm:w-auto' : '',
        ].join(' ')}
      >
        {savedFile ? (
          <Check className="w-4 h-4 stroke-[2.6] text-correct" aria-hidden="true" />
        ) : (
          <Download className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
        )}
        <span>
          {exporting
            ? 'Creating PDF...'
            : savedFile
              ? 'PDF saved'
              : 'Download PDF'}
        </span>
      </button>

      {savedFile && (
        <p
          role="status"
          aria-live="polite"
          className="mt-1.5 text-xs font-semibold text-correct break-all"
        >
          Saved {savedFile}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-1.5 inline-flex items-start gap-1.5 text-xs font-semibold text-wrong"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

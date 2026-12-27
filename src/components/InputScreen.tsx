import { FormEvent, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Upload, FileText, X, Loader2 } from 'lucide-react';
import type { StudyLanguage } from '../types';
import {
  DoodleBooks,
  DoodleLightbulb,
  DoodlePencil,
  DoodleStar,
  StudentWithBooksIllustration,
  ThinkingCharacterIllustration,
} from './Illustrations';

const SAMPLE_TOPICS = [
  'Deadlock',
  'Photosynthesis',
  'Opportunity cost',
  'TCP vs UDP',
];

const MAX_TOPIC_LENGTH = 6000;

interface InputScreenProps {
  topic: string;
  language: StudyLanguage;
  loading: boolean;
  error: string | null;
  onErrorChange: (error: string | null) => void;
  onTopicChange: (value: string) => void;
  onLanguageChange: (language: StudyLanguage) => void;
  onLanguageInteracted: () => void;
  onSubmit: () => void;
  onSampleClick: (sample: string) => void;
}

export function InputScreen({
  topic,
  language,
  loading,
  error,
  onErrorChange,
  onTopicChange,
  onLanguageChange,
  onLanguageInteracted,
  onSubmit,
  onSampleClick,
}: InputScreenProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [truncationNotice, setTruncationNotice] = useState(false);

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  const handleSampleSelect = (sample: string) => {
    onSampleClick(sample);
    textareaRef.current?.focus();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    onErrorChange(null);
    setTruncationNotice(false);

    if (file.size > 5 * 1024 * 1024) {
      onErrorChange('File is too large. Maximum allowed file size is 5 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploadingFile(true);
    try {
      const response = await fetch('/api/upload-extract', {
        method: 'POST',
        body: formData,
      });

      const textData = await response.text();
      let data: any = null;
      try {
        data = textData ? JSON.parse(textData) : null;
      } catch {
        data = null;
      }

      if (!response.ok) {
        throw new Error(data?.error || `Upload failed (${response.status}). Please try again.`);
      }

      onTopicChange(data.text);
      setUploadedFileName(data.fileName);
      setTruncationNotice(Boolean(data.truncated));
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : 'Could not read file. Please try another file.';
      onErrorChange(msg);
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = () => {
    setUploadedFileName(null);
    setTruncationNotice(false);
    onErrorChange(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="animate-page-settle space-y-6 sm:space-y-8">
      {/* Hero with student-with-books illustration */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-8">
        <div className="min-w-0 flex-1 max-w-xl">
          <div className="flex items-center gap-2 mb-2.5 text-xs font-bold text-accent-text">
            <DoodleLightbulb className="w-5 h-5 shrink-0" />
            <span>Night-before exam helper</span>
          </div>

          <h1 className="font-display text-[clamp(2rem,6vw,3.15rem)] font-bold leading-[1.08] tracking-[-0.015em] text-ink">
            Understand{' '}
            <span className="marker-highlight">any topic</span>{' '}
            the easy way.
          </h1>

          <p className="mt-3.5 text-base sm:text-[17px] leading-relaxed text-ink-soft font-medium max-w-[54ch]">
            Type a topic, paste tough textbook notes, or upload a PDF, DOCX, or TXT file. Get a short explanation with an everyday Pakistani example, then check yourself with five quick questions.
          </p>
        </div>

        <div className="shrink-0 w-[164px] sm:w-[215px] md:w-[250px] self-start sm:self-center">
          <StudentWithBooksIllustration className="w-full h-auto block" />
        </div>
      </div>

      {/* Friendly thinking character while generating */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="study-card rounded-2xl p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 animate-page-settle"
        >
          <div className="w-[116px] sm:w-[140px] shrink-0">
            <ThinkingCharacterIllustration className="w-full h-auto block" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink leading-snug">
              Making it super simple...
            </h2>
            <p className="mt-1.5 text-[15px] text-ink-soft leading-relaxed">
              Writing your {language} notes with an everyday Pakistani example and 3 key points.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleFormSubmit} noValidate className="space-y-5 sm:space-y-6">
        {/* Step 1: Topic / Notes input card */}
        <div className="study-card rounded-2xl p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <label
              htmlFor="topic-input"
              className="font-display text-base sm:text-lg font-semibold text-ink inline-flex items-center gap-2"
            >
              <DoodleBooks className="w-6 h-6 shrink-0" />
              <span>1. What do you want to learn?</span>
            </label>

            <div className="flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="hidden"
                onChange={handleFileChange}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading || uploadingFile}
                className="btn-option-press min-h-[38px] px-3.5 rounded-xl border-2 border-rule-strong bg-paper-sheet text-ink text-xs font-bold inline-flex items-center gap-1.5 hover:border-accent cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors shadow-[0_2px_0_var(--card-lip)]"
              >
                {uploadingFile ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-accent-text shrink-0" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-accent-text shrink-0" />
                )}
                <span>{uploadingFile ? 'Extracting...' : 'Upload file'}</span>
              </button>

              <span className="text-xs font-mono font-medium tabular-nums text-ink-muted">
                {topic.length.toLocaleString()} / {MAX_TOPIC_LENGTH.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Uploaded file badge / status */}
          {uploadedFileName && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-accent/40 bg-accent-soft/50 px-3.5 py-2.5 text-xs font-semibold text-ink animate-page-settle">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-accent-text shrink-0" />
                <span className="truncate max-w-[240px] sm:max-w-[360px] font-bold">
                  {uploadedFileName}
                </span>
                <span className="text-ink-muted font-medium">· Extracted to text area</span>
              </div>
              <button
                type="button"
                onClick={handleRemoveFile}
                disabled={loading || uploadingFile}
                className="w-6 h-6 rounded-full bg-paper-sheet border border-rule hover:border-wrong hover:text-wrong text-ink-muted inline-flex items-center justify-center cursor-pointer transition-colors"
                title="Remove file"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Truncation notice */}
          {truncationNotice && (
            <div className="mb-3 rounded-xl border-2 border-accent/40 bg-accent-soft/30 px-3.5 py-2 text-xs font-semibold text-ink-soft animate-page-settle">
              File was longer than 6,000 characters. Showing the first 6,000 characters.
            </div>
          )}

          <textarea
            ref={textareaRef}
            id="topic-input"
            name="topic"
            value={topic}
            onChange={(event) => onTopicChange(event.target.value)}
            maxLength={MAX_TOPIC_LENGTH}
            rows={5}
            disabled={loading || uploadingFile}
            placeholder="Type a topic like deadlock or photosynthesis, upload a PDF/DOCX/TXT file, or paste notes from your textbook."
            className="w-full min-h-[144px] resize-y rounded-xl border-2 border-rule-strong bg-paper-input px-4 py-3.5 text-base font-medium leading-relaxed text-ink placeholder:text-ink-muted/85 focus:outline-none focus:border-accent focus:ring-3 focus:ring-accent/20 disabled:opacity-65 transition-colors"
          />

          <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs sm:text-sm text-ink-muted font-semibold">
            <span className="inline-flex items-center gap-1">
              <DoodleStar className="w-4 h-4 shrink-0" />
              <span>Try:</span>
            </span>
            {SAMPLE_TOPICS.map((sample, index) => (
              <span key={sample} className="inline-flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={loading || uploadingFile}
                  onClick={() => handleSampleSelect(sample)}
                  className="text-ink underline decoration-rule-strong decoration-2 underline-offset-4 hover:text-accent-text hover:decoration-accent min-h-[34px] inline-flex items-center cursor-pointer disabled:opacity-50 font-bold transition-colors"
                >
                  {sample}
                </button>
                {index < SAMPLE_TOPICS.length - 1 && (
                  <span aria-hidden="true" className="text-rule-strong">
                    ·
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Step 2: Language selection */}
        <div className="study-card rounded-2xl p-4 sm:p-6">
          <fieldset disabled={loading || uploadingFile} className="m-0 p-0 border-0 min-w-0">
            <legend className="font-display text-base sm:text-lg font-semibold text-ink mb-3 inline-flex items-center gap-2">
              <DoodlePencil className="w-6 h-6 shrink-0" />
              <span>2. Choose your language</span>
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['English', 'Urdu'] as StudyLanguage[]).map((option) => {
                const isSelected = language === option;
                const helper =
                  option === 'English'
                    ? 'Plain, friendly English with no textbook jargon.'
                    : 'سلیس اردو رسم الخط میں آسان وضاحت۔';

                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      onLanguageChange(option);
                      onLanguageInteracted();
                    }}
                    className={[
                      'btn-option-press min-h-[68px] w-full text-left px-4 py-3.5 rounded-xl border-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                      isSelected
                        ? 'bg-accent-soft border-accent text-ink shadow-[0_3px_0_var(--accent-primary)]'
                        : 'bg-paper-input border-rule-strong text-ink-soft hover:border-accent/60 hover:text-ink shadow-[0_3px_0_var(--card-lip)]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={['text-[17px] font-bold text-ink', option === 'Urdu' ? 'font-[family-name:var(--font-urdu)]' : 'font-display'].join(' ')}>
                        {option === 'Urdu' ? 'اردو' : option}
                      </span>
                      {isSelected && (
                        <span className="text-xs font-extrabold text-accent-text">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-[13px] text-ink-muted font-medium mt-0.5 leading-snug">
                      {helper}
                    </p>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border-2 border-wrong/50 bg-wrong-bg px-4 py-3.5 text-sm font-semibold text-wrong"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed min-w-0 break-words">{error}</p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={loading || uploadingFile}
            className="btn-chunky w-full sm:w-auto min-h-[54px] px-8 rounded-xl font-display text-[17px] font-bold inline-flex items-center justify-center gap-2.5 disabled:opacity-70 disabled:cursor-wait cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
          >
            <span>{loading ? 'Explaining...' : 'Explain this topic'}</span>
            {!loading && <ArrowRight className="w-5 h-5 stroke-[2.6]" aria-hidden="true" />}
          </button>

          <span className="text-xs sm:text-[13px] font-semibold text-ink-muted">
            No login needed · Saves your theme preference automatically.
          </span>
        </div>
      </form>
    </div>
  );
}

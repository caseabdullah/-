import { AlertCircle, ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import type {
  ConceptMapData,
  ExplanationData,
  PdfQuizResult,
  StudyLanguage,
} from '../types';
import { renderHighlightedText } from '../utils/highlight';
import { ConceptMap } from './ConceptMap';
import { DownloadPdfButton } from './DownloadPdfButton';
import {
  DoodleBooks,
  DoodleLightbulb,
  DoodleStar,
  ThinkingCharacterIllustration,
} from './Illustrations';

interface ExplanationScreenProps {
  explanation: ExplanationData;
  conceptMap: ConceptMapData | null;
  quizResult: PdfQuizResult | null;
  loadingConceptMap: boolean;
  conceptMapError: string | null;
  simplifying: boolean;
  switchingLanguage: boolean;
  loadingQuiz: boolean;
  error: string | null;
  onRetryConceptMap: () => void;
  onSimplerClick: () => void;
  onSwitchLanguage: (nextLanguage: StudyLanguage) => void;
  onStartQuiz: () => void;
  onEditTopic: () => void;
  onClearError: () => void;
}

export function ExplanationScreen({
  explanation,
  conceptMap,
  quizResult,
  loadingConceptMap,
  conceptMapError,
  simplifying,
  switchingLanguage,
  loadingQuiz,
  error,
  onRetryConceptMap,
  onSimplerClick,
  onSwitchLanguage,
  onStartQuiz,
  onEditTopic,
  onClearError,
}: ExplanationScreenProps) {
  const isBusy = simplifying || switchingLanguage || loadingQuiz;
  const alternateLanguage: StudyLanguage =
    explanation.language === 'English' ? 'Urdu' : 'English';

  const modeLabel =
    explanation.mode === 'simpler' ? 'Extra simple' : 'Simple explanation';

  const busyHeading = simplifying
    ? 'Making it even simpler...'
    : switchingLanguage
      ? `Switching to ${alternateLanguage}...`
      : 'Writing your 5-question quiz...';

  const busyDetail = simplifying
    ? 'Rewriting the idea in easier words with a fresh everyday example.'
    : switchingLanguage
      ? 'Keeping the same clarity in your chosen language.'
      : 'Every question comes only from the explanation above.';

  return (
    <div className="animate-page-settle space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onEditTopic}
          disabled={isBusy}
          className="min-h-[42px] inline-flex items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-accent-text cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>Edit topic</span>
        </button>

        <button
          type="button"
          onClick={() => onSwitchLanguage(alternateLanguage)}
          disabled={isBusy}
          className="min-h-[42px] inline-flex items-center gap-1.5 text-sm font-bold text-ink-soft underline decoration-rule-strong decoration-2 underline-offset-4 hover:text-accent-text hover:decoration-accent cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
        >
          <span>
            {switchingLanguage ? 'Switching...' : `Read in ${alternateLanguage}`}
          </span>
        </button>
      </div>

      {/* Main explanation card */}
      <article className="study-card rounded-2xl p-5 sm:p-8 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-ink-muted mb-2.5">
          <span>{explanation.language}</span>
          <span aria-hidden="true">·</span>
          <span>{modeLabel}</span>
          <span aria-hidden="true">·</span>
          <span>3 key points</span>
        </div>

        <div className="flex items-start justify-between gap-3">
          <h1 className="font-display text-[clamp(1.75rem,5vw,2.5rem)] font-bold leading-[1.12] tracking-[-0.015em] text-ink break-words">
            {explanation.title}
          </h1>
          <DoodleStar className="w-7 h-7 shrink-0 hidden sm:block mt-1" />
        </div>

        {/* Short simple explanation */}
        <div className="mt-4 sm:mt-5 text-base sm:text-[17px] font-medium leading-[1.72] text-ink max-w-[66ch] break-words">
          {renderHighlightedText(explanation.summary, explanation.keyTerms)}
        </div>

        <hr className="my-6 border-0 border-t-2 border-dashed border-rule" />

        {/* One everyday Pakistani example */}
        <section aria-labelledby="example-heading">
          <div
            id="example-heading"
            className="flex items-center gap-2 text-xs sm:text-sm font-display font-bold text-accent-text mb-2.5"
          >
            <DoodleLightbulb className="w-5 h-5 shrink-0" />
            <span>Everyday example — {explanation.exampleTitle}</span>
          </div>
          <div className="rounded-xl bg-paper-muted border-2 border-rule px-4 py-4 sm:px-5 text-[15px] sm:text-base font-medium leading-[1.7] text-ink max-w-[66ch] break-words">
            {renderHighlightedText(explanation.example, explanation.keyTerms)}
          </div>
        </section>

        <hr className="my-6 border-0 border-t-2 border-dashed border-rule" />

        {/* 3 key points */}
        <section aria-labelledby="keypoints-heading">
          <h2
            id="keypoints-heading"
            className="font-display text-lg sm:text-xl font-bold text-ink mb-3 inline-flex items-center gap-2"
          >
            <DoodleBooks className="w-6 h-6 shrink-0" />
            <span>3 key points to remember</span>
          </h2>

          <ol className="m-0 p-0 list-none divide-y-2 divide-rule/75">
            {explanation.keyPoints.map((point, index) => (
              <li
                key={index}
                className="py-3.5 first:pt-1.5 last:pb-1 flex items-start gap-3.5 min-w-0"
              >
                <span className="shrink-0 w-8 h-8 rounded-lg bg-accent-soft border border-accent/40 font-mono text-xs font-semibold tabular-nums text-accent-text flex items-center justify-center mt-0.5">
                  0{index + 1}
                </span>
                <p className="text-[15px] sm:text-base font-medium leading-[1.65] text-ink min-w-0 break-words pt-0.5">
                  {renderHighlightedText(point, explanation.keyTerms, 4)}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </article>

      {/* Concept Map / Step-by-Step Flowchart below the explanation */}
      <ConceptMap
        data={conceptMap}
        loading={loadingConceptMap}
        error={conceptMapError}
        language={explanation.language}
        onRetry={onRetryConceptMap}
      />

      {/* Thinking character shown during simplify / switch / quiz generation */}
      {isBusy && (
        <div
          role="status"
          aria-live="polite"
          className="study-card rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 animate-page-settle"
        >
          <div className="w-[104px] sm:w-[126px] shrink-0">
            <ThinkingCharacterIllustration className="w-full h-auto block" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink leading-snug">
              {busyHeading}
            </h2>
            <p className="mt-1 text-sm sm:text-[15px] text-ink-soft leading-relaxed">
              {busyDetail}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border-2 border-wrong/50 bg-wrong-bg px-4 py-3.5 text-sm font-semibold text-wrong"
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed break-words">{error}</p>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="text-xs font-extrabold underline underline-offset-4 cursor-pointer min-h-[34px] whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Chunky primary actions */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-start gap-3 pt-1">
        <button
          type="button"
          onClick={onStartQuiz}
          disabled={isBusy}
          className="btn-chunky w-full sm:w-auto min-h-[54px] px-8 rounded-xl font-display text-[17px] font-bold inline-flex items-center justify-center gap-2.5 disabled:opacity-70 disabled:cursor-wait cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
        >
          <span>{loadingQuiz ? 'Preparing quiz...' : 'Take the quiz'}</span>
          {!loadingQuiz && <ArrowRight className="w-5 h-5 stroke-[2.6]" aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={onSimplerClick}
          disabled={isBusy}
          className="btn-chunky-secondary w-full sm:w-auto min-h-[54px] px-7 rounded-xl font-display text-[16px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-65 disabled:cursor-wait cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`w-4 h-4 stroke-[2.5] ${simplifying ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{simplifying ? 'Simplifying...' : 'Simpler please'}</span>
        </button>

        <DownloadPdfButton
          explanation={explanation}
          conceptMap={conceptMap}
          quizResult={quizResult}
          disabled={isBusy}
        />
      </div>

      <p className="text-xs sm:text-[13px] font-medium text-ink-muted leading-relaxed">
        The 5-question quiz is built only from this explanation above.
        {explanation.mode === 'standard'
          ? ' Still feels heavy? Tap “Simpler please” for easier words.'
          : ' Rewritten in easier words — tap “Simpler please” again if you want another take.'}
        {quizResult
          ? ` Your PDF will also include your ${quizResult.score}/${quizResult.total} quiz score and weak points.`
          : ' Your PDF exports as clean white A4 notes.'}
      </p>
    </div>
  );
}

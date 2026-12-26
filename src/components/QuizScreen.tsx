import { ArrowLeft, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import type { QuizQuestion, StudyLanguage } from '../types';
import { DoodleStar } from './Illustrations';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

interface QuizScreenProps {
  topicTitle: string;
  language: StudyLanguage;
  question: QuizQuestion;
  questionIndex: number;
  totalQuestions: number;
  selectedIndex: number | null;
  onSelectOption: (optionIndex: number) => void;
  onNext: () => void;
  onBackToExplanation: () => void;
}

export function QuizScreen({
  topicTitle,
  language,
  question,
  questionIndex,
  totalQuestions,
  selectedIndex,
  onSelectOption,
  onNext,
  onBackToExplanation,
}: QuizScreenProps) {
  const hasAnswered = selectedIndex !== null;
  const isCorrect = hasAnswered && selectedIndex === question.correctIndex;
  const isLastQuestion = questionIndex === totalQuestions - 1;
  const completedCount = questionIndex + (hasAnswered ? 1 : 0);
  const progressPercent = Math.round((completedCount / totalQuestions) * 100);

  return (
    <div className="animate-page-settle space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToExplanation}
          className="min-h-[42px] inline-flex items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-accent-text cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>Back to notes</span>
        </button>

        <span className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-accent-text">
          Question {questionIndex + 1} of {totalQuestions}
        </span>
      </div>

      {/* Prominent lively quiz progress bar */}
      <div className="space-y-1.5">
        <div
          className="w-full h-3.5 rounded-full bg-paper-muted border-2 border-rule overflow-hidden p-0.5"
          role="progressbar"
          aria-valuenow={completedCount}
          aria-valuemin={0}
          aria-valuemax={totalQuestions}
          aria-label={`Quiz progress: question ${questionIndex + 1} of ${totalQuestions}`}
        >
          <div
            className="h-full rounded-full bg-accent transition-transform duration-300 ease-out origin-left"
            style={{
              transform: `scaleX(${Math.max(0.08, progressPercent / 100)})`,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
          <span>
            {completedCount} of {totalQuestions} answered
          </span>
          <span className="font-mono tabular-nums">{progressPercent}%</span>
        </div>
      </div>

      <article className="study-card rounded-2xl p-5 sm:p-8 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-ink-muted mb-3">
          <span className="truncate max-w-[200px] sm:max-w-none">{topicTitle}</span>
          <span aria-hidden="true">·</span>
          <span>{language}</span>
          <span aria-hidden="true">·</span>
          <span>From {question.sourceRef}</span>
        </div>

        <div className="flex items-start justify-between gap-3">
          <h1 className="font-display text-xl sm:text-[26px] font-bold leading-[1.28] text-ink break-words">
            {question.question}
          </h1>
          <DoodleStar className="w-6 h-6 shrink-0 hidden sm:block mt-1" />
        </div>

        <div className="mt-6 space-y-3" role="group" aria-label="Answer options">
          {question.options.map((option, index) => {
            const isSelected = selectedIndex === index;
            const isRightOption = index === question.correctIndex;

            let stateClass =
              'bg-paper-input border-rule-strong text-ink hover:border-accent hover:bg-accent-soft/50 shadow-[0_3px_0_var(--card-lip)] cursor-pointer';
            let badgeClass =
              'bg-paper-muted border-rule-strong text-ink';
            let statusLabel: string | null = null;

            if (hasAnswered) {
              if (isRightOption) {
                stateClass =
                  'bg-correct-bg border-correct text-ink shadow-[0_3px_0_var(--state-correct)] cursor-default';
                badgeClass =
                  'bg-correct border-correct text-white dark:text-[#141812]';
                statusLabel = isSelected ? 'Correct' : 'Right answer';
              } else if (isSelected && !isRightOption) {
                stateClass =
                  'bg-wrong-bg border-wrong text-ink shadow-[0_3px_0_var(--state-wrong)] cursor-default';
                badgeClass =
                  'bg-wrong border-wrong text-white dark:text-[#141812]';
                statusLabel = 'Your pick';
              } else {
                stateClass =
                  'bg-paper-sheet border-rule text-ink-muted opacity-65 cursor-default';
                badgeClass =
                  'bg-paper-muted border-rule text-ink-muted';
              }
            }

            return (
              <button
                key={index}
                type="button"
                disabled={hasAnswered}
                onClick={() => onSelectOption(index)}
                className={[
                  'btn-option-press w-full min-h-[60px] px-4 py-3.5 rounded-xl border-2 text-left flex items-start gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  stateClass,
                ].join(' ')}
              >
                <span
                  aria-hidden="true"
                  className={[
                    'shrink-0 w-8 h-8 rounded-lg border-2 font-mono text-xs font-semibold flex items-center justify-center mt-0.5',
                    hasAnswered && isRightOption
                      ? 'bg-correct border-correct text-white dark:text-[#141812]'
                      : hasAnswered && isSelected && !isRightOption
                        ? 'bg-wrong border-wrong text-white dark:text-[#141812]'
                        : badgeClass,
                  ].join(' ')}
                >
                  {OPTION_LETTERS[index]}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] sm:text-base font-semibold leading-snug break-words pt-0.5">
                    {option}
                  </span>
                  {statusLabel && (
                    <span
                      className={[
                        'mt-1.5 inline-flex items-center gap-1 text-xs font-extrabold',
                        isRightOption ? 'text-correct' : 'text-wrong',
                      ].join(' ')}
                    >
                      {isRightOption ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{statusLabel}</span>
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Immediate feedback after answering */}
        {hasAnswered && (
          <div
            role="status"
            aria-live="polite"
            className={[
              'mt-6 rounded-xl border-2 px-4 py-4 animate-page-settle',
              isCorrect
                ? 'bg-correct-bg border-correct/50'
                : 'bg-wrong-bg border-wrong/50',
            ].join(' ')}
          >
            <div className="flex items-center gap-2 font-display text-base font-bold">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-correct shrink-0" aria-hidden="true" />
                  <span className="text-correct">
                    {language === 'Urdu' ? 'بالکل درست جواب!' : 'Correct answer!'}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-wrong shrink-0" aria-hidden="true" />
                  <span className="text-wrong">
                    {language === 'Urdu'
                      ? 'کوئی بات نہیں — یہ nکتہ ملاحظہ کریں'
                      : 'Not quite — check this point'}
                  </span>
                </>
              )}
            </div>
            <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-ink break-words">
              {question.feedback}
            </p>
          </div>
        )}
      </article>

      {hasAnswered && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onNext}
            className="btn-chunky w-full sm:w-auto min-h-[54px] px-8 rounded-xl font-display text-[17px] font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
          >
            <span>{isLastQuestion ? 'See my score' : 'Next question'}</span>
            <ArrowRight className="w-5 h-5 stroke-[2.6]" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

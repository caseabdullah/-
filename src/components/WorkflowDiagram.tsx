import { Check } from 'lucide-react';
import type { StudyLanguage } from '../types';
import { DoodleStar } from './Illustrations';

interface WorkflowStep {
  number: number;
  title: string;
  detail: string;
}

const WORKFLOW_STEPS_EN: WorkflowStep[] = [
  { number: 1, title: 'Add topic', detail: 'Type or paste notes' },
  { number: 2, title: 'Pick language', detail: 'English or Urdu' },
  { number: 3, title: 'Read simply', detail: 'Local example & 3 points' },
  { number: 4, title: 'Take quiz', detail: '5 questions from notes' },
  { number: 5, title: 'Review score', detail: 'See what to revise' },
];

const WORKFLOW_STEPS_UR: WorkflowStep[] = [
  { number: 1, title: 'موضوع شامل کریں', detail: 'نوٹس ٹائپ یا پیسٹ کریں' },
  { number: 2, title: 'زبان منتخب کریں', detail: 'English یا Urdu' },
  { number: 3, title: 'آسان پڑھائی', detail: 'مقامی مثال اور 3 نکات' },
  { number: 4, title: 'Quiz دیں', detail: 'نوٹس سے 5 سوالات' },
  { number: 5, title: 'اسکور دیکھیں', detail: 'دیکھیں کیا revise کرنا ہے' },
];

interface WorkflowDiagramProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
  canJumpToExplanation: boolean;
  onStepSelect: (step: number) => void;
  language: StudyLanguage;
}

export function WorkflowDiagram({
  currentStep,
  canJumpToExplanation,
  onStepSelect,
  language,
}: WorkflowDiagramProps) {
  const isStepClickable = (stepNum: number): boolean => {
    if (stepNum === currentStep) return false;
    if (stepNum === 1 || stepNum === 2) return true;
    if (stepNum === 3 && canJumpToExplanation) return true;
    return false;
  };

  const steps = language === 'Urdu' ? WORKFLOW_STEPS_UR : WORKFLOW_STEPS_EN;

  return (
    <section
      id="how-it-works"
      aria-label="How Samjhao works"
      className="border-t-2 border-dashed border-rule pt-7 pb-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <h2 className="font-display text-xl font-bold text-ink inline-flex items-center gap-2">
          <DoodleStar className="w-5 h-5 shrink-0" />
          <span>{language === 'Urdu' ? 'طریقہ کار' : 'How it works'}</span>
        </h2>
        <span className="text-xs font-mono font-semibold tabular-nums text-accent-text">
          {language === 'Urdu' ? `مرحلہ ${currentStep} از 5` : `Step ${currentStep} of 5`}
        </span>
      </div>

      {/* 5-column grid for guaranteed equal width and height boxes */}
      <ol className="grid grid-cols-1 md:grid-cols-5 gap-2.5 m-0 p-0 list-none">
        {steps.map((step, index) => {
          const isCurrent = step.number === currentStep;
          const isDone = step.number < currentStep;
          const clickable = isStepClickable(step.number);
          const isLast = index === steps.length - 1;

          const body = (
            <div
              className={[
                'w-full h-full md:h-[138px] rounded-xl border-2 px-3 py-3 flex flex-col justify-between items-start transition-colors',
                isCurrent
                  ? 'bg-accent-soft border-accent shadow-[0_3px_0_var(--accent-primary)]'
                  : isDone
                    ? 'bg-paper-sheet border-rule-strong'
                    : 'bg-paper-sheet/70 border-rule',
              ].join(' ')}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={[
                    'shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold tabular-nums border-2 transition-colors',
                    isCurrent
                      ? 'bg-accent text-accent-ink border-accent'
                      : isDone
                        ? 'bg-paper-muted text-accent-text border-accent/60'
                        : 'bg-paper-muted text-ink-muted border-rule-strong',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  {isDone ? (
                    <Check className="w-4 h-4 stroke-[2.6]" />
                  ) : (
                    step.number
                  )}
                </span>

                {isCurrent && (
                  <span className="md:hidden text-[11px] font-extrabold text-accent-text">
                    {language === 'Urdu' ? 'موجودہ' : 'Current'}
                  </span>
                )}
                {isDone && (
                  <span className="md:hidden text-[11px] font-bold text-ink-muted">
                    {language === 'Urdu' ? 'مکمل' : 'Done'}
                  </span>
                )}
              </div>

              <div className="min-w-0 w-full text-left">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <span
                    className={[
                      'font-display text-[15px] leading-snug',
                      language === 'Urdu' ? 'font-[family-name:var(--font-urdu)] text-[16px]' : '',
                      isCurrent
                        ? 'font-bold text-ink'
                        : isDone
                          ? 'font-semibold text-ink'
                          : 'font-semibold text-ink-soft',
                    ].join(' ')}
                  >
                    {step.title}
                  </span>
                  <span className="hidden md:block">
                    {isCurrent && (
                      <span className="text-[10px] font-extrabold text-accent-text block">
                        {language === 'Urdu' ? 'موجودہ' : 'Current'}
                      </span>
                    )}
                    {isDone && (
                      <span className="text-[10px] font-bold text-ink-muted block">
                        {language === 'Urdu' ? 'مکمل' : 'Done'}
                      </span>
                    )}
                  </span>
                </div>
                <p className={['text-xs font-medium text-ink-muted mt-1 leading-snug truncate md:line-clamp-2', language === 'Urdu' ? 'font-[family-name:var(--font-urdu)]' : ''].join(' ')}>
                  {step.detail}
                </p>
              </div>
            </div>
          );

          return (
            <li
              key={step.number}
              aria-current={isCurrent ? 'step' : undefined}
              className="relative flex flex-col min-w-0"
            >
              {/* Mobile vertical connector between step cards */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={[
                    'md:hidden absolute left-[28px] -bottom-2.5 w-0.5 h-3 z-10',
                    isDone ? 'bg-accent' : 'bg-rule-strong',
                  ].join(' ')}
                />
              )}

              {clickable ? (
                <button
                  type="button"
                  onClick={() => onStepSelect(step.number)}
                  className="btn-option-press w-full h-full text-left rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent cursor-pointer"
                >
                  {body}
                </button>
              ) : (
                <div className="w-full h-full text-left">{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}


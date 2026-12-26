import { ArrowRight, BookOpen, CheckCircle2, RotateCcw } from 'lucide-react';
import type {
  ConceptMapData,
  ExplanationData,
  QuizAnswerRecord,
  QuizQuestion,
  SourceRef,
} from '../types';
import { buildQuizSummary } from '../utils/exportPdf';
import { DownloadPdfButton } from './DownloadPdfButton';
import {
  CelebrationIllustration,
  DoodleBooks,
  DoodleStar,
} from './Illustrations';

function getExplanationExcerpt(
  explanation: ExplanationData,
  sourceRef: SourceRef,
): string {
  switch (sourceRef) {
    case 'Example':
      return explanation.example;
    case 'Key point 1':
      return explanation.keyPoints[0];
    case 'Key point 2':
      return explanation.keyPoints[1];
    case 'Key point 3':
      return explanation.keyPoints[2];
    case 'Summary':
    default:
      return explanation.summary;
  }
}

interface ResultScreenProps {
  explanation: ExplanationData;
  conceptMap: ConceptMapData | null;
  questions: QuizQuestion[];
  answers: QuizAnswerRecord[];
  onTryAnotherTopic: () => void;
  onReviewExplanation: () => void;
  onRetakeQuiz: () => void;
}

export function ResultScreen({
  explanation,
  conceptMap,
  questions,
  answers,
  onTryAnotherTopic,
  onReviewExplanation,
  onRetakeQuiz,
}: ResultScreenProps) {
  const total = questions.length;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const isHighScore = correctCount >= 4;
  const quizResult = buildQuizSummary(explanation, questions, answers);

  const missedItems = answers
    .filter((a) => !a.isCorrect)
    .map((record) => ({
      question: questions[record.questionIndex],
      selectedIndex: record.selectedIndex,
    }))
    .filter((item) => Boolean(item.question));

  let verdictTitle = '';
  let verdictSub = '';
  if (correctCount === total) {
    verdictTitle = 'Nailed it! You are exam-ready.';
    verdictSub = 'Five out of five right from your notes.';
  } else if (correctCount >= 3) {
    verdictTitle = 'Almost there!';
    verdictSub = `You got ${correctCount} out of ${total} right. Give the points below a quick glance.`;
  } else {
    verdictTitle = 'One more slow pass will do it.';
    verdictSub =
      'Review the points below, or go back and tap “Simpler please”.';
  }

  return (
    <div className="animate-page-settle space-y-6">
      <article className="study-card rounded-2xl p-5 sm:p-8 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-ink-muted mb-3">
          <span>{explanation.title}</span>
          <span aria-hidden="true">·</span>
          <span>{explanation.language}</span>
          <span aria-hidden="true">·</span>
          <span>Quiz result</span>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="min-w-0 flex-1">
            <div
              className="font-display text-6xl sm:text-7xl font-bold tabular-nums text-accent-text leading-none"
              aria-label={`Score: ${correctCount} out of ${total}`}
            >
              {correctCount}
              <span className="text-3xl sm:text-4xl text-ink-muted font-semibold">
                {' '}
                / {total}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-snug mt-3">
              {verdictTitle}
            </h1>
            <p className="text-[15px] sm:text-base font-medium text-ink-soft mt-1.5 leading-relaxed max-w-[46ch]">
              {verdictSub}
            </p>
          </div>

          <div className="shrink-0 w-[160px] sm:w-[195px] self-start sm:self-center">
            <CelebrationIllustration
              highScore={isHighScore}
              className="w-full h-auto block"
            />
          </div>
        </div>

        <hr className="my-6 border-0 border-t-2 border-dashed border-rule" />

        {missedItems.length === 0 ? (
          <div className="rounded-xl bg-correct-bg border-2 border-correct/40 px-4 py-4 flex items-start gap-3">
            <CheckCircle2
              className="w-6 h-6 text-correct shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
                <span>No weak points spotted</span>
                <DoodleStar className="w-4 h-4 shrink-0" />
              </h2>
              <p className="text-sm sm:text-[15px] font-medium text-ink-soft mt-1 leading-relaxed">
                You handled the summary, the everyday example, and all three key points without a miss. Ready for your next topic!
              </p>
            </div>
          </div>
        ) : (
          <section aria-labelledby="weak-points-heading">
            <h2
              id="weak-points-heading"
              className="font-display text-lg sm:text-xl font-bold text-ink mb-1 inline-flex items-center gap-2"
            >
              <DoodleBooks className="w-6 h-6 shrink-0" />
              <span>
                What to revise ({missedItems.length}{' '}
                {missedItems.length === 1 ? 'point' : 'points'})
              </span>
            </h2>
            <p className="text-sm font-medium text-ink-muted mb-4">
              Quickly scan these parts before moving to the next topic.
            </p>

            <ol className="m-0 p-0 list-none divide-y-2 divide-rule/75">
              {missedItems.map((item, idx) => (
                <li key={item.question.id} className="py-4 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-mono text-xs font-semibold tabular-nums text-wrong">
                      0{idx + 1}
                    </span>
                    <span className="text-[15px] font-bold marker-highlight">
                      {item.question.weakPoint}
                    </span>
                    <span className="text-xs font-semibold text-ink-muted">
                      · {item.question.sourceRef}
                    </span>
                  </div>

                  <p className="mt-2 text-sm sm:text-[15px] font-medium leading-relaxed text-ink-soft break-words">
                    {item.question.feedback}
                  </p>

                  <p className="mt-2 text-xs sm:text-[13px] font-medium text-ink-muted leading-relaxed">
                    From notes: “
                    {getExplanationExcerpt(explanation, item.question.sourceRef)}”
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </article>

      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-start gap-3 pt-1">
        <button
          type="button"
          onClick={onTryAnotherTopic}
          className="btn-chunky w-full sm:w-auto min-h-[54px] px-8 rounded-xl font-display text-[17px] font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
        >
          <span>Try another topic</span>
          <ArrowRight className="w-5 h-5 stroke-[2.6]" aria-hidden="true" />
        </button>

        <DownloadPdfButton
          explanation={explanation}
          conceptMap={conceptMap}
          quizResult={quizResult}
        />

        <button
          type="button"
          onClick={onReviewExplanation}
          className="btn-chunky-secondary w-full sm:w-auto min-h-[54px] px-6 rounded-xl font-display text-[16px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>Re-read notes</span>
        </button>

        <button
          type="button"
          onClick={onRetakeQuiz}
          className="w-full sm:w-auto min-h-[54px] px-4 font-display text-[15px] font-bold text-ink-soft hover:text-accent-text inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          <RotateCcw className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>Retake quiz</span>
        </button>
      </div>
    </div>
  );
}

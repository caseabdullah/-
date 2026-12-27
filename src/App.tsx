import { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { InputScreen } from './components/InputScreen';
import { ExplanationScreen } from './components/ExplanationScreen';
import { QuizScreen } from './components/QuizScreen';
import { ResultScreen } from './components/ResultScreen';
import { WorkflowDiagram } from './components/WorkflowDiagram';
import { SamjhaoLogo } from './components/Illustrations';
import { buildQuizSummary } from './utils/exportPdf';
import type {
  ConceptMapData,
  ExplainMode,
  ExplanationData,
  QuizAnswerRecord,
  QuizQuestion,
  Screen,
  StudyLanguage,
} from './types';

type Theme = 'dark' | 'light';

const THEME_STORAGE_KEY = 'samjhao-theme';

function getInitialTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage read failures
  }
  return 'dark';
}

interface ApiErrorShape {
  error?: string;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const message =
      (parsed as ApiErrorShape | null)?.error ||
      `Request failed (${response.status}). Please try again.`;
    throw new Error(message);
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Received an unexpected response. Please try again.');
  }

  return parsed as T;
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [screen, setScreen] = useState<Screen>('input');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState<StudyLanguage>('English');
  const [languageTouched, setLanguageTouched] = useState(false);

  const [explanation, setExplanation] = useState<ExplanationData | null>(null);
  const [conceptMap, setConceptMap] = useState<ConceptMapData | null>(null);
  const [loadingConceptMap, setLoadingConceptMap] = useState(false);
  const [conceptMapError, setConceptMapError] = useState<string | null>(null);
  const conceptMapRequestId = useRef(0);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);

  const [loadingExplain, setLoadingExplain] = useState(false);
  const [loadingSimpler, setLoadingSimpler] = useState(false);
  const [loadingSwitchLang, setLoadingSwitchLang] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  const [inputError, setInputError] = useState<string | null>(null);
  const [explanationError, setExplanationError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write failures
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToWorkflow = () => {
    const el = document.getElementById('how-it-works');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const currentStep: 1 | 2 | 3 | 4 | 5 =
    screen === 'result'
      ? 5
      : screen === 'quiz'
        ? 4
        : screen === 'explanation'
          ? 3
          : topic.trim().length > 0 && languageTouched
            ? 2
            : 1;

  const fetchConceptMap = async (targetExplanation: ExplanationData) => {
    const reqId = ++conceptMapRequestId.current;
    setLoadingConceptMap(true);
    setConceptMapError(null);
    setConceptMap(null);

    try {
      const data = await postJson<{ conceptMap: ConceptMapData }>(
        '/api/concept-map',
        {
          language: targetExplanation.language,
          explanation: targetExplanation,
        },
      );
      if (reqId !== conceptMapRequestId.current) return;
      setConceptMap(data.conceptMap);
    } catch (error) {
      if (reqId !== conceptMapRequestId.current) return;
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Could not draw the concept map right now.';
      setConceptMapError(message);
    } finally {
      if (reqId === conceptMapRequestId.current) {
        setLoadingConceptMap(false);
      }
    }
  };

  const requestExplanation = async (
    targetTopic: string,
    targetLanguage: StudyLanguage,
    mode: ExplainMode,
    source: 'initial' | 'simpler' | 'switch',
  ) => {
    const cleaned = targetTopic.trim();
    if (!cleaned) {
      setInputError('Please enter a topic or paste your notes first.');
      setScreen('input');
      return;
    }

    if (source === 'initial') {
      setLoadingExplain(true);
      setInputError(null);
    } else if (source === 'simpler') {
      setLoadingSimpler(true);
      setExplanationError(null);
    } else {
      setLoadingSwitchLang(true);
      setExplanationError(null);
    }

    try {
      const previousSummary =
        mode === 'simpler' && explanation
          ? `${explanation.summary} ${explanation.example} ${explanation.keyPoints.join(' ')}`
          : undefined;

      const data = await postJson<{
        explanation: ExplanationData;
        conceptMap?: ConceptMapData | null;
      }>('/api/explain', {
        topic: cleaned,
        language: targetLanguage,
        mode,
        previousExplanation: previousSummary,
      });

      setExplanation(data.explanation);
      setLanguage(targetLanguage);
      setQuestions([]);
      setAnswers([]);
      setCurrentQuestionIndex(0);
      setSelectedOption(null);
      setExplanationError(null);
      setScreen('explanation');
      scrollToTop();

      if (data.conceptMap) {
        conceptMapRequestId.current += 1;
        setConceptMap(data.conceptMap);
        setConceptMapError(null);
        setLoadingConceptMap(false);
      } else {
        void fetchConceptMap(data.explanation);
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Could not reach the server. Please check your connection and try again.';
      if (source === 'initial') {
        setInputError(message);
      } else {
        setExplanationError(message);
      }
    } finally {
      setLoadingExplain(false);
      setLoadingSimpler(false);
      setLoadingSwitchLang(false);
    }
  };

  const handleSubmitTopic = () => {
    void requestExplanation(topic, language, 'standard', 'initial');
  };

  const handleSampleClick = (sample: string) => {
    setTopic(sample);
    setInputError(null);
  };

  const handleSimplerClick = () => {
    if (!explanation) return;
    void requestExplanation(
      topic || explanation.title,
      explanation.language,
      'simpler',
      'simpler',
    );
  };

  const handleSwitchLanguage = (nextLanguage: StudyLanguage) => {
    if (!explanation) return;
    setLanguageTouched(true);
    void requestExplanation(
      topic || explanation.title,
      nextLanguage,
      explanation.mode,
      'switch',
    );
  };

  const handleStartQuiz = async () => {
    if (!explanation) return;
    setLoadingQuiz(true);
    setExplanationError(null);

    try {
      const data = await postJson<{ questions: QuizQuestion[] }>('/api/quiz', {
        topic: topic.trim() || explanation.title,
        language: explanation.language,
        explanation,
      });

      setQuestions(data.questions);
      setCurrentQuestionIndex(0);
      setSelectedOption(null);
      setAnswers([]);
      setScreen('quiz');
      scrollToTop();
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Could not create your quiz right now. Please try again.';
      setExplanationError(message);
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleSelectOption = (optionIndex: number) => {
    if (selectedOption !== null) return;
    const activeQuestion = questions[currentQuestionIndex];
    if (!activeQuestion) return;

    const isCorrect = optionIndex === activeQuestion.correctIndex;
    setSelectedOption(optionIndex);
    setAnswers((prev) => [
      ...prev,
      {
        questionIndex: currentQuestionIndex,
        selectedIndex: optionIndex,
        isCorrect,
      },
    ]);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedOption(null);
      scrollToTop();
    } else {
      setScreen('result');
      scrollToTop();
    }
  };

  const handleRetakeQuiz = () => {
    if (questions.length === 0) return;
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setScreen('quiz');
    scrollToTop();
  };

  const handleTryAnotherTopic = () => {
    conceptMapRequestId.current += 1;
    setTopic('');
    setLanguageTouched(false);
    setExplanation(null);
    setConceptMap(null);
    setLoadingConceptMap(false);
    setConceptMapError(null);
    setQuestions([]);
    setAnswers([]);
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setInputError(null);
    setExplanationError(null);
    setScreen('input');
    scrollToTop();
  };

  const handleStepSelect = (step: number) => {
    if (step === 1 || step === 2) {
      setScreen('input');
      setExplanationError(null);
      scrollToTop();
    } else if (step === 3 && explanation) {
      setScreen('explanation');
      scrollToTop();
    }
  };

  const activeQuestion = questions[currentQuestionIndex];

  return (
    <div className="min-h-screen notebook-canvas text-ink flex flex-col overflow-x-clip">
      {/* Compact single-row header (60px) with ink pen logo, nav, theme toggle, and New topic */}
      <header className="sticky top-0 z-30 h-[60px] bg-paper border-b-2 border-rule">
        <div className="max-w-[960px] mx-auto h-full px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-6">
          <a
            href="#top"
            onClick={(event) => {
              event.preventDefault();
              handleTryAnotherTopic();
            }}
            className="inline-flex items-center gap-2 font-[family-name:var(--font-urdu)] text-[18px] sm:text-[21px] font-bold tracking-tight text-accent-text whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-md"
          >
            <SamjhaoLogo className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <span>سمجھاؤ</span>
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-bold text-ink-soft"
          >
            <button
              type="button"
              onClick={handleTryAnotherTopic}
              className="hover:text-ink underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Study desk
            </button>
            <button
              type="button"
              onClick={scrollToWorkflow}
              className="hover:text-ink underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              How it works
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="btn-option-press min-h-[40px] px-2.5 sm:px-3 rounded-xl border-2 border-rule-strong bg-paper-sheet text-ink text-xs font-bold inline-flex items-center gap-1.5 hover:border-accent cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleTryAnotherTopic}
              className="btn-chunky min-h-[40px] px-3 sm:px-4 rounded-xl font-display text-xs sm:text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              New topic
            </button>
          </div>
        </div>
      </header>

      <main
        id="top"
        className="flex-1 w-full max-w-[960px] mx-auto px-4 sm:px-8 pt-6 pb-8 sm:pt-10 sm:pb-12 min-w-0"
      >
        {screen === 'input' && (
          <InputScreen
            topic={topic}
            language={language}
            loading={loadingExplain}
            error={inputError}
            onErrorChange={setInputError}
            onTopicChange={(value) => {
              setTopic(value);
              if (inputError) setInputError(null);
            }}
            onLanguageChange={(next) => setLanguage(next)}
            onLanguageInteracted={() => setLanguageTouched(true)}
            onSubmit={handleSubmitTopic}
            onSampleClick={handleSampleClick}
          />
        )}

        {screen === 'explanation' && explanation && (
          <ExplanationScreen
            explanation={explanation}
            conceptMap={conceptMap}
            quizResult={buildQuizSummary(explanation, questions, answers)}
            loadingConceptMap={loadingConceptMap}
            conceptMapError={conceptMapError}
            simplifying={loadingSimpler}
            switchingLanguage={loadingSwitchLang}
            loadingQuiz={loadingQuiz}
            error={explanationError}
            onRetryConceptMap={() => {
              void fetchConceptMap(explanation);
            }}
            onSimplerClick={handleSimplerClick}
            onSwitchLanguage={handleSwitchLanguage}
            onStartQuiz={() => {
              void handleStartQuiz();
            }}
            onEditTopic={() => {
              setScreen('input');
              scrollToTop();
            }}
            onClearError={() => setExplanationError(null)}
          />
        )}

        {screen === 'quiz' && explanation && activeQuestion && (
          <QuizScreen
            topicTitle={explanation.title}
            language={explanation.language}
            question={activeQuestion}
            questionIndex={currentQuestionIndex}
            totalQuestions={questions.length}
            selectedIndex={selectedOption}
            onSelectOption={handleSelectOption}
            onNext={handleNextQuestion}
            onBackToExplanation={() => {
              setScreen('explanation');
              scrollToTop();
            }}
          />
        )}

        {screen === 'result' && explanation && (
          <ResultScreen
            explanation={explanation}
            conceptMap={conceptMap}
            questions={questions}
            answers={answers}
            onTryAnotherTopic={handleTryAnotherTopic}
            onReviewExplanation={() => {
              setScreen('explanation');
              scrollToTop();
            }}
            onRetakeQuiz={handleRetakeQuiz}
          />
        )}

        {/* 5-step workflow diagram (horizontal on desktop, vertical on mobile) */}
        <div className="mt-10 sm:mt-14">
          <WorkflowDiagram
            currentStep={currentStep}
            canJumpToExplanation={Boolean(explanation)}
            onStepSelect={handleStepSelect}
            language={language}
          />
        </div>
      </main>

      <footer className="border-t-2 border-rule bg-paper-muted/50">
        <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs font-semibold text-ink-muted">
          <span>Samjhao · Night-before exam study notes</span>
          <span>English and Urdu · No login required</span>
        </div>
      </footer>
    </div>
  );
}

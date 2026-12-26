export type StudyLanguage = 'English' | 'Urdu';

export type ExplainMode = 'standard' | 'simpler';

export type Screen = 'input' | 'explanation' | 'quiz' | 'result';

export type SourceRef =
  | 'Summary'
  | 'Example'
  | 'Key point 1'
  | 'Key point 2'
  | 'Key point 3';

export interface ExplanationData {
  title: string;
  summary: string;
  exampleTitle: string;
  example: string;
  keyPoints: [string, string, string];
  keyTerms: string[];
  mode: ExplainMode;
  language: StudyLanguage;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  feedback: string;
  weakPoint: string;
  sourceRef: SourceRef;
}

export interface QuizAnswerRecord {
  questionIndex: number;
  selectedIndex: number;
  isCorrect: boolean;
}

export type ConceptMapLayout = 'map' | 'process';

export interface ConceptMapNode {
  id: string;
  label: string;
  detail: string;
  isCenter?: boolean;
}

export interface ConceptMapEdge {
  from: string;
  to: string;
  label: string;
}

export interface ConceptMapData {
  layout: ConceptMapLayout;
  title: string;
  nodes: ConceptMapNode[];
  edges: ConceptMapEdge[];
  language: StudyLanguage;
}

export interface PdfQuizWeakPoint {
  weakPoint: string;
  sourceRef: SourceRef;
  feedback: string;
  excerpt: string;
}

export interface PdfQuizResult {
  score: number;
  total: number;
  weakPoints: PdfQuizWeakPoint[];
}

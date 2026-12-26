import { jsPDF } from 'jspdf';
import type {
  ConceptMapData,
  ConceptMapNode,
  ExplanationData,
  PdfQuizResult,
  QuizAnswerRecord,
  QuizQuestion,
  SourceRef,
} from '../types';

/* Print-friendly white A4 palette (always light regardless of app dark mode) */
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_X = 16;
const MARGIN_TOP = 15;
const FOOTER_ZONE = 15;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 178 mm
const USABLE_BOTTOM = PAGE_H - FOOTER_ZONE; // 282 mm

const COLORS = {
  white: [255, 255, 255] as [number, number, number],
  ink: [37, 30, 25] as [number, number, number],
  inkSoft: [79, 66, 57] as [number, number, number],
  inkMuted: [110, 95, 85] as [number, number, number],
  coral: [217, 78, 59] as [number, number, number],
  coralDark: [185, 58, 41] as [number, number, number],
  coralSoft: [255, 236, 231] as [number, number, number],
  cream: [255, 246, 235] as [number, number, number],
  border: [228, 206, 179] as [number, number, number],
  borderStrong: [198, 173, 144] as [number, number, number],
  yellow: [255, 216, 77] as [number, number, number],
  green: [28, 107, 69] as [number, number, number],
  greenSoft: [228, 245, 236] as [number, number, number],
  wrong: [179, 49, 40] as [number, number, number],
};

function sanitizePdfText(raw: string): string {
  return (raw || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, '|')
    .replace(/\u2192/g, '->')
    .replace(/\u00A0/g, ' ')
    // Strip non-WinAnsi characters safely so viewers never render tofu boxes
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildPdfFilename(topicTitle: string): string {
  const cleaned = sanitizePdfText(topicTitle)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `Samjhao-${cleaned || 'notes'}.pdf`;
}

export function getExplanationExcerpt(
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

export function buildQuizSummary(
  explanation: ExplanationData,
  questions: QuizQuestion[],
  answers: QuizAnswerRecord[],
): PdfQuizResult | null {
  if (questions.length === 0 || answers.length < questions.length) {
    return null;
  }

  const score = answers.filter((a) => a.isCorrect).length;
  const weakPoints = answers
    .filter((a) => !a.isCorrect)
    .map((record) => {
      const q = questions[record.questionIndex];
      if (!q) return null;
      return {
        weakPoint: q.weakPoint,
        sourceRef: q.sourceRef,
        feedback: q.feedback,
        excerpt: getExplanationExcerpt(explanation, q.sourceRef),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    score,
    total: questions.length,
    weakPoints,
  };
}

function drawInkPenLogo(doc: jsPDF, x: number, y: number, size: number) {
  // Coral rounded square badge
  doc.setFillColor(...COLORS.coral);
  doc.setDrawColor(...COLORS.coralDark);
  doc.setLineWidth(0.35);
  doc.roundedRect(x, y, size, size, size * 0.24, size * 0.24, 'FD');

  // Simple crisp white fountain pen nib silhouette pointing down-left
  doc.setFillColor(...COLORS.white);
  const cx = x + size * 0.52;
  const cy = y + size * 0.46;
  const tipX = x + size * 0.25;
  const tipY = y + size * 0.74;
  const topRightX = x + size * 0.74;
  const topRightY = y + size * 0.26;
  const sideA = { x: cx - size * 0.16, y: cy - size * 0.14 };
  const sideB = { x: cx + size * 0.14, y: cy + size * 0.16 };

  doc.triangle(tipX, tipY, sideA.x, sideA.y, sideB.x, sideB.y, 'F');
  doc.triangle(topRightX, topRightY, sideA.x, sideA.y, sideB.x, sideB.y, 'F');

  // Nib center slit & breather hole in coral
  doc.setDrawColor(...COLORS.coral);
  doc.setLineWidth(0.45);
  doc.line(tipX + size * 0.03, tipY - size * 0.03, cx, cy);
  doc.setFillColor(...COLORS.coral);
  doc.circle(cx, cy, size * 0.065, 'F');

  // Tiny writing stroke near nib tip
  doc.setDrawColor(...COLORS.white);
  doc.setLineWidth(0.45);
  doc.line(x + size * 0.28, y + size * 0.8, x + size * 0.56, y + size * 0.8);
}

function drawArrowHead(
  doc: jsPDF,
  tipX: number,
  tipY: number,
  fromX: number,
  fromY: number,
  color: [number, number, number],
  size = 1.9,
) {
  const angle = Math.atan2(tipY - fromY, tipX - fromX);
  const leftX = tipX - size * Math.cos(angle - Math.PI / 6);
  const leftY = tipY - size * Math.sin(angle - Math.PI / 6);
  const rightX = tipX - size * Math.cos(angle + Math.PI / 6);
  const rightY = tipY - size * Math.sin(angle + Math.PI / 6);
  doc.setFillColor(...color);
  doc.triangle(tipX, tipY, leftX, leftY, rightX, rightY, 'F');
}

function measureHighlightedParagraphHeight(
  doc: jsPDF,
  text: string,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  const lines = doc.splitTextToSize(sanitizePdfText(text), maxWidth) as string[];
  return lines.length * lineHeight;
}

/**
 * Draws a paragraph with warm sunny-yellow highlight rectangles strictly behind
 * matched key terms (never yellow text on white).
 */
function drawHighlightedParagraph(
  doc: jsPDF,
  text: string,
  keyTerms: string[],
  x: number,
  startY: number,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);

  const cleanText = sanitizePdfText(text);
  const lines = doc.splitTextToSize(cleanText, maxWidth) as string[];

  const normalizedTerms = Array.from(
    new Set(
      keyTerms
        .map((t) => sanitizePdfText(t))
        .filter((t) => t.length >= 3 && t.length <= 40),
    ),
  ).sort((a, b) => b.length - a.length);

  const highlightedAlready = new Set<string>();
  let cursorY = startY;

  for (const line of lines) {
    // Draw sunny yellow highlight rectangles behind first match of each term
    if (normalizedTerms.length > 0) {
      const lowerLine = line.toLowerCase();
      for (const term of normalizedTerms) {
        const lowerTerm = term.toLowerCase();
        if (highlightedAlready.has(lowerTerm)) continue;
        const matchIdx = lowerLine.indexOf(lowerTerm);
        if (matchIdx === -1) continue;

        const prefix = line.slice(0, matchIdx);
        const matchStr = line.slice(matchIdx, matchIdx + term.length);
        const prefixW = doc.getTextWidth(prefix);
        const matchW = doc.getTextWidth(matchStr);

        doc.setFillColor(...COLORS.yellow);
        doc.roundedRect(
          x + prefixW - 0.55,
          cursorY - fontSize * 0.31,
          matchW + 1.1,
          fontSize * 0.42,
          0.7,
          0.7,
          'F',
        );
        highlightedAlready.add(lowerTerm);
      }
    }

    doc.setTextColor(...COLORS.ink);
    doc.text(line, x, cursorY);
    cursorY += lineHeight;
  }

  return cursorY;
}

function drawMaskedEdgeLabel(
  doc: jsPDF,
  label: string,
  cx: number,
  cy: number,
  color: [number, number, number],
) {
  const clean = sanitizePdfText(label).slice(0, 18);
  if (!clean) return;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  const w = Math.max(10, doc.getTextWidth(clean) + 3.6);
  const h = 4.4;
  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(cx - w / 2, cy - h / 2, w, h, 1.2, 1.2, 'FD');
  doc.setTextColor(...color);
  doc.text(clean, cx, cy + 1.05, { align: 'center' });
}

interface PdfNodeBox {
  node: ConceptMapNode;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  lines: string[];
  stepNumber?: number;
}

function measureConceptMapBlock(
  doc: jsPDF,
  conceptMap: ConceptMapData,
): {
  totalH: number;
  diagramH: number;
  boxes: PdfNodeBox[];
} {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);

  const innerW = CONTENT_W - 10; // 168 mm inside outer card
  const boxes: PdfNodeBox[] = [];

  if (conceptMap.layout === 'process') {
    const count = conceptMap.nodes.length;
    const isSingleRow = count <= 4;
    const row1Count = isSingleRow ? count : Math.ceil(count / 2);
    const row2Count = isSingleRow ? 0 : count - row1Count;
    const maxCols = Math.max(row1Count, row2Count);
    const gapX = maxCols >= 4 ? 11 : 14;
    const boxW = (innerW - gapX * (maxCols - 1)) / maxCols;

    const row1Nodes = conceptMap.nodes.slice(0, row1Count);
    const row2Nodes = conceptMap.nodes.slice(row1Count);

    const makeBox = (node: ConceptMapNode, stepNumber: number): PdfNodeBox => {
      const lines = (
        doc.splitTextToSize(sanitizePdfText(node.label), boxW - 5) as string[]
      ).slice(0, 3);
      const h = Math.max(15.5, 8.5 + lines.length * 3.4);
      return { node, x: 0, y: 0, w: boxW, h, cx: 0, cy: 0, lines, stepNumber };
    };

    const row1Temp = row1Nodes.map((n, i) => makeBox(n, i + 1));
    const row1H = Math.max(...row1Temp.map((b) => b.h));
    const row1TotalW = row1Count * boxW + (row1Count - 1) * gapX;
    const row1StartX = (innerW - row1TotalW) / 2;

    row1Temp.forEach((b, i) => {
      b.x = row1StartX + i * (boxW + gapX);
      b.y = 4;
      b.cx = b.x + b.w / 2;
      b.cy = b.y + b.h / 2;
      boxes.push(b);
    });

    let diagramH = row1H + 8;

    if (row2Count > 0) {
      const rowGap = 15;
      const row2Temp = row2Nodes.map((n, i) => makeBox(n, row1Count + i + 1));
      const row2H = Math.max(...row2Temp.map((b) => b.h));
      const row2Y = 4 + row1H + rowGap;
      const row1RightEdge = row1StartX + row1TotalW;

      // Serpentine second row (right-to-left) for unmistakable flow arrows
      row2Temp.forEach((b, i) => {
        b.x = row1RightEdge - boxW - i * (boxW + gapX);
        b.y = row2Y;
        b.cx = b.x + b.w / 2;
        b.cy = b.y + b.h / 2;
        boxes.push(b);
      });

      diagramH = row2Y + row2H + 4;
    }

    return { totalH: diagramH + 14, diagramH, boxes };
  }

  // Radial concept map: left column | center hub | right column
  const centerNode = conceptMap.nodes.find((n) => n.isCenter) ?? conceptMap.nodes[0];
  const outerNodes = conceptMap.nodes.filter((n) => n.id !== centerNode.id);

  const leftNodes: ConceptMapNode[] = [];
  const rightNodes: ConceptMapNode[] = [];
  outerNodes.forEach((node, idx) => {
    if (idx % 2 === 0) rightNodes.push(node);
    else leftNodes.push(node);
  });

  const colW = 42;
  const gapX = (innerW - colW * 3) / 2; // 21 mm wide arrow channels
  const leftX = 0;
  const centerX = colW + gapX;
  const rightX = (colW + gapX) * 2;
  const vGap = 7;

  const makeBox = (node: ConceptMapNode, x: number): PdfNodeBox => {
    const lines = (
      doc.splitTextToSize(sanitizePdfText(node.label), colW - 5) as string[]
    ).slice(0, 3);
    const h = Math.max(node.isCenter ? 17 : 13.5, 6 + lines.length * 3.5);
    return { node, x, y: 0, w: colW, h, cx: x + colW / 2, cy: 0, lines };
  };

  const leftTemp = leftNodes.map((n) => makeBox(n, leftX));
  const rightTemp = rightNodes.map((n) => makeBox(n, rightX));
  const centerTemp = makeBox(centerNode, centerX);

  const stackH = (arr: PdfNodeBox[]) =>
    arr.reduce((s, b) => s + b.h, 0) + Math.max(0, arr.length - 1) * vGap;

  const innerH = Math.max(stackH(leftTemp), stackH(rightTemp), centerTemp.h + 10);

  const placeCol = (arr: PdfNodeBox[]) => {
    let cy = 4 + (innerH - stackH(arr)) / 2;
    for (const b of arr) {
      b.y = cy;
      b.cy = cy + b.h / 2;
      boxes.push(b);
      cy += b.h + vGap;
    }
  };

  placeCol(leftTemp);
  placeCol(rightTemp);
  centerTemp.y = 4 + (innerH - centerTemp.h) / 2;
  centerTemp.cy = centerTemp.y + centerTemp.h / 2;
  boxes.push(centerTemp);

  const diagramH = innerH + 8;
  return { totalH: diagramH + 14, diagramH, boxes };
}

function drawConceptMapCard(
  doc: jsPDF,
  conceptMap: ConceptMapData,
  startY: number,
  measured: { totalH: number; diagramH: number; boxes: PdfNodeBox[] },
) {
  const originX = MARGIN_X + 5;
  const originY = startY + 10.5;

  // Outer card frame
  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.45);
  doc.roundedRect(MARGIN_X, startY, CONTENT_W, measured.totalH, 3, 3, 'FD');

  // Card header label inside top
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLORS.coralDark);
  const kindLabel =
    conceptMap.layout === 'process' ? 'FLOWCHART' : 'CONCEPT MAP';
  doc.text(kindLabel, MARGIN_X + 5, startY + 6.5);

  const titleX = MARGIN_X + 5 + doc.getTextWidth(kindLabel) + 3;
  doc.setTextColor(...COLORS.inkMuted);
  doc.setFont('helvetica', 'normal');
  doc.text(
    sanitizePdfText(`|  ${conceptMap.title}`).slice(0, 72),
    titleX,
    startY + 6.5,
  );

  // Build lookup shifted to absolute page coords
  const absById = new Map<string, PdfNodeBox>();
  for (const b of measured.boxes) {
    absById.set(b.node.id, {
      ...b,
      x: originX + b.x,
      y: originY + b.y,
      cx: originX + b.cx,
      cy: originY + b.cy,
    });
  }

  // Draw arrows first so labels/boxes sit crisply on top
  if (conceptMap.layout === 'process') {
    for (let i = 0; i < conceptMap.nodes.length - 1; i++) {
      const from = absById.get(conceptMap.nodes[i].id);
      const to = absById.get(conceptMap.nodes[i + 1].id);
      if (!from || !to) continue;

      const edge = conceptMap.edges.find(
        (e) => e.from === from.node.id && e.to === to.node.id,
      );
      const sameRow = Math.abs(from.y - to.y) < 2;
      doc.setDrawColor(...COLORS.coral);
      doc.setLineWidth(0.5);

      if (sameRow) {
        const right = to.cx > from.cx;
        const sx = right ? from.x + from.w : from.x;
        const ex = right ? to.x : to.x + to.w;
        doc.line(sx, from.cy, ex, to.cy);
        drawArrowHead(doc, ex, to.cy, sx, from.cy, COLORS.coral, 1.9);
        if (edge?.label) {
          drawMaskedEdgeLabel(
            doc,
            edge.label,
            (sx + ex) / 2,
            from.cy - 5.6,
            COLORS.coralDark,
          );
        }
      } else {
        doc.line(from.cx, from.y + from.h, to.cx, to.y);
        drawArrowHead(doc, to.cx, to.y, from.cx, from.y + from.h, COLORS.coral, 1.9);
        if (edge?.label) {
          drawMaskedEdgeLabel(
            doc,
            edge.label,
            from.cx,
            (from.y + from.h + to.y) / 2,
            COLORS.coralDark,
          );
        }
      }
    }
  } else {
    const centerNode =
      conceptMap.nodes.find((n) => n.isCenter) ?? conceptMap.nodes[0];
    const centerBox = absById.get(centerNode.id);

    for (const edge of conceptMap.edges) {
      const from = absById.get(edge.from);
      const to = absById.get(edge.to);
      if (!from || !to || !centerBox) continue;

      const involvesCenter =
        from.node.id === centerNode.id || to.node.id === centerNode.id;
      if (!involvesCenter) continue;

      const outer = from.node.id === centerNode.id ? to : from;
      const isRight = outer.cx > centerBox.cx;

      const sx =
        from.node.id === centerNode.id
          ? isRight
            ? from.x + from.w
            : from.x
          : isRight
            ? from.x
            : from.x + from.w;
      const ex =
        to.node.id === centerNode.id
          ? isRight
            ? to.x + to.w
            : to.x
          : isRight
            ? to.x
            : to.x + to.w;

      doc.setDrawColor(...COLORS.coral);
      doc.setLineWidth(0.45);
      doc.line(sx, from.cy, ex, to.cy);
      drawArrowHead(doc, ex, to.cy, sx, from.cy, COLORS.coral, 1.7);

      // Center label neatly on the middle of each arrow gap
      const lx = (sx + ex) / 2;
      const ly = (from.cy + to.cy) / 2;
      drawMaskedEdgeLabel(doc, edge.label, lx, ly, COLORS.inkSoft);
    }
  }

  // Draw node boxes on top
  for (const box of absById.values()) {
    const isCenter = Boolean(box.node.isCenter);
    doc.setFillColor(...(isCenter ? COLORS.yellow : COLORS.cream));
    doc.setDrawColor(...(isCenter ? COLORS.coral : COLORS.borderStrong));
    doc.setLineWidth(isCenter ? 0.65 : 0.4);
    doc.roundedRect(box.x, box.y, box.w, box.h, 2, 2, 'FD');

    if (box.stepNumber) {
      doc.setFillColor(...COLORS.coral);
      doc.roundedRect(box.x + 2, box.y + 1.8, 4.6, 3.6, 0.8, 0.8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(...COLORS.white);
      doc.text(String(box.stepNumber), box.x + 4.3, box.y + 4.45, {
        align: 'center',
      });
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isCenter ? 8.2 : 7.4);
    doc.setTextColor(...COLORS.ink);

    const lineStep = 3.35;
    const textBlockH = (box.lines.length - 1) * lineStep;
    const baseTextY =
      box.cy - textBlockH / 2 + 1.1 + (box.stepNumber ? 1.4 : 0);

    box.lines.forEach((line, idx) => {
      doc.text(line, box.cx, baseTextY + idx * lineStep, { align: 'center' });
    });
  }
}

export interface ExportStudyPdfOptions {
  explanation: ExplanationData;
  conceptMap?: ConceptMapData | null;
  quizResult?: PdfQuizResult | null;
}

export function exportStudyPdf({
  explanation,
  conceptMap,
  quizResult,
}: ExportStudyPdfOptions): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const filename = buildPdfFilename(explanation.title);
  let y = MARGIN_TOP;

  const paintPageBackground = () => {
    doc.setFillColor(...COLORS.white);
    doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  };

  const addContinuationPage = () => {
    doc.addPage('a4', 'portrait');
    paintPageBackground();
    y = MARGIN_TOP;

    drawInkPenLogo(doc, MARGIN_X, y, 6);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.coralDark);
    doc.text('Samjhao', MARGIN_X + 8, y + 4.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.inkMuted);
    doc.text(
      sanitizePdfText(explanation.title).slice(0, 56),
      PAGE_W - MARGIN_X,
      y + 4.2,
      { align: 'right' },
    );

    y += 9;
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.35);
    doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
    y += 8;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > USABLE_BOTTOM) {
      addContinuationPage();
    }
  };

  // --- PAGE 1 HEADER ---
  paintPageBackground();

  drawInkPenLogo(doc, MARGIN_X, y, 9);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...COLORS.coralDark);
  doc.text('Samjhao', MARGIN_X + 11.5, y + 6.1);

  const metaLine = sanitizePdfText(
    `${explanation.language}  |  ${
      explanation.mode === 'simpler' ? 'Extra simple' : 'Simple explanation'
    }`,
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(...COLORS.inkMuted);
  doc.text(metaLine, PAGE_W - MARGIN_X, y + 6, { align: 'right' });

  y += 13;
  doc.setDrawColor(...COLORS.coral);
  doc.setLineWidth(0.7);
  doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
  y += 9;

  // --- TOPIC TITLE ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...COLORS.ink);
  const titleLines = doc.splitTextToSize(
    sanitizePdfText(explanation.title),
    CONTENT_W,
  ) as string[];
  for (const line of titleLines) {
    doc.text(line, MARGIN_X, y);
    y += 7.8;
  }
  y += 2;

  // --- SIMPLE EXPLANATION WITH YELLOW KEY-TERM HIGHLIGHT ---
  y = drawHighlightedParagraph(
    doc,
    explanation.summary,
    explanation.keyTerms,
    MARGIN_X,
    y,
    CONTENT_W,
    10.5,
    5.4,
  );
  y += 6;

  // --- EVERYDAY PAKISTANI EXAMPLE BOX (kept intact across pages) ---
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const exampleTextLines = doc.splitTextToSize(
    sanitizePdfText(explanation.example),
    CONTENT_W - 10,
  ) as string[];
  const exampleBoxH = 14 + exampleTextLines.length * 5.0;
  ensureSpace(exampleBoxH);

  doc.setFillColor(...COLORS.cream);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.45);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, exampleBoxH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...COLORS.coralDark);
  doc.text(
    sanitizePdfText(`Everyday example - ${explanation.exampleTitle}`),
    MARGIN_X + 5,
    y + 6.5,
  );

  drawHighlightedParagraph(
    doc,
    explanation.example,
    explanation.keyTerms,
    MARGIN_X + 5,
    y + 12.2,
    CONTENT_W - 10,
    9.8,
    5.0,
  );

  y += exampleBoxH + 8;

  // --- 3 KEY POINTS (keep heading + first point together) ---
  const firstPointH =
    measureHighlightedParagraphHeight(
      doc,
      explanation.keyPoints[0],
      CONTENT_W - 12,
      10,
      5.0,
    ) + 5;
  ensureSpace(10 + firstPointH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.ink);
  doc.text('3 key points to remember', MARGIN_X, y);
  y += 6.5;

  explanation.keyPoints.forEach((point, idx) => {
    const pointH =
      measureHighlightedParagraphHeight(
        doc,
        point,
        CONTENT_W - 12,
        10,
        5.0,
      ) + 5;
    ensureSpace(pointH);

    // Number badge (coral soft backing with dark coral text)
    doc.setFillColor(...COLORS.coralSoft);
    doc.setDrawColor(...COLORS.coral);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN_X, y - 3.8, 7.5, 6.2, 1.3, 1.3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.coralDark);
    doc.text(`0${idx + 1}`, MARGIN_X + 3.75, y + 0.4, { align: 'center' });

    const nextY = drawHighlightedParagraph(
      doc,
      point,
      explanation.keyTerms,
      MARGIN_X + 11,
      y,
      CONTENT_W - 12,
      10,
      5.0,
    );

    if (idx < explanation.keyPoints.length - 1) {
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.25);
      doc.line(MARGIN_X, nextY - 1.2, PAGE_W - MARGIN_X, nextY - 1.2);
      y = nextY + 4;
    } else {
      y = nextY + 5;
    }
  });

  // --- CONCEPT MAP / FLOWCHART (diagram card never split across pages) ---
  if (conceptMap && conceptMap.nodes.length >= 4) {
    const measured = measureConceptMapBlock(doc, conceptMap);
    ensureSpace(measured.totalH + 4);
    drawConceptMapCard(doc, conceptMap, y, measured);
    y += measured.totalH + 5;

    // Compact node key right below diagram so paper readers get the 1-line explanations too
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    for (const node of conceptMap.nodes) {
      const labelClean = sanitizePdfText(node.label);
      const detailClean = sanitizePdfText(node.detail);
      const combined = `${labelClean}: ${detailClean}`;
      const detailLines = doc.splitTextToSize(combined, CONTENT_W - 4) as string[];
      const rowH = detailLines.length * 3.9 + 1.8;
      ensureSpace(rowH);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...COLORS.ink);
      const labelW = doc.getTextWidth(`${labelClean}: `);

      doc.setFont('helvetica', 'normal');
      const firstLineRest = doc.splitTextToSize(
        detailClean,
        Math.max(40, CONTENT_W - 4 - labelW),
      ) as string[];

      doc.setFillColor(...COLORS.coral);
      doc.circle(MARGIN_X + 1.2, y - 0.9, 0.75, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...COLORS.ink);
      doc.text(`${labelClean}:`, MARGIN_X + 4, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLORS.inkSoft);
      if (firstLineRest[0]) {
        doc.text(firstLineRest[0], MARGIN_X + 4 + labelW, y);
      }
      y += 3.9;

      if (firstLineRest.length > 1) {
        const remainingText = firstLineRest.slice(1).join(' ');
        const wrapRest = doc.splitTextToSize(
          remainingText,
          CONTENT_W - 4,
        ) as string[];
        for (const rLine of wrapRest) {
          doc.text(rLine, MARGIN_X + 4, y);
          y += 3.9;
        }
      }
      y += 1.2;
    }
    y += 4;
  }

  // --- QUIZ RESULT: SCORE & WEAK POINTS (ONLY WHEN QUIZ COMPLETED) ---
  if (quizResult) {
    const scoreBannerH = 22;
    // Measure first weak point ahead so score banner + heading + first card stay cleanly grouped
    const measureWeakPointBox = (wp: PdfQuizResult['weakPoints'][number]) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      const feedbackLines = doc.splitTextToSize(
        sanitizePdfText(wp.feedback),
        CONTENT_W - 10,
      ) as string[];
      doc.setFontSize(8.2);
      const excerptLines = doc.splitTextToSize(
        sanitizePdfText(`From notes (${wp.sourceRef}): "${wp.excerpt}"`),
        CONTENT_W - 10,
      ) as string[];
      const boxH = 11 + feedbackLines.length * 4.4 + excerptLines.length * 3.8;
      return { feedbackLines, excerptLines, boxH };
    };

    const firstWpMeasured =
      quizResult.weakPoints.length > 0
        ? measureWeakPointBox(quizResult.weakPoints[0])
        : null;

    // Move entire Quiz Result block to next page if banner alone fits but first weak point would orphan
    ensureSpace(
      scoreBannerH +
        (firstWpMeasured ? 12 + firstWpMeasured.boxH : 4),
    );

    const isPerfect = quizResult.weakPoints.length === 0;
    doc.setFillColor(...(isPerfect ? COLORS.greenSoft : COLORS.cream));
    doc.setDrawColor(...(isPerfect ? COLORS.green : COLORS.coral));
    doc.setLineWidth(0.5);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, scoreBannerH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...(isPerfect ? COLORS.green : COLORS.coralDark));
    doc.text('QUIZ RESULT', MARGIN_X + 5, y + 6.5);

    doc.setFontSize(17);
    doc.setTextColor(...COLORS.ink);
    doc.text(
      `Score: ${quizResult.score} / ${quizResult.total}`,
      MARGIN_X + 5,
      y + 15.2,
    );

    const verdict = isPerfect
      ? 'Strong grasp! No weak points spotted.'
      : quizResult.score >= 3
        ? 'Almost exam-ready. Review the points below.'
        : 'Give the weak points below another slow read.';
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.inkSoft);
    const verdictLines = doc.splitTextToSize(verdict, CONTENT_W - 58) as string[];
    doc.text(
      verdictLines.slice(0, 2),
      MARGIN_X + 52,
      verdictLines.length > 1 ? y + 12.2 : y + 14.3,
    );

    y += scoreBannerH + 7;

    if (quizResult.weakPoints.length > 0) {
      if (firstWpMeasured) {
        ensureSpace(7 + firstWpMeasured.boxH);
      }
      // Set font AFTER ensureSpace so continuation header never resets heading to normal weight
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(...COLORS.ink);
      doc.text(
        `What to revise (${quizResult.weakPoints.length} ${
          quizResult.weakPoints.length === 1 ? 'point' : 'points'
        })`,
        MARGIN_X,
        y,
      );
      y += 5.5;

      quizResult.weakPoints.forEach((wp, idx) => {
        const { feedbackLines, excerptLines, boxH } =
          idx === 0 && firstWpMeasured
            ? firstWpMeasured
            : measureWeakPointBox(wp);
        ensureSpace(boxH + 2);

        doc.setFillColor(...COLORS.white);
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.35);
        doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH, 2, 2, 'FD');

        // Sunny yellow highlight behind weak point label
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        const wpText = sanitizePdfText(`0${idx + 1}. ${wp.weakPoint}`);
        const wpW = Math.min(CONTENT_W - 12, doc.getTextWidth(wpText));
        doc.setFillColor(...COLORS.yellow);
        doc.roundedRect(MARGIN_X + 4.5, y + 3.1, wpW + 1.4, 4.5, 0.7, 0.7, 'F');
        doc.setTextColor(...COLORS.ink);
        doc.text(wpText, MARGIN_X + 5.2, y + 6.4);

        let wy = y + 11;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.2);
        doc.setTextColor(...COLORS.inkSoft);
        for (const fLine of feedbackLines) {
          doc.text(fLine, MARGIN_X + 5, wy);
          wy += 4.4;
        }

        doc.setFontSize(8.2);
        doc.setTextColor(...COLORS.inkMuted);
        for (const eLine of excerptLines) {
          doc.text(eLine, MARGIN_X + 5, wy);
          wy += 3.8;
        }

        y += boxH + 4;
      });
    }
  }

  // --- RUNNING FOOTER (Page X of Y on every page) ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, PAGE_H - 11.5, PAGE_W - MARGIN_X, PAGE_H - 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLORS.inkMuted);
    doc.text(
      'Samjhao | Night-before exam study notes',
      MARGIN_X,
      PAGE_H - 7,
    );
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 7, {
      align: 'right',
    });
  }

  // Mobile-safe download with Blob fallback
  try {
    doc.save(filename);
  } catch {
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  return filename;
}

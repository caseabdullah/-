import { useEffect, useId, useMemo, useState, type KeyboardEvent } from 'react';
import { AlertCircle, GitBranch, Network, RefreshCw } from 'lucide-react';
import type { ConceptMapData, ConceptMapNode, StudyLanguage } from '../types';
import { ThinkingCharacterIllustration } from './Illustrations';

interface PositionedNode {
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

interface PositionedEdge {
  key: string;
  from: string;
  to: string;
  label: string;
  pathD: string;
  labelX: number;
  labelY: number;
  labelW: number;
  showLabel: boolean;
}

function wrapTextLines(text: string, maxChars: number, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
      continue;
    }
    if (`${current} ${word}`.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (lines.length === maxLines) {
        lines[lines.length - 1] =
          lines[lines.length - 1].length > maxChars - 1
            ? `${lines[lines.length - 1].slice(0, maxChars - 1)}…`
            : `${lines[lines.length - 1]}…`;
        return lines;
      }
      current = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
    }
  }

  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function measureLabelWidth(label: string): number {
  return Math.max(46, Math.min(132, Math.round(label.length * 6.8 + 18)));
}

/* ---------- DESKTOP LAYOUT (viewBox width = 840) ---------- */
function buildDesktopMapLayout(data: ConceptMapData): {
  width: number;
  height: number;
  nodes: PositionedNode[];
  edges: PositionedEdge[];
} {
  const width = 880;
  const centerNode = data.nodes.find((n) => n.isCenter) ?? data.nodes[0];
  const outerNodes = data.nodes.filter((n) => n.id !== centerNode.id);

  const leftNodes: ConceptMapNode[] = [];
  const rightNodes: ConceptMapNode[] = [];
  outerNodes.forEach((node, idx) => {
    if (idx % 2 === 0) {
      rightNodes.push(node);
    } else {
      leftNodes.push(node);
    }
  });

  const colW = 204;
  const leftX = 14;
  const centerX = 338;
  const rightX = 662;
  const vGap = 44;
  const padY = 28;

  const makeBox = (node: ConceptMapNode, x: number, y: number, isCenter = false): PositionedNode => {
    const lines = wrapTextLines(node.label, isCenter ? 18 : 19, 3);
    const h = Math.max(isCenter ? 72 : 58, 28 + lines.length * 19);
    return { node, x, y, w: colW, h, cx: x + colW / 2, cy: y + h / 2, lines };
  };

  const stackColumn = (items: ConceptMapNode[], x: number): { boxes: PositionedNode[]; totalH: number } => {
    const temp = items.map((n) => makeBox(n, x, 0, false));
    const totalH =
      temp.reduce((sum, b) => sum + b.h, 0) + Math.max(0, temp.length - 1) * vGap;
    return { boxes: temp, totalH };
  };

  const leftStack = stackColumn(leftNodes, leftX);
  const rightStack = stackColumn(rightNodes, rightX);
  const centerTemp = makeBox(centerNode, centerX, 0, true);

  const innerHeight = Math.max(leftStack.totalH, rightStack.totalH, centerTemp.h + 40);
  const height = innerHeight + padY * 2;

  const positioned: PositionedNode[] = [];

  const placeCentered = (boxes: PositionedNode[], totalH: number) => {
    let cursorY = padY + (innerHeight - totalH) / 2;
    for (const box of boxes) {
      positioned.push({ ...box, y: cursorY, cy: cursorY + box.h / 2 });
      cursorY += box.h + vGap;
    }
  };

  placeCentered(leftStack.boxes, leftStack.totalH);
  placeCentered(rightStack.boxes, rightStack.totalH);

  const centerY = padY + (innerHeight - centerTemp.h) / 2;
  positioned.push({ ...centerTemp, y: centerY, cy: centerY + centerTemp.h / 2 });

  const byId = new Map(positioned.map((p) => [p.node.id, p]));
  const positionedEdges: PositionedEdge[] = [];

  data.edges.forEach((edge, idx) => {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (!from || !to) return;

    const fromCenter = from.node.id === centerNode.id;
    const toCenter = to.node.id === centerNode.id;
    const shortLabel = edge.label.trim().slice(0, 22);
    const labelW = measureLabelWidth(shortLabel);

    if (fromCenter || toCenter) {
      const target = fromCenter ? to : from;
      const isRight = target.cx > centerTemp.cx;
      const startX = isRight ? from.x + from.w : from.x;
      const endX = isRight ? to.x : to.x + to.w;

      // Always route left-to-center / center-to-right smoothly across the gap
      let sx = startX;
      let ex = endX;
      if (toCenter) {
        sx = isRight ? from.x : from.x + from.w;
        ex = isRight ? to.x + to.w : to.x;
      }

      const sy = from.cy;
      const ey = to.cy;
      const midX = (sx + ex) / 2;
      const pathD = `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ey}, ${ex} ${ey}`;
      // Bias the pill toward the outer node so multiple labels never crowd near the center
      const t = fromCenter ? 0.68 : 0.32;
      const oneMinusT = 1 - t;
      const labelX =
        oneMinusT * oneMinusT * oneMinusT * sx +
        3 * oneMinusT * oneMinusT * t * midX +
        3 * oneMinusT * t * t * midX +
        t * t * t * ex;
      const labelY =
        oneMinusT * oneMinusT * oneMinusT * sy +
        3 * oneMinusT * oneMinusT * t * sy +
        3 * oneMinusT * t * t * ey +
        t * t * t * ey;

      positionedEdges.push({
        key: `${edge.from}-${edge.to}-${idx}`,
        from: edge.from,
        to: edge.to,
        label: shortLabel,
        pathD,
        labelX: Math.round((labelX + midX) / 2),
        labelY: Math.round(labelY),
        labelW: Math.min(112, labelW),
        showLabel: Boolean(shortLabel),
      });
    } else {
      // Cross-edge between two outer nodes — route cleanly underneath or gently on the side
      const sameSide = (from.cx < 420 && to.cx < 420) || (from.cx > 420 && to.cx > 420);
      if (sameSide) {
        const isLeft = from.cx < 420;
        const xAnchor = isLeft ? from.x : from.x + from.w;
        const ctrlX = isLeft ? xAnchor - 12 : xAnchor + 12;
        const pathD = `M ${xAnchor} ${from.cy} Q ${ctrlX} ${(from.cy + to.cy) / 2} ${xAnchor} ${to.cy}`;
        positionedEdges.push({
          key: `${edge.from}-${edge.to}-${idx}`,
          from: edge.from,
          to: edge.to,
          label: shortLabel,
          pathD,
          labelX: ctrlX,
          labelY: (from.cy + to.cy) / 2,
          labelW,
          showLabel: false,
        });
      } else {
        const routeY = height - 10;
        const pathD = `M ${from.cx} ${from.y + from.h} C ${from.cx} ${routeY}, ${to.cx} ${routeY}, ${to.cx} ${to.y + to.h}`;
        positionedEdges.push({
          key: `${edge.from}-${edge.to}-${idx}`,
          from: edge.from,
          to: edge.to,
          label: shortLabel,
          pathD,
          labelX: width / 2,
          labelY: routeY - 8,
          labelW,
          showLabel: false,
        });
      }
    }
  });

  return { width, height, nodes: positioned, edges: positionedEdges };
}

function buildDesktopProcessLayout(data: ConceptMapData): {
  width: number;
  height: number;
  nodes: PositionedNode[];
  edges: PositionedEdge[];
} {
  const width = 840;
  const count = data.nodes.length;
  const padX = 24;
  const padY = 26;
  const rowGap = 72;

  const isSingleRow = count <= 4;
  const row1Count = isSingleRow ? count : Math.ceil(count / 2);
  const row2Count = isSingleRow ? 0 : count - row1Count;
  const maxCols = Math.max(row1Count, row2Count);

  const gapX = maxCols >= 4 ? 54 : 76;
  const boxW = Math.floor((width - padX * 2 - gapX * (maxCols - 1)) / maxCols);

  const positioned: PositionedNode[] = [];

  const row1Nodes = data.nodes.slice(0, row1Count);
  const row2Nodes = data.nodes.slice(row1Count); // rendered right-to-left (serpentine)

  const makeBox = (node: ConceptMapNode, x: number, y: number, stepNumber: number): PositionedNode => {
    const lines = wrapTextLines(node.label, boxW > 180 ? 18 : 15, 3);
    const h = Math.max(66, 36 + lines.length * 18);
    return { node, x, y, w: boxW, h, cx: x + boxW / 2, cy: y + h / 2, lines, stepNumber };
  };

  const row1Temp = row1Nodes.map((n, i) => makeBox(n, 0, 0, i + 1));
  const row1H = Math.max(...row1Temp.map((b) => b.h));
  const row1TotalW = row1Count * boxW + (row1Count - 1) * gapX;
  const row1StartX = (width - row1TotalW) / 2;

  row1Temp.forEach((b, i) => {
    const x = row1StartX + i * (boxW + gapX);
    positioned.push({ ...b, x, y: padY, cx: x + boxW / 2, cy: padY + b.h / 2 });
  });

  let totalHeight = padY * 2 + row1H;

  if (row2Count > 0) {
    const row2Temp = row2Nodes.map((n, i) => makeBox(n, 0, 0, row1Count + i + 1));
    const row2H = Math.max(...row2Temp.map((b) => b.h));
    const row2Y = padY + row1H + rowGap;

    // Align right edge of row 2 with right edge of row 1 for crisp vertical drop arrow!
    const row1RightEdge = row1StartX + row1TotalW;
    row2Temp.forEach((b, i) => {
      // i = 0 sits at the rightmost slot directly under the last node of row 1
      const x = row1RightEdge - boxW - i * (boxW + gapX);
      positioned.push({ ...b, x, y: row2Y, cx: x + boxW / 2, cy: row2Y + b.h / 2 });
    });

    totalHeight = row2Y + row2H + padY;
  }

  const byId = new Map(positioned.map((p) => [p.node.id, p]));
  const positionedEdges: PositionedEdge[] = [];

  // Prefer sequential edges following step order for clean visual flow
  for (let i = 0; i < data.nodes.length - 1; i++) {
    const srcNode = data.nodes[i];
    const dstNode = data.nodes[i + 1];
    const from = byId.get(srcNode.id);
    const to = byId.get(dstNode.id);
    if (!from || !to) continue;

    const matchingEdge = data.edges.find(
      (e) => e.from === srcNode.id && e.to === dstNode.id,
    );
    const shortLabel = (matchingEdge?.label || '').trim().slice(0, 18);
    const labelW = measureLabelWidth(shortLabel);

    const sameRow = Math.abs(from.y - to.y) < 10;
    if (sameRow) {
      const goingRight = to.cx > from.cx;
      const sx = goingRight ? from.x + from.w : from.x;
      const ex = goingRight ? to.x : to.x + to.w;
      const sy = from.cy;
      const ey = to.cy;
      positionedEdges.push({
        key: `${from.node.id}-${to.node.id}-${i}`,
        from: from.node.id,
        to: to.node.id,
        label: shortLabel,
        pathD: `M ${sx} ${sy} L ${ex} ${ey}`,
        labelX: (sx + ex) / 2,
        labelY: sy - 20,
        labelW,
        showLabel: Boolean(shortLabel),
      });
    } else {
      // Vertical connector turning from Row 1 end down into Row 2 start
      const sx = from.cx;
      const sy = from.y + from.h;
      const ex = to.cx;
      const ey = to.y;
      positionedEdges.push({
        key: `${from.node.id}-${to.node.id}-${i}`,
        from: from.node.id,
        to: to.node.id,
        label: shortLabel,
        pathD: `M ${sx} ${sy} L ${ex} ${ey}`,
        labelX: sx,
        labelY: (sy + ey) / 2,
        labelW,
        showLabel: Boolean(shortLabel),
      });
    }
  }

  return { width, height: totalHeight, nodes: positioned, edges: positionedEdges };
}

/* ---------- MOBILE VERTICAL LAYOUT (viewBox width = 328, 1:1 scale at 360px) ---------- */
function buildMobileLayout(data: ConceptMapData): {
  width: number;
  height: number;
  nodes: PositionedNode[];
  edges: PositionedEdge[];
} {
  const width = 328;
  const positioned: PositionedNode[] = [];
  const positionedEdges: PositionedEdge[] = [];

  if (data.layout === 'process') {
    const x = 14;
    const boxW = 300;
    const gapY = 54;
    let cursorY = 12;

    data.nodes.forEach((node, idx) => {
      const lines = wrapTextLines(node.label, 27, 2);
      const h = Math.max(54, 24 + lines.length * 18);
      positioned.push({
        node,
        x,
        y: cursorY,
        w: boxW,
        h,
        cx: x + boxW / 2,
        cy: cursorY + h / 2,
        lines,
        stepNumber: idx + 1,
      });
      cursorY += h + gapY;
    });

    for (let i = 0; i < positioned.length - 1; i++) {
      const from = positioned[i];
      const to = positioned[i + 1];
      const matching = data.edges.find(
        (e) => e.from === from.node.id && e.to === to.node.id,
      );
      const shortLabel = (matching?.label || '').trim().slice(0, 22);
      positionedEdges.push({
        key: `${from.node.id}-${to.node.id}-${i}`,
        from: from.node.id,
        to: to.node.id,
        label: shortLabel,
        pathD: `M ${from.cx} ${from.y + from.h} L ${to.cx} ${to.y - 2}`,
        labelX: from.cx,
        labelY: from.y + from.h + (to.y - (from.y + from.h)) / 2,
        labelW: measureLabelWidth(shortLabel),
        showLabel: Boolean(shortLabel),
      });
    }

    const totalHeight = cursorY - gapY + 14;
    return { width, height: totalHeight, nodes: positioned, edges: positionedEdges };
  }

  // Mobile concept map: Main Idea on top + clean vertical left trunk with labeled right branches
  const centerNode = data.nodes.find((n) => n.isCenter) ?? data.nodes[0];
  const outerNodes = data.nodes.filter((n) => n.id !== centerNode.id);

  const centerLines = wrapTextLines(centerNode.label, 26, 2);
  const centerH = Math.max(58, 24 + centerLines.length * 19);
  const centerBox: PositionedNode = {
    node: centerNode,
    x: 12,
    y: 12,
    w: 304,
    h: centerH,
    cx: 164,
    cy: 12 + centerH / 2,
    lines: centerLines,
  };
  positioned.push(centerBox);

  const trunkX = 28;
  const branchX = 56;
  const branchW = 260;
  let cursorY = 12 + centerH + 40;

  outerNodes.forEach((node, idx) => {
    const lines = wrapTextLines(node.label, 24, 2);
    const h = Math.max(50, 22 + lines.length * 18);
    const box: PositionedNode = {
      node,
      x: branchX,
      y: cursorY,
      w: branchW,
      h,
      cx: branchX + branchW / 2,
      cy: cursorY + h / 2,
      lines,
    };
    positioned.push(box);

    // Find matching edge to/from center node
    const edge = data.edges.find(
      (e) =>
        (e.from === centerNode.id && e.to === node.id) ||
        (e.to === centerNode.id && e.from === node.id),
    );
    const shortLabel = (edge?.label || '').trim().slice(0, 22);
    const startY = centerBox.y + centerBox.h;
    const cornerY = box.cy;

    positionedEdges.push({
      key: `${centerNode.id}-${node.id}-${idx}`,
      from: centerNode.id,
      to: node.id,
      label: shortLabel,
      pathD: `M ${trunkX} ${startY} L ${trunkX} ${cornerY - 8} Q ${trunkX} ${cornerY} ${trunkX + 8} ${cornerY} L ${branchX - 3} ${cornerY}`,
      labelX: branchX + 4 + measureLabelWidth(shortLabel) / 2,
      labelY: box.y - 16,
      labelW: measureLabelWidth(shortLabel),
      showLabel: Boolean(shortLabel),
    });

    cursorY += h + 40;
  });

  const totalHeight = cursorY - 40 + 16;
  return { width, height: totalHeight, nodes: positioned, edges: positionedEdges };
}

interface ConceptMapProps {
  data: ConceptMapData | null;
  loading: boolean;
  error: string | null;
  language: StudyLanguage;
  onRetry: () => void;
}

export function ConceptMap({
  data,
  loading,
  error,
  language,
  onRetry,
}: ConceptMapProps) {
  const markerPrefix = useId().replace(/:/g, '');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!data || data.nodes.length === 0) {
      setSelectedId(null);
      return;
    }
    const defaultNode =
      data.layout === 'map'
        ? data.nodes.find((n) => n.isCenter) ?? data.nodes[0]
        : data.nodes[0];
    setSelectedId(defaultNode.id);
  }, [data]);

  const desktopLayout = useMemo(() => {
    if (!data) return null;
    return data.layout === 'process'
      ? buildDesktopProcessLayout(data)
      : buildDesktopMapLayout(data);
  }, [data]);

  const mobileLayout = useMemo(() => {
    if (!data) return null;
    return buildMobileLayout(data);
  }, [data]);

  const selectedNode = useMemo(() => {
    if (!data || !selectedId) return null;
    return data.nodes.find((n) => n.id === selectedId) ?? null;
  }, [data, selectedId]);

  const handleKeySelect = (event: KeyboardEvent<SVGGElement>, nodeId: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedId(nodeId);
    }
  };

  const renderSvgDiagram = (
    layout: {
      width: number;
      height: number;
      nodes: PositionedNode[];
      edges: PositionedEdge[];
    },
    isMobile: boolean,
  ) => {
    const arrowId = `${markerPrefix}-${isMobile ? 'm' : 'd'}-arrow`;
    const arrowActiveId = `${markerPrefix}-${isMobile ? 'm' : 'd'}-arrow-active`;

    return (
      <svg
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className={isMobile ? 'w-full h-auto block' : 'w-full h-auto block'}
        role="img"
        aria-label={data?.title || 'Concept map diagram'}
      >
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--border-strong)" />
          </marker>
          <marker
            id={arrowActiveId}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-primary)" />
          </marker>
        </defs>

        {/* Connector lines / arrows */}
        <g>
          {layout.edges.map((edge) => {
            const isHighlighted =
              selectedId === edge.from || selectedId === edge.to;
            return (
              <path
                key={edge.key}
                d={edge.pathD}
                fill="none"
                stroke={
                  isHighlighted ? 'var(--accent-primary)' : 'var(--border-strong)'
                }
                strokeWidth={isHighlighted ? 2.6 : 2}
                strokeLinecap="round"
                strokeLinejoin="round"
                markerEnd={`url(#${isHighlighted ? arrowActiveId : arrowId})`}
              />
            );
          })}
        </g>

        {/* Nodes */}
        <g>
          {layout.nodes.map((item) => {
            const isSelected = selectedId === item.node.id;
            const isCenter = Boolean(item.node.isCenter);

            const fill = isCenter
              ? 'var(--accent-primary)'
              : isSelected
                ? 'var(--accent-soft-bg)'
                : 'var(--surface-input)';
            const stroke = isCenter
              ? 'var(--accent-primary-lip)'
              : isSelected
                ? 'var(--accent-primary)'
                : 'var(--border-strong)';
            const textColor = isCenter
              ? 'var(--accent-primary-ink)'
              : 'var(--text-main)';
            const lipColor = isCenter
              ? 'var(--accent-primary-lip)'
              : isSelected
                ? 'var(--accent-primary)'
                : 'var(--card-lip)';

            const textStartY =
              item.cy -
              ((item.lines.length - 1) * (isMobile ? 17 : 18)) / 2 +
              (item.stepNumber ? 5 : 4.5);

            return (
              <g
                key={item.node.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${item.node.label}: ${item.node.detail}`}
                onClick={() => setSelectedId(item.node.id)}
                onKeyDown={(e) => handleKeySelect(e, item.node.id)}
                className="cursor-pointer focus:outline-none"
              >
                {/* Solid tactile bottom shadow lip */}
                <rect
                  x={item.x}
                  y={item.y + 3}
                  width={item.w}
                  height={item.h}
                  rx={12}
                  fill={lipColor}
                />
                {/* Main node box */}
                <rect
                  x={item.x}
                  y={item.y}
                  width={item.w}
                  height={item.h}
                  rx={12}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected || isCenter ? 2.6 : 2}
                />

                {/* Optional step number pill for process flowcharts */}
                {item.stepNumber && (
                  <g>
                    <rect
                      x={item.x + 10}
                      y={item.y + 7}
                      width={22}
                      height={16}
                      rx={5}
                      fill={
                        isSelected
                          ? 'var(--accent-primary)'
                          : 'var(--surface-subtle)'
                      }
                    />
                    <text
                      x={item.x + 21}
                      y={item.y + 19}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono, monospace"
                      fill={
                        isSelected
                          ? 'var(--accent-primary-ink)'
                          : 'var(--accent-text-on-bg)'
                      }
                    >
                      {item.stepNumber}
                    </text>
                  </g>
                )}

                {/* Node label text wrapped cleanly */}
                <text
                  x={item.cx}
                  y={textStartY}
                  textAnchor="middle"
                  fontSize={isCenter ? (isMobile ? '14.5' : '15') : isMobile ? '13.5' : '13.5'}
                  fontWeight={isCenter ? '700' : '600'}
                  fontFamily="Fredoka, Nunito, sans-serif"
                  fill={textColor}
                >
                  {item.lines.map((line, lineIdx) => (
                    <tspan
                      key={lineIdx}
                      x={item.cx}
                      dy={lineIdx === 0 ? 0 : isMobile ? 17 : 18}
                    >
                      {line}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </g>

        {/* Relation label badges rendered on top with solid masking fill */}
        <g pointerEvents="none">
          {layout.edges.map((edge) => {
            if (!edge.showLabel || !edge.label) return null;
            const isHighlighted =
              selectedId === edge.from || selectedId === edge.to;
            return (
              <g key={`lbl-${edge.key}`}>
                <rect
                  x={edge.labelX - edge.labelW / 2}
                  y={edge.labelY - 10}
                  width={edge.labelW}
                  height={20}
                  rx={6}
                  fill="var(--surface-card)"
                  stroke={
                    isHighlighted
                      ? 'var(--accent-primary)'
                      : 'var(--border-main)'
                  }
                  strokeWidth="1.4"
                />
                <text
                  x={edge.labelX}
                  y={edge.labelY + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="Nunito, sans-serif"
                  fill={
                    isHighlighted
                      ? 'var(--accent-text-on-bg)'
                      : 'var(--text-soft)'
                  }
                >
                  {edge.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    );
  };

  return (
    <section
      aria-labelledby="concept-map-heading"
      className="study-card rounded-2xl p-4 sm:p-7 min-w-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold text-accent-text mb-1">
            {data?.layout === 'process' ? (
              <GitBranch className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Network className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {data?.layout === 'process'
                ? language === 'Urdu'
                  ? 'مرحلہ وار فلو چارٹ'
                  : 'Step-by-step flowchart'
                : language === 'Urdu'
                  ? 'کانسیپٹ میپ'
                  : 'Concept map'}
            </span>
          </div>
          <h2
            id="concept-map-heading"
            className="font-display text-lg sm:text-xl font-bold text-ink leading-snug"
          >
            {data?.title || (language === 'Urdu' ? 'اس موضوع کا تصویری نقشہ' : 'Visual map of this topic')}
          </h2>
        </div>

        {data && (
          <span className="text-xs font-mono font-semibold tabular-nums text-ink-muted">
            {data.nodes.length} {language === 'Urdu' ? 'نکات' : 'points'}
          </span>
        )}
      </div>

      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border-2 border-dashed border-rule bg-paper-muted/60 px-4 py-5 flex items-center gap-4"
        >
          <div className="w-[74px] sm:w-[88px] shrink-0">
            <ThinkingCharacterIllustration className="w-full h-auto block" />
          </div>
          <div className="min-w-0">
            <p className={['font-display text-base font-bold text-ink', language === 'Urdu' ? 'font-[family-name:var(--font-urdu)] text-[17px]' : ''].join(' ')}>
              {language === 'Urdu' ? 'آپ کا کانسیپٹ میپ بنایا جا رہا ہے...' : 'Drawing your concept map...'}
            </p>
            <p className={['text-xs sm:text-sm font-medium text-ink-soft mt-0.5', language === 'Urdu' ? 'font-[family-name:var(--font-urdu)]' : ''].join(' ')}>
              {language === 'Urdu' ? 'بنیادی خیال اور اہم نکات کو آسان ڈایاگرام میں جوڑا جا رہا ہے۔' : 'Connecting the main idea and key points into an easy diagram.'}
            </p>
          </div>
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl border-2 border-wrong/40 bg-wrong-bg px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-sm font-semibold text-wrong min-w-0 flex-1">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-snug break-words">{error}</p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="btn-option-press min-h-[38px] px-3.5 rounded-lg border-2 border-wrong/50 bg-paper-sheet text-xs font-bold text-ink inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !error && data && desktopLayout && mobileLayout && (
        <div className="space-y-4">
          <div className="rounded-xl border-2 border-rule bg-paper-input/70 p-2 sm:p-4 overflow-hidden">
            {/* Desktop SVG diagram (horizontal / radial / 2-row snake) */}
            <div className="hidden md:block">
              {renderSvgDiagram(desktopLayout, false)}
            </div>
            {/* Mobile vertical SVG diagram (1:1 pixel scale for 360px readability) */}
            <div className="block md:hidden max-w-[340px] mx-auto">
              {renderSvgDiagram(mobileLayout, true)}
            </div>
          </div>

          {/* One-line explanation bar on node tap */}
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border-2 border-accent/45 bg-accent-soft px-4 py-3.5"
          >
            {selectedNode ? (
              <div>
                <p className="font-display text-sm sm:text-[15px] font-bold text-accent-text">
                  {selectedNode.label}
                </p>
                <p className="text-sm sm:text-[15px] font-medium text-ink mt-0.5 leading-relaxed break-words">
                  {selectedNode.detail}
                </p>
              </div>
            ) : (
              <p className="text-sm font-semibold text-ink-soft">
                Tap any point in the diagram to see a one-line explanation.
              </p>
            )}
          </div>

          <p className="text-xs font-semibold text-ink-muted">
            Tap any box in the diagram to read its one-line explanation.
          </p>
        </div>
      )}
    </section>
  );
}

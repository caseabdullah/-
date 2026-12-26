import React from 'react';

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely renders prose with yellow highlighter <mark> spans for matched key terms.
 * Uses pure React elements (no HTML injection) and matches longest terms first.
 */
export function renderHighlightedText(
  text: string,
  keyTerms: string[],
  maxMatchesPerBlock = 6,
): React.ReactNode {
  if (!text) return null;

  const cleanedTerms = Array.from(
    new Set(
      keyTerms
        .map((term) => term.trim())
        .filter((term) => term.length >= 3 && term.length <= 48),
    ),
  ).sort((a, b) => b.length - a.length);

  if (cleanedTerms.length === 0) {
    return text;
  }

  const pattern = new RegExp(
    `(${cleanedTerms.map((term) => escapeRegExp(term)).join('|')})`,
    'gi',
  );

  const parts = text.split(pattern);
  if (parts.length === 1) {
    return text;
  }

  const seenLower = new Set<string>();
  let count = 0;

  return parts.map((part, index) => {
    if (!part) return null;
    const isMatch = index % 2 === 1;
    if (!isMatch) {
      return <React.Fragment key={index}>{part}</React.Fragment>;
    }

    const lower = part.toLowerCase();
    // Highlight the first occurrence of each term in a block to keep pages calm and readable.
    if (seenLower.has(lower) || count >= maxMatchesPerBlock) {
      return <React.Fragment key={index}>{part}</React.Fragment>;
    }

    seenLower.add(lower);
    count += 1;
    return (
      <mark key={index} className="marker-highlight">
        {part}
      </mark>
    );
  });
}

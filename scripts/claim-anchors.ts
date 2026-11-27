/** Parsing and matching of claims-ledger anchors; see check-claim-anchors.ts. */

/** A string literal in the Claude Code binary that a ledger claim rests on. */
export interface ClaimAnchor {
  id: string;
  literal: string;
}

/**
 * The anchors in a ledger's fenced `anchors` blocks: each non-blank line is
 * an id, one space, then the literal (the rest of the line, verbatim).
 */
export function anchorsInLedger(markdown: string): ClaimAnchor[] {
  const anchorBlocks = markdown.matchAll(/^```anchors\n([\s\S]*?)^```$/gm);
  return [...anchorBlocks].flatMap(([, blockBody]) =>
    blockBody
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => {
        const spaceIndex = line.indexOf(' ');
        return spaceIndex === -1
          ? { id: line, literal: '' }
          : { id: line.slice(0, spaceIndex), literal: line.slice(spaceIndex + 1) };
      }),
  );
}

/** How many times `literal` occurs in `haystack` as UTF-8 bytes; 0 for an empty literal. */
export function occurrenceCount(haystack: Buffer, literal: string): number {
  const literalBytes = Buffer.from(literal, 'utf8');
  if (literalBytes.length === 0) return 0;
  let count = 0;
  for (
    let matchIndex = haystack.indexOf(literalBytes);
    matchIndex !== -1;
    matchIndex = haystack.indexOf(literalBytes, matchIndex + 1)
  ) {
    count++;
  }
  return count;
}

/**
 * Counts each claims-ledger anchor (docs/claims/*.md, its `anchors` block:
 * one `<id> <literal>` per line) in a Claude Code binary, and optionally in
 * the previous version's binary, so a version update starts from the list of
 * anchors that vanished or appeared. Literals are matched as UTF-8 bytes.
 * A missing anchor means "locate it again"; see
 * skills/update-claude-code-posts/SKILL.md.
 *
 * Usage: node scripts/check-claim-anchors.ts <binary> [<previousBinary>]
 * Exits 1 when an anchor is missing from <binary>.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type ClaimAnchor, anchorsInLedger, occurrenceCount } from './claim-anchors.ts';

/** An anchor together with the ledger (docs/claims/<ledgerSlug>.md) that lists it. */
interface LedgerAnchor {
  ledgerSlug: string;
  anchor: ClaimAnchor;
}

interface AnchorCount extends LedgerAnchor {
  binaryCount: number;
  previousBinaryCount: number | undefined;
}

function ledgerAnchors(claimsDir: string): LedgerAnchor[] {
  return readdirSync(claimsDir)
    .filter((fileName) => fileName.endsWith('.md'))
    .flatMap((fileName) =>
      anchorsInLedger(readFileSync(join(claimsDir, fileName), 'utf8')).map((anchor) => ({
        ledgerSlug: basename(fileName, '.md'),
        anchor,
      })),
    );
}

function anchorCountLine({
  ledgerSlug,
  anchor,
  binaryCount,
  previousBinaryCount,
}: AnchorCount): string {
  const anchorStatus = binaryCount === 0 ? 'MISSING' : previousBinaryCount === 0 ? 'NEW' : 'ok';
  const previousCountNote =
    previousBinaryCount === undefined ? '' : ` (previous ${previousBinaryCount})`;
  return `${anchorStatus.padEnd(7)} ${ledgerSlug}/${anchor.id}: ${binaryCount}${previousCountNote}`;
}

const [binaryPath, previousBinaryPath] = process.argv.slice(2);
if (binaryPath === undefined) {
  console.error('usage: node scripts/check-claim-anchors.ts <binary> [<previousBinary>]');
  process.exit(2);
}
const claimsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'claims');
const binaryBytes = readFileSync(binaryPath);
const previousBinaryBytes =
  previousBinaryPath === undefined ? undefined : readFileSync(previousBinaryPath);
const anchorCounts: AnchorCount[] = ledgerAnchors(claimsDir).map((ledgerAnchor) => ({
  ...ledgerAnchor,
  binaryCount: occurrenceCount(binaryBytes, ledgerAnchor.anchor.literal),
  previousBinaryCount:
    previousBinaryBytes && occurrenceCount(previousBinaryBytes, ledgerAnchor.anchor.literal),
}));
for (const anchorCount of anchorCounts) console.log(anchorCountLine(anchorCount));
process.exit(anchorCounts.some((anchorCount) => anchorCount.binaryCount === 0) ? 1 : 0);

---
name: update-claude-code-posts
description: Recheck every Claude Code post against a new Claude Code version and update the posts and their claims ledgers.
disable-model-invocation: true
---

# Update Claude Code posts

The argument is the target Claude Code version (`2.1.N`; clauctl's SDK pin
`0.3.N` bundles it). Run this after clauctl's update to that SDK
(`~/git/geraschenko/clauctl/docs/specs/sdk-updates/sdk-0.3.N.md`), because
this procedure reads that update's outputs.

## Fixed facts

- **The ledgers are the inventory.** `docs/claims/<post-slug>.md` exists for
  every post whose claims depend on the Claude Code version. Each one lists
  the post's version stamps, its claims by section, and how to recheck each
  claim, and records the last verified version. A new Claude Code post gets
  a ledger when it's written.
- **clauctl is the upstream evidence:**
  - the update spec (changelog digest and "How the SDK is changing");
  - the bundled binary,
    `node_modules/@anthropic-ai/claude-agent-sdk-linux-x64/claude`;
  - the tool capture, `scripts/claude-tools/tool-schemas.json`;
  - the compact-boundary suite's `docs/derisk/compact-boundary-injection/FINDINGS.md`.

  If a claim rests on one of clauctl's live runs and that run hasn't
  happened for this version yet, the claim stays unverified.
- **Previous binaries,** for comparing a claim across versions:
  `~/.local/share/claude/versions/<version>` (standalone installs), and
  older clauctl worktrees (`find ~ -path
  '*claude-agent-sdk-linux-x64/claude'`). Each worktree's version is
  `claudeCodeVersion` in the sibling `claude-agent-sdk/package.json`.
- **Searching the ~400 MB binary:** `grep` here is ugrep. Wide regex
  context fails its complexity limit or pins a core. Find offsets with
  `grep -aboF '<literal>'` and read around them with `dd bs=1 skip=… count=…
  | tr -c '[:print:]\n' .`, or scan with Python `mmap` + `re` (`python3
  -I`). Anchor on string literals. Minified identifiers change every
  build, and literals may become templates (the Bash-first paragraph's
  tool names became `${…}` constants). A missing anchor means "locate it
  again", not "the behaviour changed".
- **Anchors are counted by `scripts/check-claim-anchors.ts <binary>
  [<previousBinary>]`**, from each ledger's `anchors` block (one `<id>
  <literal>` per line; prose names anchors by bold id). An anchor shows
  that a literal exists, which is enough for presence claims. Claims about
  gating, defaults and per-model behaviour need reading around the anchor.
- **A string in the binary is not reachability.** A UI claim (a menu
  option, a dialog) is checked by Anton in the native TUI. The Rewind
  dialog's Summarize options are in the 2.1.332 binary but don't appear.
- **Claims kept by clauctl's SDK tests** (most of claude-context's, via
  `tests/sdk/compact-boundary-suite.test.ts`) hold for a version when
  clauctl's update spec records that suite green, or records its drift,
  for that version.
- **Defaults are conditional.** A default can depend on the model (the
  `capabilities:[…]` arrays in the binary's model table), on the account
  (GrowthBook `tengu_*` gates, server client-data), or on the mode. A claim
  about a default names the models or modes it covers.
- **Anton supplies the voice** (AGENTS.md). Correct facts inside existing
  sentences. A new sentence is a rough draft for him, listed in the report.

## Procedure

1. Read clauctl's update spec in full. Note every change that touches a
   ledger's subject, including changes that widen or narrow a claim's
   reach without touching its mechanism. Example: 2.1.326 started
   interactive sessions in auto mode, so the auto-mode-only Bash guidance
   began reaching default sessions.
2. Run `scripts/check-claim-anchors.ts` on the target binary with the previous
   verified version's binary, and relocate every MISSING anchor. Then
   recheck every claim in every ledger against the target version. Done
   when each claim has a verdict:
   - **holds**: evidence at the new version;
   - **changed**: the new behaviour, its evidence, and the version it
     changed in if a previous binary shows it;
   - **unverified**: who can check it (Anton in the native TUI, a clauctl
     live run) and why the binary can't.
3. Look for new material: tools added or removed in the capture, and
   settings or features in the changelog digest that bear on a post's
   advice. These are proposals for the report. Anton decides what a post
   recommends.
4. Edit each post: changed claims, version stamps, and `updatedDate` when
   any stamp moves. State current behaviour, and name the version where a
   behaviour changed when readers on older versions would otherwise be
   misled.
5. Regenerate each ledger's listed assets, or hand Anton the commands
   for steps that need credentials or taste. An asset whose regeneration is
   blocked keeps its old version, and the post shouldn't claim otherwise.
6. Update each ledger: new verdicts, new anchors (in its `anchors` block),
   and the Verified line. The update is done only when no ledger has a
   claim marked as blocking it.
   Run `npm run presubmit`.
7. Report per post: changed claims; drafted sentences awaiting Anton's
   voice; unverified claims with who can check them; proposals from step 3;
   blocked assets.

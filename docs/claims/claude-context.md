# Claims ledger: claude-context

Post: `src/content/blog/claude-context/index.mdx`. Procedure:
`skills/update-claude-code-posts/SKILL.md`.

The post's loader model comes from clauctl's compact-boundary experiments,
whose regression suite reruns on every SDK bump: clauctl
`docs/derisk/compact-boundary-injection/FINDINGS.md` ("Provenance" and
"Version drift observed"). A version whose suite rerun reports no loader
drift confirms the relink rules, examples, and gotchas 1–5; read each
reported drift against the post.

Verified: **2.1.332** (2026-11-26, suite rerun on SDK 0.3.332).

## Version stamps

- Gotcha "tested on Claude Agent SDK X (bundled CLI Y)" and `updatedDate`.

## Claims

"FINDINGS" below is clauctl's
`docs/derisk/compact-boundary-injection/FINDINGS.md`; its claims are kept by
clauctl's `tests/sdk/compact-boundary-suite.test.ts`, which every SDK
update runs (the update spec's Tests section records the run).

- Relink rules (anchor + preserved list + current branch), the `/compact`,
  "up to", "from" and set-context shapes: FINDINGS §1 Relink, §2 Leaf
  selection.
- Gotcha 1, tool pairing: dead calls and orphan results drop; since 2.1.332
  a trailing turn with unanswered calls is healed with synthetic `is_error`
  results (FINDINGS §4, p20-kill0/kill1); a dead call followed by a later
  turn still drops (p17, p20-kill1-later).
- Gotchas 2–5 (anchor fallback, parallel-call patching, missing uuid gives
  up, history only): FINDINGS §2, §3, §1, "Capability / scope table".
- Gotcha "session file lags the `result` event by ~100ms": observed in
  clauctl, not rechecked per version.
- Gotcha "No response requested." after native `/compact`: **unverified.**
  FINDINGS mentions that turn only after a file ending at a tool result
  (§4). The native request after `/compact` in Anton's session
  `72283940-f536-459b-99b0-f4858a79d6f8` (jsonl lines 73–80) is summary,
  preserved "ok", re-injected Read reminders, with no such turn, because
  the preserved response follows the summary.
- Re-injection of recent tool calls as `<system-reminder>` text after
  native compaction: FINDINGS "Summarization (Q5)"; seen in the same
  request.
- `resumeSessionAt` rewinds within active context: SDK `Options`.
- Intro "[Edit: …the summarize variants were removed…]": holds (Anton's
  Esc-Esc check, 2.1.332: the Rewind dialog offers only "Restore the
  conversation"). The binary still has the Summarize options
  (**summarize-ui**) behind `onSummarize`, which some untraced gate leaves
  unset: binary presence is not reachability.
- Native rewind (not yet in the post): targets are user prompts only,
  including prompts from before a `/compact` that this process still holds.
  It writes no boundary; the new prompt's `parentUuid` is the rewound
  prompt's parent, and the live process sends its in-memory branch (session
  `72283940…`: the prompt at line 195 rewinds past the second boundary and
  its request, lines 198–203, opens with the first compaction's summary).
  A resume does not rebuild it (clauctl `capture-api-request.ts`,
  2026-11-27): it sends summary 2, the reply preserved from the abandoned
  branch, then the rewound branch. That's gotcha 2's fallback, so a native
  rewind past a `/compact` holds only within one process. Confirmed by
  session `3b9dc908-83ed-41ec-8301-3388e48d57d2`: BRANCH replaced "one
  MORE" behind a compaction and was answered without MORE; after a restart
  TREE's answer included MORE (the resume request: summary, preserved
  reply with MORE, BRANCH, TREE). The TUI shows the pre-compaction
  messages on resume, so the screen misleads. Post: the native-rewind
  gotcha.

## Anchors

```anchors
summarize-ui label:"Summarize from here"
```

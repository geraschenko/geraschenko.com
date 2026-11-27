# Claims ledger: claude-settings

Post: `src/content/blog/claude-settings/index.mdx`. Procedure:
`skills/update-claude-code-posts/SKILL.md`. Anchors (bold ids below) are
string literals in the bundled binary, listed in the `anchors` block at the
end and counted by `scripts/check-claim-anchors.ts`. History and deeper binary
notes: `docs/specs/claude-settings.md` WORK LOG.

Verified: **2.1.332** (2026-11-28), except where a claim says otherwise.

## Version stamps

- Intro "tested with Claude Code X" and `updatedDate`.
- Tool chart: `tool-schemas.json` / `tool-costs.json` carry `claudeVersion`;
  the chart prints it. Comments in `schema-params.ts`, `tool-costs.ts` and
  `generate-tool-costs.ts` name the version they were checked against.
- `context-all.ansi`: a 2.1.309 capture; recapture only if `/context all`
  output changed in a way the post's point depends on.

## Assets

The pipeline is in `generate-tool-costs.ts`'s header: copy clauctl's
capture over `tool-schemas.json`, run `generate-tool-costs.ts` (needs
`ANTHROPIC_API_KEY`, so Anton runs it), then `generate-hero-image.ts`.

## #keep

- `cleanupPeriodDays` defaults to 30 (**cleanup-default**, the schema's
  description).

## #token-reminder

- `CLAUDE_CODE_TOTAL_TOKENS_REMINDER` (**total-tokens-env**) is
  enum-valued (**total-tokens-modes**); `padded-countdown` budgets
  15000000 (**total-tokens-text** is the reminder's text).
- Default: `padded-countdown` only for models whose capability list has
  `"total_tokens_reminder"`, else off (server client-data can override).
  2.1.332: absent for Opus 5.5, Sonnet 5.5, Fable 5.2 and Mythos 5.2,
  present for Haiku 5.5 and every older model; 2.1.280 had no such
  capability (on for every model). Read each model's own `capabilities`
  array, the first after its `{id:"claude-…"`; attributing arrays by
  position across the table once misassigned them.
- `CLAUDE_CODE_ENABLE_TOKEN_USAGE_ATTACHMENT` (**token-usage-env**) sends
  `Token usage: used/total; remaining remaining` (**token-usage-format**),
  total = window minus a reply reserve.
- "Auto-compaction fires at about 13–15k remaining": observed, not traced
  in the binary.

## #no-bash

- The Bash-first paragraph quoted in the post (**bash-first-text**,
  **bash-first-fallback**) is a template whose `${…}` constants resolve to
  Bash/Read/Edit/Write.
- It's attached only in mode `auto` or `bypassPermissions`
  (**auto-mode-attachment**: its builder returns `[]` for other modes) and
  is disabled by `CLAUDE_CODE_THRIFTY_SONIC` set false (**thrifty-env**).
  Default strictness `"strict"` (**cozy-teapot** picks "relaxed").
- Interactive sessions start in auto where available since 2.1.326
  (changelog, via clauctl `docs/specs/sdk-updates/sdk-0.3.332.md`).
- Bash tool description contains `` IMPORTANT: Avoid using this tool to run `cat` ``
  in default mode (`tool-schemas.json`, Bash's `descriptionVariants`). In
  auto/bypass mode it's dropped when the same assignment as the paragraph
  (`CLAUDE_CODE_THRIFTY_SONIC`, else per model) is on. The paragraph is
  decided per request from the current mode, but the trimmed definition is
  pinned at the session's first tools build (clauctl
  `docs/derisk/tool-roster/FINDINGS.md`, "Bash's description and the
  permission mode"). So both arrive together only after a default→auto
  switch: read from the binary, not observed live. Whether 2.1.258 (the
  capture) already trimmed is unchecked.
- Per-model assignment: forced on models with the Opus 5.5 or Fable 5.1
  prompt bundle, a `tengu_thrifty_sonic` cohort on Opus 5, off otherwise
  (FINDINGS, same section).
- The thrifty-sonic capture is from 2.1.258; it shows an event, not current
  behaviour, so it is not recaptured.

## #tools

- Every tool in `tool-settings.json`'s deny list exists in the capture.
  The feature table's settings exist in the binary (**setting-…**);
  check their descriptions against the settings reference docs.
- The chart shows the capture's `model` (Opus 5.5) in auto mode, and
  `generate-tool-costs.ts` counts with that model. The caption names both,
  because definitions and tool lists depend on the model (FINDINGS "What
  `tool-schemas.json` records").
- #no-bash's "frozen at startup" is Bash's pinned trimmed flag (FINDINGS,
  "Bash's description and the permission mode"). "To avoid breaking prompt
  caching" is the inferred motive: the binary shows the tools block staying
  unchanged, not a stated intent.
- Chart groups come from each tool's `capturedIn` (`chartGroup` in
  `tool-costs.ts`): loaded on main, deferred on main, subagents only. Under
  the web-fetch-agent rollout (clauctl FINDINGS "WebFetch"), WebFetch is
  subagent-only.
- Chart: regenerated for 2.1.332. The capture adds McpTaskCheck (MCP background-task status),
  SendToProject and SendToProjectContext (`/send-to-project`, to
  claude.ai/code Projects) and removes none. A tool missing from the capture
  but present in the binary (**webfetch** once was) is a capture bug for
  clauctl, not a removal.

## Anchors

```anchors
cleanup-default retain chat transcripts before automatic cleanup (default: 30)
total-tokens-env CLAUDE_CODE_TOTAL_TOKENS_REMINDER
total-tokens-modes ["off","infinite","fixed","countdown","padded-countdown"]
total-tokens-text tokens left</total_tokens>
token-usage-env CLAUDE_CODE_ENABLE_TOKEN_USAGE_ATTACHMENT
token-usage-format Token usage: ${
bash-first-text tool wherever it can accomplish the job: read files with cat, head, or sed -n, search with grep and find, and make file changes with sed, heredocs, or short scripts, rather than using the dedicated
bash-first-fallback Fall back to a dedicated tool only when
auto-mode-attachment type:"auto_mode",autoModeConsentFlow
thrifty-env CLAUDE_CODE_THRIFTY_SONIC
cozy-teapot tengu_cozy_teapot
setting-enableWorkflows enableWorkflows
setting-enableArtifact enableArtifact
setting-disableBundledSkills disableBundledSkills
setting-disableClaudeAiConnectors disableClaudeAiConnectors
setting-disableRemoteControl disableRemoteControl
setting-disableAllHooks disableAllHooks
setting-disableSkillShellExecution disableSkillShellExecution
setting-disableAgentView disableAgentView
webfetch "WebFetch"
```

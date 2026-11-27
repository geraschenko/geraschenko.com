// The tool definitions Claude Code sends (tool-schemas.json, a capture from
// clauctl's scripts/claude-tools) and what each costs per request
// (tool-costs.json, written by generate-tool-costs.ts from that capture).

import { createHash } from 'node:crypto';
import toolSchemasJson from './tool-schemas.json' with { type: 'json' };

/** A JSON Schema, as far as the parameter view reads it. */
export interface JsonSchema {
  type?: string | string[];
  description?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  additionalProperties?: boolean | JsonSchema;
  enum?: unknown[];
  const?: unknown;
  default?: unknown;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  exclusiveMaximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  [keyword: string]: unknown;
}

/** How one thread's requests carried a tool. */
export interface ThreadCapture {
  /** `main`, or a subagent's `subagent_type`. */
  thread: string;
  isDeferred: boolean;
}

/** A thread and permission mode whose copy of a tool's description differs. */
export interface DescriptionVariant {
  thread: string;
  permissionMode: 'auto' | 'default';
  description: string;
}

/**
 * One tool definition as Claude Code sends it to the Messages API, plus the
 * threads that carried it. The description is the main thread's in auto
 * mode when the main thread carries the tool, else the first subagent's.
 */
export interface ToolSchema {
  name: string;
  description: string;
  input_schema: JsonSchema;
  eager_input_streaming?: boolean;
  capturedIn: ThreadCapture[];
  descriptionVariants?: DescriptionVariant[];
}

export interface ToolSchemas {
  claudeVersion: string;
  sdkVersion: string;
  /** The model every thread of the capture ran on; descriptions depend on it. */
  model: string;
  tools: ToolSchema[];
}

// TypeScript infers the tools array as one union whose absent keys are
// `?: undefined`, which `Record<string, JsonSchema>` rejects; the capture
// itself has the ToolSchemas shape.
export const toolSchemas = toolSchemasJson as unknown as ToolSchemas;

export interface ToolCost {
  name: string;
  /** Tokens the tool's definition adds to a request. */
  tokens: number;
}

export interface ToolCosts {
  /** The version of the tool-schemas.json capture the costs were counted from. */
  claudeVersion: string;
  /** Token counts depend on the model's tokenizer. */
  tokenizerModel: string;
  /** `countedDefinitionsDigest` of the capture the costs were counted from. */
  countedDefinitionsDigest: string;
  tools: ToolCost[];
}

/**
 * Identifies the definitions a cost count covers (name, description, input
 * schema, model), so a recapture at the same version still shows up as stale costs.
 */
export function countedDefinitionsDigest(toolSchemas: ToolSchemas): string {
  const countedDefinitions = toolSchemas.tools.map(({ name, description, input_schema }) => ({
    name,
    description,
    input_schema,
  }));
  return createHash('sha256')
    .update(JSON.stringify({ model: toolSchemas.model, countedDefinitions }))
    .digest('hex');
}

/** The settings that remove tools; tool-settings.json is the post's instance. */
export interface ToolRemovingSettings {
  permissions?: { deny?: string[] };
  enableWorkflows?: boolean;
  enableArtifact?: boolean;
}

/**
 * Names of the tools that `settings` takes out of the model's tool list.
 *
 * The tool names behind `enableWorkflows` and `enableArtifact` come from
 * Claude Code's docs (the post's feature table links them); `Workflow` is in
 * the 2.1.332 capture, and the `/context all` capture with the recommended
 * settings shows both gone.
 */
export function removedToolNames(settings: ToolRemovingSettings): Set<string> {
  return new Set([
    ...(settings.permissions?.deny ?? []),
    ...(settings.enableWorkflows === false ? ['Workflow'] : []),
    ...(settings.enableArtifact === false ? ['Artifact'] : []),
  ]);
}

/**
 * Bar colours for the chart and the hero. Removed tools are what the post is
 * about, so they get the warm colour; `kept` is global.css's `--gray`.
 */
export const barColours = { removed: '#c4453a', kept: 'rgb(96, 115, 159)' };

/**
 * Where a tool's definition costs context: in every main-thread request, in
 * a main-thread request only once fetched, or only in subagents' requests.
 */
export type ChartGroup = 'main-loaded' | 'main-deferred' | 'subagent-only';

const chartGroupOrder: ChartGroup[] = ['main-loaded', 'main-deferred', 'subagent-only'];

export function chartGroup(capturedIn: ThreadCapture[]): ChartGroup {
  const mainCapture = capturedIn.find((capture) => capture.thread === 'main');
  if (mainCapture === undefined) return 'subagent-only';
  return mainCapture.isDeferred ? 'main-deferred' : 'main-loaded';
}

export interface ChartGroupCosts {
  chartGroup: ChartGroup;
  /** Most expensive first. */
  costs: ToolCost[];
}

/** The chart's groups in display order, each holding at least one tool. */
export function chartGroupCosts(costs: ToolCost[], toolSchemas: ToolSchemas): ChartGroupCosts[] {
  const chartGroupByName = new Map(
    toolSchemas.tools.map((tool) => [tool.name, chartGroup(tool.capturedIn)]),
  );
  const groupOf = (cost: ToolCost): ChartGroup => {
    const group = chartGroupByName.get(cost.name);
    if (group === undefined) {
      throw new Error(`tool-costs.json lists ${cost.name}, absent from tool-schemas.json`);
    }
    return group;
  };
  return chartGroupOrder
    .map((group) => ({
      chartGroup: group,
      costs: costs.filter((cost) => groupOf(cost) === group).sort((a, b) => b.tokens - a.tokens),
    }))
    .filter((groupCosts) => groupCosts.costs.length > 0);
}

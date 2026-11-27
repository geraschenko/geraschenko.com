/**
 * Writes tool-costs.json beside this script: what each tool in
 * tool-schemas.json adds to a request, counted by the Messages API's
 * countTokens endpoint (free, rate-limited; needs ANTHROPIC_API_KEY).
 *
 * Usage: node src/content/blog/claude-settings/generate-tool-costs.ts
 * (node ≥ 22.18, which runs .ts directly).
 *
 * tool-schemas.json is a copy of clauctl's scripts/claude-tools/tool-schemas.json
 * capture. After refreshing it, run this script, then generate-hero-image.ts;
 * ToolCostChart.astro fails the build while tool-costs.json was counted from a
 * different capture.
 */

import Anthropic from '@anthropic-ai/sdk';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  countedDefinitionsDigest,
  type ToolCost,
  type ToolCosts,
  type ToolSchema,
  type ToolSchemas,
} from './tool-costs.ts';

/** The part of a tool definition that the token count covers. */
type CountedTool = Pick<ToolSchema, 'name' | 'description' | 'input_schema'>;

// The API adds fixed tool-use instructions to any request that has tools, so
// a tool's cost is measured against a request holding only this one.
const referenceTool: CountedTool = {
  name: 'reference',
  description: '',
  input_schema: { type: 'object' },
};

const postDir = dirname(fileURLToPath(import.meta.url));

// Only the fields the model reads, without defer_loading, so every definition
// is counted as if it were loaded.
function apiTool(tool: CountedTool): Anthropic.Tool {
  return {
    name: tool.name,
    description: tool.description,
    input_schema: { ...tool.input_schema, type: 'object' },
  };
}

async function requestTokens(
  client: Anthropic,
  model: string,
  tools: CountedTool[],
): Promise<number> {
  const response = await client.messages.countTokens({
    model,
    messages: [{ role: 'user', content: 'x' }],
    tools: tools.map(apiTool),
  });
  return response.input_tokens;
}

async function toolCost(
  client: Anthropic,
  model: string,
  tool: ToolSchema,
  referenceTokens: number,
): Promise<ToolCost> {
  return {
    name: tool.name,
    tokens: (await requestTokens(client, model, [referenceTool, tool])) - referenceTokens,
  };
}

const toolSchemas: ToolSchemas = JSON.parse(
  readFileSync(join(postDir, 'tool-schemas.json'), 'utf8'),
);
// The SDK retries rate-limit errors with exponential backoff.
const client = new Anthropic({ maxRetries: 10 });
// Counted with the capture's model: descriptions depend on the model, and so
// can the tokenizer.
const tokenizerModel = toolSchemas.model;
const referenceTokens = await requestTokens(client, tokenizerModel, [referenceTool]);
const costs: ToolCost[] = [];
for (const tool of toolSchemas.tools) {
  costs.push(await toolCost(client, tokenizerModel, tool, referenceTokens));
  console.error(`${tool.name}: ${costs.at(-1)?.tokens}`);
}
const toolCosts: ToolCosts = {
  claudeVersion: toolSchemas.claudeVersion,
  tokenizerModel,
  countedDefinitionsDigest: countedDefinitionsDigest(toolSchemas),
  tools: costs,
};
writeFileSync(join(postDir, 'tool-costs.json'), JSON.stringify(toolCosts, null, 2) + '\n');

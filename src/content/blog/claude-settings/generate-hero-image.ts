/**
 * Writes tool-costs-hero.svg, a label-free bar chart of per-tool context cost,
 * beside this script, from tool-costs.json and tool-schemas.json (for groups);
 * ToolCostChart.astro is the labelled version of the same chart.
 *
 * Usage: node src/content/blog/claude-settings/generate-hero-image.ts
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  barColours,
  chartGroupCosts,
  removedToolNames,
  toolSchemas,
  type ChartGroupCosts,
  type ToolCosts,
} from './tool-costs.ts';

const postDir = dirname(fileURLToPath(import.meta.url));

// Groups are separated by a gap; deferred tools are drawn faint.
function heroSvg(groupCostsList: ChartGroupCosts[], removed: Set<string>): string {
  const [width, height] = [1200, 600];
  const [marginX, marginY] = [60, 60];
  const groupGap = 1; // in bar slots
  const placedBars = groupCostsList.flatMap((groupCosts, groupIndex) =>
    groupCosts.costs.map((cost) => ({ cost, chartGroup: groupCosts.chartGroup, groupIndex })),
  );
  const slotCount = placedBars.length + (groupCostsList.length - 1) * groupGap;
  const slot = (width - 2 * marginX) / slotCount;
  const barWidth = slot * 0.72;
  const maxTokens = Math.max(...placedBars.map(({ cost }) => cost.tokens));
  const baseline = height - marginY;

  const bars = placedBars.map(({ cost, chartGroup, groupIndex }, i) => {
    const slotIndex = i + groupIndex * groupGap;
    const x = marginX + slotIndex * slot + (slot - barWidth) / 2;
    const barHeight = (cost.tokens / maxTokens) * (height - 2 * marginY);
    const fill = removed.has(cost.name) ? barColours.removed : barColours.kept;
    const opacity = chartGroup === 'main-deferred' ? 0.25 : 1;
    return (
      `  <rect x="${x.toFixed(1)}" y="${(baseline - barHeight).toFixed(1)}" ` +
      `width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" rx="3" ` +
      `fill="${fill}" fill-opacity="${opacity}"><title>${cost.name}</title></rect>`
    );
  });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    ...bars,
    `  <line x1="${marginX}" y1="${baseline}" x2="${width - marginX}" y2="${baseline}" stroke="rgb(34,41,57)" stroke-width="2"/>`,
    '</svg>',
    '',
  ].join('\n');
}

const readPostJson = (name: string) => JSON.parse(readFileSync(join(postDir, name), 'utf8'));
const toolCosts: ToolCosts = readPostJson('tool-costs.json');
writeFileSync(
  join(postDir, 'tool-costs-hero.svg'),
  heroSvg(
    chartGroupCosts(toolCosts.tools, toolSchemas),
    removedToolNames(readPostJson('tool-settings.json')),
  ),
);

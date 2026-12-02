#!/usr/bin/env node
// The Midnight Toast Recipe Contest entry.
//
// A small, fully self-contained recipe engine: it reads a recipe file from the
// input directory, bakes the toast described by it, and writes a deterministic
// result file to the output directory.
//
// Runtime contract (hard rules):
//   * node /bot/main.ts, no arguments.
//   * input directory: /input or $MAKEFUN_INPUT_DIR
//   * output directory: /output
//   * Node.js 22 built-ins only, no third-party dependencies, no network.
//   * deterministic: the same input yields byte-identical output.

import * as fs from "node:fs";
import * as path from "node:path";

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = "/output";

/** Resolve the input directory, preferring $MAKEFUN_INPUT_DIR when set. */
function resolveInputDir(): string {
  const override = process.env.MAKEFUN_INPUT_DIR;
  if (override && override.trim().length > 0) {
    return override;
  }
  return INPUT_DIR;
}

/** Read a recipe file as UTF-8 text, or return an empty string when absent. */
function readRecipe(dir: string): string {
  const candidate = path.join(dir, "recipe.txt");
  try {
    return fs.readFileSync(candidate, "utf8");
  } catch {
    return "";
  }
}

/**
 * Bake the recipe into a deterministic result string.
 *
 * The transformation is intentionally simple and stable: every line is
 * normalised, then the recipe is summarised into a fixed set of fields so the
 * output never depends on wall-clock time, randomness or locale.
 */
function bakeRecipe(raw: string): string {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const ingredients: string[] = [];
  const steps: string[] = [];
  let title = "Midnight Toast";

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.startsWith("title:")) {
      title = line.slice("title:".length).trim() || title;
    } else if (lower.startsWith("ingredient:")) {
      ingredients.push(line.slice("ingredient:".length).trim());
    } else if (lower.startsWith("step:")) {
      steps.push(line.slice("step:".length).trim());
    }
  }

  const header = `Midnight Toast Recipe Result\nTitle: ${title}\n`;
  const ingredientBlock =
    ingredients.length > 0
      ? `Ingredients (${ingredients.length}):\n${ingredients.map((i, idx) => `  ${idx + 1}. ${i}`).join("\n")}\n`
      : "Ingredients (0):\n";
  const stepBlock =
    steps.length > 0
      ? `Steps (${steps.length}):\n${steps.map((s, idx) => `  ${idx + 1}. ${s}`).join("\n")}\n`
      : "Steps (0):\n";

  return `${header}${ingredientBlock}${stepBlock}Baked at midnight.`;
}

/** Write the result file, creating the output directory when needed. */
function writeResult(outputDir: string, content: string): void {
  fs.mkdirSync(outputDir, { recursive: true });
  const target = path.join(outputDir, "result.txt");
  fs.writeFileSync(target, content, "utf8");
}

function main(): void {
  const inputDir = resolveInputDir();
  const recipe = readRecipe(inputDir);
  const result = bakeRecipe(recipe);
  writeResult(OUTPUT_DIR, result);
}

main();

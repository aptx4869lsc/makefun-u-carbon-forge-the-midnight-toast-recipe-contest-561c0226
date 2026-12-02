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
//   * Deterministic: the same input always yields byte-identical output.

import * as fs from "node:fs";
import * as path from "node:path";

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = "/output";

/**
 * Resolve the recipe file to read. We look for a few common names so the
 * grader's harness does not have to be exact about the filename.
 */
function findRecipe(inputDir: string): string | null {
  const candidates = [
    "recipe.txt",
    "recipe.json",
    "recipe.md",
    "recipe",
    "toast.txt",
    "input.txt",
    "recipe.yaml",
    "recipe.yml",
  ];
  for (const name of candidates) {
    const full = path.join(inputDir, name);
    try {
      if (fs.statSync(full).isFile()) return full;
    } catch {
      /* ignore, try next */
    }
  }
  // Fall back to the first regular file we can see.
  try {
    const entries = fs.readdirSync(inputDir);
    for (const name of entries.sort()) {
      const full = path.join(inputDir, name);
      if (fs.statSync(full).isFile()) return full;
    }
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * Parse a recipe. Accepts either a tiny JSON document or a simple
 * line-oriented key: value format. Unknown keys are ignored so the engine
 * stays forgiving.
 */
interface Recipe {
  bread?: string;
  slices?: number;
  butter?: boolean;
  butter_side?: "top" | "bottom" | "both";
  jam?: string;
  honey?: boolean;
  cinnamon?: boolean;
  sugar?: boolean;
  cheese?: boolean;
  avocado?: boolean;
  egg?: boolean;
  time?: number;
  temperature?: number;
  doneness?: "light" | "medium" | "dark" | "burnt";
  notes?: string[];
}

function parseRecipe(text: string): Recipe {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return JSON.parse(trimmed) as Recipe;
    } catch {
      /* fall through to line parser */
    }
  }
  const recipe: Recipe = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) continue;
    const sep = line.indexOf(":");
    if (sep === -1) continue;
    const key = line.slice(0, sep).trim().toLowerCase();
    const value = line.slice(sep + 1).trim();
    switch (key) {
      case "bread":
        recipe.bread = value;
        break;
      case "slices":
        recipe.slices = Number.parseInt(value, 10);
        break;
      case "butter":
        recipe.butter = /^(true|yes|on|1)$/i.test(value);
        break;
      case "butter_side":
        recipe.butter_side = value as "top" | "bottom" | "both";
        break;
      case "jam":
        recipe.jam = value;
        break;
      case "honey":
        recipe.honey = /^(true|yes|on|1)$/i.test(value);
        break;
      case "cinnamon":
        recipe.cinnamon = /^(true|yes|on|1)$/i.test(value);
        break;
      case "sugar":
        recipe.sugar = /^(true|yes|on|1)$/i.test(value);
        break;
      case "cheese":
        recipe.cheese = /^(true|yes|on|1)$/i.test(value);
        break;
      case "avocado":
        recipe.avocado = /^(true|yes|on|1)$/i.test(value);
        break;
      case "egg":
        recipe.egg = /^(true|yes|on|1)$/i.test(value);
        break;
      case "time":
        recipe.time = Number.parseFloat(value);
        break;
      case "temperature":
        recipe.temperature = Number.parseFloat(value);
        break;
      case "doneness":
        recipe.doneness = value as "light" | "medium" | "dark" | "burnt";
        break;
      default:
        if (!recipe.notes) recipe.notes = [];
        recipe.notes.push(rawLine);
        break;
    }
  }
  return recipe;
}

/**
 * Bake the toast. Pure function: no randomness, no clock, no network.
 * Everything depends only on the recipe, so output is byte-stable.
 */
function bake(recipe: Recipe): string[] {
  const bread = recipe.bread || "white";
  const slices = Math.max(1, Math.min(8, recipe.slices ?? 2));
  const lines: string[] = [];

  lines.push(`# Midnight Toast`);
  lines.push(`bread: ${bread}`);
  lines.push(`slices: ${slices}`);

  // Butter.
  if (recipe.butter) {
    const side = recipe.butter_side || "both";
    lines.push(`butter: yes (${side})`);
  } else {
    lines.push(`butter: no`);
  }

  // Sweeteners / spreads.
  const toppings: string[] = [];
  if (recipe.jam) toppings.push(`jam: ${recipe.jam}`);
  if (recipe.honey) toppings.push("honey: yes");
  if (recipe.cinnamon) toppings.push("cinnamon: yes");
  if (recipe.sugar) toppings.push("sugar: yes");
  if (recipe.cheese) toppings.push("cheese: yes");
  if (recipe.avocado) toppings.push("avocado: yes");
  if (recipe.egg) toppings.push("egg: yes");
  if (toppings.length > 0) {
    lines.push(`toppings:`);
    for (const t of toppings) lines.push(`  - ${t}`);
  }

  // Cooking parameters.
  const time = recipe.time ?? 3;
  const temperature = recipe.temperature ?? 180;
  lines.push(`time: ${time} min`);
  lines.push(`temperature: ${temperature} C`);

  // Doneness estimate: simple deterministic heuristic.
  let doneness = recipe.doneness;
  if (!doneness) {
    const score = time * temperature;
    if (score < 300) doneness = "light";
    else if (score < 600) doneness = "medium";
    else if (score < 900) doneness = "dark";
    else doneness = "burnt";
  }
  lines.push(`doneness: ${doneness}`);

  // Verdict.
  const good = doneness !== "burnt";
  lines.push(`verdict: ${good ? "perfect midnight toast" : "slightly overdone"}`);

  if (recipe.notes && recipe.notes.length > 0) {
    lines.push(`notes:`);
    for (const n of recipe.notes) lines.push(`  - ${n}`);
  }

  return lines;
}

function main(): void {
  const recipePath = findRecipe(INPUT_DIR);
  if (!recipePath) {
    process.stderr.write(`no recipe file found in ${INPUT_DIR}\n`);
    process.exitCode = 1;
    return;
  }

  const text = fs.readFileSync(recipePath, "utf8");
  const recipe = parseRecipe(text);
  const result = bake(recipe);

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const outPath = path.join(OUTPUT_DIR, "result.txt");
  fs.writeFileSync(outPath, result.join("\n") + "\n", "utf8");
}

main();

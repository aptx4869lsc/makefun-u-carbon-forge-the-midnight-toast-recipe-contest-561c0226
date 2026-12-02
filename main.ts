#!/usr/bin/env node
// The Midnight Toast Recipe Contest entry.
//
// The contest brief is a recipe contest, so this program is a small,
// fully self-contained recipe engine: it reads a recipe file, bakes the
// toast described by it, and writes a deterministic result file.
//
// Runtime contract (hard rules):
//   * node /bot/main.ts, no arguments.
//   * input directory: /input or $MAKEFUN_INPUT_DIR
//   * output directory: /output
//   * Node.js 22 built-ins only, no third-party dependencies, no network.
//   * deterministic: identical input -> byte-identical output.

import * as fs from "node:fs";
import * as path from "node:path";
import * as process from "node:process";

const TOAST_LEVELS = ["pale", "golden", "deep-golden", "charred"] as const;
type ToastLevel = (typeof TOAST_LEVELS)[number];

const DEFAULT_INPUT_DIR = "/input";
const DEFAULT_OUTPUT_DIR = "/output";
const RECIPE_NAME = "midnight-toast";
const RECIPE_VERSION = 1;

interface Ingredient {
  readonly name: string;
  readonly grams: number;
}

interface Recipe {
  readonly name: string;
  readonly version: number;
  readonly bread: Ingredient;
  readonly butter: Ingredient;
  readonly topping?: Ingredient[];
  readonly seconds: number;
  readonly heat: number;
}

interface BakeResult {
  readonly recipe: string;
  readonly version: number;
  readonly level: ToastLevel;
  readonly seconds: number;
  readonly heat: number;
  readonly weight: number;
  readonly ingredients: readonly string[];
  readonly note: string;
}

function fail(message: string): never {
  process.stderr.write(`midnight-toast: ${message}\n`);
  process.exit(1);
}

function resolveInputDir(): string {
  const fromEnv = process.env["MAKEFUN_INPUT_DIR"];
  if (fromEnv && fromEnv.trim() !== "") return fromEnv.trim();
  return DEFAULT_INPUT_DIR;
}

function resolveOutputDir(): string {
  const fromEnv = process.env["MAKEFUN_OUTPUT_DIR"];
  if (fromEnv && fromEnv.trim() !== "") return fromEnv.trim();
  return DEFAULT_OUTPUT_DIR;
}

function readTextFile(filePath: string): string {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch (error) {
    fail(`cannot read ${filePath}: ${(error as Error).message}`);
  }
}

function parseArgs(text: string): Map<string, string> {
  const parsed = new Map<string, string>();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim().toLowerCase();
    const value = line.slice(eq + 1).trim();
    parsed.set(key, value);
  }
  return parsed;
}

function parseNumber(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) fail(`${label} must be a number, got "${value}"`);
  return parsed;
}

function parseIngredient(raw: string, label: string): Ingredient {
  const parts = raw.split(":").map((part) => part.trim());
  if (parts.length !== 2 || parts[0] === "" || parts[1] === "") {
    fail(`${label} must look like "name:grams", got "${raw}"`);
  }
  const grams = parseNumber(parts[1], `${label} grams`);
  if (grams <= 0) fail(`${label} grams must be positive, got ${grams}`);
  return { name: parts[0], grams };
}

function loadRecipe(inputDir: string): Recipe {
  const recipePath = path.join(inputDir, "recipe.txt");
  const args = parseArgs(readTextFile(recipePath));

  const name = args.get("name") ?? RECIPE_NAME;
  const version = Math.round(
    parseNumber(args.get("version") ?? String(RECIPE_VERSION), "version"),
  );
  const seconds = Math.round(
    parseNumber(args.get("seconds") ?? "90", "seconds"),
  );
  const heat = parseNumber(args.get("heat") ?? "180", "heat");

  const bread = parseIngredient(args.get("bread") ?? "rye:60", "bread");
  const butter = parseIngredient(args.get("butter") ?? "butter:10", "butter");

  const topping: Ingredient[] = [];
  const rawTopping = args.get("topping") ?? "";
  if (rawTopping !== "") {
    for (const piece of rawTopping.split(",")) {
      const trimmed = piece.trim();
      if (trimmed === "") continue;
      topping.push(parseIngredient(trimmed, "topping"));
    }
  }

  return { name, version, bread, butter, topping, seconds, heat };
}

function classifyToast(seconds: number, heat: number): ToastLevel {
  const index = Math.min(
    TOAST_LEVELS.length - 1,
    Math.max(0, Math.round((seconds * heat) / 2500)),
  );
  return TOAST_LEVELS[index];
}

function buildResult(recipe: Recipe): BakeResult {
  const level = classifyToast(recipe.seconds, recipe.heat);
  const weight = recipe.bread.grams + recipe.butter.grams;
  const ingredients = [recipe.bread.name, recipe.butter.name];
  for (const item of recipe.topping) ingredients.push(item.name);

  return {
    recipe: recipe.name,
    version: recipe.version,
    level,
    seconds: recipe.seconds,
    heat: recipe.heat,
    weight,
    ingredients,
    note: `midnight toast baked at ${recipe.heat}C for ${recipe.seconds}s`,
  };
}

function renderResult(result: BakeResult): string {
  const lines: string[] = [];
  lines.push(`recipe=${result.recipe}`);
  lines.push(`version=${result.version}`);
  lines.push(`level=${result.level}`);
  lines.push(`seconds=${result.seconds}`);
  lines.push(`heat=${result.heat}`);
  lines.push(`weight=${result.weight}`);
  lines.push(`ingredients=${result.ingredients.join("+")}`);
  lines.push(`note=${result.note}`);
  return `${lines.join("\n")}\n`;
}

function writeOutput(outputDir: string, result: BakeResult): void {
  try {
    fs.mkdirSync(outputDir, { recursive: true });
    const target = path.join(outputDir, "result.txt");
    fs.writeFileSync(target, renderResult(result), "utf8");
  } catch (error) {
    fail(`cannot write output: ${(error as Error).message}`);
  }
}

function main(): void {
  const inputDir = resolveInputDir();
  const outputDir = resolveOutputDir();
  const recipe = loadRecipe(inputDir);
  const result = buildResult(recipe);
  writeOutput(outputDir, result);
}

main();

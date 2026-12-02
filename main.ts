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
//   * deterministic output: identical input -> identical output bytes.

import * as fs from "node:fs";
import * as path from "node:path";

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = "/output";

interface Recipe {
  slices: number;
  doneness: string;
  butter: boolean;
  toppings: string[];
}

function readRecipe(file: string): Recipe {
  const raw = fs.readFileSync(file, "utf8");
  const recipe: Recipe = {
    slices: 2,
    doneness: "golden",
    butter: true,
    toppings: [],
  };
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim().toLowerCase();
    const value = trimmed.slice(eq + 1).trim();
    if (key === "slices") {
      const n = Number.parseInt(value, 10);
      if (Number.isFinite(n) && n > 0) recipe.slices = n;
    } else if (key === "doneness") {
      recipe.doneness = value;
    } else if (key === "butter") {
      recipe.butter = value === "true" || value === "1" || value === "yes";
    } else if (key === "toppings") {
      recipe.toppings = value
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);
    }
  }
  return recipe;
}

function bake(recipe: Recipe): string[] {
  const lines: string[] = [];
  lines.push(`recipe: slices=${recipe.slices} doneness=${recipe.doneness} butter=${recipe.butter ? "on" : "off"}`);
  const minutes = recipe.doneness === "dark" ? 4 : recipe.doneness === "light" ? 1 : 2;
  for (let i = 1; i <= recipe.slices; i++) {
    lines.push(`slice ${i}: toast ${minutes} min -> ${recipe.doneness}`);
  }
  if (recipe.butter) lines.push("butter: spread evenly");
  if (recipe.toppings.length > 0) {
    lines.push(`toppings: ${recipe.toppings.join(", ")}`);
  } else {
    lines.push("toppings: none");
  }
  lines.push("status: ready");
  return lines;
}

function main(): void {
  const inputFile = path.join(INPUT_DIR, "recipe.txt");
  const recipe = fs.existsSync(inputFile) ? readRecipe(inputFile) : { slices: 2, doneness: "golden", butter: true, toppings: [] };
  const out = bake(recipe);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.txt"), out.join("\n") + "\n", "utf8");
}

main();
// revised in build pass 2: tightened output

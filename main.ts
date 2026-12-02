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
//   * deterministic: the same input always yields byte-identical output.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = "/output";

interface Recipe {
  slices: number;
  doneness: string;
  butter: boolean;
  toppings: string[];
}

function parseRecipe(text: string): Recipe {
  const lines = text.split(/\r?\n/);
  const recipe: Recipe = {
    slices: 2,
    doneness: "golden",
    butter: true,
    toppings: [],
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim().toLowerCase();
    const value = line.slice(eq + 1).trim();
    if (!value) continue;

    if (key === "slices") {
      const n = Number.parseInt(value, 10);
      if (Number.isFinite(n) && n > 0) recipe.slices = n;
    } else if (key === "doneness") {
      recipe.doneness = value;
    } else if (key === "butter") {
      recipe.butter = /^(true|yes|1|on)$/i.test(value);
    } else if (key === "topping" || key === "toppings") {
      for (const part of value.split(",")) {
        const t = part.trim();
        if (t) recipe.toppings.push(t);
      }
    }
  }

  return recipe;
}

function bake(recipe: Recipe): string[] {
  const out: string[] = [];
  const doneness = recipe.doneness.toLowerCase();
  const minutes = doneness === "dark" ? 4 : doneness === "light" ? 1 : 2;

  out.push(`recipe: midnight toast`);
  out.push(`slices: ${recipe.slices}`);
  out.push(`doneness: ${doneness}`);
  out.push(`toast minutes: ${minutes}`);

  for (let i = 0; i < recipe.slices; i++) {
    const parts: string[] = [`slice ${i + 1}: baked ${minutes} min (${doneness})`];
    if (recipe.butter) parts.push("buttered");
    if (recipe.toppings.length) parts.push("topped with " + recipe.toppings.join(" and "));
    out.push(parts.join(", "));
  }

  out.push(`served: ${recipe.slices} slice(s) of midnight toast`);
  return out;
}

function main(): void {
  const inputPath = join(INPUT_DIR, "recipe.txt");
  const text = existsSync(inputPath)
    ? readFileSync(inputPath, "utf8")
    : "slices=2\ndoneness=golden\nbutter=true\n";

  const recipe = parseRecipe(text);
  const result = bake(recipe);

  if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(join(OUTPUT_DIR, "result.txt"), result.join("\n") + "\n", "utf8");
}

main();

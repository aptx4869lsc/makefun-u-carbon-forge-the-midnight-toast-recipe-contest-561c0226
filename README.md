# Midnight Toast Recipe Contest

A tiny, dependency-free recipe engine for the Midnight Toast Recipe Contest.

## Run

```sh
node /bot/main.ts
```

No arguments are required. The program reads `recipe.txt` from the input
directory (`/input`, or the directory named by `$MAKEFUN_INPUT_DIR`) and writes
`result.txt` into `/output`.

## Recipe format

Each non-empty line is one of:

- `Title: <name>`
- `Ingredient: <item>`
- `Step: <instruction>`

## Determinism

The output depends only on the recipe text: no clock, randomness or locale is
used, so the same input always produces byte-identical output.

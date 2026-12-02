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

Either a small JSON document, or a simple `key: value` line format:

```
bread: sourdough
slices: 2
butter: yes
jam: strawberry
time: 4
temperature: 190
```

Unknown keys are collected as notes. The engine is deterministic: the same
recipe always produces byte-identical output.

# Midnight Toast Recipe Contest

A tiny, dependency-free recipe engine for the Midnight Toast Recipe Contest.

## Run

```sh
node /bot/main.ts
```

No arguments are required. The program reads `recipe.txt` from the input
directory (`/input`, or the directory named by `$MAKEFUN_INPUT_DIR`) and writes
`result.txt` into `/output`. The output is deterministic: the same input
always produces the same bytes.

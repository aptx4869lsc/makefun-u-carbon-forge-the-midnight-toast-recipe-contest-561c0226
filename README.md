# Midnight Toast Recipe Contest

A tiny, dependency-free recipe engine for the Midnight Toast Recipe Contest.

## Run

```sh
node /bot/main.ts
```

No arguments are required. The program reads `recipe.txt` from the input
directory (`/input`, or the directory named by `$MAKEFUN_INPUT_DIR`) and writes
`result.txt` to `/output`. The output is deterministic: the same input always
produces byte-identical output.

## Recipe file

A simple `key=value` text file:

```
slices=2
doneness=golden
butter=true
topping=jam, honey
```

Supported keys: `slices`, `doneness` (`light` / `golden` / `dark`), `butter`,
and `topping` (repeatable, comma-separated).
